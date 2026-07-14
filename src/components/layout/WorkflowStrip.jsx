import { Link, useLocation } from 'react-router-dom';
import { NAV_SECTIONS, getLinkByPath, isLinkVisible } from '../../nav.js';
import { useAuthStore } from '../../store/useAuthStore.js';

const PIPELINE_SECTION_IDS = ['pre-exam', 'in-exam', 'post-exam'];
const PIPELINE_ICONS = { 'pre-exam': 'fa-calendar-alt', 'in-exam': 'fa-pen-alt', 'post-exam': 'fa-check-double' };

// Auto-generated from nav.js — no per-page wiring needed. Shows where the
// current page sits in the Pre-Exam / Exam Day / Post-Exam pipeline plus
// quick links to its sibling pages, so the module reads as one connected
// workflow instead of 30 standalone screens.
export default function WorkflowStrip() {
  const location = useLocation();
  const role = useAuthStore((s) => s.loggedInUser?.role);
  if (!role) return null;

  const currentLink = getLinkByPath(location.pathname);
  const currentSection = NAV_SECTIONS.find((section) => section.links.some((l) => l.id === currentLink?.id));
  if (!currentSection || !PIPELINE_SECTION_IDS.includes(currentSection.id)) return null;

  const currentIndex = PIPELINE_SECTION_IDS.indexOf(currentSection.id);
  const siblingLinks = currentSection.links.filter((l) => isLinkVisible(l, role));

  return (
    <div className="workflow-strip">
      <div className="workflow-strip-phases">
        {PIPELINE_SECTION_IDS.map((id, i) => {
          const section = NAV_SECTIONS.find((s) => s.id === id);
          const firstLink = section.links.find((l) => isLinkVisible(l, role));
          const status = i < currentIndex ? 'done' : i === currentIndex ? 'current' : '';
          const content = (
            <>
              <i className={`fas ${i < currentIndex ? 'fa-check-circle' : PIPELINE_ICONS[id]}`} /> {section.label}
            </>
          );
          return firstLink && status !== 'current' ? (
            <Link key={id} to={firstLink.path} className={`workflow-strip-phase link ${status}`}>
              {content}
            </Link>
          ) : (
            <span key={id} className={`workflow-strip-phase ${status}`}>
              {content}
            </span>
          );
        })}
      </div>
      {siblingLinks.length > 1 && (
        <div className="workflow-strip-links">
          <span className="wf-label">{currentSection.label} pages</span>
          {siblingLinks.map((l) => (
            <Link key={l.id} to={l.path} className={`workflow-pill${l.id === currentLink?.id ? ' active' : ''}`}>
              {l.label}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
