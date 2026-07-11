import { create } from 'zustand';
import { examSubjectCatalog } from '../data/examTimetables.js';

// One fee head per subject (not one flat fee per exam) plus the
// registration window (open/close dates) and a flat late fine applied once
// the window closes — declared and published here, on its own page, before
// Registration so a student can never see/pay for a subject whose fee
// hasn't actually been set. Seeded for the live exam with a believable
// default so Registration/the student portal have something real to show
// immediately; every other exam starts with no structure at all (nothing
// published) until Exam Branch creates one.
function seededSubjectFees(examLabel) {
  const subjects = examSubjectCatalog[examLabel] || [];
  return Object.fromEntries(subjects.map((s) => [s.code, 500]));
}

const INITIAL_FEE_STRUCTURES = {
  'Sem IV Regular Apr 2026': {
    published: true,
    registrationStart: '01 Mar 2026',
    registrationEnd: '20 Mar 2026',
    lateFine: 100,
    subjectFees: seededSubjectFees('Sem IV Regular Apr 2026'),
  },
};

// A single shared, frozen reference (not a function returning a fresh
// object each call) — `getStructure` is used directly as a Zustand
// selector, and returning a *new* object identity for the "not found" case
// on every render would fail Zustand's snapshot-equality check every time,
// triggering an infinite re-render loop for any exam without a saved
// structure yet.
const EMPTY_STRUCTURE = Object.freeze({ published: false, registrationStart: '', registrationEnd: '', lateFine: 0, subjectFees: Object.freeze({}) });

export const useFeeStructureStore = create((set, get) => ({
  feeStructures: INITIAL_FEE_STRUCTURES,

  getStructure(examLabel) {
    return get().feeStructures[examLabel] || EMPTY_STRUCTURE;
  },

  getSubjectFee(examLabel, code) {
    const structure = get().feeStructures[examLabel];
    return (structure && structure.subjectFees[code]) || 0;
  },

  setSubjectFee(examLabel, code, amount) {
    set((state) => {
      const structure = state.feeStructures[examLabel] || EMPTY_STRUCTURE;
      return { feeStructures: { ...state.feeStructures, [examLabel]: { ...structure, subjectFees: { ...structure.subjectFees, [code]: amount } } } };
    });
  },

  // Fills in a fee for every subject on the exam's catalog that doesn't have
  // one yet (0 by default) — lets a fresh exam's Fee Structure page start
  // from a full, editable table instead of an empty one.
  ensureStructure(examLabel) {
    set((state) => {
      if (state.feeStructures[examLabel]) return state;
      const subjects = examSubjectCatalog[examLabel] || [];
      return { feeStructures: { ...state.feeStructures, [examLabel]: { ...EMPTY_STRUCTURE, subjectFees: Object.fromEntries(subjects.map((s) => [s.code, 0])) } } };
    });
  },

  setWindow(examLabel, { registrationStart, registrationEnd, lateFine }) {
    set((state) => {
      const structure = state.feeStructures[examLabel] || EMPTY_STRUCTURE;
      return { feeStructures: { ...state.feeStructures, [examLabel]: { ...structure, registrationStart, registrationEnd, lateFine } } };
    });
  },

  publish(examLabel) {
    set((state) => {
      const structure = state.feeStructures[examLabel] || EMPTY_STRUCTURE;
      return { feeStructures: { ...state.feeStructures, [examLabel]: { ...structure, published: true } } };
    });
  },
}));
