import { useNavigate, useParams } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useScrutinyStore } from '../../store/useScrutinyStore.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import AffiliatedNotApplicable from '../../components/shared/AffiliatedNotApplicable.jsx';
import { bundleRosterRows } from './bundleShared.jsx';
import { RaiseComplaintForm, marksEntriesTable, issuesTable } from './scrutinyShared.jsx';

// Full-page replacement for the old View/Review popup — a bundle can have
// 25+ students, which doesn't fit usefully in a small modal. The complaint
// form itself stays a modal (it's a quick, single-row action), but the main
// "read every student's marks" surface now gets the whole page.
export default function ScrutinyBundleReview() {
  const { bundleId } = useParams();
  const navigate = useNavigate();
  const { openModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const role = useAuthStore((s) => s.loggedInUser?.role);
  // Raising a complaint is the Scrutinizer's own action — Exam Branch (and
  // Admin, who can do anything a Scrutinizer can) come to this same page to
  // review what's already been raised and decide Approve/Return, not to
  // raise new complaints themselves.
  const canRaiseComplaint = role === 'scrutinizer' || role === 'admin';
  const scrutinyExams = useScrutinyStore((s) => s.scrutinyExams);
  const selectedScrutinyExam = useScrutinyStore((s) => s.selectedScrutinyExam);
  const returnScrutinyBundle = useScrutinyStore((s) => s.returnScrutinyBundle);
  const approveScrutinyBundle = useScrutinyStore((s) => s.approveScrutinyBundle);
  const marksEntriesByBundle = useBundleStore((s) => s.marksEntries);

  if (currentMode === 'affiliated') {
    return <AffiliatedNotApplicable icon="fa-search" title="Scrutiny Not Required" message="University-evaluated marks are verified during result import mapping, not through college scrutiny." />;
  }

  const exam = scrutinyExams[selectedScrutinyExam];
  const bundle = exam.bundles.find((b) => b.id === bundleId);

  if (!bundle) {
    return (
      <div className="page-content">
        <div className="alert alert-warning">
          <i className="fas fa-exclamation-triangle" /> Bundle {bundleId} wasn't found under the currently selected exam ({selectedScrutinyExam}). It may belong to a different exam, or the selection changed since you navigated here.
        </div>
        <button className="btn" onClick={() => navigate('/scrutiny')}>
          <i className="fas fa-arrow-left" /> Back to Scrutiny
        </button>
      </div>
    );
  }

  const hasErrors = bundle.errors > 0;
  const issues = bundle.issues || [];
  const isApproved = bundle.scrutiny === 'Approved';
  const realEntries = marksEntriesByBundle[bundleId];
  const usingComputedMarks = !realEntries || realEntries.length === 0;
  const displayEntries = usingComputedMarks ? bundleRosterRows(bundle, selectedScrutinyExam) : realEntries;

  const openComplaintModal = (b, entry) => {
    openModal(`Raise Complaint — ${entry.seatNo}`, <RaiseComplaintForm bundle={b} entry={entry} />, <></>);
  };

  const handleReturn = () => {
    const updated = returnScrutinyBundle(bundleId);
    showToast('Bundle ' + bundleId + ' returned to ' + (updated?.evaluator || bundle.evaluator) + ' for correction');
    navigate('/scrutiny');
  };

  const handleApprove = () => {
    approveScrutinyBundle(bundleId);
    showToast('Bundle ' + bundleId + ' approved');
    navigate('/scrutiny');
  };

  return (
    <div className="page-content">
      <button className="btn btn-sm" style={{ marginBottom: 16 }} onClick={() => navigate('/scrutiny')}>
        <i className="fas fa-arrow-left" /> Back to Scrutiny
      </button>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3>
            <i className={`fas ${hasErrors ? 'fa-exclamation-triangle' : 'fa-search'}`} style={{ color: hasErrors ? 'var(--warning)' : undefined }} /> Bundle {bundle.id} — {bundle.subject}
          </h3>
          <span className={`badge ${bundle.scrutinyClass}`}>{bundle.scrutiny}</span>
        </div>
        <div className="card-body">
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Sheet Range</td>
                <td>
                  {bundle.range} ({bundle.sheets} sheets)
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Evaluator</td>
                <td>{bundle.evaluator}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Submitted</td>
                <td>{bundle.submitted}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Errors Found</td>
                <td>{bundle.errors}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-body">
          {hasErrors ? (
            <>
              <p className="text-muted" style={{ marginBottom: 8 }}>
                {bundle.errors} potential issue(s) found — review each before approving or returning for correction.
              </p>
              {issuesTable(issues, displayEntries)}
            </>
          ) : (
            <p className="text-muted" style={{ marginBottom: 0 }}>
              No errors found.{isApproved ? ' Approved and locked for result processing.' : ' Ready to approve and lock for result processing.'}
            </p>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-users" /> Student Marks
          </h3>
        </div>
        <div className="card-body">{marksEntriesTable(displayEntries, bundle, canRaiseComplaint ? openComplaintModal : null)}</div>
      </div>

      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        {!isApproved && hasErrors && (
          <button className="btn btn-warning" onClick={handleReturn}>
            Return for Correction
          </button>
        )}
        {!isApproved && (
          <button className="btn btn-success" onClick={handleApprove}>
            Approve
          </button>
        )}
      </div>
    </div>
  );
}
