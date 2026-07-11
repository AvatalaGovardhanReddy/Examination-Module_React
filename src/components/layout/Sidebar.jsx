import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { NAV_SECTIONS, isLinkVisible, isSectionVisible } from '../../nav.js';
import { useAuthStore } from '../../store/useAuthStore.js';

function initialsFor(label) {
  return label
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

// Port of the sidebar markup + toggleSection()/applySidebarAccessForRole()
// from core.js/index.html. Section open/closed state was plain CSS-class
// toggling before; here it's local state, but with the same behavior —
// Dashboard starts open, and index.html's "live" showPage() force-opens
// whichever section owns the active link, replicated via the location
// effect below.
export default function Sidebar() {
  const location = useLocation();
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const logout = useAuthStore((s) => s.logout);
  const role = loggedInUser?.role;

  const [openSections, setOpenSections] = useState(() => new Set(NAV_SECTIONS.filter((s) => s.defaultOpen).map((s) => s.id)));

  useEffect(() => {
    const active = NAV_SECTIONS.find((section) => section.links.some((l) => location.pathname === l.path || location.pathname.startsWith(l.path + '/')));
    if (active) setOpenSections((prev) => new Set(prev).add(active.id));
  }, [location.pathname]);

  const toggleSection = (id) => {
    setOpenSections((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  if (!loggedInUser) return null;

  const initials = initialsFor(loggedInUser.label);
  const roleLabel = role.replace('-', ' ').replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="logo-box">
          <i className="fas fa-graduation-cap" />
        </div>
        <div>
          <h2>Examination</h2>
          <span>College ERP System</span>
        </div>
      </div>
      <nav className="sidebar-nav">
        <div className="sidebar-nav-label">Examination Module</div>
        {NAV_SECTIONS.map((section) => {
          if (!isSectionVisible(section, role)) return null;
          return (
            <div key={section.id} className={`nav-section${openSections.has(section.id) ? ' open' : ''}`}>
              <button className="nav-section-header" onClick={() => toggleSection(section.id)}>
                <i className={`fas ${section.icon}`} />
                <span>{section.label}</span>
                <i className="fas fa-chevron-right arrow" />
              </button>
              <div className="nav-sub">
                {section.links.map((link) =>
                  isLinkVisible(link, role) ? (
                    <NavLink key={link.id} to={link.path} className={({ isActive }) => (isActive ? 'active' : undefined)}>
                      <i className="fas fa-circle" style={{ fontSize: 6 }} />
                      <span>{link.label}</span>
                    </NavLink>
                  ) : null,
                )}
              </div>
            </div>
          );
        })}
      </nav>
      <div className="sidebar-footer" style={{ flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%' }}>
          <div className="avatar">{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: 'var(--text)', fontWeight: 600, fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{loggedInUser.label}</div>
            <div style={{ fontSize: 11 }}>{roleLabel}</div>
          </div>
          <button className="btn btn-sm" style={{ marginLeft: 'auto', padding: '4px 8px', fontSize: 10, flexShrink: 0 }} onClick={logout} title="Logout">
            <i className="fas fa-sign-out-alt" />
          </button>
        </div>
      </div>
    </aside>
  );
}
