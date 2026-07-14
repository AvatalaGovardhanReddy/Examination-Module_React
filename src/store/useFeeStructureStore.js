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

// ---- Program × Semester-Type fee structure (head-wise) ----
// A separate, program-scoped fee schedule (Tuition/Exam/Library/Lab Fee
// etc., one column per semester of the selected Odd/Even type) — this is
// the college's own fee structure, not the per-exam per-subject prices
// above. Lives entirely on its own admin UI (Fee Structure page); not
// consumed by Registration/Exam Registration, which still price by
// exam-subject via `feeStructures`/`subjectFees` above.
export const SEM_TYPES = { odd: [1, 3, 5, 7], even: [2, 4, 6, 8] };

function programFeeKey(program, semType) {
  return `${program}|${semType}`;
}

// One seeded example so the page has something real to show immediately —
// every other Program/Sem Type combination starts with no structure at all
// until Exam Branch creates one.
const INITIAL_PROGRAM_FEE_STRUCTURES = {
  [programFeeKey('B.E. Computer', 'odd')]: {
    published: true,
    feeHeads: [
      { name: 'Tuition Fee', amounts: { 1: 28000, 3: 30000, 5: 32000, 7: 34000 } },
      { name: 'Exam Fee', amounts: { 1: 1500, 3: 1500, 5: 1800, 7: 1800 } },
      { name: 'Library Fee', amounts: { 1: 800, 3: 800, 5: 800, 7: 800 } },
      { name: 'Lab Fee', amounts: { 1: 2000, 3: 2200, 5: 2500, 7: 2500 } },
    ],
  },
};

export const useFeeStructureStore = create((set, get) => ({
  feeStructures: INITIAL_FEE_STRUCTURES,
  programFeeStructures: INITIAL_PROGRAM_FEE_STRUCTURES,

  getProgramFeeStructure(program, semType) {
    return get().programFeeStructures[programFeeKey(program, semType)] || null;
  },

  createProgramFeeStructure(program, semType) {
    set((state) => {
      const k = programFeeKey(program, semType);
      if (state.programFeeStructures[k]) return state;
      return { programFeeStructures: { ...state.programFeeStructures, [k]: { published: false, feeHeads: [] } } };
    });
  },

  addProgramFeeHead(program, semType, headName) {
    set((state) => {
      const k = programFeeKey(program, semType);
      const structure = state.programFeeStructures[k] || { published: false, feeHeads: [] };
      if (structure.feeHeads.some((h) => h.name.toLowerCase() === headName.toLowerCase())) return state;
      return { programFeeStructures: { ...state.programFeeStructures, [k]: { ...structure, feeHeads: [...structure.feeHeads, { name: headName, amounts: {} }] } } };
    });
  },

  removeProgramFeeHead(program, semType, headName) {
    set((state) => {
      const k = programFeeKey(program, semType);
      const structure = state.programFeeStructures[k];
      if (!structure) return state;
      return { programFeeStructures: { ...state.programFeeStructures, [k]: { ...structure, feeHeads: structure.feeHeads.filter((h) => h.name !== headName) } } };
    });
  },

  setProgramFeeAmount(program, semType, headName, sem, amount) {
    set((state) => {
      const k = programFeeKey(program, semType);
      const structure = state.programFeeStructures[k];
      if (!structure) return state;
      const feeHeads = structure.feeHeads.map((h) => (h.name === headName ? { ...h, amounts: { ...h.amounts, [sem]: amount } } : h));
      return { programFeeStructures: { ...state.programFeeStructures, [k]: { ...structure, feeHeads } } };
    });
  },

  publishProgramFeeStructure(program, semType) {
    set((state) => {
      const k = programFeeKey(program, semType);
      const structure = state.programFeeStructures[k];
      if (!structure) return state;
      return { programFeeStructures: { ...state.programFeeStructures, [k]: { ...structure, published: true } } };
    });
  },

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
