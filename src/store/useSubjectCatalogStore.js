import { create } from 'zustand';
import { examSubjectCatalog } from '../data/examTimetables.js';

// examTimetables.js's examSubjectCatalog is the shared source of truth for
// which subjects an exam offers — read by Fee Structure, Registration's Exam
// Form panel, the student Exam Registration page, and Timetable's Add Slot.
// It started life as a plain static export ("Never mutated — static"); this
// store wraps the exact same seed data so every one of those pages can pick
// up a subject added from Fee Structure without maintaining separate copies.
export const useSubjectCatalogStore = create((set, get) => ({
  catalogs: examSubjectCatalog,

  getSubjects(examLabel) {
    return get().catalogs[examLabel] || [];
  },

  // Returns an error string (and leaves state untouched) if the code is
  // already taken for this exam; otherwise appends the subject and returns
  // null, matching this app's other add-with-validation actions (e.g.
  // useTimetableStore.addSlot).
  addSubject(examLabel, subject) {
    let error = null;
    set((state) => {
      const existing = state.catalogs[examLabel] || [];
      if (existing.some((s) => s.code === subject.code)) {
        error = `A subject with code "${subject.code}" already exists for this exam`;
        return state;
      }
      return { catalogs: { ...state.catalogs, [examLabel]: [...existing, subject] } };
    });
    return error;
  },
}));
