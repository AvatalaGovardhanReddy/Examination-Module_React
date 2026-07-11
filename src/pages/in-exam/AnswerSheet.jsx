import { useState } from 'react';
import { data } from '../../data/seed.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useAttendanceStore } from '../../store/useAttendanceStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getAttendanceSeatNumbers, getAnswerSheetMapping } from '../../lib/attendance.js';

const seatNumbers = getAttendanceSeatNumbers();

export default function AnswerSheet() {
  const { showActionModal } = useModal();
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];
  const sessions = useAttendanceStore((s) => s.sessions);

  const [selectedSlotIndex, setSelectedSlotIndex] = useState(0);
  const [selectedRoom, setSelectedRoom] = useState('All Rooms');
  const [verifiedFilter, setVerifiedFilter] = useState('');

  const idx = Math.min(selectedSlotIndex, Math.max(slots.length - 1, 0));
  const slot = slots[idx];
  const mapping = slot ? getAnswerSheetMapping(slot, selectedRoom, sessions) : [];
  const displayMapping = verifiedFilter ? mapping.filter((m) => (verifiedFilter === 'Yes') === m.verified) : mapping;

  const { query, setQuery, filtered: displayRows } = useTableSearch(displayMapping, (m) => `${m.student.id} ${m.student.name} ${m.room} ${m.entry.sheet}`);

  const changeSlot = (value) => {
    setSelectedSlotIndex(Number(value));
    setVerifiedFilter('');
  };
  const changeRoom = (value) => {
    setSelectedRoom(value);
    setVerifiedFilter('');
  };

  const exportReport = () => {
    showActionModal('Export Answer Sheet Report', `The answer sheet / booklet number mapping report (${mapping.length} record(s)) has been exported.`, {
      icon: 'fa-file-export',
      confirmLabel: 'Download',
      confirmIcon: 'fa-download',
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Track answer sheet / booklet numbers issued to each student — pulled from what invigilators submitted on Attendance.
      </div>
      <div className="filter-bar">
        <select className="form-control" value={idx} onChange={(e) => changeSlot(e.target.value)}>
          {slots.map((s, i) => (
            <option key={i} value={i}>
              {s.date} - {s.session}
            </option>
          ))}
        </select>
        <select className="form-control" value={selectedRoom} onChange={(e) => changeRoom(e.target.value)}>
          {['All Rooms', ...data.rooms.map((r) => r.name)].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select className="form-control" value={verifiedFilter} onChange={(e) => setVerifiedFilter(e.target.value)}>
          <option value="">All Verified</option>
          <option value="Yes">Verified</option>
          <option value="Pending">Pending</option>
        </select>
        <span className="chip">
          <i className="fas fa-file-alt" /> {mapping.length} sheet(s) mapped
        </span>
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={exportReport}>
          <i className="fas fa-file-export" /> Export Answer Sheet Report
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-file-alt" /> Answer Sheet Number Mapping
          </h3>
          <SearchInput value={query} onChange={setQuery} />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Seat No.</th>
                  <th>Subject</th>
                  <th>Room</th>
                  <th>Answer Sheet #</th>
                  <th>Suppl. Booklet #</th>
                  <th>Verified</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>
                      {mapping.length ? 'No records match this Verified filter.' : 'No attendance has been submitted for this date/session/room yet — go to Attendance to record it first.'}
                    </td>
                  </tr>
                )}
                {displayRows.map((m) => (
                  <tr key={`${m.room}-${m.student.id}`}>
                    <td>
                      {m.student.id} - {m.student.name}
                    </td>
                    <td>{seatNumbers[m.student.id] || '—'}</td>
                    <td>{slot.subject}</td>
                    <td>{m.room}</td>
                    <td>{m.entry.sheet ? m.entry.sheet : <span className="text-muted">Not recorded</span>}</td>
                    <td>{m.entry.suppl ? m.entry.suppl : <span className="text-muted">—</span>}</td>
                    <td>
                      <span className={`badge ${m.verified ? 'badge-success' : 'badge-warning'}`}>{m.verified ? 'Yes' : 'Pending'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
