import { data } from '../data/seed.js';

// Standalone Collection pages in the old app don't load pre-exam.js, so the
// other exams' timetables are duplicated here in a light "date/subject/code"
// shape — this page's per-room counts are already synthetic, not real
// registered students, so only the subject list actually needs to match.
// A frozen snapshot (not derived live from the Timetable store), matching
// the old app's `const IN_EXAM_TIMETABLES = {...}` computed once at load.
export const IN_EXAM_TIMETABLES = {
  'Sem IV Regular Apr 2026': data.timetableSlots.filter((s) => s.program === 'B.E. Computer' || !s.program),
  'Sem VI Regular Apr 2026': [
    { date: '08 Apr 2026', session: 'Morning', subject: 'Machine Learning', code: 'CS601' },
    { date: '10 Apr 2026', session: 'Morning', subject: 'Cloud Computing', code: 'CS602' },
    { date: '12 Apr 2026', session: 'Morning', subject: 'Big Data Analytics', code: 'CS603' },
    { date: '14 Apr 2026', session: 'Morning', subject: 'Internet of Things', code: 'CS604' },
    { date: '16 Apr 2026', session: 'Morning', subject: 'Deep Learning', code: 'CS605' },
    { date: '18 Apr 2026', session: 'Morning', subject: 'Blockchain Technology', code: 'CS606' },
  ],
  'Sem II Supplementary Jan 2026': [
    { date: '12 Jan 2026', session: 'Morning', subject: 'Mathematics I', code: 'SUP101' },
    { date: '14 Jan 2026', session: 'Morning', subject: 'Physics', code: 'SUP102' },
    { date: '16 Jan 2026', session: 'Morning', subject: 'Chemistry', code: 'SUP103' },
    { date: '18 Jan 2026', session: 'Afternoon', subject: 'English', code: 'SUP104' },
  ],
};

// Collection only covers each exam's own theory papers — this module is
// scoped to a fixed synthetic room-count model (not real registered
// students), so switching exams changes which subjects/dates are offered
// but not how the per-room numbers are derived.
export function getCollectionSlots(examLabel) {
  return IN_EXAM_TIMETABLES[examLabel] || IN_EXAM_TIMETABLES['Sem IV Regular Apr 2026'];
}

// Deterministic (not real, but reproducible) per-room counts, varied a
// little by slot index so switching subjects isn't just the same 5 rows
// relabelled — Lecture Hall A drops one sheet on every other subject so the
// Mismatch status/filter has something real to show.
const COLLECTION_ROOM_BASELINE = { 'Lab 101': 30, 'Lab 102': 28, 'Lecture Hall A': 60, 'Lecture Hall B': 60, 'Seminar Hall': 70 };

export function getCollectionRows(slotIndex) {
  return Object.entries(COLLECTION_ROOM_BASELINE).map(([room, baseline]) => {
    const present = Math.max(0, baseline - (slotIndex % 3));
    const mismatchHere = room === 'Lecture Hall A' && slotIndex % 2 === 0;
    const collected = mismatchHere ? present - 1 : present;
    const verified = collected === present;
    return { room, present, collected, verified, status: verified ? 'Verified' : 'Mismatch' };
  });
}
