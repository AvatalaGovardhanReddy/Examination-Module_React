import { data } from './seed.js';
import { eligibilityExams } from './eligibilityExams.js';
import { computeSeatNumbers } from '../lib/seatNumbers.js';
import { useSeatingStore, seatingKey } from '../store/useSeatingStore.js';
import { useTimetableStore } from '../store/useTimetableStore.js';

// ============================================================
// RESULT AGGREGATION — literal port of js/data.js's result-aggregation
// section. Shared by D-Form, Result Processing / Result Freeze / Result
// Declaration and Marks Memo so every page that summarizes an exam's
// outcome counts and grades the same real students from data.examResults
// instead of each page inventing its own unrelated placeholder totals.
// ============================================================
export const PASS_MARK = 40;
export const GRADE_POINTS = { 'A+': 10, A: 9, 'B+': 8, B: 7, C: 6, D: 5, F: 0 };

export function markToGrade(mark) {
  if (mark >= 90) return 'A+';
  if (mark >= 80) return 'A';
  if (mark >= 70) return 'B+';
  if (mark >= 60) return 'B';
  if (mark >= 50) return 'C';
  if (mark >= PASS_MARK) return 'D';
  return 'F';
}

// Per-student SGPA from their real subject marks/credits (one exam only).
export function computeStudentResult(student, subjects) {
  let creditSum = 0,
    pointSum = 0;
  const subjectResults = subjects
    .filter((sub) => student.marks[sub.code] !== undefined)
    .map((sub) => {
      const mark = student.marks[sub.code];
      const grade = markToGrade(mark);
      creditSum += sub.credits;
      pointSum += sub.credits * GRADE_POINTS[grade];
      return { code: sub.code, name: sub.name, credits: sub.credits, mark, grade };
    });
  const sgpa = creditSum ? Math.round((pointSum / creditSum) * 100) / 100 : 0;
  const failed = subjectResults.some((r) => r.grade === 'F');
  return { subjectResults, sgpa, failed };
}

// Real cumulative GPA: the standard credit-weighted average grade point
// across every exam this demo has actual per-student marks for (Sem III
// Regular Dec 2024 + Sem IV Regular Apr 2026, the same 10-student cohort
// before/after advancing a semester) — not just SGPA copied over, since a
// student's CGPA should genuinely differ from their latest SGPA.
export function computeCumulativeGPA(studentId) {
  let creditSum = 0,
    pointSum = 0;
  ['Sem III Regular Dec 2024', 'Sem IV Regular Apr 2026'].forEach((examLabel) => {
    const exam = data.examResults[examLabel];
    const student = exam && exam.students.find((s) => s.id === studentId);
    if (!student) return;
    const result = computeStudentResult(student, exam.subjects);
    result.subjectResults.forEach((r) => {
      creditSum += r.credits;
      pointSum += r.credits * GRADE_POINTS[r.grade];
    });
  });
  return creditSum ? Math.round((pointSum / creditSum) * 100) / 100 : 0;
}

export function getExamResultSummary(examLabel) {
  const exam = data.examResults[examLabel] || data.examResults['Sem IV Regular Apr 2026'];
  const studentResults = exam.students.map((s) => ({ id: s.id, name: s.name, ...computeStudentResult(s, exam.subjects) }));
  const subjectStats = exam.subjects.map((sub) => {
    const entries = exam.students.filter((s) => s.marks[sub.code] !== undefined).map((s) => ({ name: s.name, mark: s.marks[sub.code] }));
    const total = entries.length;
    const pass = entries.filter((e) => e.mark >= PASS_MARK).length;
    const topper = entries.reduce((best, e) => (!best || e.mark > best.mark ? e : best), null);
    return {
      code: sub.code,
      name: sub.name,
      total,
      pass,
      fail: total - pass,
      passPercent: total ? Math.round((pass / total) * 1000) / 10 : 0,
      topperName: topper ? topper.name : '—',
      topperMarks: topper ? topper.mark : '—',
    };
  });
  const totalStudents = studentResults.length;
  const passCount = studentResults.filter((s) => !s.failed).length;
  const failCount = totalStudents - passCount;
  return {
    exam,
    studentResults,
    subjectStats,
    totalStudents,
    passCount,
    failCount,
    passPercent: totalStudents ? Math.round((passCount / totalStudents) * 1000) / 10 : 0,
  };
}

