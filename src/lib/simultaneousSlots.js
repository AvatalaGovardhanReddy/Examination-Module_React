// "10:00 - 12:00" -> { start: 600, end: 720 } (minutes since midnight), used
// to detect real overlaps regardless of the Morning/Afternoon session label.
export function parseSlotTimeRange(timeStr) {
  const parts = (timeStr || '').split('-').map((t) => t.trim());
  const toMinutes = (t) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
  };
  return { start: toMinutes(parts[0]), end: toMinutes(parts[1]) };
}

// Every timetable slot index that runs at the same actual date+time as the
// given one — since a real exam day schedules many programs' papers side by
// side, several slot indices can share a date/session while genuinely
// overlapping in time. Seating and Invigilator both use this so "one room,
// one exam at a time" and "one invigilator, one room at a time" hold across
// those simultaneous slots, not just within a single slot index. `slots` is
// passed in (rather than imported) so callers always check against the
// LIVE, possibly-Timetable-edited slot list, not a static snapshot.
export function getSimultaneousSlotIndices(slots, slotIndex) {
  const target = slots[slotIndex];
  if (!target) return [slotIndex];
  const targetRange = parseSlotTimeRange(target.time);
  return slots.reduce((acc, s, i) => {
    if (s.date !== target.date) return acc;
    if (i === slotIndex) {
      acc.push(i);
      return acc;
    }
    const range = parseSlotTimeRange(s.time);
    if ([targetRange.start, targetRange.end, range.start, range.end].some(Number.isNaN)) return acc;
    if (targetRange.start < range.end && range.start < targetRange.end) acc.push(i);
    return acc;
  }, []);
}
