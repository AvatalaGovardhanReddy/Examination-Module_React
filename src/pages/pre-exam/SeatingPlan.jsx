import { useLayoutEffect, useState } from 'react';
import { data } from '../../data/seed.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useSeatingStore } from '../../store/useSeatingStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';

const SEATMAP_COLS = 10;

function seatLabel(seatPos) {
  const row = Math.floor((seatPos - 1) / SEATMAP_COLS);
  const col = ((seatPos - 1) % SEATMAP_COLS) + 1;
  return `${String.fromCharCode(65 + row)}${col}`;
}

function initials(name) {
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

// Opens inside the "Assign Seat" modal when an empty tile is clicked with no
// student armed — a searchable pick-list of everyone still unassigned for
// this session.
function SeatPickerForm({ candidates, onPick }) {
  const [query, setQuery] = useState('');
  const filtered = candidates.filter((s) => `${s.name} ${s.id}`.toLowerCase().includes(query.toLowerCase()));
  return (
    <>
      <input className="form-control" placeholder="Search student name or ID..." value={query} onChange={(e) => setQuery(e.target.value)} style={{ marginBottom: 12 }} autoFocus />
      <div className="table-wrap" style={{ maxHeight: 320, overflowY: 'auto' }}>
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Program</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={3} className="text-center text-muted" style={{ padding: 16 }}>
                  No unassigned students match.
                </td>
              </tr>
            )}
            {filtered.map((s) => (
              <tr key={s.id}>
                <td>
                  {s.name} ({s.id})
                </td>
                <td>{s.program}</td>
                <td>
                  <button className="btn btn-sm btn-primary" onClick={() => onPick(s)}>
                    Assign
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function SeatingPlan() {
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const approvals = useRegistrationStore((s) => s.approvals);
  const regDeps = { eligibilityOverrides, feePayments, approvals };

  // Seating (like the old app) always operates on Sem IV's own timetable
  // regardless of which exam is globally selected elsewhere — a pre-existing
  // quirk preserved as-is.
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];

  const selectedSlotIndex = useSeatingStore((s) => s.selectedSlotIndex);
  // Subscribed to directly (even though not read here) so this component
  // re-renders once the layout effect below seeds a slot's assignment map —
  // computeSeatingAllocation/ensureSeatingAssignment are stable action
  // references, so without this Zustand wouldn't know assignments changed.
  useSeatingStore((s) => s.assignments);
  const changeSlot = useSeatingStore((s) => s.changeSlot);
  const computeSeatingAllocation = useSeatingStore((s) => s.computeSeatingAllocation);
  const ensureSeatingAssignment = useSeatingStore((s) => s.ensureSeatingAssignment);
  const assignStudentsToRoom = useSeatingStore((s) => s.assignStudentsToRoom);
  const assignStudentToSeat = useSeatingStore((s) => s.assignStudentToSeat);
  const unassignSeat = useSeatingStore((s) => s.unassignSeat);
  const runAutoAllocate = useSeatingStore((s) => s.runAutoAllocate);
  const autoAllocateRemaining = useSeatingStore((s) => s.autoAllocateRemaining);

  const idx = Math.min(selectedSlotIndex, slots.length - 1);
  const slot = slots[idx];

  const [activeRoomName, setActiveRoomName] = useState(data.rooms[0]?.name || '');
  const [seatCountDraft, setSeatCountDraft] = useState(null); // null => defaults to room capacity
  const [armedStudentId, setArmedStudentId] = useState(null);

  // Seeds this slot's room assignment (auto-allocating by capacity order) the
  // first time it's opened — done here, not during the render-time read, so
  // the store is never mutated while React is rendering. useLayoutEffect
  // (not useEffect) so this runs before paint — otherwise the first frame
  // would flash "everyone unassigned" before the seed applies.
  useLayoutEffect(() => {
    if (slot) ensureSeatingAssignment(slot, idx, currentExamLabel, slots, regDeps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, idx, currentExamLabel]);

  if (!slot) {
    return (
      <div className="page-content">
        <div className="alert alert-warning">No timetable slots scheduled yet — add slots on the Timetable page first.</div>
      </div>
    );
  }

  const alloc = computeSeatingAllocation(slot, idx, currentExamLabel, slots, regDeps);
  const activeRoom = data.rooms.find((r) => r.name === activeRoomName) || data.rooms[0];
  const activeRow = alloc.rows.find((r) => r.room === activeRoom.name);
  const maxOccupiedPos = activeRow.occupants.reduce((max, o) => Math.max(max, o.roomSeatNo), 0);
  const usableSeats = Math.min(Math.max(seatCountDraft || activeRoom.capacity, maxOccupiedPos, 1), activeRoom.capacity);
  const armedStudent = armedStudentId ? alloc.unassigned.find((s) => s.id === armedStudentId) : null;

  const changeRoom = (roomName) => {
    setActiveRoomName(roomName);
    setSeatCountDraft(null);
  };

  const openSeatPickerModal = (seatPos) => {
    openModal(
      `Assign Seat ${seatLabel(seatPos)} — ${activeRoom.name}`,
      <SeatPickerForm
        candidates={alloc.unassigned}
        onPick={(student) => {
          closeModal();
          const result = assignStudentToSeat(slot, idx, currentExamLabel, slots, student.id, activeRoom.name, seatPos, regDeps);
          showToast(result.ok ? `${student.name} seated at ${activeRoom.name} · ${seatLabel(seatPos)}` : 'That seat was just taken — pick another.');
        }}
      />,
      <button className="btn" onClick={closeModal}>
        Cancel
      </button>,
    );
  };

  const handleSeatEmptyClick = (seatPos) => {
    if (armedStudent) {
      const result = assignStudentToSeat(slot, idx, currentExamLabel, slots, armedStudent.id, activeRoom.name, seatPos, regDeps);
      showToast(result.ok ? `${armedStudent.name} seated at ${activeRoom.name} · ${seatLabel(seatPos)}` : result.busyWith ? `${activeRoom.name} is already in use by ${result.busyWith}` : 'That seat was just taken — pick another.');
      if (result.ok) setArmedStudentId(null);
      return;
    }
    openSeatPickerModal(seatPos);
  };

  const handleSeatOccupiedClick = (occupant) => {
    openModal(
      `${occupant.name} (${occupant.id})`,
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Room</td>
            <td>{activeRoom.name}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Seat</td>
            <td>{seatLabel(occupant.roomSeatNo)}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Program</td>
            <td>{occupant.program}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Hall Ticket Seat No.</td>
            <td>{occupant.seatNo}</td>
          </tr>
        </tbody>
      </table>,
      <>
        <button className="btn" onClick={closeModal}>
          Close
        </button>
        <button
          className="btn btn-danger"
          onClick={() => {
            closeModal();
            unassignSeat(slot, idx, currentExamLabel, slots, occupant.id, regDeps);
            showToast(`${occupant.name} unassigned from ${seatLabel(occupant.roomSeatNo)}`);
          }}
        >
          <i className="fas fa-user-times" /> Unassign
        </button>
      </>,
    );
  };

  const openSeatingBulkUploadModal = () => {
    const processUpload = () => {
      let remainingIds = alloc.unassigned.map((s) => s.id);
      let seated = 0;
      data.rooms.forEach((r) => {
        if (!remainingIds.length) return;
        const row = alloc.rows.find((x) => x.room === r.name);
        if (row.busyWith) return;
        const free = r.capacity - row.allocated;
        if (free <= 0) return;
        const chunk = remainingIds.splice(0, free);
        seated += assignStudentsToRoom(slot, idx, currentExamLabel, slots, chunk, r.name, regDeps).placed;
      });
      closeModal();
      showToast(`Bulk upload processed — ${seated} student(s) seated from seating_upload.csv${remainingIds.length ? `, ${remainingIds.length} could not be seated (no capacity remaining)` : ''}`);
    };
    openModal(
      'Bulk Upload Seating',
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-file-upload" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <p className="text-muted" style={{ marginBottom: 12 }}>
          Upload a CSV mapping Student ID to Room (e.g. <code>S001,Lab 101</code>) to seat every currently unassigned student for this session in one go. Rooms without enough remaining capacity will skip the extra rows.
        </p>
        <input type="file" className="form-control" accept=".csv" />
      </>,
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={processUpload}>
          <i className="fas fa-file-upload" /> Upload &amp; Allocate
        </button>
      </>,
    );
  };

  const fillSelectedRoom = () => {
    const remainingSeats = Math.max(0, activeRoom.capacity - activeRow.allocated);
    if (activeRow.busyWith) {
      showToast(`${activeRoom.name} is already in use by ${activeRow.busyWith}`);
      return;
    }
    if (!remainingSeats) {
      showToast(`${activeRoom.name} is already full`);
      return;
    }
    if (!alloc.unassigned.length) {
      showToast('No unassigned students left to seat');
      return;
    }
    const ids = alloc.unassigned.slice(0, remainingSeats).map((s) => s.id);
    const result = assignStudentsToRoom(slot, idx, currentExamLabel, slots, ids, activeRoom.name, regDeps);
    showToast(`${result.placed} student(s) auto-filled into ${activeRoom.name}${result.skipped ? `, ${result.skipped} skipped` : ''}`);
  };

  const seatRemainingStudents = () => {
    if (!alloc.unassigned.length) {
      showToast('No unassigned students left to seat');
      return;
    }
    const result = autoAllocateRemaining(slot, currentExamLabel, idx, slots, regDeps);
    showToast(`${result.placed} remaining student(s) seated automatically${result.skipped ? `, ${result.skipped} could not be seated` : ''}`);
  };

  const overflowAlert =
    alloc.unassigned.length > 0 ? (
      <div className="alert alert-warning">
        <i className="fas fa-exclamation-triangle" /> {alloc.unassigned.length} student(s) are still unassigned. Tap one below to pick them up, then tap an empty seat — or tap an empty seat first to search for a student.
      </div>
    ) : null;

  const seatRows = [];
  for (let pos = 1; pos <= usableSeats; pos++) {
    const r = Math.floor((pos - 1) / SEATMAP_COLS);
    (seatRows[r] = seatRows[r] || []).push(pos);
  }

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Select a room from the infrastructure list below, pick the date/session, set how many seats are in play, then tap seats to map students onto them — just like booking seats on RedBus or BookMyShow.
      </div>

      <div className="filter-bar">
        <select className="form-control" value={idx} onChange={(e) => changeSlot(Number(e.target.value))}>
          {slots.map((s, i) => (
            <option key={i} value={i}>
              {s.date} - {s.session} — {s.subject} ({s.code})
            </option>
          ))}
        </select>
        <span className="chip">
          <i className="fas fa-user-graduate" /> {alloc.roster.length} Appearing
        </span>
        <span className="chip">
          <i className="fas fa-chair" /> {alloc.totalAllocated} / {alloc.totalCapacity} seated
        </span>
        <button className="btn btn-sm" onClick={openSeatingBulkUploadModal}>
          <i className="fas fa-file-upload" /> Bulk Upload
        </button>
        <button className="btn btn-success btn-sm" onClick={seatRemainingStudents} disabled={alloc.unassigned.length === 0}>
          <i className="fas fa-magic" /> Seat Remaining
        </button>
        <button
          className="btn btn-primary btn-sm"
          onClick={() =>
            showActionModal(
              'Auto Allocate Seats',
              `Re-run automatic seat allocation for ${alloc.roster.length} appearing students (${slot.date} - ${slot.session}, ${slot.subject}) across available rooms by capacity. Any manual changes made for this session will be overwritten. Rooms already claimed by another exam running at the same date/time are skipped.`,
              {
                icon: 'fa-magic',
                confirmLabel: 'Allocate',
                confirmIcon: 'fa-magic',
                onConfirm: () => runAutoAllocate(slot, currentExamLabel, idx, slots, regDeps),
              },
            )
          }
        >
          <i className="fas fa-magic" /> Auto Allocate
        </button>
        <button
          className="btn btn-sm"
          style={{ marginLeft: 'auto' }}
          onClick={() =>
            showActionModal('Export Seating Chart', `The room-wise seating chart and student-wise seat numbers for ${slot.date} - ${slot.session} (${slot.subject}) have been exported.`, {
              icon: 'fa-file-pdf',
              confirmLabel: 'Download PDF',
              confirmIcon: 'fa-download',
            })
          }
        >
          <i className="fas fa-file-pdf" /> Export Seating Chart
        </button>
      </div>

      {overflowAlert}

      <div className="seating-auto-panel">
        <div>
          <div className="title"><i className="fas fa-bolt" /> Smart Seating Automation</div>
          <div className="sub">Use automation for the repetitive work, then fine-tune individual seats manually where needed.</div>
        </div>
        <div className="actions">
          <button className="btn btn-sm" onClick={fillSelectedRoom} disabled={activeRow.busyWith || alloc.unassigned.length === 0 || activeRow.available <= 0}>
            <i className="fas fa-chair" /> Fill {activeRoom.name}
          </button>
          <button className="btn btn-success btn-sm" onClick={seatRemainingStudents} disabled={alloc.unassigned.length === 0}>
            <i className="fas fa-magic" /> Auto Seat Remaining
          </button>
        </div>
      </div>

      <div className="section-title" style={{ fontSize: 14 }}>
        <i className="fas fa-building" /> Select a Room
      </div>
      <div className="seatmap-rooms">
        {data.rooms.map((r) => {
          const row = alloc.rows.find((x) => x.room === r.name);
          const isBusy = !!row.busyWith;
          const pct = Math.round((row.allocated / row.capacity) * 100);
          return (
            <div key={r.name} className={`seatmap-room-card${activeRoomName === r.name ? ' active' : ''}${isBusy ? ' busy' : ''}`} onClick={() => !isBusy && changeRoom(r.name)} title={isBusy ? `In use by ${row.busyWith}` : undefined}>
              <div className="name">
                <i className={`fas ${isBusy ? 'fa-lock' : 'fa-door-open'}`} /> {r.name}
              </div>
              <div className="count">{isBusy ? `In use — ${row.busyWith}` : `${row.allocated} / ${row.capacity} seated`}</div>
              <div className="mini-bar">
                <div className="mini-bar-fill" style={{ width: `${isBusy ? 100 : pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-chair" /> {activeRoom.name} Seat Map
          </h3>
          {!activeRow.busyWith && (
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <label className="text-muted" style={{ fontSize: 12, fontWeight: 600 }}>
                No. of Seats
              </label>
              <input
                type="number"
                className="form-control"
                style={{ width: 90 }}
                min={Math.max(1, maxOccupiedPos)}
                max={activeRoom.capacity}
                value={usableSeats}
                onChange={(e) => setSeatCountDraft(Number(e.target.value) || activeRoom.capacity)}
              />
              <span className="text-muted" style={{ fontSize: 12 }}>
                of {activeRoom.capacity} capacity
              </span>
            </div>
          )}
        </div>
        {activeRow.busyWith ? (
          <div className="card-body">
            <div className="text-center empty-state">
              <i className="fas fa-lock" />
              <p>
                {activeRoom.name} is already claimed by <strong>{activeRow.busyWith}</strong>, running at the same date and time. Pick a different room above.
              </p>
            </div>
          </div>
        ) : (
        <div className="card-body">
          <div className="seatmap-legend">
            <span className="seatmap-legend-item">
              <span className="seatmap-legend-swatch available" /> Available
            </span>
            <span className="seatmap-legend-item">
              <span className="seatmap-legend-swatch occupied" /> Occupied
            </span>
            <span className="seatmap-legend-item">
              <span className="seatmap-legend-swatch armed" /> Ready to place
            </span>
          </div>

          {armedStudent && (
            <div className="seatmap-armed-bar">
              <i className="fas fa-hand-pointer" style={{ color: 'var(--success)' }} />
              <span className="label">
                Tap an empty seat to place {armedStudent.name} ({armedStudent.id})
              </span>
              <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={() => setArmedStudentId(null)}>
                Cancel
              </button>
            </div>
          )}

          <div className="seatmap-front">Invigilator's Desk</div>

          <div className="seatmap-grid">
            {seatRows.map((positions, rowIdx) => (
              <div className="seatmap-row" key={rowIdx}>
                <div className="seatmap-row-label">{String.fromCharCode(65 + rowIdx)}</div>
                <div className="seatmap-seats">
                  {positions.map((pos) => {
                    const occupant = activeRow.occupants.find((o) => o.roomSeatNo === pos);
                    const isOccupied = !!occupant;
                    return (
                      <button
                        key={pos}
                        type="button"
                        className={`seatmap-seat${isOccupied ? ' occupied' : ''}${!isOccupied && armedStudent ? ' armable' : ''}`}
                        title={isOccupied ? `${occupant.name} (${occupant.id})` : `Seat ${seatLabel(pos)} — empty`}
                        onClick={() => (isOccupied ? handleSeatOccupiedClick(occupant) : handleSeatEmptyClick(pos))}
                      >
                        {isOccupied ? initials(occupant.name) : seatLabel(pos)}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="section-title" style={{ fontSize: 13, marginTop: 24, marginBottom: 12 }}>
            <i className="fas fa-user-graduate" /> Unassigned for this Session ({alloc.unassigned.length})
          </div>
          {alloc.unassigned.length === 0 ? (
            <p className="text-muted" style={{ fontSize: 12 }}>
              Everyone is seated.
            </p>
          ) : (
            <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
              {alloc.unassigned.map((s) => (
                <span key={s.id} className={`seatmap-passenger-chip${armedStudentId === s.id ? ' armed' : ''}`} onClick={() => setArmedStudentId((prev) => (prev === s.id ? null : s.id))}>
                  <i className={`fas ${armedStudentId === s.id ? 'fa-check-circle' : 'fa-user'}`} /> {s.name} ({s.id})
                </span>
              ))}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
