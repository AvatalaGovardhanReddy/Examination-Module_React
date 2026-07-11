import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useScrutinyStore } from '../../store/useScrutinyStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import AffiliatedNotApplicable from '../../components/shared/AffiliatedNotApplicable.jsx';

export default function Scrutiny() {
  const navigate = useNavigate();
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const scrutinyExams = useScrutinyStore((s) => s.scrutinyExams);
  const selectedScrutinyExam = useScrutinyStore((s) => s.selectedScrutinyExam);
  const selectedScrutinyStatus = useScrutinyStore((s) => s.selectedScrutinyStatus);
  const changeScrutinyExam = useScrutinyStore((s) => s.changeScrutinyExam);
  const changeScrutinyStatus = useScrutinyStore((s) => s.changeScrutinyStatus);
  const getScrutinyBundles = useScrutinyStore((s) => s.getScrutinyBundles);
  const scrutinyApproveAll = useScrutinyStore((s) => s.scrutinyApproveAll);

  if (currentMode === 'affiliated') {
    return <AffiliatedNotApplicable icon="fa-search" title="Scrutiny Not Required" message="University-evaluated marks are verified during result import mapping, not through college scrutiny." />;
  }
  const modeAlert = currentMode === 'hybrid' ? 'Hybrid mode: Verify marks submitted by evaluators for internal/practical bundles.' : 'Verify marks submitted by evaluators. Return for correction if needed.';

  const submittedBundles = getScrutinyBundles();
  const { query, setQuery, filtered: displayBundles } = useTableSearch(submittedBundles, (b) => `${b.id} ${b.evaluator} ${b.scrutiny}`);
  const exam = scrutinyExams[selectedScrutinyExam];
  const allBundles = exam.bundles.filter((b) => b.status === 'Completed');
  const allPending = allBundles.filter((b) => b.scrutiny === 'Pending Review' && b.errors === 0);

  const handleApproveAll = () => {
    const withErrors = allBundles.filter((b) => b.scrutiny === 'Pending Review' && b.errors > 0);
    showActionModal('Approve All', `Approve all bundles with zero errors found (${allPending.length ? allPending.map((b) => b.id).join(', ') : 'none'})? ${withErrors.length ? withErrors.length + ' bundle(s) with pending issues still need individual review.' : ''}`, {
      icon: 'fa-check',
      confirmLabel: 'Approve All',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        const approved = scrutinyApproveAll();
        showToast(approved.length + ' bundle(s) approved');
      },
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedScrutinyExam} onChange={(e) => changeScrutinyExam(e.target.value)}>
          {Object.keys(scrutinyExams).map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
        <select className="form-control" value={selectedScrutinyStatus} onChange={(e) => changeScrutinyStatus(e.target.value)}>
          {['All', 'Approved', 'Pending Review'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={handleApproveAll} disabled={allPending.length === 0} title={allPending.length === 0 ? 'Nothing pending review' : undefined}>
          <i className="fas fa-check" /> Approve All
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-search" /> Scrutiny Dashboard
          </h3>
          <SearchInput value={query} onChange={setQuery} />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bundle</th>
                  <th>Evaluator</th>
                  <th>Sheets</th>
                  <th>Submitted</th>
                  <th>Errors Found</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayBundles.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>
                      No bundles match the selected filters.
                    </td>
                  </tr>
                )}
                {displayBundles.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td>
                    <td>{b.evaluator}</td>
                    <td>{b.sheets}</td>
                    <td>{b.submitted}</td>
                    <td>{b.errors}</td>
                    <td>
                      <span className={`badge ${b.scrutinyClass}`}>{b.scrutiny}</span>
                    </td>
                    <td>
                      {b.scrutiny === 'Approved' ? (
                        <button className="btn btn-sm" onClick={() => navigate(`/scrutiny/${b.id}`)}>
                          View
                        </button>
                      ) : (
                        <button className="btn btn-sm btn-primary" onClick={() => navigate(`/scrutiny/${b.id}`)}>
                          Review
                        </button>
                      )}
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
