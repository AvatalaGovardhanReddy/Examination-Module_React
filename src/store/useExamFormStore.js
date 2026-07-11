import { create } from 'zustand';
import { examSubjectCatalog } from '../data/examTimetables.js';

// The actual student-facing registration form for an exam — a curated
// SUBSET of the subjects Fee Structure has already priced (Exam Branch adds
// them one at a time on Registration's inline "Exam Form" panel, fetching
// each one's fee from useFeeStructureStore for display), with its OWN
// publish flag separate from Fee Structure's. A subject can be priced in
// Fee Structure without ever being added here — this is the deliberate
// second step that decides what students actually see and can apply for.
const INITIAL_EXAM_FORMS = {
  'Sem IV Regular Apr 2026': {
    published: true,
    subjectCodes: (examSubjectCatalog['Sem IV Regular Apr 2026'] || []).map((s) => s.code),
  },
};

// Stable shared reference for "no form built yet" — returning a fresh
// object/array from getForm on every call would break Zustand's snapshot
// equality check and infinite-loop any component using it as a selector
// (see useFeeStructureStore's EMPTY_STRUCTURE for the same fix).
const EMPTY_FORM = Object.freeze({ published: false, subjectCodes: Object.freeze([]) });

export const useExamFormStore = create((set, get) => ({
  examForms: INITIAL_EXAM_FORMS,

  getForm(examLabel) {
    return get().examForms[examLabel] || EMPTY_FORM;
  },

  // Replaces the whole curated subject list in one go — the Exam Form
  // panel's "Save" button, after the Exam Branch has added/removed subjects
  // in its own local draft.
  saveSubjects(examLabel, subjectCodes) {
    set((state) => ({ examForms: { ...state.examForms, [examLabel]: { ...(state.examForms[examLabel] || EMPTY_FORM), subjectCodes } } }));
  },

  publish(examLabel) {
    set((state) => ({ examForms: { ...state.examForms, [examLabel]: { ...(state.examForms[examLabel] || EMPTY_FORM), published: true } } }));
  },
}));
