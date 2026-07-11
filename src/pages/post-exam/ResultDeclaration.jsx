import { useAuthStore } from '../../store/useAuthStore.js';
import { useResultStore, RESULT_EXAM_SESSIONS } from '../../store/useResultStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { getExamResultSummary } from '../../data/resultHelpers.js';

export default function ResultDeclaration() {
  const { openModal, closeModal } = useModal();
  const currentMode = useAuthStore((s) => s.currentMode);
  const selectedResultExam = useResultStore((s) => s.selectedResultExam);
  const changeResultExam = useResultStore((s) => s.changeResultExam);
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const publishResult = useResultStore((s) => s.publishResult);

  const session = RESULT_EXAM_SESSIONS.find((e) => e.id === selectedResultExam) || RESULT_EXAM_SESSIONS[0];
  const isAffiliated = currentMode === 'affiliated';
  const modeAlert = !session.live ? `${selectedResultExam} — already declared and published to the student portal.` : isAffiliated ? 'Imported university result is locked and ready for publication.' : 'Result frozen and ready for declaration.';
  const publishHint = !session.live
    ? 'This result has already been published to the student portal and notifications were already sent.'
    : isAffiliated
      ? 'Result has been locked. Click "Publish Result" to make the university result available to students via the student portal.'
      : 'Result has been frozen. Click "Publish Result" to make it available to students via the student portal. Notifications will be sent after declaration.';
  const summary = getExamResultSummary(selectedResultExam);

  const isPublished = !session.live || resultDeclaredSemIV;
  const stepDone = isPublished ? 4 : 2;
  const steps = ['Result Frozen', 'Approve Declaration', 'Publish Result', 'Student Views Result'];

  const confirmPublishResult = () => {
    publishResult();
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-check-circle" style={{ fontSize: 40, color: '#059669' }} />
          <h3 style={{ marginTop: 12 }}>Results are now live on the student portal.</h3>
          <p className="text-muted" style={{ marginTop: 4 }}>
            Notifications sent to all students.
          </p>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Exam</td>
              <td>{selectedResultExam}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Students Notified</td>
              <td>{summary.totalStudents}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Pass</td>
              <td>
                {summary.passCount} ({summary.passPercent}%)
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Fail / Backlog</td>
              <td>
                {summary.failCount} ({(100 - summary.passPercent).toFixed(1)}%)
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Published On</td>
              <td>{new Date().toLocaleString()}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Portal Access</td>
              <td>
                <span className="badge badge-success">Live</span>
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
        <button className="btn btn-primary" onClick={closeModal}>
          <i className="fas fa-arrow-right" /> Generate Marks Memo
        </button>
      </>
    );
    openModal('Result Published Successfully', body, footer);
  };

  return (
    <div className="page-content">
      <div className="alert alert-success">
        <i className="fas fa-check-circle" /> {modeAlert}
      </div>
      <div className="phase-bar">
        {steps.map((label, i) => (
          <div key={label} className={`phase ${i < stepDone ? 'done' : i === stepDone ? 'active' : ''}`}>
            <i className={`fas ${i < stepDone ? 'fa-check-circle' : i === stepDone ? 'fa-spinner' : 'fa-hourglass-half'}`} /> {label}
          </div>
        ))}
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
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-bullhorn" /> Result Declaration
          </h3>
          <div className="flex gap-2">
            {session.live ? (
              <button className="btn btn-success btn-lg" onClick={confirmPublishResult}>
                <i className="fas fa-globe" /> Publish Result
              </button>
            ) : (
              <span className="badge badge-success" style={{ fontSize: 13, padding: '6px 12px' }}>
                <i className="fas fa-check-circle" /> Already Published
              </span>
            )}
          </div>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <i className="fas fa-info-circle" /> {publishHint}
          </div>
          <div className="stats-grid" style={{ marginBottom: 0 }}>
            <div className="stat-card">
              <div className="label">Published</div>
              <div className="value" style={{ color: isPublished ? 'var(--success)' : 'var(--warning)' }}>
                {isPublished ? 'Yes' : 'Not Yet'}
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Students Notified</div>
              <div className="value">{isPublished ? summary.totalStudents : 0}</div>
            </div>
            <div className="stat-card">
              <div className="label">Portal Access</div>
              <div className="value">{isPublished ? 'Live' : 'Not Yet'}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
