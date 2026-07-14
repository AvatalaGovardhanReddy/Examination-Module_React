import { useLayoutEffect, useState } from 'react';
import { data } from '../../data/seed.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { findFaculty, useInvigilatorStore } from '../../store/useInvigilatorStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

const STATUS_CLASS = { Confirmed: 'badge-success', Pending: 'badge-warning', 'Not Assigned': 'badge-danger' };
const STATUS_ACCENT = { Confirmed: 'var(--success)', Pending: 'var(--warning)', 'Not Assigned': 'var(--danger)' };

function facultyInitials(name) {
  return name.replace(/^(Dr\.|Prof\.)\s*/, '').split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
}

// Assign Invigilator modal body — controlled local state for the Room
// select (so the "Currently in {room}: ..." hint updates live) and the
// Faculty checkboxes.
function AssignInvigilatorForm({ slots, slotIndex, prefilledRoom, onDone }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const getAssignments = useInvigilatorStore((s) => s.getAssignments);
  const getSimultaneousAssignments = useInvigilatorStore((s) => s.getSimultaneousAssignments);
  const assignFaculty = useInvigilatorStore((s) => s.assignFaculty);

  const assignments = getAssignments(slotIndex);
  const allAssignments = getSimultaneousAssignments(slots, slotIndex);
  const [room, setRoom] = useState(prefilledRoom && assignments.some((a) => a.room === prefilledRoom) ? prefilledRoom : assignments[0].room);
  const [checked, setChecked] = useState(new Set());

  const summaryLines = assignments.filter((a) => a.facultyIds.length).map((a) => ({ room: a.room, names: a.facultyIds.map((fid) => findFaculty(fid).name).join(', ') }));
  const currentRoomAssignment = assignments.find((a) => a.room === room);
  const currentRoomNames = currentRoomAssignment && currentRoomAssignment.facultyIds.length ? currentRoomAssignment.facultyIds.map((fid) => findFaculty(fid).name).join(', ') : 'No one yet';

  const toggleChecked = (id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSubmit = () => {
    if (checked.size === 0) {
      showToast('Select at least one faculty member');
      return;
    }
    const result = assignFaculty(slots, slotIndex, room, [...checked]);
    closeModal();
    if (result.added.length) {
      showToast(`${result.added.join(', ')} assigned to ${room}` + (result.skipped.length ? ` — skipped: ${result.skipped.join(', ')}` : ''));
    } else {
      showToast(`No one assigned — skipped: ${result.skipped.join(', ')}`);
    }
    onDone?.();
  };

  return (
    <>
      {summaryLines.length > 0 && (
        <div className="alert alert-info" style={{ marginBottom: 12 }}>
          Currently assigned this session:
          <br />
          {summaryLines.map((l, i) => (
            <span key={l.room}>
              <strong>{l.room}:</strong> {l.names}
              {i < summaryLines.length - 1 && <br />}
            </span>
          ))}
        </div>
      )}
      <div className="form-group">
        <label>Room</label>
        <select className="form-control" value={room} onChange={(e) => setRoom(e.target.value)}>
          {assignments.map((a) => (
            <option key={a.room} value={a.room}>
              {a.room}{a.facultyIds.length ? ` (${a.facultyIds.length} assigned)` : ''}
            </option>
          ))}
        </select>
        <div className="text-muted" style={{ fontSize: 12, marginTop: 4 }}>Currently in {room}: {currentRoomNames}</div>
      </div>
      <div className="form-group">
        <label>Faculty <span className="text-muted" style={{ fontWeight: 400 }}>(check as many as needed — greyed out means already assigned elsewhere at this date/time)</span></label>
        <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid var(--border)', borderRadius: 6, padding: '8px 12px' }}>
          {data.faculty.map((f) => {
            const busyElsewhere = allAssignments.filter((a) => a.facultyIds.includes(f.id));
            const isBusy = busyElsewhere.length > 0;
            const busyLabel = busyElsewhere.map((a) => (a.slotIndex === slotIndex ? a.room : `${a.room} — ${a.subject}`)).join(', ');
            return (
              <label key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', cursor: isBusy ? 'not-allowed' : 'pointer', opacity: isBusy ? 0.55 : 1 }}>
                <input type="checkbox" disabled={isBusy} checked={checked.has(f.id)} onChange={() => toggleChecked(f.id)} />
                <span>
                  {f.name} ({f.id}){isBusy && <span className="text-muted"> — already in {busyLabel}</span>}
                </span>
              </label>
            );
          })}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Assign</button>
      </div>
    </>
  );
}

export default function InvigilatorDuty() {
  const { openModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];

  const selectedSlotIndex = useInvigilatorStore((s) => s.selectedSlotIndex);
  const statusFilter = useInvigilatorStore((s) => s.statusFilter);
  useInvigilatorStore((s) => s.duty); // subscribe so re-renders happen after ensureAssignments seeds state
  const changeSlot = useInvigilatorStore((s) => s.changeSlot);
  const setStatusFilter = useInvigilatorStore((s) => s.setStatusFilter);
  const getAssignments = useInvigilatorStore((s) => s.getAssignments);
  const ensureAssignments = useInvigilatorStore((s) => s.ensureAssignments);
  const unassignInvigilator = useInvigilatorStore((s) => s.unassignInvigilator);
  const getSimultaneousAssignments = useInvigilatorStore((s) => s.getSimultaneousAssignments);
  const publishDutyChart = useInvigilatorStore((s) => s.publishDutyChart);

  const idx = Math.min(selectedSlotIndex, slots.length - 1);
  const slot = slots[idx];

  useLayoutEffect(() => {
    if (slot) ensureAssignments(idx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, slot]);

  if (!slot) {
    return (
      <div className="page-content">
        <div className="alert alert-warning">No timetable slots scheduled yet — add slots on the Timetable page first.</div>
      </div>
    );
  }

  const slotLabel = `${slot.date} - ${slot.session}`;
  const assignments = getAssignments(idx);
  const isInvigilatorRole = loggedInUser && loggedInUser.role === 'invigilator';
  const myFacultyId = 'F01';

  const displayAssignments = statusFilter ? assignments.filter((a) => a.status === statusFilter) : assignments;
  const { query, setQuery, filtered: searchedAssignments } = useTableSearch(displayAssignments, (a) => `${a.room} ${a.facultyIds.map((fid) => findFaculty(fid)?.name).join(' ')}`);

  const unassignedCount = assignments.filter((a) => a.facultyIds.length === 0).length;
  const pendingCount = assignments.filter((a) => a.status === 'Pending').length;
  const confirmedCount = assignments.filter((a) => a.status === 'Confirmed').length;

  const modeAlert = isInvigilatorRole ? 'View-only: this is the published duty chart for your session. Contact the Exam Branch for any reassignment.' : 'Assign faculty members to examination rooms. System checks for conflicts.';

  const openAssignInvigilatorModal = (prefilledRoom) => {
    openModal('Assign Invigilator', <AssignInvigilatorForm slots={slots} slotIndex={idx} prefilledRoom={prefilledRoom} />, <></>);
  };

  const handleUnassign = (room, facultyId) => {
    const faculty = findFaculty(facultyId);
    showActionModal('Unassign Invigilator', `Remove ${faculty ? faculty.name : 'this invigilator'} from ${room} duty for this session?`, {
      icon: 'fa-user-minus',
      iconColor: 'var(--danger)',
      confirmLabel: 'Unassign',
      confirmClass: 'btn-danger',
      confirmIcon: 'fa-user-minus',
      onConfirm: () => {
        unassignInvigilator(idx, room, facultyId);
        showToast((faculty ? faculty.name : 'Invigilator') + ' removed from ' + room);
      },
    });
  };

  const validateInvigilatorConflicts = () => {
    const allAssignments = getSimultaneousAssignments(slots, idx);
    const byFaculty = {};
    allAssignments.forEach((a) => {
      a.facultyIds.forEach((fid) => {
        (byFaculty[fid] = byFaculty[fid] || []).push(a.slotIndex === idx ? a.room : `${a.room} (${a.subject})`);
      });
    });
    const conflicts = Object.entries(byFaculty).filter(([, rooms]) => rooms.length > 1);
    if (conflicts.length === 0) {
      showActionModal('Validate Conflicts', 'Checked all invigilator assignments across every exam running at this date/time — no faculty member is assigned to more than one room at once.', {
        icon: 'fa-check-circle',
        iconColor: 'var(--success)',
        showCancel: false,
        confirmLabel: 'OK',
      });
    } else {
      const msg = conflicts.map(([fid, rooms]) => `${findFaculty(fid).name} is assigned to ${rooms.join(' and ')}`).join('; ');
      showActionModal('Conflicts Found', msg + '. Reassign one of these rooms to a different faculty member.', {
        icon: 'fa-exclamation-triangle',
        iconColor: 'var(--danger)',
        showCancel: false,
        confirmLabel: 'OK',
      });
    }
  };

  const handlePublish = () => {
    const pending = assignments.filter((a) => a.status === 'Pending');
    const unassigned = assignments.filter((a) => a.status === 'Not Assigned');
    if (unassigned.length > 0) {
      showActionModal('Cannot Publish', `${unassigned.length} room(s) still have no invigilator assigned. Assign all rooms before publishing the duty chart.`, {
        icon: 'fa-exclamation-triangle',
        iconColor: 'var(--warning)',
        showCancel: false,
        confirmLabel: 'OK',
      });
      return;
    }
    showActionModal('Publish Duty Chart', `The invigilator duty chart for ${slotLabel} has been published to all assigned faculty.`, {
      icon: 'fa-file-pdf',
      confirmLabel: 'Download PDF',
      confirmIcon: 'fa-download',
      onConfirm: () => {
        publishDutyChart(idx);
        showToast('Duty chart published for ' + slotLabel);
      },
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info"><i className="fas fa-info-circle" /> {modeAlert}</div>
      <div className="filter-bar">
        <select className="form-control" value={idx} onChange={(e) => changeSlot(Number(e.target.value))}>
          {slots.map((s, i) => (
            <option key={i} value={i}>{s.date} - {s.session}</option>
          ))}
        </select>
        <select className="form-control" value={idx} onChange={(e) => changeSlot(Number(e.target.value))}>
          {slots.map((s, i) => (
            <option key={i} value={i}>{s.subject} ({s.code})</option>
          ))}
        </select>
        <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          <option value="Confirmed">Confirmed</option>
          <option value="Pending">Pending</option>
          <option value="Not Assigned">Not Assigned</option>
        </select>
        <span className="chip"><i className="fas fa-check-circle" style={{ color: 'var(--success)' }} /> {confirmedCount} Confirmed</span>
        {pendingCount > 0 && <span className="chip"><i className="fas fa-clock" style={{ color: 'var(--warning)' }} /> {pendingCount} Pending</span>}
        {unassignedCount > 0 && <span className="chip"><i className="fas fa-exclamation-circle" style={{ color: 'var(--danger)' }} /> {unassignedCount} Unassigned</span>}
        {!isInvigilatorRole && (
          <>
            <button className="btn btn-primary btn-sm" onClick={() => openAssignInvigilatorModal()}>
              <i className="fas fa-plus" /> Assign
            </button>
            <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={validateInvigilatorConflicts}>
              <i className="fas fa-check" /> Validate Conflicts
            </button>
            <button className="btn btn-sm" onClick={handlePublish}>
              <i className="fas fa-file-pdf" /> Publish Duty Chart
            </button>
          </>
        )}
      </div>
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-chalkboard-teacher" /> Invigilator Duty Chart — {slotLabel}</h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <SearchInput value={query} onChange={setQuery} placeholder="Search rooms/faculty..." />
            <span className="text-muted">{assignments.length - unassignedCount} / {assignments.length} rooms assigned</span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Room</th><th>Subject</th><th>Invigilator</th><th>Contact</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {searchedAssignments.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-muted" style={{ padding: 20 }}>No rooms match this Status filter.</td></tr>
                )}
                {searchedAssignments.map((a) => {
                  const isMine = isInvigilatorRole && a.facultyIds.includes(myFacultyId);
                  return (
                    <tr key={a.room} style={isMine ? { background: 'var(--primary-light)' } : undefined}>
                      <td style={{ borderLeft: `3px solid ${STATUS_ACCENT[a.status]}`, fontWeight: 600 }}>{a.room}</td>
                      <td>{slot.subject}</td>
                      <td>
                        {a.facultyIds.length === 0 ? (
                          <span className="text-muted">— Unassigned —</span>
                        ) : (
                          a.facultyIds.map((fid) => {
                            const faculty = findFaculty(fid);
                            if (!faculty) return null;
                            return (
                              <div key={fid} className="flex-center" style={{ marginBottom: 4, gap: 8 }}>
                                <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, flexShrink: 0 }}>
                                  {facultyInitials(faculty.name)}
                                </div>
                                <span>{faculty.name}</span>
                                {!isInvigilatorRole && (
                                  <button className="btn btn-sm btn-danger" title="Unassign" onClick={() => handleUnassign(a.room, fid)}>
                                    <i className="fas fa-times" />
                                  </button>
                                )}
                              </div>
                            );
                          })
                        )}
                      </td>
                      <td>
                        {a.facultyIds.length === 0 ? (
                          <span className="text-muted">—</span>
                        ) : (
                          a.facultyIds.map((fid) => (
                            <span key={fid} className="badge badge-neutral" style={{ marginBottom: 4, display: 'inline-block' }}>
                              <i className="fas fa-id-badge" /> {fid}
                            </span>
                          ))
                        )}
                      </td>
                      <td><span className={`badge ${STATUS_CLASS[a.status]}`}>{a.status}</span></td>
                      <td>
                        {isInvigilatorRole ? (
                          isMine && <span className="badge badge-info">You</span>
                        ) : (
                          <button className="btn btn-sm btn-primary" onClick={() => openAssignInvigilatorModal(a.room)}>
                            <i className="fas fa-plus" /> Add
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
