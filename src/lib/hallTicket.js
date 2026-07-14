import { getProgramCode } from '../data/programs.js';
import { studentPastHallTickets, studentSemData } from '../data/studentHistory.js';
import { downloadHtmlDocument } from './downloadHtmlDocument.js';
import { CURRENT_STUDENT_ID } from '../store/useAuthStore.js';

// Builds and downloads a live hall ticket for a currently-registered
// student. `timetableSlots` is that exam's own slot list (from
// useTimetableStore) — pass it in rather than looking it up here so this
// stays a pure function of its args.
export function downloadHallTicket({ student, examLabel, seatNumber, timetableSlots, showToast }) {
  const hallTicketNo = 'HT-' + student.id;
  const subjectRows = timetableSlots.map((slot) => `<tr><td>${slot.code}</td><td>${slot.subject}</td><td>${slot.date}</td><td>${slot.session}</td><td>${slot.time}</td></tr>`).join('');
  const content = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Hall Ticket - ${hallTicketNo}</title>
<style>
  body { font-family: 'Times New Roman', serif; margin: 40px; color: #1e293b; }
  .header { text-align: center; border-bottom: 3px double #2563eb; padding-bottom: 16px; margin-bottom: 24px; }
  .header h1 { margin: 0; font-size: 22px; color: #2563eb; }
  .header h2 { margin: 4px 0; font-size: 16px; font-weight: 400; }
  .header p { margin: 2px 0; font-size: 13px; color: #64748b; }
  .title { text-align: center; font-size: 18px; font-weight: 700; margin-bottom: 20px; text-transform: uppercase; letter-spacing: 1px; }
  .top-row { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 13px; }
  th { background: #f1f5f9; font-weight: 600; }
  .photo-box { width: 100px; height: 120px; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 11px; color: #94a3b8; flex-shrink: 0; }
  .qr-placeholder { width: 90px; height: 90px; border: 1px solid #cbd5e1; display: flex; align-items: center; justify-content: center; font-size: 10px; color: #94a3b8; flex-shrink: 0; }
  .instructions { font-size: 12px; margin: 16px 0; padding-left: 18px; }
  .instructions li { margin-bottom: 4px; }
  .footer { text-align: center; margin-top: 32px; padding-top: 16px; border-top: 1px solid #cbd5e1; font-size: 12px; color: #64748b; }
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
<div class="title">Hall Ticket / Admit Card</div>
<div class="top-row">
  <table style="margin-bottom:0">
    <tr><td style="font-weight:600;width:160px">Hall Ticket No.</td><td>${hallTicketNo}</td></tr>
    <tr><td style="font-weight:600">Seat Number</td><td>${seatNumber}</td></tr>
    <tr><td style="font-weight:600">Student Name</td><td>${student.name}</td></tr>
    <tr><td style="font-weight:600">Student ID</td><td>${student.id}</td></tr>
    <tr><td style="font-weight:600">Program</td><td>${student.program}</td></tr>
    <tr><td style="font-weight:600">Program Code</td><td>${getProgramCode(student.program) || '—'}</td></tr>
    <tr><td style="font-weight:600">Semester</td><td>${student.sem}</td></tr>
    <tr><td style="font-weight:600">Exam</td><td>${examLabel}</td></tr>
  </table>
  <div style="display:flex;flex-direction:column;gap:12px">
    <div class="photo-box">Photo</div>
    <div class="qr-placeholder">QR Code</div>
  </div>
</div>
<table>
  <tr><th>Code</th><th>Subject</th><th>Date</th><th>Session</th><th>Time</th></tr>
  ${subjectRows}
</table>
<div>
  <strong>Instructions to Candidates</strong>
  <ul class="instructions">
    <li>Candidates must carry this hall ticket and a valid photo ID to every exam session.</li>
    <li>Report to the allotted room at least 30 minutes before the exam start time.</li>
    <li>Electronic devices, including mobile phones, are strictly prohibited in the exam hall.</li>
    <li>Candidates without a valid hall ticket will not be permitted to appear for the exam.</li>
  </ul>
</div>
<div class="signature">
  <div><div class="line">Student Signature</div></div>
  <div><div class="line">Exam Branch</div></div>
  <div><div class="line">Principal</div></div>
</div>
<div class="footer">This is a computer-generated document. Generated on ${new Date().toLocaleDateString()} · ${hallTicketNo}</div>
</body>
</html>`;
  downloadHtmlDocument(`${hallTicketNo}_${student.name.replace(/\s+/g, '_')}.html`, content);
  showToast('Hall ticket downloaded for ' + student.name);
}

// Archived hall ticket for a completed past semester (Sem I-III) — simpler
// document, no seat number (that data isn't tracked for closed semesters).
export function downloadPastHallTicket(examLabel, showToast) {
  const sem = studentSemData[examLabel];
  if (!sem) return;
  const entry = studentPastHallTickets.find((t) => t.examLabel === examLabel);
  const hallTicketNo = entry ? entry.hallTicketNo : 'HT-' + CURRENT_STUDENT_ID;
  const subjectRows = sem.subjects.map((sub) => `<tr><td>${sub.code}</td><td>${sub.name}</td><td>${sub.credits}</td></tr>`).join('');
  const content = `
<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Hall Ticket - ${hallTicketNo}</title>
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
</style>
</head>
<body>
<div class="header">
  <h1>EXAMINATION ERP</h1>
  <h2>College of Engineering</h2>
  <p>Autonomous Institute Affiliated to University</p>
</div>
<div class="title">Hall Ticket / Admit Card (Archived)</div>
<table>
  <tr><td style="font-weight:600;width:160px">Hall Ticket No.</td><td>${hallTicketNo}</td></tr>
  <tr><td style="font-weight:600">Student Name</td><td>Aarav Sharma</td></tr>
  <tr><td style="font-weight:600">Student ID</td><td>${CURRENT_STUDENT_ID}</td></tr>
  <tr><td style="font-weight:600">Program</td><td>B.E. Computer Engineering</td></tr>
  <tr><td style="font-weight:600">Program Code</td><td>${getProgramCode('B.E. Computer') || '—'}</td></tr>
  <tr><td style="font-weight:600">Exam</td><td>${examLabel}</td></tr>
  <tr><td style="font-weight:600">Status</td><td>Completed</td></tr>
</table>
<table>
  <tr><th>Code</th><th>Subject</th><th>Credits</th></tr>
  ${subjectRows}
</table>
<div class="footer">This is a computer-generated document. Generated on ${new Date().toLocaleDateString()} · ${hallTicketNo}</div>
</body>
</html>`;
  downloadHtmlDocument(`${hallTicketNo}_Aarav_Sharma.html`, content);
  showToast('Hall ticket downloaded for ' + examLabel);
}
