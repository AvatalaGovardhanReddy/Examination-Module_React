import { data } from '../data/seed.js';

// Deterministic (not real, but reproducible) room split of the named
// students across the actual rooms in data.rooms, so the Room selector
// actually changes who's shown instead of always listing everyone under a
// single hardcoded room.
export function getStudentRoom(index) {
  return data.rooms[index % data.rooms.length].name;
}
export function getAttendanceRoster(room) {
  return data.students.filter((s, i) => getStudentRoom(i) === room);
}

// Same Program Code/Admission Year/Serial Seat Number scheme as Hall Ticket
// and Seating Plan, reimplemented standalone here since In-Exam doesn't
// share Pre-Exam's general computeSeatNumbers — data.students is always the
// fixed Sem IV B.E. Computer roster, so the prefix is just the one fixed
// "COMP/25" rather than a general per-student lookup.
export function getAttendanceSeatNumbers() {
  const sorted = [...data.students].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  const map = {};
  sorted.forEach((s, i) => {
    map[s.id] = `COMP/25/${String(i + 1).padStart(3, '0')}`;
  });
  return map;
}

// Reverse of getAttendanceSeatNumbers() — seat number -> the real student
// who actually holds it. Only seats COMP/25/001 through .../012 correspond
// to one of the 12 real named students; every other seat number (e.g. a
// Bundle Creation sheet range that runs into the hundreds, representing the
// synthetic full-class sheet count) has no real person behind it, so it
// must not be paired with a real student's name.
export function getSeatToStudentMap() {
  const seatNumbers = getAttendanceSeatNumbers();
  const map = {};
  data.students.forEach((s) => {
    map[seatNumbers[s.id]] = s;
  });
  return map;
}

export function attendanceKey(date, session, room) {
  return `${date}|${session}|${room}`;
}

// Pulls straight from `sessions` (useAttendanceStore's state) that
// Attendance writes to on Submit — a room only ever shows here once its
// attendance has actually been submitted, so a booklet number recorded here
// always traces back to a real Attendance entry, not a canned mock row.
export function getAnswerSheetMapping(slot, room, sessions) {
  const roomsToCheck = room === 'All Rooms' ? data.rooms.map((r) => r.name) : [room];
  const mapping = [];
  roomsToCheck.forEach((roomName) => {
    const session = sessions[attendanceKey(slot.date, slot.session, roomName)];
    if (!session || !session.submitted) return;
    getAttendanceRoster(roomName).forEach((s) => {
      const entry = session.entries[s.id];
      if (!entry) return;
      mapping.push({ student: s, room: roomName, entry, verified: session.verified });
    });
  });
  return mapping;
}
