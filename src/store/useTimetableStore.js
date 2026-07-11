import { create } from 'zustand';
import { initialExamTimetables } from '../data/examTimetables.js';
import { parseSlotTimeRange } from '../lib/simultaneousSlots.js';

export const useTimetableStore = create((set, get) => ({
  slotsByExam: initialExamTimetables,

  getSlots(examLabel) {
    return get().slotsByExam[examLabel] || [];
  },

  // Block an exact duplicate entry (same Date, Session, Subject, Time and
  // Duration), then block a time clash only against another slot for the
  // SAME program — those exams share students, so they genuinely can't
  // overlap. Different programs (different students, different rooms) can
  // and do run at the same time on a real exam day, so they're never
  // blocked against each other here. Slots with no program info at all
  // (legacy/un-tagged) fall back to the old "block any overlap" behavior.
  // Returns an error message string on failure, or null on success.
  addSlot(examLabel, slot) {
    const slots = get().slotsByExam[examLabel] || [];
    const exactDuplicate = slots.find((s) => s.date === slot.date && s.session === slot.session && s.code === slot.code && s.time === slot.time && s.duration === slot.duration);
    if (exactDuplicate) {
      return 'Duplicate timetable entry. An exam with the same Date, Session, Subject, Time, and Duration already exists. Please modify the details before adding the slot.';
    }
    const overlapping = slots.find((s) => {
      if (s.date !== slot.date) return false;
      if (slot.program && s.program && s.program !== slot.program) return false;
      const a = parseSlotTimeRange(slot.time);
      const b = parseSlotTimeRange(s.time);
      if ([a.start, a.end, b.start, b.end].some(Number.isNaN)) return false;
      return a.start < b.end && b.start < a.end;
    });
    if (overlapping) {
      return `This time (${slot.time}) overlaps with ${overlapping.subject} (${overlapping.code}) already scheduled ${overlapping.date} at ${overlapping.time}${slot.program && slot.program === overlapping.program ? ` for ${slot.program}` : ''}. Students of the same program cannot sit two exams at once.`;
    }
    set((state) => ({ slotsByExam: { ...state.slotsByExam, [examLabel]: [...(state.slotsByExam[examLabel] || []), slot] } }));
    return null;
  },

  // Only an unpublished ("Scheduled") slot can be removed outright — once a
  // slot is Published, Hall Ticket and Seating Plan may already depend on
  // it, so pulling it here would silently break those pages.
  removeSlot(examLabel, index) {
    set((state) => {
      const slots = state.slotsByExam[examLabel] || [];
      const slot = slots[index];
      if (!slot || slot.published !== false) return state;
      const next = [...slots];
      next.splice(index, 1);
      return { slotsByExam: { ...state.slotsByExam, [examLabel]: next } };
    });
  },

  publishAll(examLabel) {
    set((state) => ({
      slotsByExam: {
        ...state.slotsByExam,
        [examLabel]: (state.slotsByExam[examLabel] || []).map((s) => ({ ...s, published: true })),
      },
    }));
  },
}));
