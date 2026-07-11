import { useState } from 'react';
import { data } from '../../data/seed.js';
import { useMalpracticeStore } from '../../store/useMalpracticeStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getAttendanceSeatNumbers } from '../../lib/attendance.js';

const CASE_TYPES = ['Malpractice', 'Court Case', 'Withheld Result', 'Blank Booklet', 'Mismatch', 'Other'];
const seatNumbers = getAttendanceSeatNumbers();

function RecordCaseForm() {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const addCase = useMalpracticeStore((s) => s.addCase);
  const [student, setStudent] = useState(`${data.students[0].name} (${data.students[0].id})`);
  const [subject, setSubject] = useState(data.subjects[0].name);
  const [type, setType] = useState('Malpractice');
  const [remarks, setRemarks] = useState('');

  const handleSubmit = () => {
    addCase({ student, subject, type, remarks: remarks.trim() });
    closeModal();
    showToast('Case recorded for ' + student);
  };

  return (
    <>
      <div className="form-group">
        <label>Student</label>
        <select className="form-control" value={student} onChange={(e) => setStudent(e.target.value)}>
          {data.students.map((s) => (
            <option key={s.id}>
              {s.name} ({s.id})
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Subject</label>
        <select className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)}>
          {data.subjects.map((s) => (
            <option key={s.code}>{s.name}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Case Type</label>
        <select className="form-control" value={type} onChange={(e) => setType(e.target.value)}>
          {CASE_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Remarks</label>
        <textarea className="form-control" rows={3} placeholder="Describe what happened" value={remarks} onChange={(e) => setRemarks(e.target.value)} />
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit}>
          Submit
        </button>
      </div>
    </>
  );
}

export default function Malpractice() {
  const { openModal, closeModal } = useModal();
  const cases = useMalpracticeStore((s) => s.cases);
  const resolveCase = useMalpracticeStore((s) => s.resolveCase);
  const { query, setQuery, filtered: displayCases } = useTableSearch(
    cases.map((c, i) => ({ ...c, _index: i })),
    (c) => `${c.date} ${c.student} ${c.subject} ${c.type} ${c.remarks} ${c.status}`,
  );

  const openRecordCaseModal = () => {
    openModal('Record Special Case', <RecordCaseForm />, <></>);
  };

  const viewCase = (index) => {
    const c = cases[index];
    if (!c) return;
    const isUnderReview = c.status === 'Under Review';
    const idMatch = /\(([^)]+)\)/.exec(c.student);
    const seatNo = idMatch ? seatNumbers[idMatch[1]] || '—' : '—';
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-exclamation-triangle" style={{ fontSize: 40, color: 'var(--danger)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Date</td>
              <td>{c.date}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Student</td>
              <td>{c.student}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Seat No.</td>
              <td>{seatNo}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Subject</td>
              <td>{c.subject}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Case Type</td>
              <td>
                <span className={`badge ${c.typeClass}`}>{c.type}</span>
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Remarks</td>
              <td>{c.remarks}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td>
              <td>
                <span className={`badge ${c.statusClass}`}>{c.status}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Close
        </button>
        {isUnderReview && (
          <button
            className="btn btn-primary"
            onClick={() => {
              resolveCase(index);
              closeModal();
            }}
          >
            <i className="fas fa-check" /> Mark Resolved
          </button>
        )}
      </>
    );
    openModal(`${c.type} Case — ${c.student}`, body, footer);
  };

  return (
    <div className="page-content">
      <div className="alert alert-warning">
        <i className="fas fa-exclamation-triangle" /> Record special cases: malpractice, court case, withheld, blank booklet, mismatch, etc.
      </div>
      <div className="filter-bar">
        <select className="form-control">
          <option>Sem IV Regular Apr 2026</option>
        </select>
        <button className="btn btn-primary btn-sm" onClick={openRecordCaseModal}>
          <i className="fas fa-plus" /> Record New Case
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-exclamation-circle" /> Special Cases Recorded
          </h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <SearchInput value={query} onChange={setQuery} />
            <span className="text-muted">{cases.length} case(s)</span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Student</th>
                  <th>Seat No.</th>
                  <th>Subject</th>
                  <th>Case Type</th>
                  <th>Remarks</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayCases.map((c) => {
                  const idMatch = /\(([^)]+)\)/.exec(c.student);
                  const seatNo = idMatch ? seatNumbers[idMatch[1]] || '—' : '—';
                  return (
                    <tr key={c._index}>
                      <td>{c.date}</td>
                      <td>{c.student}</td>
                      <td>{seatNo}</td>
                      <td>{c.subject}</td>
                      <td>
                        <span className={`badge ${c.typeClass}`}>{c.type}</span>
                      </td>
                      <td>{c.remarks}</td>
                      <td>
                        <span className={`badge ${c.statusClass}`}>{c.status}</span>
                      </td>
                      <td>
                        <button className="btn btn-sm" onClick={() => viewCase(c._index)}>
                          View
                        </button>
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
