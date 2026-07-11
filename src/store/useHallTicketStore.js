import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';

// Which Program/Sem the (Exam Branch) Hall Tickets table is narrowed to
// ('' = all); irrelevant to a logged-in student, whose table always shows
// their own tickets only.
export const useHallTicketStore = create((set) => ({
  programFilter: '',
  semFilter: '',
  setProgramFilter(value) {
    set({ programFilter: value });
  },
  setSemFilter(value) {
    set({ semFilter: value });
  },
}));

let lastExamLabel = useAuthStore.getState().currentExamLabel;
useAuthStore.subscribe((state) => {
  if (state.currentExamLabel !== lastExamLabel) {
    lastExamLabel = state.currentExamLabel;
    useHallTicketStore.setState({ programFilter: '', semFilter: '' });
  }
});
