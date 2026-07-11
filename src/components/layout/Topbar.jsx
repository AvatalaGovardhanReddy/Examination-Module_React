import { useLocation } from 'react-router-dom';
import { PAGE_TITLES, getLinkByPath } from '../../nav.js';
import { MODE_INFO, useAuthStore } from '../../store/useAuthStore.js';

function initialsFor(label) {
  return label
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Port of the topbar markup — #pageTitle/#breadcrumbPage are now derived
// directly from the route (via nav.js's PAGE_TITLES) instead of being
// written imperatively by showPage().
export default function Topbar() {
  const location = useLocation();
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const currentMode = useAuthStore((s) => s.currentMode);

  const link = getLinkByPath(location.pathname);
  const pageId = link?.id || 'dashboard';
  const title = PAGE_TITLES[pageId] || 'Dashboard';
  const mode = MODE_INFO[currentMode];
  const initials = loggedInUser ? initialsFor(loggedInUser.label) : '';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1>{title}</h1>
        <div className="breadcrumb">Examination / <span>{title}</span></div>
      </div>
      <div className="topbar-right">
        <span className="mode-badge">
          <i className={`fas ${mode.icon}`} /> {mode.label} Mode
        </span>
        <div className="user">
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: 'linear-gradient(135deg,var(--primary),#7c3aed)',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {initials}
          </div>{' '}
          <span>{loggedInUser?.label}</span>
        </div>
        <button className="btn btn-sm" onClick={() => useAuthStore.getState().logout()} title="Logout">
          <i className="fas fa-sign-out-alt" />
        </button>
      </div>
    </header>
  );
}
