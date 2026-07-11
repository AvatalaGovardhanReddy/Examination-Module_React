import { getProgramCode } from '../data/programs.js';

// Semester -> which year of a 4-year B.E. program a student is in (I/II =
// Year 1, III/IV = Year 2, V/VI = Year 3, VII/VIII = Year 4), used to derive
// a plausible admission year for the Seat Number.
export const SEM_TO_YEAR_OF_STUDY = { I: 1, II: 1, III: 2, IV: 2, V: 3, VI: 3, VII: 4, VIII: 4 };

export function getExamYear(examLabel) {
  const m = /\d{4}/.exec(examLabel || '');
  return m ? Number(m[0]) : new Date().getFullYear();
}

// "COMP/25/001" — program code / 2-digit admission year (derived from the
// exam's year minus how many years into the program this semester is) /
// 3-digit serial within that program+admission-year batch. Serials are
// assigned in stable student-ID order so the same student always gets the
// same seat number on every render. Must be computed over the FULL
// unfiltered roster (not a Program/Sem-filtered subset) — otherwise every
// filtered subgroup's counter resets to 1 and seat numbers become unstable.
export function computeSeatNumbers(students, examLabel) {
  const examYear = getExamYear(examLabel);
  const sorted = [...students].sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
  const counters = {};
  const map = {};
  sorted.forEach((s) => {
    const code = getProgramCode(s.program) || 'GEN';
    const yearOfStudy = SEM_TO_YEAR_OF_STUDY[s.sem] || 1;
    const admissionYearShort = String(examYear - (yearOfStudy - 1)).slice(-2);
    const key = `${code}/${admissionYearShort}`;
    counters[key] = (counters[key] || 0) + 1;
    map[s.id] = `${key}/${String(counters[key]).padStart(3, '0')}`;
  });
  return map;
}

// Deterministic hall-ticket-style identifier derived straight from a seat
// number (e.g. "COMP/25/076" -> "HT-076"), in the same "HT-<id>" shape
// hallTicket.js's downloadHallTicket uses for real students ("HT-" +
// student.id) — Bundle/Marks Entry rows aren't necessarily backed by a real
// data.students record (see MarksEntry.jsx's DISPLAY_NAME_POOL), so there's
// no student.id to build that number from, but the seat's own serial reads
// the same way and stays stable so Scrutiny can identify a specific
// seat/student when raising a complaint.
export function hallTicketNoForSeat(seatNo) {
  return 'HT-' + String(seatNo || '').split('/').pop();
}
