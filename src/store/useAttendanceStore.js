import { create } from 'zustand';
import { getAttendanceSeatNumbers } from '../lib/attendance.js';

// Answer Sheet # follows the same seat-number-derived numbering used on
// Post-Exam's Marks Entry (seat COMP/25/0xx -> AS-0xx), so a student's
// booklet number is consistent everywhere it's shown, not an arbitrary
// separately-numbered value.
const SEAT_NUMBERS = getAttendanceSeatNumbers();
function seatDerivedSheet(studentId) {
  const seatNo = SEAT_NUMBERS[studentId];
  return seatNo ? `AS-${seatNo.split('/').pop()}` : '';
}

// Keyed by date|session|room so switching slot/room and coming back keeps
// whatever was entered, instead of resetting on every render. Lab 101/102
// for the first slot come pre-submitted (as if invigilators already ran
// that session) — Lab 101 is Verified, Lab 102 still Pending, so Answer
// Sheet Capture has real mapped data in both states to filter on without
// first having to visit Attendance.
const INITIAL_SESSIONS = {
  '10 Apr 2026|Morning|Lab 101': {
    submitted: true,
    verified: true,
    entries: {
      S001: { status: 'Present', sheet: seatDerivedSheet('S001'), suppl: '' },
      S009: { status: 'Present', sheet: seatDerivedSheet('S009'), suppl: '' },
    },
  },
  '10 Apr 2026|Morning|Lab 102': {
    submitted: true,
    verified: false,
    entries: {
      S002: { status: 'Present', sheet: seatDerivedSheet('S002'), suppl: '' },
      S010: { status: 'Present', sheet: seatDerivedSheet('S010'), suppl: '' },
    },
  },
};

function seedSession(roster) {
  return { submitted: false, verified: false, entries: Object.fromEntries(roster.map((s) => [s.id, { status: 'Present', sheet: seatDerivedSheet(s.id), suppl: '' }])) };
}

export const useAttendanceStore = create((set, get) => ({
  selectedSlotIndex: 0,
  selectedRoom: null,
  sessions: INITIAL_SESSIONS,

  changeSlot(index) {
    set({ selectedSlotIndex: index });
  },
  changeRoom(room) {
    set({ selectedRoom: room });
  },

  // Pure read — returns the seeded default if not yet ensured, without
  // mutating state (safe to call during render).
  getSession(key, roster) {
    return get().sessions[key] || seedSession(roster);
  },

  // Mutating: seeds this room/session's default roster into state if it
  // doesn't exist yet. Call from an effect, not during render.
  ensureSession(key, roster) {
    if (!get().sessions[key]) {
      set((state) => ({ sessions: { ...state.sessions, [key]: seedSession(roster) } }));
    }
  },

  submitAttendance(key, entries) {
    set((state) => ({ sessions: { ...state.sessions, [key]: { ...state.sessions[key], entries, submitted: true } } }));
  },

  verifyAttendance(key) {
    set((state) => ({ sessions: { ...state.sessions, [key]: { ...state.sessions[key], verified: true } } }));
  },
}));
