import { useState } from 'react';
import { useScrutinyStore } from '../../store/useScrutinyStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { hallTicketNoForSeat } from '../../lib/seatNumbers.js';

export const COMPLAINT_TYPES = ['Totaling Mismatch', 'Missing Marks', 'Wrong Student Mapping', 'Other'];

// Lets the Scrutinizer flag one specific student's marks — seat number,
// student name, hall ticket number and subject are all captured on the
// complaint (not just a bare sheet number) so it's always traceable back to
// exactly who it's about, then handed to useScrutinyStore.raiseComplaint.
// Shared by the Scrutiny dashboard list and the full-page bundle review.
export function RaiseComplaintForm({ bundle, entry }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const raiseComplaint = useScrutinyStore((s) => s.raiseComplaint);
  const hallTicketNo = hallTicketNoForSeat(entry.seatNo);
  const [type, setType] = useState(COMPLAINT_TYPES[0]);
  const [detail, setDetail] = useState('');

  const handleSubmit = () => {
    if (!detail.trim()) {
      showToast('Enter complaint details before submitting');
      return;
    }
    raiseComplaint(bundle.id, {
      sheet: entry.sheet,
      seatNo: entry.seatNo,
      student: entry.student,
      hallTicketNo,
      subject: bundle.subject,
      type,
      detail: detail.trim(),
    });
    closeModal();
    showToast(`Complaint raised for ${entry.student || entry.seatNo} — Bundle ${bundle.id} returned to Pending Review`);
  };

  return (
    <>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
        <tbody>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Bundle</td>
            <td>{bundle.id}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Subject</td>
            <td>{bundle.subject}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Student</td>
            <td>{entry.student || '—'}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Seat No.</td>
            <td style={{ fontFamily: 'monospace' }}>{entry.seatNo}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Hall Ticket No.</td>
            <td style={{ fontFamily: 'monospace' }}>{hallTicketNo}</td>
          </tr>
        </tbody>
      </table>
      <div className="form-group">
        <label>Complaint Type</label>
        <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
          {COMPLAINT_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Detail</label>
        <textarea className="form-control" rows={3} placeholder="Describe the issue found with this student's marks" value={detail} onChange={(e) => setDetail(e.target.value)} />
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-warning" onClick={handleSubmit}>
          <i className="fas fa-flag" /> Raise Complaint
        </button>
      </div>
    </>
  );
}

// The per-seat marks the evaluator entered for this bundle (if it went
// through the current Marks Entry flow) — lets the scrutinizer see exactly
// what they're approving instead of just an aggregate error count.
// `onRaiseComplaint(bundle, entry)`, when passed, adds a per-row action so a
// specific seat/student can be flagged directly from this table.
export function marksEntriesTable(entries, bundle, onRaiseComplaint) {
  if (!entries || entries.length === 0) return null;
  return (
    <div className="table-wrap" style={{ marginTop: 16 }}>
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Seat No.</th>
            <th>Hall Ticket No.</th>
            <th>Answer Sheet #</th>
            <th>Internal</th>
            <th>External</th>
            <th>Total</th>
            {onRaiseComplaint && <th></th>}
          </tr>
        </thead>
        <tbody>
          {entries.map((e, i) => (
            <tr key={e.sheet || i}>
              <td>{e.student || '—'}</td>
              <td style={{ fontFamily: 'monospace' }}>{e.seatNo}</td>
              <td style={{ fontFamily: 'monospace' }}>{hallTicketNoForSeat(e.seatNo)}</td>
              <td>{e.sheet || '—'}</td>
              <td>{e.internal}</td>
              <td>{e.external}</td>
              <td style={{ fontWeight: 600 }}>{e.internal + e.external}</td>
              {onRaiseComplaint && (
                <td>
                  <button className="btn btn-sm btn-warning" onClick={() => onRaiseComplaint(bundle, e)}>
                    <i className="fas fa-flag" /> Complaint
                  </button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Issues table used on the full-page bundle review. raiseComplaint always
// stores seatNo/student/hallTicketNo directly on the issue, but the older
// seeded issues only ever carried a bare sheet number (e.g. `84`, not
// `AS-084`) — `entries` is the same roster/marks list already shown below
// (real or computed), so those older issues can be resolved back to a real
// seat/student by matching on sheet number instead of showing blank dashes.
export function issuesTable(issues, entries) {
  const resolve = (i) => {
    if (i.seatNo) return i;
    const sheetLabel = 'AS-' + String(i.sheet).padStart(3, '0');
    const match = (entries || []).find((e) => e.sheet === sheetLabel);
    return match ? { ...i, seatNo: match.seatNo, student: match.student } : i;
  };
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Seat No.</th>
            <th>Student</th>
            <th>Hall Ticket No.</th>
            <th>Sheet #</th>
            <th>Issue Type</th>
            <th>Detail</th>
          </tr>
        </thead>
        <tbody>
          {issues.map((raw, idx) => {
            const i = resolve(raw);
            return (
              <tr key={idx}>
                <td style={{ fontFamily: 'monospace' }}>{i.seatNo || '—'}</td>
                <td>{i.student || '—'}</td>
                <td style={{ fontFamily: 'monospace' }}>{i.hallTicketNo || (i.seatNo ? hallTicketNoForSeat(i.seatNo) : '—')}</td>
                <td>Sheet #{i.sheet}</td>
                <td>
                  <span className="badge badge-danger">{i.type}</span>
                </td>
                <td>{i.detail}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
