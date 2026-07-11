import { create } from 'zustand';
import { LIVE_STUDENT_SEM_LABEL } from '../data/studentHistory.js';

// Both seed applications reference real, already-declared semesters (their
// subject/marks match studentSemData) with dates shortly after that
// semester's result — not the live, still-undeclared Sem IV, since you can
// only apply for revaluation once a result actually exists.
const INITIAL_APPLICATIONS = [
  { semester: 'Sem III Regular Dec 2024', subject: 'Microprocessors', obtained: 66, date: '28 Dec 2024', status: 'In Progress', statusClass: 'badge-warning', revised: '—' },
  { semester: 'Sem II Regular Jul 2024', subject: 'Basic Electrical Engg.', obtained: 65, date: '25 Jul 2024', status: 'Completed', statusClass: 'badge-success', revised: 70 },
];

// selectedStudentSem is shared between My Result and Apply Revaluation (the
// old app kept it as one global `let` both pages read/wrote), so switching
// semester on one page carries over to the other.
export const useStudentPortalStore = create((set) => ({
  selectedStudentSem: LIVE_STUDENT_SEM_LABEL,
  revalApplications: INITIAL_APPLICATIONS,

  changeStudentSem(value) {
    set({ selectedStudentSem: value });
  },

  applyRevaluation(semester, subject, obtained) {
    const d = new Date();
    const today = d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear();
    set((state) => ({
      revalApplications: [{ semester, subject, obtained, date: today, status: 'Applied', statusClass: 'badge-info', revised: '—' }, ...state.revalApplications],
    }));
  },
}));
