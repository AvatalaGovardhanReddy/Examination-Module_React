// Shared "DD Mon YYYY" date parsing (the display format used everywhere in
// this app — Timetable slots, exam dates, etc.) plus a single fictional
// "today" for the whole demo. The seeded Sem IV exam runs 10-20 Apr 2026;
// the real system clock is nowhere near that, so registration-window/
// cutoff comparisons need their own fixed reference point rather than
// Date.now() — otherwise every deadline in this feature would already be in
// the past no matter when someone actually opens the app. Update this one
// constant to move "now" for the whole demo.
const MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

export function parseDisplayDate(displayDate) {
  if (!displayDate) return null;
  const [day, mon, year] = String(displayDate).split(' ');
  if (!(mon in MONTHS)) return null;
  return new Date(Number(year), MONTHS[mon], Number(day));
}

// Sits inside the seeded Sem IV Fee Structure's registration window (opens
// 01 Mar, closes 20 Mar) but before the exam itself starts (10 Apr) — late
// fee is already active by default so that state is visible without any
// setup, while payment (with fine) is still allowed since the exam is
// weeks away.
export const DEMO_TODAY = new Date(2026, 2, 28);

export function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

const MONTH_NAMES = Object.keys(MONTHS);

// "DD Mon YYYY" <-> the "YYYY-MM-DD" a native <input type="date"> needs —
// used wherever a registration-window date is edited in a form.
export function toISODate(displayDate) {
  const d = parseDisplayDate(displayDate);
  if (!d) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function fromISODate(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${String(d).padStart(2, '0')} ${MONTH_NAMES[m - 1]} ${y}`;
}
