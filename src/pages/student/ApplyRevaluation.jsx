import { useResultStore } from '../../store/useResultStore.js';
import { useStudentPortalStore, SCAN_FEE, RECHECK_FEE } from '../../store/useStudentPortalStore.js';
import { studentSemData, LIVE_STUDENT_SEM_LABEL } from '../../data/studentHistory.js';
import { getLiveSemIVResult } from '../../data/resultHelpers.js';
import { REVAL_STAGE_INFO } from '../../lib/revaluationStages.js';
import { openDataUrlInNewTab } from '../../lib/openDataUrl.js';
import { CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

export default function ApplyRevaluation() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const selectedStudentSem = useStudentPortalStore((s) => s.selectedStudentSem);
  const changeStudentSem = useStudentPortalStore((s) => s.changeStudentSem);
  const revalApplications = useStudentPortalStore((s) => s.revalApplications);
  const applyRevaluation = useStudentPortalStore((s) => s.applyRevaluation);
  const requestRecheck = useStudentPortalStore((s) => s.requestRecheck);

  // Same shared selectedStudentSem field My Result uses — switching it here
  // also carries over there, and vice versa.
  const semesterOptions = (
    <>
      <option value={LIVE_STUDENT_SEM_LABEL}>Sem IV (2nd Year) — {resultDeclaredSemIV ? 'Declared' : 'In Progress'}</option>
      {Object.keys(studentSemData).map((key) => (
        <option key={key} value={key}>
          {studentSemData[key].label}
        </option>
      ))}
    </>
  );

  const isLive = selectedStudentSem === LIVE_STUDENT_SEM_LABEL;
  const resultAvailable = !isLive || resultDeclaredSemIV;
  const sem = resultAvailable ? (isLive ? getLiveSemIVResult(CURRENT_STUDENT_ID) : studentSemData[selectedStudentSem] || studentSemData['Sem III Regular Dec 2024']) : null;

  // Both hooks are called unconditionally (React's Rules of Hooks) even
  // though the subjects table only renders once a result exists.
  const { query, setQuery, filtered: displayApps } = useTableSearch(revalApplications, (a) => `${a.semester} ${a.subject} ${REVAL_STAGE_INFO[a.stage]?.label || ''}`);
  const { query: subjQuery, setQuery: setSubjQuery, filtered: displaySubjects } = useTableSearch(sem ? sem.subjects : [], (s) => s.name);

  const viewScannedCopy = (app) => {
    if (!app.scannedCopy) return;
    openDataUrlInNewTab(app.scannedCopy.dataUrl);
  };

  const requestRecheckFor = (app) => {
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-search-plus" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 4 }}>
          <tbody>
            <tr>
              <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Subject</td>
              <td style={{ padding: '4px 0', textAlign: 'right' }}>{app.subject}</td>
            </tr>
            <tr>
              <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Current Marks</td>
              <td style={{ padding: '4px 0', textAlign: 'right' }}>{app.obtained}</td>
            </tr>
            <tr>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 16 }}>Recheck Fee</td>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', textAlign: 'right', fontWeight: 700, fontSize: 16, color: 'var(--primary)' }}>₹{RECHECK_FEE}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted" style={{ fontSize: 12, marginTop: 12, marginBottom: 0 }}>
          An evaluator will re-check your answer sheet against the scanned copy and update your marks if a genuine error is found. This can also lower your marks if the recheck finds an over-award.
        </p>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-success"
          onClick={() => {
            closeModal();
            requestRecheck(app.id);
            showToast('Recheck requested for ' + app.subject + ' — Exam Branch will review your answer sheet');
          }}
        >
          <i className="fas fa-lock" /> Pay ₹{RECHECK_FEE} & Request Recheck
        </button>
      </>
    );
    openModal('Request Recheck', body, footer);
  };

  const myApplicationsCard = (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="card-header">
        <h3>
          <i className="fas fa-history" /> My Applications
        </h3>
        <SearchInput value={query} onChange={setQuery} />
      </div>
      <div className="card-body">
        {displayApps.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Semester</th>
                  <th>Subject</th>
                  <th>Original Marks</th>
                  <th>Application Date</th>
                  <th>Status</th>
                  <th>Scanned Copy</th>
                  <th>Revised Marks</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayApps.map((a) => {
                  const stageInfo = REVAL_STAGE_INFO[a.stage] || REVAL_STAGE_INFO.scan_requested;
                  const canRequestRecheck = a.stage === 'scan_ready' && a.scannedCopy;
                  return (
                    <tr key={a.id}>
                      <td>{a.semester || '—'}</td>
                      <td>{a.subject}</td>
                      <td>{a.obtained}</td>
                      <td>{a.date}</td>
                      <td>
                        <span className={`badge ${stageInfo.badgeClass}`}>{stageInfo.label}</span>
                      </td>
                      <td>
                        {a.scannedCopy ? (
                          <button className="btn btn-sm" onClick={() => viewScannedCopy(a)}>
                            <i className="fas fa-file-pdf" /> View
                          </button>
                        ) : (
                          <span className="text-muted" style={{ fontSize: 12 }}>
                            <i className="fas fa-hourglass-half" /> Pending
                          </span>
                        )}
                      </td>
                      <td>{a.revised}</td>
                      <td>
                        {canRequestRecheck && (
                          <button className="btn btn-sm btn-primary" onClick={() => requestRecheckFor(a)}>
                            Request Recheck (₹{RECHECK_FEE})
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-muted text-center" style={{ padding: 20 }}>
            No revaluation applications yet.
          </p>
        )}
      </div>
    </div>
  );

  if (!resultAvailable) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-redo-alt" /> Apply for Revaluation
            </h3>
            <select className="form-control" style={{ maxWidth: 220 }} value={selectedStudentSem} onChange={(e) => changeStudentSem(e.target.value)}>
              {semesterOptions}
            </select>
          </div>
          <div className="card-body">
            <div className="alert alert-warning" style={{ marginBottom: 0 }}>
              <i className="fas fa-hourglass-half" /> Your result for Sem IV Regular Apr 2026 hasn't been declared yet, so there's nothing new to apply for revaluation on yet. Check back after Result Declaration, or pick an earlier declared semester above.
            </div>
          </div>
        </div>
        {myApplicationsCard}
      </div>
    );
  }

  const applyFor = (subject) => {
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-file-pdf" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 4 }}>
          <tbody>
            <tr>
              <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Subject</td>
              <td style={{ padding: '4px 0', textAlign: 'right' }}>
                {subject.name} <span style={{ fontFamily: 'monospace' }}>({subject.code})</span>
              </td>
            </tr>
            <tr>
              <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>Obtained Marks</td>
              <td style={{ padding: '4px 0', textAlign: 'right' }}>{subject.obtained}</td>
            </tr>
            <tr>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 16 }}>Scanned Copy Fee</td>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', textAlign: 'right', fontWeight: 700, fontSize: 16, color: 'var(--primary)' }}>₹{SCAN_FEE}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted" style={{ fontSize: 12, marginTop: 12, marginBottom: 0 }}>
          <i className="fas fa-lock" /> Gets you a scanned copy of your answer sheet from the Exam Branch. If you still believe there's an error after reviewing it, you can request a paid recheck separately.
        </p>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-success"
          onClick={() => {
            closeModal();
            applyRevaluation(selectedStudentSem, subject.name, subject.code, subject.obtained);
            showToast('Applied for ' + subject.name + ' — Exam Branch will upload your scanned copy shortly');
          }}
        >
          <i className="fas fa-lock" /> Pay ₹{SCAN_FEE} & Apply
        </button>
      </>
    );
    openModal('Apply for Revaluation', body, footer);
  };

  return (
    <div className="page-content">
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-redo-alt" /> Apply for Revaluation
          </h3>
          <div className="flex gap-2">
            <select className="form-control" style={{ maxWidth: 220 }} value={selectedStudentSem} onChange={(e) => changeStudentSem(e.target.value)}>
              {semesterOptions}
            </select>
            <SearchInput value={subjQuery} onChange={setSubjQuery} placeholder="Search subjects..." />
          </div>
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <i className="fas fa-info-circle" /> Submit revaluation applications for your subjects. Step 1: pay ₹{SCAN_FEE} for a scanned copy of your answer sheet. Step 2 (optional): pay ₹{RECHECK_FEE} for an actual recheck once you've seen it.
            Showing subjects from <strong>{sem.label}</strong>.
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Obtained</th>
                  <th>Apply</th>
                </tr>
              </thead>
              <tbody>
                {displaySubjects.map((s) => (
                  <tr key={s.code}>
                    <td>{s.name}</td>
                    <td>{s.obtained}</td>
                    <td>
                      <button className="btn btn-sm btn-primary" onClick={() => applyFor(s)}>
                        Apply (₹{SCAN_FEE})
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      {myApplicationsCard}
    </div>
  );
}
