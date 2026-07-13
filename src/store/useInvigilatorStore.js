import { create } from 'zustand';
import { data } from '../data/seed.js';
import { getSimultaneousSlotIndices } from '../lib/simultaneousSlots.js';

export function findFaculty(facultyId) {
  return data.faculty.find((f) => f.id === facultyId);
}

// Seeds a slot's default duty roster: every room gets one faculty member via
// a deterministic round-robin offset by slot index (so different slots get
// different default assignments), except the last two rooms — both seeded
// fully unassigned, so there's always more than one open room to demo
// Assign Invigilator against instead of just one. The round-robin pool is
// capped at the original 12 faculty (not data.faculty.length) so F13-F16
// are never auto-seeded into any room/slot — they stay free across every
// session, giving Assign Invigilator a reliable set of non-greyed-out
// checkboxes for a live "assign someone" demo instead of everyone already
// being double-booked by the round-robin.
const AUTO_SEED_FACULTY_COUNT = 12;
const UNASSIGNED_ROOM_COUNT = 2;

function seedAssignments(slotIndex) {
  const totalRooms = data.rooms.length;
  return data.rooms.map((r, i) => {
    if (i >= totalRooms - UNASSIGNED_ROOM_COUNT) return { room: r.name, facultyIds: [], status: 'Not Assigned' };
    const faculty = data.faculty[(i + slotIndex) % AUTO_SEED_FACULTY_COUNT];
    return { room: r.name, facultyIds: [faculty.id], status: 'Confirmed' };
  });
}

export const useInvigilatorStore = create((set, get) => ({
  selectedSlotIndex: 0,
  // Which room Status the duty chart table is narrowed to ('' = all).
  statusFilter: '',
  // Keyed by exam-slot index (not exam-qualified — a pre-existing quirk
  // preserved as-is, matching Seating/Invigilator both being hardcoded to
  // the Sem IV timetable regardless of which exam is globally selected).
  duty: {},

  changeSlot(index) {
    set({ selectedSlotIndex: index, statusFilter: '' });
  },
  setStatusFilter(value) {
    set({ statusFilter: value });
  },

  // Pure read — returns the seeded default if not yet ensured, without
  // mutating state (safe to call during render).
  getAssignments(slotIndex) {
    return get().duty[slotIndex] || seedAssignments(slotIndex);
  },

  // Mutating: seeds this slot's duty roster into state if it doesn't exist
  // yet. Call from an effect, not during render.
  ensureAssignments(slotIndex) {
    if (!get().duty[slotIndex]) {
      set((state) => ({ duty: { ...state.duty, [slotIndex]: seedAssignments(slotIndex) } }));
    }
  },

  // Every room assignment across every timetable slot that runs at the same
  // actual date+time as slotIndex — a faculty member can't invigilate two of
  // them simultaneously just because they're different subjects.
  getSimultaneousAssignments(slots, slotIndex) {
    return getSimultaneousSlotIndices(slots, slotIndex).flatMap((i) => get().getAssignments(i).map((a) => ({ ...a, slotIndex: i, subject: slots[i].subject })));
  },

  unassignInvigilator(slotIndex, room, facultyId) {
    set((state) => {
      const assignments = (state.duty[slotIndex] || seedAssignments(slotIndex)).map((a) => {
        if (a.room !== room) return a;
        const facultyIds = a.facultyIds.filter((id) => id !== facultyId);
        return { ...a, facultyIds, status: facultyIds.length === 0 ? 'Not Assigned' : a.status };
      });
      return { duty: { ...state.duty, [slotIndex]: assignments } };
    });
  },

  // Assigns each checked facultyId to `room`, skipping anyone already there
  // or clashing with a simultaneous assignment (defense-in-depth — the UI
  // already disables those checkboxes). Returns { added: [names], skipped:
  // [reasons] }.
  assignFaculty(slots, slotIndex, room, facultyIds) {
    const allAssignments = get().getSimultaneousAssignments(slots, slotIndex);
    const added = [];
    const skipped = [];
    const currentRoomAssignment = get().getAssignments(slotIndex).find((x) => x.room === room);
    facultyIds.forEach((facultyId) => {
      if (currentRoomAssignment && currentRoomAssignment.facultyIds.includes(facultyId)) {
        skipped.push(`${findFaculty(facultyId).name} (already in ${room})`);
        return;
      }
      const clash = allAssignments.find((x) => !(x.slotIndex === slotIndex && x.room === room) && x.facultyIds.includes(facultyId));
      if (clash) {
        skipped.push(`${findFaculty(facultyId).name} (already in ${clash.room}${clash.slotIndex !== slotIndex ? ` — ${clash.subject}` : ''})`);
        return;
      }
      added.push(facultyId);
    });
    if (added.length) {
      set((state) => {
        const assignments = (state.duty[slotIndex] || seedAssignments(slotIndex)).map((a) => {
          if (a.room !== room) return a;
          const facultyIds = [...a.facultyIds, ...added];
          return { ...a, facultyIds, status: a.status === 'Not Assigned' ? 'Confirmed' : a.status };
        });
        return { duty: { ...state.duty, [slotIndex]: assignments } };
      });
    }
    return { added: added.map((id) => findFaculty(id).name), skipped };
  },

  publishDutyChart(slotIndex) {
    set((state) => {
      const assignments = (state.duty[slotIndex] || seedAssignments(slotIndex)).map((a) => (a.status === 'Pending' ? { ...a, status: 'Confirmed' } : a));
      return { duty: { ...state.duty, [slotIndex]: assignments } };
    });
  },
}));
