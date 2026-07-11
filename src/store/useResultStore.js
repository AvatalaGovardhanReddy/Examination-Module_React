import { create } from 'zustand';

// Sem IV is the live, still-in-progress exam; Sem III is already fully
// declared (real per-student data in data.examResults) — switching to it
// shows a genuinely finalized historical result instead of a placeholder.
export const RESULT_EXAM_SESSIONS = [
  { id: 'Sem IV Regular Apr 2026', live: true },
  { id: 'Sem III Regular Dec 2024', live: false },
];

export const useResultStore = create((set) => ({
  selectedResultExam: RESULT_EXAM_SESSIONS[0].id,
  // Which subject the Result Review "All Student Marks" list is narrowed to
  // ('' = all subjects, all students, sorted highest to lowest).
  resultReviewSubjectFilter: '',
  // Flips true once the Exam Branch actually clicks "Publish Result" — read
  // by the student's "My Result" page so it shows a real "not declared yet"
  // state for the live exam instead of a result that doesn't exist yet.
  resultDeclaredSemIV: false,

  changeResultExam(value) {
    set({ selectedResultExam: value, resultReviewSubjectFilter: '' });
  },
  filterResultReviewSubject(value) {
    set({ resultReviewSubjectFilter: value });
  },
  publishResult() {
    set({ resultDeclaredSemIV: true });
  },
}));
