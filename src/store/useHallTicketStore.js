import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';

// Which Program/Sem the (Exam Branch) Hall Tickets table is narrowed to
// ('' = all); irrelevant to a logged-in student, whose table always shows
// their own tickets only.
export const useHallTicketStore = create((set) => ({
  programFilter: '',
  semFilter: '',
  // Per-exam list of student ids whose hall ticket has been bulk-generated
  // via "Generate All" — lets Exam Branch finalize an entire batch in one
  // administrative action instead of waiting on each student's individual
  // self-service "Confirm Registration" click on their own portal (see
  // HallTicket.jsx's `approved` check, which accepts either as sufficient).
  generatedByExam: {},
  setProgramFilter(value) {
    set({ programFilter: value });
  },
  setSemFilter(value) {
    set({ semFilter: value });
  },
  generateAll(examLabel, studentIds) {
    set((state) => {
      const existing = state.generatedByExam[examLabel] || [];
      const merged = [...new Set([...existing, ...studentIds])];
      return { generatedByExam: { ...state.generatedByExam, [examLabel]: merged } };
    });
  },
}));

let lastExamLabel = useAuthStore.getState().currentExamLabel;
useAuthStore.subscribe((state) => {
  if (state.currentExamLabel !== lastExamLabel) {
    lastExamLabel = state.currentExamLabel;
    useHallTicketStore.setState({ programFilter: '', semFilter: '' });
  }
});
