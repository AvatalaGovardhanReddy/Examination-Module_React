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

export const useSeatingStore = create((set, get) => ({
  selectedSlotIndex: 0,
  manualMode: false,
  selectedIds: new Set(),
  // Per exam+slot room assignment, keyed by seatingKey(). Populated lazily
  // (auto-filled by capacity order) the first time a slot is opened, then
  // mutated in place by manual drag/drop, checkbox bulk-move, and bulk
  // upload — so switching slots or exams never bleeds one session's seating
  // into another's.
  assignments: {},

  changeSlot(index) {
    set({ selectedSlotIndex: index, manualMode: false, selectedIds: new Set() });
  },
  toggleManualMode() {
    set((state) => ({ manualMode: !state.manualMode, selectedIds: new Set() }));
  },
  toggleSelect(id) {
    set((state) => {
      const next = new Set(state.selectedIds);
      next.has(id) ? next.delete(id) : next.add(id);
      return { selectedIds: next };
    });
  },
  toggleSelectAll(ids, checked) {
    set((state) => {
      const next = new Set(state.selectedIds);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      return { selectedIds: next };
    });
  },
  clearSelection() {
    set({ selectedIds: new Set() });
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
        Object.values(map).forEach((roomName) => {
          if (!busy.has(roomName)) busy.set(roomName, subject);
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
      map[s.id] = availableRooms[roomIdx].name;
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

  // Places as many of the given student IDs into roomName as its remaining
  // capacity allows (already-seated IDs are left alone); anyone who doesn't
  // fit is reported back as skipped rather than silently dropped. A room a
  // simultaneous, different-program exam already occupies is refused
  // outright (busyWith names that exam).
  assignStudentsToRoom(slot, slotIndex, examLabel, slots, studentIds, roomName, regDeps) {
    const room = data.rooms.find((r) => r.name === roomName);
    if (!room) return { placed: 0, skipped: studentIds.length };
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    if (busyRooms.has(roomName)) return { placed: 0, skipped: studentIds.length, busyWith: busyRooms.get(roomName) };
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    let freeSeats = room.capacity - Object.values(assignMap).filter((r) => r === roomName).length;
    let placed = 0,
      skipped = 0;
    studentIds.forEach((id) => {
      if (assignMap[id] === roomName) return;
      if (freeSeats <= 0) {
        skipped++;
        return;
      }
      assignMap[id] = roomName;
      freeSeats--;
      placed++;
    });
    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
    return { placed, skipped };
  },

  unassignSeat(slot, slotIndex, examLabel, slots, studentId, regDeps) {
    const key = seatingKey(examLabel, slotIndex);
    const assignMap = { ...get().ensureSeatingAssignment(slot, slotIndex, examLabel, slots, regDeps) };
    delete assignMap[studentId];
    set((state) => ({ assignments: { ...state.assignments, [key]: assignMap } }));
  },

  // Every room's occupants (with stable, Hall-Ticket-matching seat numbers)
  // plus whoever from the roster isn't seated anywhere yet. Rooms already
  // claimed by a simultaneous, different-program exam are flagged via
  // busyWith so the UI can show them as unavailable instead of "Unused".
  // Pure read — does NOT lazily seed the assignment map (that would mutate
  // state during render, which React disallows); callers must ensure the
  // slot's assignment exists first, e.g. via an effect calling
  // ensureSeatingAssignment on slot/exam change.
  computeSeatingAllocation(slot, slotIndex, examLabel, slots, regDeps) {
    const roster = getSeatingRoster(slot, examLabel, regDeps);
    const seatNumbers = computeSeatNumbers(roster, examLabel);
    const assignMap = get().assignments[seatingKey(examLabel, slotIndex)] || {};
    const busyRooms = get().getRoomsBusyElsewhere(slots, slotIndex, examLabel);
    const withSeatNo = (s) => ({ id: s.id, name: s.name, program: s.program, seatNo: seatNumbers[s.id] });
    const byId = new Map(roster.map((s) => [s.id, s]));
    const rows = data.rooms.map((r) => {
      const occupants = Object.keys(assignMap)
        .filter((id) => assignMap[id] === r.name && byId.has(id))
        .map((id) => withSeatNo(byId.get(id)))
        .sort((a, b) => (a.seatNo || '').localeCompare(b.seatNo || '', undefined, { numeric: true }));
      const allocated = occupants.length;
      const available = r.capacity - allocated;
      const status = allocated === 0 ? 'Unused' : available <= 0 ? 'Full' : 'Partial';
      return { room: r.name, capacity: r.capacity, allocated, available, occupants, status, busyWith: allocated === 0 ? busyRooms.get(r.name) || null : null };
    });
    const unassigned = roster
      .filter((s) => !assignMap[s.id])
      .map(withSeatNo)
      .sort((a, b) => (a.seatNo || '').localeCompare(b.seatNo || '', undefined, { numeric: true }));
    const totalCapacity = data.rooms.reduce((sum, r) => sum + r.capacity, 0);
    return { roster, rows, unassigned, totalCapacity, totalAllocated: roster.length - unassigned.length };
  },
}));
