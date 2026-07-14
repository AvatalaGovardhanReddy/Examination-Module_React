// Single source of truth for the sidebar nav tree, page titles, and route
// role-gating — replaces the old app's three separate copies of this same
// information (pageTitles map, hardcoded sidebar HTML, data-roles attributes).
export const NAV_SECTIONS = [
  {
    id: 'dashboard-section',
    label: 'Dashboard',
    icon: 'fa-th-large',
    defaultOpen: true,
    links: [{ id: 'dashboard', path: '/', label: 'Overview', roles: null }],
  },
  {
    id: 'pre-exam',
    label: 'Pre-Exam',
    icon: 'fa-calendar-alt',
    links: [
      { id: 'exam-creation', path: '/exam-creation', label: 'Exam Creation', roles: ['exam-branch', 'admin'] },
      { id: 'eligibility', path: '/eligibility', label: 'Eligibility', roles: ['exam-branch', 'admin'] },
      { id: 'fee-structure', path: '/fee-structure', label: 'Fee Structure', roles: ['exam-branch', 'admin'] },
      { id: 'registration', path: '/registration', label: 'Registration', roles: ['exam-branch', 'admin'] },
      { id: 'timetable', path: '/timetable', label: 'Timetable', roles: ['exam-branch', 'admin'] },
      { id: 'student-exam-registration', path: '/student-exam-registration', label: 'Exam Registration', roles: ['student'] },
      { id: 'student-seating', path: '/student-seating', label: 'My Seating', roles: ['student'] },
      { id: 'hallticket', path: '/hallticket', label: 'Hall Ticket', roles: ['exam-branch', 'admin', 'student'] },
      { id: 'seating', path: '/seating', label: 'Seating Plan', roles: ['exam-branch', 'admin'] },
      { id: 'invigilator', path: '/invigilator', label: 'Invigilator Duty', roles: ['exam-branch', 'admin', 'invigilator'] },
    ],
  },
  {
    id: 'in-exam',
    label: 'Exam Day',
    icon: 'fa-pen-alt',
    links: [
      { id: 'attendance', path: '/attendance', label: 'Attendance', roles: ['exam-branch', 'admin', 'invigilator'] },
      { id: 'answer-sheet', path: '/answer-sheet', label: 'Answer Sheet', roles: ['exam-branch', 'admin', 'invigilator'] },
      { id: 'malpractice', path: '/malpractice', label: 'Malpractice', roles: ['exam-branch', 'admin', 'invigilator'] },
      { id: 'dform', path: '/dform', label: 'D-Form', roles: ['exam-branch', 'admin'] },
      { id: 'collection', path: '/collection', label: 'Collection / Dispatch', roles: ['exam-branch', 'admin'] },
    ],
  },
  {
    id: 'post-exam',
    label: 'Post-Exam',
    icon: 'fa-check-double',
    links: [
      { id: 'bundle', path: '/bundle', label: 'Bundle Creation', roles: ['exam-branch', 'admin'] },
      { id: 'evaluator', path: '/evaluator', label: 'Evaluator Assignment', roles: ['exam-branch', 'admin'] },
      { id: 'marks-entry', path: '/marks-entry', label: 'Marks Entry', roles: ['exam-branch', 'admin', 'evaluator'] },
      { id: 'scrutiny', path: '/scrutiny', label: 'Scrutiny', roles: ['exam-branch', 'admin', 'scrutinizer'] },
      { id: 'consolidation', path: '/consolidation', label: 'Marks Consolidation', roles: ['exam-branch', 'admin'] },
      { id: 'result-processing', path: '/result-processing', label: 'Result Processing', roles: ['exam-branch', 'admin'] },
      { id: 'result-freeze', path: '/result-freeze', label: 'Result Review & Freeze', roles: ['exam-branch', 'admin'] },
      { id: 'result-declaration', path: '/result-declaration', label: 'Result Declaration', roles: ['exam-branch', 'admin'] },
      { id: 'marks-memo', path: '/marks-memo', label: 'Marks Memo', roles: ['exam-branch', 'admin'] },
      { id: 'revaluation', path: '/revaluation', label: 'Revaluation', roles: ['exam-branch', 'admin'] },
      { id: 'reports', path: '/reports', label: 'Reports & Analytics', roles: ['exam-branch', 'admin'] },
    ],
  },
  {
    // Kept id: 'student' (internal only, never shown) so nothing else that
    // references it by id breaks — only the visible label/icon changed.
    // Renders after Pre-Exam/In-Exam/Post-Exam naturally (last in this
    // array), same as Exam Branch's own Post-Exam section, since My
    // Result/Apply Revaluation genuinely are post-exam activities — Exam
    // Registration/My Seating moved into Pre-Exam above since that's what
    // they actually are.
    id: 'student',
    label: 'Post Exam',
    icon: 'fa-check-double',
    links: [
      { id: 'student-result', path: '/student-result', label: 'My Result', roles: ['student'] },
      { id: 'student-revaluation', path: '/student-revaluation', label: 'Apply Revaluation', roles: ['student'] },
    ],
  },
];

// Flat list of every link, for lookups (title/breadcrumb, route registration).
export const ALL_LINKS = NAV_SECTIONS.flatMap((section) => section.links);

export const PAGE_TITLES = Object.fromEntries(ALL_LINKS.map((l) => [l.id, l.label]));

// A section is visible if it has no role-gated links (Dashboard) or at least
// one of its links is allowed for the given role — mirrors
// applySidebarAccessForRole()'s two-step visibility logic from the old app.
export function isLinkVisible(link, role) {
  return !link.roles || link.roles.includes(role);
}
export function isSectionVisible(section, role) {
  return section.links.some((l) => isLinkVisible(l, role));
}

// Exact match first; falls back to a prefix match for detail routes that
// aren't in ALL_LINKS themselves (e.g. /scrutiny/:bundleId), so the topbar
// title/breadcrumb still shows the parent list page's title instead of
// falling back to the dashboard.
export function getLinkByPath(pathname) {
  const exact = ALL_LINKS.find((l) => l.path === pathname);
  if (exact) return exact;
  return ALL_LINKS.find((l) => l.path !== '/' && pathname.startsWith(l.path + '/'));
}
