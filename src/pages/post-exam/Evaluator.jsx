import { useNavigate } from 'react-router-dom';
import { data } from '../../data/seed.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import AffiliatedNotApplicable from '../../components/shared/AffiliatedNotApplicable.jsx';
import { AssignEvaluatorForm, viewBundleModal, bundleSeatRange } from './bundleShared.jsx';

export default function Evaluator() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const currentMode = useAuthStore((s) => s.currentMode);
  const bundles = useBundleStore((s) => s.bundles);
  const evaluatorSelectedSubjectCode = useBundleStore((s) => s.evaluatorSelectedSubjectCode);
  const changeEvaluatorSubject = useBundleStore((s) => s.changeEvaluatorSubject);

  if (currentMode === 'affiliated') {
    return <AffiliatedNotApplicable icon="fa-chalkboard-teacher" title="Evaluator Assignment Not Required" message="External evaluation is carried out by the university under Affiliated mode." />;
  }
  const modeAlert = currentMode === 'hybrid' ? 'Hybrid mode: Assign college evaluators for internal/practical bundles only.' : 'Assign answer sheet bundles to evaluators. Track assignment status.';

  const bundlesInScope = evaluatorSelectedSubjectCode === 'all' ? bundles : bundles.filter((b) => b.subjectCode === evaluatorSelectedSubjectCode);
  const unassignedCount = bundlesInScope.filter((b) => b.status === 'Unassigned').length;
  const assignedBundles = bundlesInScope.filter((b) => b.evaluator !== '—');
  const subjectLabel = evaluatorSelectedSubjectCode === 'all' ? 'this filter' : (data.subjects.find((s) => s.code === evaluatorSelectedSubjectCode) || {}).name;
  const noBundlesTip = `No unassigned bundles for ${subjectLabel} — create one on Bundle Creation first`;

  const { query, setQuery, filtered: displayBundles } = useTableSearch(assignedBundles, (b) => `${b.evaluator} ${b.id} ${b.subject} ${b.status}`);

  const openAssignModal = () => {
    if (unassignedCount === 0) {
      showToast(evaluatorSelectedSubjectCode !== 'all' ? noBundlesTip : 'No unassigned bundles available');
      return;
    }
    openModal('Assign Evaluator', <AssignEvaluatorForm subjectCode={evaluatorSelectedSubjectCode} />, <></>);
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
        {unassignedCount ? ` ${unassignedCount} bundle(s) still unassigned.` : ''}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={evaluatorSelectedSubjectCode} onChange={(e) => changeEvaluatorSubject(e.target.value)}>
          <option value="all">All Subjects</option>
          {data.subjects.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
        <button className="btn btn-primary btn-sm" onClick={openAssignModal} disabled={unassignedCount === 0} title={unassignedCount === 0 ? noBundlesTip : undefined}>
          <i className="fas fa-user-plus" /> Assign Evaluator
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-chalkboard-teacher" /> Evaluator Assignment
          </h3>
          <SearchInput value={query} onChange={setQuery} />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Evaluator</th>
                  <th>Bundle</th>
                  <th>Subject</th>
                  <th>Sheets</th>
                  <th>Seat Range</th>
                  <th>Status</th>
                  <th>Progress</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayBundles.length === 0 && bundlesInScope.length === 0 && (
                  <tr>
                    <td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>
                      No bundles exist yet for {subjectLabel}.{' '}
                      <a href="#" onClick={(e) => { e.preventDefault(); navigate('/bundle'); }}>
                        Create one on Bundle Creation
                      </a>{' '}
                      first, then come back here to assign an evaluator.
                    </td>
                  </tr>
                )}
                {displayBundles.length === 0 && bundlesInScope.length > 0 && (
                  <tr>
                    <td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>
                      No bundles assigned yet.
                    </td>
                  </tr>
                )}
                {displayBundles.map((b) => (
                  <tr key={b.id}>
                    <td>{b.evaluator}</td>
                    <td>{b.id}</td>
                    <td>{b.subject}</td>
                    <td>{b.sheets}</td>
                    <td className="text-muted" style={{ fontSize: 12 }}>
                      {bundleSeatRange(b)}
                    </td>
                    <td>
                      <span className={`badge ${b.statusClass}`}>{b.status}</span>
                    </td>
                    <td>
                      <div className="progress" style={{ width: 120 }}>
                        <div className={b.status === 'Completed' ? 'progress-bar success' : 'progress-bar'} style={{ width: `${b.progress}%` }} />
                      </div>
                    </td>
                    <td>
                      <button className="btn btn-sm" onClick={() => viewBundleModal(openModal, closeModal, b)}>
                        {b.status === 'Completed' ? 'View' : 'Track'}
                      </button>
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
