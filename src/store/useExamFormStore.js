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

// ---- Program × Semester exam forms (Registration page's own list) ----
// A separate, reusable exam-form template scoped to Program + Semester —
// distinct from `examForms` above (which is exam-cycle-scoped and still
// powers the student's Exam Registration subject-picker). This is what the
// Registration page's "list of created exam forms" / "Create Exam Form" /
// "View" flow reads and writes; courses are free-entry (name + code), not
// drawn from the exam-cycle subject catalog above.
function programFormKey(program, sem) {
  return `${program}|${sem}`;
}

const INITIAL_PROGRAM_FORMS = {
  [programFormKey('B.E. Computer', 'IV')]: {
    program: 'B.E. Computer',
    sem: 'IV',
    academicYear: '2025-26',
    examType: 'Internal Exam',
    registrationDeadline: '20 Mar 2026',
    lateFineDeadline: '25 Mar 2026',
    lateFineAmount: 100,
    extraordinaryLateFineDeadline: '28 Mar 2026',
    extraordinaryLateFineAmount: 250,
    customFields: [],
    published: true,
    courses: [
      { name: 'Data Structures', code: 'CS401' },
      { name: 'Database Management Systems', code: 'CS402' },
      { name: 'Operating Systems', code: 'CS403' },
      { name: 'Computer Networks', code: 'CS404' },
      { name: 'Software Engineering', code: 'CS405' },
      { name: 'Maths IV', code: 'CS406' },
    ],
  },
};

export const useExamFormStore = create((set, get) => ({
  examForms: INITIAL_EXAM_FORMS,
  programForms: INITIAL_PROGRAM_FORMS,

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

  getProgramForm(program, sem) {
    return get().programForms[programFormKey(program, sem)] || null;
  },

  // `fields` carries everything the Create Exam Form modal collected up
  // front — academicYear/examType/registrationDeadline, any custom fields
  // added there, and courses (manually added and/or fetched from the
  // catalog) — so a form can be created fully populated in one step instead
  // of needing a separate "add courses after" pass.
  createProgramForm(program, sem, fields = {}) {
    set((state) => {
      const k = programFormKey(program, sem);
      if (state.programForms[k]) return state;
      return {
        programForms: {
          ...state.programForms,
          [k]: {
            program,
            sem,
            academicYear: fields.academicYear || '',
            examType: fields.examType || '',
            registrationDeadline: fields.registrationDeadline || '',
            lateFineDeadline: fields.lateFineDeadline || '',
            lateFineAmount: fields.lateFineAmount ?? 0,
            extraordinaryLateFineDeadline: fields.extraordinaryLateFineDeadline || '',
            extraordinaryLateFineAmount: fields.extraordinaryLateFineAmount ?? 0,
            customFields: fields.customFields || [],
            published: false,
            courses: fields.courses || [],
          },
        },
      };
    });
  },

  addProgramFormCourse(program, sem, course) {
    set((state) => {
      const k = programFormKey(program, sem);
      const form = state.programForms[k];
      if (!form) return state;
      if (form.courses.some((c) => c.code.toLowerCase() === course.code.toLowerCase())) return state;
      return { programForms: { ...state.programForms, [k]: { ...form, courses: [...form.courses, course] } } };
    });
  },

  removeProgramFormCourse(program, sem, code) {
    set((state) => {
      const k = programFormKey(program, sem);
      const form = state.programForms[k];
      if (!form) return state;
      return { programForms: { ...state.programForms, [k]: { ...form, courses: form.courses.filter((c) => c.code !== code) } } };
    });
  },

  addProgramFormCustomField(program, sem, field) {
    set((state) => {
      const k = programFormKey(program, sem);
      const form = state.programForms[k];
      if (!form) return state;
      if (form.customFields.some((f) => f.label.toLowerCase() === field.label.toLowerCase())) return state;
      return { programForms: { ...state.programForms, [k]: { ...form, customFields: [...form.customFields, field] } } };
    });
  },

  removeProgramFormCustomField(program, sem, label) {
    set((state) => {
      const k = programFormKey(program, sem);
      const form = state.programForms[k];
      if (!form) return state;
      return { programForms: { ...state.programForms, [k]: { ...form, customFields: form.customFields.filter((f) => f.label !== label) } } };
    });
  },

  publishProgramForm(program, sem) {
    set((state) => {
      const k = programFormKey(program, sem);
      const form = state.programForms[k];
      if (!form) return state;
      return { programForms: { ...state.programForms, [k]: { ...form, published: true } } };
    });
  },
}));
