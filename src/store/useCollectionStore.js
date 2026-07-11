import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';

export const useCollectionStore = create((set) => ({
  selectedSlotIndex: 0,
  // Which room Status the collection table is narrowed to ('' = all).
  statusFilter: '',

  // Also switches the shared currentExamLabel (same cross-store pattern as
  // Exam Creation's createExam/deleteExam) since Collection's exam picker is
  // the same global exam, not a page-local one.
  changeExam(examLabel) {
    useAuthStore.getState().openExam(examLabel);
    set({ selectedSlotIndex: 0, statusFilter: '' });
  },
  changeSlot(index) {
    set({ selectedSlotIndex: index });
  },
  setStatusFilter(value) {
    set({ statusFilter: value });
  },
}));
