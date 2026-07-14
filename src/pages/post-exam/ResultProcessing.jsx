import { useNavigate } from 'react-router-dom';
import { useResultStore, RESULT_EXAM_SESSIONS } from '../../store/useResultStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getExamResultSummary } from '../../data/resultHelpers.js';

export default function ResultProcessing() {
  const navigate = useNavigate();
  const { showActionModal } = useModal();
  const selectedResultExam = useResultStore((s) => s.selectedResultExam);
  const changeResultExam = useResultStore((s) => s.changeResultExam);

  const session = RESULT_EXAM_SESSIONS.find((e) => e.id === selectedResultExam) || RESULT_EXAM_SESSIONS[0];
  const summary = getExamResultSummary(selectedResultExam);

  const { query, setQuery, filtered: displayRows } = useTableSearch(summary.subjectStats, (s) => s.name);

  const calculateResults = () => {
    showActionModal('Process Results', `Process results for all ${summary.totalStudents} students? This will calculate pass/fail, SGPA/CGPA based on locked marks and grading rules.`, {
      icon: 'fa-calculator',
      confirmLabel: 'Process Results',
      confirmIcon: 'fa-calculator',
      onConfirm: () => navigate('/result-freeze'),
    });
  };

  const actionBlock = !session.live ? (
    <span className="badge badge-success" style={{ fontSize: 13, padding: '6px 12px' }}>
      <i className="fas fa-check-circle" /> Already Processed &amp; Declared
    </span>
  ) : (
    <button className="btn btn-primary" onClick={calculateResults}>
      <i className="fas fa-cogs" /> Calculate Results
    </button>
  );

  const modeAlert = !session.live ? (
    <>
      <strong>Already Declared:</strong> {selectedResultExam} has already been processed, frozen and declared — shown here for historical reference.
    </>
  ) : (
    <>Calculating results in ERP based on locked marks.</>
  );

  return (
    <div className="page-content">
      <div className="alert alert-success">
        <i className="fas fa-university" /> {modeAlert}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedResultExam} onChange={(e) => changeResultExam(e.target.value)}>
          {RESULT_EXAM_SESSIONS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.id}
              {e.live ? '' : ' (Declared)'}
            </option>
          ))}
        </select>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Students</div>
          <div className="value">{summary.totalStudents}</div>
          <div className="sub">{session.live ? 'Draft calculated' : 'Finalized'}</div>
        </div>
        <div className="stat-card">
          <div className="label">Pass</div>
          <div className="value" style={{ color: 'var(--success)' }}>
            {summary.passCount}
          </div>
          <div className="sub">
            {summary.passPercent}%{session.live ? ' (draft)' : ''}
          </div>
        </div>
        <div className="stat-card">
          <div className="label">Fail / Backlog</div>
          <div className="value" style={{ color: 'var(--danger)' }}>
            {summary.failCount}
          </div>
          <div className="sub">
            {(100 - summary.passPercent).toFixed(1)}%{session.live ? ' (draft)' : ''}
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-calculator" /> Result Calculation
          </h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            {actionBlock}
          </div>
        </div>
        <div className="card-body">
          <div className="alert alert-info" style={{ marginBottom: 16 }}>
            <i className="fas fa-info-circle" /> {session.live ? 'Draft preview based on currently locked marks. Click above to finalize and proceed to Result Review & Freeze.' : 'Final result — already frozen and declared.'}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Total</th>
                  <th>Pass</th>
                  <th>Fail</th>
                  <th>Pass %</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((s) => (
                  <tr key={s.code}>
                    <td>{s.name}</td>
                    <td>{s.total}</td>
                    <td>{s.pass}</td>
                    <td>{s.fail}</td>
                    <td>{s.passPercent}%</td>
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
