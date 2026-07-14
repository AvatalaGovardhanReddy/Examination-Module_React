import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';
import { eligibilityExams } from '../data/eligibilityExams.js';
import { computeEligibility, DEFAULT_ELIGIBILITY_CRITERIA } from '../lib/eligibility.js';

export const useEligibilityStore = create((set, get) => ({
  // Manual overrides keyed by student id (true = force eligible, false =
  // force not eligible) — lets the Exam Branch correct a borderline case
  // instead of eligibility being a frozen, uneditable computed value.
  overrides: {},
  approved: false,
  // Which Program/Sem the Eligible Student List table is narrowed to
  // ('' = all) — separate from the exam selector.
  programFilter: '',
  semFilter: '',
  // Set via the Eligibility page's "Set Eligibility Criteria" modal.
  criteria: DEFAULT_ELIGIBILITY_CRITERIA,

  resetForNewExam() {
    set({ overrides: {}, approved: false, programFilter: '', semFilter: '' });
  },

  setOverride(studentId, checked) {
    const exam = eligibilityExams[useAuthStore.getState().currentExamLabel] || eligibilityExams['Sem IV Regular Apr 2026'];
    const s = exam.students.find((st) => st.id === studentId);
    if (!s) return;
    const computed = computeEligibility(s, get().criteria);
    set((state) => {
      const overrides = { ...state.overrides };
      if (checked === computed.eligible) delete overrides[studentId];
      else overrides[studentId] = checked;
      return { overrides };
    });
  },

  // Changing criteria re-derives eligibility for everyone, so any manual
  // overrides made under the old rules are cleared — same reasoning as
  // regenerate().
  setCriteria(criteria) {
    set({ criteria, overrides: {}, approved: false });
  },

  regenerate() {
    set({ overrides: {}, approved: false });
  },

  approve() {
    set({ approved: true });
  },

  setProgramFilter(value) {
    set({ programFilter: value });
  },
  setSemFilter(value) {
    set({ semFilter: value });
  },
}));

// Mirrors openExam()'s behavior in the old app: switching to a different
// exam from ANYWHERE (not just this page's own selector) resets eligibility
// overrides/approval, since that state is scoped to whichever exam is
// currently open. Registered once at module load, not inside a component,
// so it fires even when the Eligibility page isn't the one currently
// mounted.
let lastExamLabel = useAuthStore.getState().currentExamLabel;
useAuthStore.subscribe((state) => {
  if (state.currentExamLabel !== lastExamLabel) {
    lastExamLabel = state.currentExamLabel;
    useEligibilityStore.getState().resetForNewExam();
  }
});
