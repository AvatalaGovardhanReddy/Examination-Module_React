import { CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { getStudentSeatAssignments } from '../../data/resultHelpers.js';
import { useSeatingStore } from '../../store/useSeatingStore.js';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

export default function MySeating() {
  // Subscribed to directly (even though not read here) so this page
  // re-renders when Exam Branch changes a room assignment on Seating Plan —
  // getStudentSeatAssignments reads useSeatingStore.getState() internally,
  // which Zustand wouldn't otherwise know to react to.
  useSeatingStore((s) => s.assignments);
  const assignments = getStudentSeatAssignments('Sem IV Regular Apr 2026', CURRENT_STUDENT_ID);
  const { query, setQuery, filtered: displayAssignments } = useTableSearch(assignments, (a) => `${a.name} ${a.code} ${a.room}`);

  return (
    <div className="page-content">
      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={{ background: 'linear-gradient(135deg,#1e40af,#1d4ed8)', color: '#fff', padding: '24px 28px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>AS</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>Aarav Sharma</div>
              <div style={{ fontSize: 13, opacity: 0.85 }}>S001 · B.E. Computer Engineering · Sem IV Regular Apr 2026</div>
            </div>
          </div>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <i className="fas fa-info-circle" /> Your room and seat number for each exam. Arrive at least 30 minutes early and carry your hall ticket and a valid photo ID.
          </div>
          <SearchInput value={query} onChange={setQuery} style={{ marginBottom: 12 }} />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Session</th>
                  <th>Subject</th>
                  <th>Code</th>
                  <th>Time</th>
                  <th>Room</th>
                  <th>Seat No.</th>
                </tr>
              </thead>
              <tbody>
                {displayAssignments.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>
                      No seating has been allocated yet.
                    </td>
                  </tr>
                )}
                {displayAssignments.map((a) => (
                  <tr key={a.code}>
                    <td>{a.date}</td>
                    <td>{a.session}</td>
                    <td>{a.name}</td>
                    <td>{a.code}</td>
                    <td>{a.time}</td>
                    <td>
                      <strong>{a.room}</strong>
                    </td>
                    <td>
                      <strong>{a.seatNo}</strong>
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
