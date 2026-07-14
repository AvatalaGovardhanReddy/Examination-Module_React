import { create } from 'zustand';
import { data } from '../data/seed.js';
import { getRegistrationRoster } from '../lib/registration.js';
import { computeSeatNumbers } from '../lib/seatNumbers.js';
import { getSimultaneousSlotIndices } from '../lib/simultaneousSlots.js';

export function seatingKey(examLabel, slotIndex) {
  return `${examLabel}|${slotIndex}`;
}

// The real students registered for this slot's subject — same roster Hall
// Ticket draws on, filtered to whoever is actually appearing for this exam
// code, so Manual Assignment has real names/IDs to drag and check instead
// of a flat headcount. `regDeps` = { eligibilityOverrides, feePayments,
// approvals } threaded through from whichever stores the caller subscribes
// to, so this stays a pure function.
export function getSeatingRoster(slot, examLabel, regDeps) {
  // registrationSubjects assigns each program its own subject list, but
  // still by exam (not per-semester) — so a seating list built only off
  // subjectCodes would also pull in the same program's students from other
  // semesters. Restrict to the slot's own program + semester so the room
  // only fills with students who'd plausibly sit that exact paper.
  const subjectProgram = slot.program || (slot.code.startsWith('CS') ? 'B.E. Computer' : null);
  const subjectSem = subjectProgram ? /Sem\s+(\S+)/.exec(examLabel || '')?.[1] : null;
  return getRegistrationRoster(examLabel, regDeps).filter((r) => r.subjectCodes.includes(slot.code) && (!subjectProgram || r.program === subjectProgram) && (!subjectSem || r.sem === subjectSem));
}

// Lowest unoccupied 1-based seat position in `room`, given the seat
// positions already taken there (from other students' assignment entries).
function nextFreeSeatPos(assignMap, roomName, capacity, excludeStudentId) {
  const taken = new Set(
    Object.entries(assignMap)
      .filter(([id, a]) => id !== excludeStudentId && a.room === roomName)
      .map(([, a]) => a.seatPos),
  );
  for (let pos = 1; pos <= capacity; pos++) {
    if (!taken.has(pos)) return pos;
  }
  return null;
}

