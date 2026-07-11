import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getExamResultSummary } from '../../data/resultHelpers.js';

export default function DForm() {
  const { showActionModal } = useModal();
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];
  const summary = getExamResultSummary('Sem IV Regular Apr 2026');

  // No absentees/malpractice modeled among the real registered students —
  // every subject's Present/Answer Sheets equal its real registered count.
  const subjectRows = summary.subjectStats.map((s) => {
    const slot = slots.find((t) => t.code === s.code);
    const dateShort = slot ? slot.date.replace(/ \d{4}$/, '') : '—';
    return { ...s, dateShort };
  });

  const { query, setQuery, filtered: displayRows } = useTableSearch(subjectRows, (s) => `${s.name} ${s.dateShort}`);

  const generateDForm = () => {
    showActionModal('D-Form Generated', 'D-Form has been generated. You can download it below.', {
      icon: 'fa-file-alt',
      confirmLabel: 'Download D-Form',
      confirmIcon: 'fa-download',
    });
  };
  const lockAttendance = () => {
    showActionModal('Lock Attendance', 'Lock attendance records for all 6 subjects? Once locked, attendance cannot be edited without proper authorization.', {
      icon: 'fa-lock',
      confirmLabel: 'Lock',
      confirmIcon: 'fa-lock',
    });
  };
  const downloadReport = () => {
    showActionModal('Download Report', 'The D-Form / attendance summary report has been downloaded.', {
      icon: 'fa-download',
      confirmLabel: 'Download',
      confirmIcon: 'fa-download',
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Generate D-Form / Attendance Summary Report after attendance verification.
      </div>
      <div className="filter-bar">
        <select className="form-control">
          <option>Sem IV Regular Apr 2026</option>
        </select>
        <select className="form-control">
          <option>10 Apr 2026 - DS &amp; Algorithms</option>
        </select>
        <button className="btn btn-primary btn-sm" onClick={generateDForm}>
          <i className="fas fa-file-alt" /> Generate D-Form
        </button>
        <button className="btn btn-sm" onClick={lockAttendance}>
          <i className="fas fa-lock" /> Lock Attendance
        </button>
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={downloadReport}>
          <i className="fas fa-download" /> Download Report
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-file-invoice" /> D-Form / Attendance Summary
          </h3>
          <SearchInput value={query} onChange={setQuery} />
        </div>
        <div className="card-body">
          <div className="stats-grid">
            <div className="stat-card">
              <div className="label">Registered</div>
              <div className="value" style={{ color: 'var(--primary)' }}>
                {summary.totalStudents}
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Present</div>
              <div className="value" style={{ color: 'var(--success)' }}>
                {summary.totalStudents}
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Absent</div>
              <div className="value" style={{ color: 'var(--danger)' }}>
                0
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Malpractice</div>
              <div className="value" style={{ color: 'var(--warning)' }}>
                0
              </div>
            </div>
          </div>
          <div className="table-wrap mt-2">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Date</th>
                  <th>Registered</th>
                  <th>Present</th>
                  <th>Absent</th>
                  <th>Malpractice</th>
                  <th>Answer Sheets</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((s) => (
                  <tr key={s.code}>
                    <td>{s.name}</td>
                    <td>{s.dateShort}</td>
                    <td>{s.total}</td>
                    <td>{s.total}</td>
                    <td>0</td>
                    <td>0</td>
                    <td>{s.total}</td>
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
