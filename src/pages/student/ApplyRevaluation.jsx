import { useResultStore } from '../../store/useResultStore.js';
import { useStudentPortalStore } from '../../store/useStudentPortalStore.js';
import { studentSemData, LIVE_STUDENT_SEM_LABEL } from '../../data/studentHistory.js';
import { getLiveSemIVResult } from '../../data/resultHelpers.js';
import { CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

export default function ApplyRevaluation() {
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const selectedStudentSem = useStudentPortalStore((s) => s.selectedStudentSem);
  const revalApplications = useStudentPortalStore((s) => s.revalApplications);
  const applyRevaluation = useStudentPortalStore((s) => s.applyRevaluation);

  const isLive = selectedStudentSem === LIVE_STUDENT_SEM_LABEL;
  const resultAvailable = !isLive || resultDeclaredSemIV;
  const sem = resultAvailable ? (isLive ? getLiveSemIVResult(CURRENT_STUDENT_ID) : studentSemData[selectedStudentSem] || studentSemData['Sem III Regular Dec 2024']) : null;

  // Both hooks are called unconditionally (React's Rules of Hooks) even
  // though the subjects table only renders once a result exists.
  const { query, setQuery, filtered: displayApps } = useTableSearch(revalApplications, (a) => `${a.semester} ${a.subject} ${a.status}`);
  const { query: subjQuery, setQuery: setSubjQuery, filtered: displaySubjects } = useTableSearch(sem ? sem.subjects : [], (s) => s.name);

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
                  <th>Revised Marks</th>
                </tr>
              </thead>
              <tbody>
                {displayApps.map((a, i) => (
                  <tr key={i}>
                    <td>{a.semester || '—'}</td>
                    <td>{a.subject}</td>
                    <td>{a.obtained}</td>
                    <td>{a.date}</td>
                    <td>
                      <span className={`badge ${a.statusClass}`}>{a.status}</span>
                    </td>
                    <td>{a.revised}</td>
                  </tr>
                ))}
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
          </div>
          <div className="card-body">
            <div className="alert alert-warning" style={{ marginBottom: 0 }}>
              <i className="fas fa-hourglass-half" /> Your result for Sem IV Regular Apr 2026 hasn't been declared yet, so there's nothing new to apply for revaluation on yet. Check back after Result Declaration.
            </div>
          </div>
        </div>
        {myApplicationsCard}
      </div>
    );
  }

  const applyFor = (subjectName, obtained) => {
    showActionModal('Apply for Revaluation', `Apply for revaluation of ${subjectName} (obtained: ${obtained})? Fee of ₹500 will be added to your account.`, {
      icon: 'fa-redo-alt',
      confirmLabel: 'Apply & Pay',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        applyRevaluation(selectedStudentSem, subjectName, obtained);
        showToast('Revaluation applied for ' + subjectName);
      },
    });
  };

  return (
    <div className="page-content">
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-redo-alt" /> Apply for Revaluation
          </h3>
          <SearchInput value={subjQuery} onChange={setSubjQuery} placeholder="Search subjects..." />
        </div>
        <div className="card-body">
          <div className="alert alert-info">
            <i className="fas fa-info-circle" /> Submit revaluation applications for your subjects. Fee: ₹500 per subject. Showing subjects from <strong>{sem.label}</strong>.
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
                      <button className="btn btn-sm btn-primary" onClick={() => applyFor(s.name, s.obtained)}>
                        Apply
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
