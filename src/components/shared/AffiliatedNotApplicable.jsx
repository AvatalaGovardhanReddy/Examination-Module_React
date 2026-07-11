import { useNavigate } from 'react-router-dom';

// Port of core.js's renderAffiliatedNotApplicable() — shown by Bundle
// Creation, Evaluator Assignment, Marks Entry and Scrutiny when
// currentMode === 'affiliated' (answer sheets go straight to the
// university for evaluation, so there's no ERP-internal bundling to do).
export default function AffiliatedNotApplicable({ icon, title, message }) {
  const navigate = useNavigate();
  return (
    <div className="page-content">
      <div className="alert alert-warning">
        <i className="fas fa-info-circle" /> Not applicable in Affiliated mode — answer sheets are sent directly to the university for evaluation.
      </div>
      <div className="card">
        <div className="card-body">
          <div className="text-center empty-state">
            <i className={`fas ${icon}`} />
            <h3 style={{ marginTop: 8, fontSize: 16, color: 'var(--text)' }}>{title}</h3>
            <p>{message}</p>
            <button className="btn btn-primary mt-2" onClick={() => navigate('/collection')}>
              <i className="fas fa-arrow-left" /> Back to Collection / Dispatch
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
