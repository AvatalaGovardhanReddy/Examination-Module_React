import { create } from 'zustand';

// Roles a user can sign in as — matches the old app's roleData exactly
// (username shown in the login form, display label used everywhere else).
export const ROLE_DATA = {
  'exam-branch': { name: 'Exam Branch', user: 'exam.branch', label: 'Exam Branch' },
  invigilator: { name: 'Invigilator', user: 'invigilator', label: 'Invigilator' },
  evaluator: { name: 'Evaluator', user: 'evaluator', label: 'Evaluator' },
  scrutinizer: { name: 'Scrutinizer', user: 'scrutinizer', label: 'Scrutinizer' },
  student: { name: 'Student', user: 'student', label: 'Student' },
  admin: { name: 'Administrator', user: 'admin', label: 'Admin' },
};

// One hardcoded "logged in student" identity behind every Student-role page
// (My Result, Apply Revaluation, Hall Ticket, My Seating) — matches the old
// app's CURRENT_STUDENT_ID constant. Preserved as-is: it is not derived from
// loggedInUser, so every "student" login sees the same person's data.
export const CURRENT_STUDENT_ID = 'S001';

export const MODE_INFO = {
  autonomous: { label: 'Autonomous', icon: 'fa-university', desc: 'Full exam cycle managed by college' },
  affiliated: { label: 'Affiliated', icon: 'fa-building', desc: 'University-controlled exam process' },
  hybrid: { label: 'Hybrid', icon: 'fa-handshake', desc: 'College + University combined' },
};

const SESSION_KEY = 'examDemoSession';

function loadSession() {
  try {
    const saved = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (saved && saved.role && ROLE_DATA[saved.role]) return saved;
  } catch {
    // ignore malformed/blocked storage
  }
  return null;
}

// Auth/session + the two other globally-shared bits of state the old app
// kept as plain `let`s in core.js: currentMode and currentExamLabel. Neither
// is persisted across a reload in the old app (only the login session is) —
// preserved as-is here.
export const useAuthStore = create((set, get) => ({
  loggedInUser: loadSession(),
  currentMode: 'autonomous',
  currentExamLabel: 'Sem IV Regular Apr 2026',

  login(role) {
    const user = { role, ...ROLE_DATA[role] };
    set({ loggedInUser: user });
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } catch {
      // ignore
    }
  },

  logout() {
    set({ loggedInUser: null });
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  },

  setMode(mode) {
    set({ currentMode: mode });
  },

  // Mirrors openExam() from core.js: switching to a different exam resets
  // any exam-scoped Eligibility state (overrides/approval), since that state
  // belongs to whichever exam is currently open. Eligibility's own store
  // subscribes independently — see useEligibilityStore's reset on this call.
  openExam(label) {
    const isDifferentExam = label !== get().currentExamLabel;
    set({ currentExamLabel: label });
    return isDifferentExam;
  },
}));
