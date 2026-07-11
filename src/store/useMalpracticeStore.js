import { create } from 'zustand';
import { data } from '../data/seed.js';

export const useMalpracticeStore = create((set) => ({
  cases: data.malpracticeCases,

  addCase({ student, subject, type, remarks }) {
    const typeClass = type === 'Malpractice' || type === 'Court Case' ? 'badge-danger' : 'badge-warning';
    set((state) => ({
      cases: [{ date: 'Today', student, subject, type, typeClass, remarks: remarks || 'No remarks provided', status: 'Under Review', statusClass: 'badge-warning' }, ...state.cases],
    }));
  },

  resolveCase(index) {
    set((state) => ({
      cases: state.cases.map((c, i) => (i === index ? { ...c, status: 'Resolved', statusClass: 'badge-info' } : c)),
    }));
  },
}));
