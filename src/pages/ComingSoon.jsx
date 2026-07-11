// Temporary placeholder for routes not yet ported from the old app. Each
// page is replaced with its real component phase by phase (see the
// migration plan) — this file should end up unused once porting is done.
export default function ComingSoon({ title }) {
  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {title} — not ported to React yet.
      </div>
    </div>
  );
}