// Builds a studentSemData-shaped result from this student's real marks in
// data.examResults, once resultDeclaredSemIV is true — so "My Result" shows
// the same numbers Result Processing/Freeze/Declaration produced, not a
// pre-baked fake grade card for an exam that's still in progress.
export function getLiveSemIVResult(studentId) {
  const examLabel = 'Sem IV Regular Apr 2026';
  const exam = data.examResults[examLabel];
  const student = exam && exam.students.find((s) => s.id === studentId);
  if (!student) return null;
  const result = computeStudentResult(student, exam.subjects);
  return {
    label: 'Sem IV (2nd Year)',
    subjects: result.subjectResults.map((r) => ({ code: r.code, name: r.name, max: 100, obtained: r.mark, grade: r.grade, credits: r.credits })),
    sgpa: result.sgpa.toFixed(2),
    cgpa: computeCumulativeGPA(studentId).toFixed(2),
    failed: result.failed,
  };
}

// Real per-student seat assignment — distinct from the EB Seating Plan
// page's computeSeatingAllocation() (pre-exam.js port), which allocates by
// the large data.subjects[].verifiedSheets placeholder count, not the real
// roster. This fills data.rooms in order with the real students registered
// for a subject (from data.examResults), assigning each one an actual room
// and seat number, so a specific student can look up exactly where they sit.
export function computeRealSeatingAllocation(examLabel, subjectCode) {
  const exam = data.examResults[examLabel] || data.examResults['Sem IV Regular Apr 2026'];
  const subject = exam.subjects.find((s) => s.code === subjectCode) || exam.subjects[0];
  const takingStudents = exam.students.filter((s) => s.marks[subject.code] !== undefined);
  // Real seat numbers ("COMP/25/001", not a bare per-room sequence like
  // "S001") computed the same way Hall Ticket/Registration do — over the
  // exam's full registered roster, not just this subject's takingStudents
  // subset — so a student's seat number here always matches what their own
  // hall ticket says for the same exam instead of a disconnected local count
  // that (for the first-listed student) happened to collide with their own
  // student id and look like a copy-paste bug.
  const examRoster = (eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026']).students;
  const seatNumberByStudentId = computeSeatNumbers(examRoster, examLabel);
  const seatByStudentId = {};
  let cursor = 0;
  data.rooms.forEach((room) => {
    const remainingStudents = takingStudents.length - cursor;
    const allocated = Math.max(0, Math.min(room.capacity, remainingStudents));
    for (let i = 0; i < allocated; i++) {
      const student = takingStudents[cursor];
      seatByStudentId[student.id] = { room: room.name, seatNo: seatNumberByStudentId[student.id] || `S${String(cursor + 1).padStart(3, '0')}` };
      cursor++;
    }
  });
  // Exam Branch's own Seating Plan page (useSeatingStore) is the real,
  // manually-editable room assignment for this subject's slot — if it's
  // been touched (auto-allocated or manually moved), use its room here
  // instead of the capacity-order placeholder above, so a change made there
  // actually shows up on the student's own "My Seating" page rather than
  // two permanently disconnected copies of "where do I sit."
  const slots = useTimetableStore.getState().getSlots(examLabel);
  const slotIndex = slots.findIndex((s) => s.code === subjectCode);
  const realAssignMap = slotIndex >= 0 ? useSeatingStore.getState().assignments[seatingKey(examLabel, slotIndex)] : null;
  if (realAssignMap) {
    takingStudents.forEach((student) => {
      const room = realAssignMap[student.id];
      if (room) seatByStudentId[student.id] = { ...(seatByStudentId[student.id] || { seatNo: seatNumberByStudentId[student.id] }), room };
    });
  }
  return { subject, takingStudents, seatByStudentId };
}

// All of a specific student's exam-day room/seat assignments across every
// subject on the timetable, in schedule order — backs the student's
// "My Seating" page.
export function getStudentSeatAssignments(examLabel, studentId) {
  const exam = data.examResults[examLabel] || data.examResults['Sem IV Regular Apr 2026'];
  return exam.subjects
    .filter((sub) => exam.students.some((s) => s.id === studentId && s.marks[sub.code] !== undefined))
    .map((sub) => {
      const alloc = computeRealSeatingAllocation(examLabel, sub.code);
      const seat = alloc.seatByStudentId[studentId];
      const slot = data.timetableSlots.find((t) => t.code === sub.code);
      return {
        code: sub.code,
        name: sub.name,
        date: slot ? slot.date : '—',
        session: slot ? slot.session : '—',
        time: slot ? slot.time : '—',
        room: seat ? seat.room : '—',
        seatNo: seat ? seat.seatNo : '—',
      };
    });
}