export const useSeatingStore = create((set, get) => ({
  selectedSlotIndex: 0,
  // Per exam+slot room+seat assignment, keyed by seatingKey(). Each entry is
  // { room, seatPos } — seatPos is the 1-based physical seat position within
  // that room (distinct from the hall-ticket-style roster seat number
  // computeSeatNumbers produces). Populated lazily (auto-filled by capacity
  // order) the first time a slot is opened, then mutated in place by the
  // interactive seat map, bulk drag/move, and bulk upload — so switching
  // slots or exams never bleeds one session's seating into another's.
  assignments: {},

  changeSlot(index) {
    set({ selectedSlotIndex: index });
  },

  // Rooms already hosting at least one student from a DIFFERENT slot running
  // at the same actual date+time (a simultaneous, different-program exam) —
  // a real exam day splits its rooms across those exams, so a room one of
  // them has already claimed isn't available to the others. Returns a Map
  // of roomName -> the sibling slot's subject name, for messaging.
  getRoomsBusyElsewhere(slots, slotIndex, examLabel) {
    const busy = new Map();
    const assignments = get().assignments;
    getSimultaneousSlotIndices(slots, slotIndex)
      .filter((i) => i !== slotIndex)
      .forEach((i) => {
        const map = assignments[seatingKey(examLabel, i)];
        if (!map) return;
        const subject = slots[i].subject;
        Object.values(map).forEach(({ room }) => {
          if (!busy.has(room)) busy.set(room, subject);
        });
      });
    return busy;
  },

  // Fills every room in capacity order (lowest seat number first), leaving
  // whoever doesn't fit as unassigned. Rooms a simultaneous, different-
  // program exam has already claimed are skipped entirely, so two exams
  // running at the same time never get auto-allocated into the same room.
  autoAllocateSeating(slot, examLabel, slotIndex, slots, regDeps) {
    const roster = getSeatingRoster(slot, examLabel, regDeps);
    const seatNumbers = computeSeatNumbers(roster, examLabel);
    const sorted = [...roster].sort((a, b) => (seatNumbers[a.id] || '').localeCompare(seatNumbers[b.id] || '', undefined, { numeric: true }));
    const busyRooms = slotIndex == null ? new Map() : get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    const availableRooms = data.rooms.filter((r) => !busyRooms.has(r.name));
    const map = {};
    let roomIdx = 0;
    let used = 0;
    for (const s of sorted) {
      while (roomIdx < availableRooms.length && used >= availableRooms[roomIdx].capacity) {
        roomIdx++;
        used = 0;
      }
      if (roomIdx >= availableRooms.length) break;
      map[s.id] = { room: availableRooms[roomIdx].name, seatPos: used + 1 };
      used++;
    }
    return map;
  },

  ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) {
    const key = seatingKey(examLabel, slotIndex);
    let assignMap = get().assignments[key];
    if (!assignMap) {
      assignMap = get().autoAllocateSeating(slot, examLabel, slotIndex, slots, regDeps);
      set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
    }
    return assignMap;
  },

  runAutoAllocate(slot, examLabel, slotIndex, slots, regDeps) {
    const map = get().autoAllocateSeating(slot, examLabel, slotIndex, slots, regDeps);
    set((state) => ({ assignments: { ...state.assignments, [seatingKey(examLabel, slotIndex)]: map } }));
  },

  // Seats only currently-unassigned students into the next available seats,
  // preserving every manual placement already made for this session.
  autoAllocateRemaining(slot, examLabel, slotIndex, slots, regDeps) {
    const roster = getSeatingRoster(slot, examLabel, regDeps);
    const seatNumbers = computeSeatNumbers(roster, examLabel);
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    const availableRooms = data.rooms.filter((r) => !busyRooms.has(r.name));
    const unassigned = roster
      .filter((s) => !assignMap[s.id])
      .sort((a, b) => (seatNumbers[a.id] || '').localeCompare(seatNumbers[b.id] || '', undefined, { numeric: true }));
    let placed = 0;
    let skipped = 0;

    unassigned.forEach((student) => {
      const room = availableRooms.find((r) => nextFreeSeatPos(assignMap, r.name, r.capacity, student.id) != null);
      if (!room) {
        skipped++;
        return;
      }
      assignMap[student.id] = { room: room.name, seatPos: nextFreeSeatPos(assignMap, room.name, room.capacity, student.id) };
      placed++;
    });

    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
    return { placed, skipped };
  },

  // Places as many of the given student IDs into roomName as its remaining
  // capacity allows (already-seated IDs are left alone, and get their own
  // next free seat position); anyone who doesn't fit is reported back as
  // skipped rather than silently dropped. A room a simultaneous,
  // different-program exam already occupies is refused outright (busyWith
  // names that exam).
  assignStudentsToRoom(slot, slotIndex, examLabel, slots, studentIds, roomName, regDeps) {
    const room = data.rooms.find((r) => r.name === roomName);
    if (!room) return { placed: 0, skipped: studentIds.length };
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    if (busyRooms.has(roomName)) return { placed: 0, skipped: studentIds.length, busyWith: busyRooms.get(roomName) };
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    let placed = 0,
      skipped = 0;
    studentIds.forEach((id) => {
      if (assignMap[id]?.room === roomName) return;
      const seatPos = nextFreeSeatPos(assignMap, roomName, room.capacity, id);
      if (seatPos == null) {
        skipped++;
        return;
      }
      assignMap[id] = { room: roomName, seatPos };
      placed++;
    });
    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
    return { placed, skipped };
  },

  // The interactive seat map's own action — assigns exactly one student to
  // exactly one clicked seat position (used when a specific empty tile is
  // clicked and a student is picked/armed for it). Fails gracefully if that
  // seat has been taken in the meantime.
  assignStudentToSeat(slot, slotIndex, examLabel, slots, studentId, roomName, seatPos, regDeps) {
    const room = data.rooms.find((r) => r.name === roomName);
    if (!room) return { ok: false };
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    if (busyRooms.has(roomName)) return { ok: false, busyWith: busyRooms.get(roomName) };
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    const occupant = Object.entries(assignMap).find(([id, a]) => id !== studentId && a.room === roomName && a.seatPos === seatPos);
    if (occupant) return { ok: false, occupiedBy: occupant[0] };
    assignMap[studentId] = { room: roomName, seatPos };
    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
    return { ok: true };
  },

  unassignSeat(slot, slotIndex, examLabel, slots, studentId, regDeps) {
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    delete assignMap[studentId];
    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
  },

  // Every room's occupants (with stable, Hall-Ticket-matching seat numbers
  // AND their physical roomSeatNo position) plus whoever from the roster
  // isn't seated anywhere yet. Rooms already claimed by a simultaneous,
  // different-program exam are flagged via busyWith so the UI can show them
  // as unavailable instead of "Unused". Pure read — does NOT lazily seed the
  // assignment map (that would mutate state during render, which React
  // disallows); callers must ensure the slot's assignment exists first, e.g.
  // via an effect calling ensureSeatingAssignment on slot/exam change.
  computeSeatingAllocation(slot, slotIndex, examLabel, slots, regDeps) {
    const roster = getSeatingRoster(slot, examLabel, regDeps);
    const seatNumbers = computeSeatNumbers(roster, examLabel);
    const assignMap = get().assignments[seatingKey(examLabel, slotIndex)] || {};
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    const withSeatNo = (s, roomSeatNo) => ({ id: s.id, name: s.name, program: s.program, seatNo: seatNumbers[s.id], roomSeatNo });
    const byId = new Map(roster.map((s) => [s.id, s]));
    const rows = data.rooms.map((r) => {
      const occupants = Object.entries(assignMap)
        .filter(([id, a]) => a.room === r.name && byId.has(id))
        .map(([id, a]) => withSeatNo(byId.get(id), a.seatPos))
        .sort((a, b) => a.roomSeatNo - b.roomSeatNo);
      const allocated = occupants.length;
      const available = r.capacity - allocated;
      const status = allocated === 0 ? 'Unused' : available <= 0 ? 'Full' : 'Partial';
      return { room: r.name, capacity: r.capacity, allocated, available, occupants, status, busyWith: allocated === 0 ? busyRooms.get(r.name) || null : null };
    });
    const unassigned = roster
      .filter((s) => !assignMap[s.id])
      .map((s) => withSeatNo(s, null))
      .sort((a, b) => (a.seatNo || '').localeCompare(b.seatNo || '', undefined, { numeric: true }));
    const totalCapacity = data.rooms.reduce((sum, r) => sum + r.capacity, 0);
    return { roster, rows, unassigned, totalCapacity, totalAllocated: roster.length - unassigned.length };
  },
}));
