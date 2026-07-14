import { useLayoutEffect, useMemo, useState } from 'react';
import { data } from '../../data/seed.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useAttendanceStore } from '../../store/useAttendanceStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getAttendanceRoster, getAttendanceSeatNumbers, attendanceKey } from '../../lib/attendance.js';

const STATUS_OPTIONS = ['Present', 'Absent', 'Malpractice', 'Withheld'];
const seatNumbers = getAttendanceSeatNumbers();

// Remounted (React `key` = date|session|room) whenever the selected
// slot/room changes, so its in-progress draft edits reset exactly like the
// old app's uncontrolled DOM inputs being torn down and rendered fresh on
// navigation — nothing is saved until Submit Attendance is clicked.
function AttendanceCard({ sessionKey, slots, idx, slot, room, roster, session, onChangeSlot, onChangeRoom }) {
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const submitAttendanceAction = useAttendanceStore((s) => s.submitAttendance);
  const verifyAttendanceAction = useAttendanceStore((s) => s.verifyAttendance);
  const [draft, setDraft] = useState(session.entries);
  const { query, setQuery, filtered: displayRoster } = useTableSearch(roster, (s) => `${s.id} ${seatNumbers[s.id] || ''} ${s.name}`);

  const isLocked = session.verified || session.submitted;
  const presentCount = Object.values(draft).filter((e) => e.status === 'Present').length;

  const updateEntry = (id, field, value) => setDraft((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));

  const handleSubmit = () => {
    submitAttendanceAction(sessionKey, draft);
    showActionModal('Attendance Submitted', `Room ${room} attendance for ${slot.subject} (${slot.date} - ${slot.session}) has been recorded — ${presentCount} of ${roster.length} present. Waiting for Exam Branch verification.`, {
      icon: 'fa-check-circle',
      iconColor: 'var(--success)',
      showCancel: false,
      confirmLabel: 'OK',
      confirmIcon: 'fa-check',
    });
  };

  const handleVerify = () => {
    if (!session.submitted) {
      showToast('Submit attendance for this room before it can be verified and locked');
      return;
    }
    verifyAttendanceAction(sessionKey);
    showActionModal('Attendance Verified & Locked', `Room ${room} attendance for ${slot.subject} has been verified by the Exam Branch and is now locked. Ready for D-Form generation.`, {
      icon: 'fa-lock',
      iconColor: 'var(--success)',
      showCancel: false,
      confirmLabel: 'OK',
      confirmIcon: 'fa-check',
    });
  };

  const statusBadge = session.verified ? (
    <span className="badge badge-success">
      <i className="fas fa-lock" /> Verified &amp; Locked
    </span>
  ) : session.submitted ? (
    <span className="badge badge-warning">
      <i className="fas fa-clock" /> Pending verification
    </span>
  ) : (
    <span className="badge badge-neutral">Not submitted</span>
  );

  return (
    <>
      <div className="filter-bar">
        <select className="form-control" value={idx} onChange={(e) => onChangeSlot(Number(e.target.value))}>
          {slots.map((s, i) => (
            <option key={i} value={i}>
              {s.date} - {s.session}
            </option>
          ))}
        </select>
        <select className="form-control" value={room} onChange={(e) => onChangeRoom(e.target.value)}>
          {data.rooms.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name} - {slot.subject}
            </option>
          ))}
        </select>
        <span className="chip">
          <i className="fas fa-user-check" style={{ color: 'var(--success)' }} /> {presentCount} Present
        </span>
        {statusBadge}
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={handleSubmit} disabled={session.submitted} title={session.submitted ? 'Already submitted for this room' : undefined}>
          <i className="fas fa-check" /> Submit Attendance
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-clipboard-list" /> Room {room} - Student Attendance
          </h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            <button
              className="btn btn-sm btn-success"
              onClick={handleVerify}
              disabled={!session.submitted || session.verified}
              title={session.verified ? 'Already verified' : !session.submitted ? 'Submit attendance first' : undefined}
            >
              <i className="fas fa-lock" /> Verify &amp; Lock
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th>
                  <th>Seat No.</th>
                  <th>Name</th>
                  <th>Subject</th>
                  <th>Attendance</th>
                  <th>Answer Sheet #</th>
                  <th>Suppl. Booklet #</th>
                </tr>
              </thead>
              <tbody>
                {displayRoster.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>
                      No students assigned to this room for this session.
                    </td>
                  </tr>
                )}
                {displayRoster.map((s) => {
                  const entry = draft[s.id] || { status: 'Present', sheet: '', suppl: '' };
                  return (
                    <tr key={s.id}>
                      <td>{s.id}</td>
                      <td>{seatNumbers[s.id] || '—'}</td>
                      <td>{s.name}</td>
                      <td>{slot.subject}</td>
                      <td>
                        <select className="form-control" style={{ width: 'auto', minWidth: 120, padding: '4px 8px' }} value={entry.status} onChange={(e) => updateEntry(s.id, 'status', e.target.value)} disabled={isLocked}>
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt}>{opt}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input className="form-control" style={{ width: 120, padding: '4px 8px' }} placeholder="Booklet #" value={entry.sheet} onChange={(e) => updateEntry(s.id, 'sheet', e.target.value)} disabled={isLocked} />
                      </td>
                      <td>
                        <input
                          className="form-control"
                          style={{ width: 120, padding: '4px 8px' }}
                          placeholder="Suppl. Booklet # (if any)"
                          value={entry.suppl}
                          onChange={(e) => updateEntry(s.id, 'suppl', e.target.value)}
                          disabled={isLocked}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

export default function Attendance() {
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];
  const selectedSlotIndex = useAttendanceStore((s) => s.selectedSlotIndex);
  const selectedRoom = useAttendanceStore((s) => s.selectedRoom);
  const changeSlot = useAttendanceStore((s) => s.changeSlot);
  const changeRoom = useAttendanceStore((s) => s.changeRoom);
  const getSession = useAttendanceStore((s) => s.getSession);
  const ensureSession = useAttendanceStore((s) => s.ensureSession);
  // Subscribed directly (even though unused below) so Zustand re-renders
  // this component once ensureSession's layout-effect set() call seeds a
  // new session — its other subscriptions above are all stable action refs
  // or primitives that don't change when `sessions` does.
  useAttendanceStore((s) => s.sessions);

  const idx = Math.min(selectedSlotIndex, Math.max(slots.length - 1, 0));
  const slot = slots[idx];
  const room = selectedRoom && data.rooms.some((r) => r.name === selectedRoom) ? selectedRoom : data.rooms[0].name;
  const roster = useMemo(() => getAttendanceRoster(room), [room]);
  const key = slot ? attendanceKey(slot.date, slot.session, room) : null;

  useLayoutEffect(() => {
    if (key) ensureSession(key, roster);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const session = slot ? getSession(key, roster) : null;

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Invigilator: Mark student attendance and enter answer sheet details.
      </div>
      {slot && session && (
        <AttendanceCard key={key} sessionKey={key} slots={slots} idx={idx} slot={slot} room={room} roster={roster} session={session} onChangeSlot={changeSlot} onChangeRoom={changeRoom} />
      )}
    </div>
  );
}
