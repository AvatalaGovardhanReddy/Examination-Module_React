import { data } from '../data/seed.js';
import { getProgramCode } from '../data/programs.js';
import { computeStudentResult, computeCumulativeGPA, GRADE_POINTS } from '../data/resultHelpers.js';
import { downloadHtmlDocument } from './downloadHtmlDocument.js';

// Sem IV Regular Apr 2026 has real per-student marks in data.examResults —
// use those (real SGPA, real per-subject grades, real pass/fail, and a real
// credit-weighted CGPA across Sem III + Sem IV) instead of the synthetic
// idx%5 pattern the other two demo exams still use (they have no real marks
// data). Returns null when no real dataset backs this exam/student.
export function getMemoStudentResult(examLabel, studentId) {
  const real = data.examResults[examLabel];
  const realStudent = real && real.students.find((s) => s.id === studentId);
  if (!realStudent) return null;
  const result = computeStudentResult(realStudent, real.subjects);
  return {
    subjects: result.subjectResults,
    sgpa: result.sgpa.toFixed(2),
    cgpa: computeCumulativeGPA(studentId).toFixed(2),
    failed: result.failed,
  };
}

export function downloadMarksMemo(studentId, studentName, memoNo, sgpa, cgpa, semesterLabel, subjects, failed) {
  semesterLabel = semesterLabel || 'IV (Regular) — Apr 2026';
  const subjectRows = subjects
    .map((sub) => `<tr><td>${sub.code}</td><td>${sub.name}</td><td>${sub.credits}</td><td>${sub.grade}</td><td>${GRADE_POINTS[sub.grade] != null ? GRADE_POINTS[sub.grade] : '-'}</td></tr>`)
    .join('');
  const totalCredits = subjects.reduce((sum, sub) => sum + sub.credits, 0);
  const content = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Marks Memo - ${memoNo}</title>
<style>
  body { font-family: 'Times New Roman', serif; margin: 40px; color: #1e293b; }
  .header { text-align: center; border-bottom: 3px double #2563eb; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { margin: 0; font-size: 22px; color: #2563eb; }
  .header h2 { margin: 4px 0; font-size: 16px; font-weight: 400; }
  .header p { margin: 2px 0; font-size: 13px; color: #64748b; }
  .title { text-align: center; font-size: 18px; font-weight: 700; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 13px; }
  th { background: #f1f5f9; font-weight: 600; }
  .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #cbd5e1; font-size: 12px; color: #64748b; }
  .qr-placeholder { float: right; width: 80px; height: 80px; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #94a3b8; margin-left: 16px; }
  .signature { display: flex; justify-content: space-between; margin-top: 32px; }
  .signature div { text-align: center; }
  .signature .line { width: 180px; border-top: 1px solid #1e293b; margin-top: 36px; padding-top: 6px; font-size: 12px; }
</style>
</head>
<body>
<div class="header">
  <h1>EXAMINATION ERP</h1>
  <h2>College of Engineering</h2>
  <p>Autonomous Institute Affiliated to University</p>
</div>
<div class="title">Statement of Marks — Grade Card</div>
<div class="qr-placeholder">QR Code</div>
<table>
  <tr><td style="font-weight:600;width:140px">Student Name</td><td>${studentName}</td></tr>
  <tr><td style="font-weight:600">Student ID</td><td>${studentId}</td></tr>
  <tr><td style="font-weight:600">Program</td><td>B.E. Computer Engineering</td></tr>
  <tr><td style="font-weight:600">Program Code</td><td>${getProgramCode('B.E. Computer') || '—'}</td></tr>
  <tr><td style="font-weight:600">Semester</td><td>${semesterLabel}</td></tr>
  <tr><td style="font-weight:600">Memo Number</td><td>${memoNo}</td></tr>
</table>
<table>
  <tr><th>Subject Code</th><th>Subject Name</th><th>Credits</th><th>Grade</th><th>Grade Points</th></tr>
  ${subjectRows}
</table>
<table>
  <tr><td style="font-weight:600">SGPA</td><td>${sgpa}</td><td style="font-weight:600">CGPA</td><td>${cgpa}</td></tr>
  <tr><td style="font-weight:600">Total Credits</td><td>${totalCredits}</td><td style="font-weight:600">Result</td><td>${failed ? 'FAIL' : 'PASS'}</td></tr>
</table>
<div class="signature">
  <div><div class="line">Class Coordinator</div></div>
  <div><div class="line">Exam Branch</div></div>
  <div><div class="line">Principal</div></div>
</div>
<div class="footer">This is a computer-generated document. Generated on ${new Date().toLocaleDateString()} · Memo: ${memoNo}</div>
</body>
</html>`;
  downloadHtmlDocument(`${memoNo}_${studentName.replace(/\s+/g, '_')}.html`, content);
}
