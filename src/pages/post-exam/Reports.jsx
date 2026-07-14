import { useLayoutEffect, useState } from 'react';
import { data } from '../../data/seed.js';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { getProgramCode } from '../../data/programs.js';
import { getExamResultSummary, computeRealSeatingAllocation } from '../../data/resultHelpers.js';
import { effectiveEligibility } from '../../lib/eligibility.js';
import { getRegistrationRoster } from '../../lib/registration.js';
import { getAttendanceRoster, attendanceKey } from '../../lib/attendance.js';
import { downloadHtmlDocument } from '../../lib/downloadHtmlDocument.js';
import { useExamCreationStore } from '../../store/useExamCreationStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useInvigilatorStore } from '../../store/useInvigilatorStore.js';
import { useAttendanceStore } from '../../store/useAttendanceStore.js';
import { useMalpracticeStore } from '../../store/useMalpracticeStore.js';
import { useReportsStore, REPORT_STAGE_ORDER } from '../../store/useReportsStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

function th(cols) {
  return '<tr>' + cols.map((c) => `<th>${c}</th>`).join('') + '</tr>';
}
function noData(cols, msg) {
  return `<table>${th(cols)}<tr><td colspan="${cols.length}" style="text-align:center;color:#64748b">${msg}</td></tr></table>`;
}

// Builds the actual data table for a report's downloaded file, instead of a
// bare metadata shell — reuses the exact same real data/functions each
// report's own native page already uses, so the export can never disagree
// with what's shown live elsewhere. Falls back to an honest "no records
// available" note for Post-Exam/Analytics reports on exams that don't have a
// real result dataset in this demo.
function buildReportTable(examLabel, reportName) {
  if (reportName === 'Eligible Student List') {
    const cfg = eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026'];
    const overrides = useEligibilityStore.getState().overrides;
    const rows = cfg.students
      .map((s) => {
        const { eligible, reasons } = effectiveEligibility(s, overrides);
        return `<tr><td>${s.id}</td><td>${s.name}</td><td>${s.program}</td><td>${getProgramCode(s.program) || '—'}</td><td>${s.sem}</td><td>${s.status}</td><td>${eligible ? 'Eligible' : 'Not Eligible'}</td><td>${reasons.length ? reasons.join(', ') : '—'}</td></tr>`;
      })
      .join('');
    return `<table>${th(['Student ID', 'Name', 'Program', 'Program Code', 'Sem', 'Status', 'Eligibility', 'Reason(s)'])}${rows}</table>`;
  }
  const regState = useRegistrationStore.getState();
  const regDeps = { eligibilityOverrides: useEligibilityStore.getState().overrides, feePayments: regState.feePayments, approvals: regState.approvals };
  if (reportName === 'Registered Student List') {
    const roster = getRegistrationRoster(examLabel, regDeps);
    const rows = roster.map((r) => `<tr><td>${r.id}</td><td>${r.name}</td><td>${r.subjects.join(', ')}${r.backlog ? ' (Backlog)' : ''}</td><td>${r.feeStatus}</td><td>${r.approval}</td></tr>`).join('');
    return rows ? `<table>${th(['Student ID', 'Name', 'Subjects', 'Fee Status', 'Approval'])}${rows}</table>` : noData(['Student ID', 'Name', 'Subjects', 'Fee Status', 'Approval'], 'No registered students for this exam.');
  }
  if (reportName === 'Exam Timetable') {
    const slots = useTimetableStore.getState().getSlots(examLabel);
    const rows = slots.map((s) => `<tr><td>${s.date}</td><td>${s.session}</td><td>${s.code}</td><td>${s.subject}</td><td>${s.time}</td><td>${s.duration}</td></tr>`).join('');
    return rows ? `<table>${th(['Date', 'Session', 'Code', 'Subject', 'Time', 'Duration'])}${rows}</table>` : noData(['Date', 'Session', 'Code', 'Subject', 'Time', 'Duration'], 'No slots scheduled yet.');
  }
  if (reportName === 'Hall Ticket List') {
    const roster = getRegistrationRoster(examLabel, regDeps);
    const rows = roster.map((r) => `<tr><td>${r.id}</td><td>${r.name}</td><td>${r.subjects.join(', ')}${r.backlog ? ' (Backlog)' : ''}</td><td>${r.approval === 'Approved' ? 'Issued' : 'Pending Approval'}</td></tr>`).join('');
    return rows ? `<table>${th(['Student ID', 'Name', 'Subjects', 'Hall Ticket Status'])}${rows}</table>` : noData(['Student ID', 'Name', 'Subjects', 'Hall Ticket Status'], 'No students registered for this exam.');
  }
  if (reportName === 'Seating Plan') {
    const slots = useTimetableStore.getState().getSlots(examLabel);
    let rows = '';
    if (data.examResults[examLabel]) {
      slots.forEach((slot) => {
        const alloc = computeRealSeatingAllocation(examLabel, slot.code);
        alloc.takingStudents.forEach((s) => {
          const seat = alloc.seatByStudentId[s.id];
          rows += `<tr><td>${slot.date}</td><td>${slot.code} — ${alloc.subject.name}</td><td>${s.id}</td><td>${s.name}</td><td>${seat.room}</td><td>${seat.seatNo}</td></tr>`;
        });
      });
    } else {
      const roster = getRegistrationRoster(examLabel, regDeps);
      const slotLabel = slots[0] ? `${slots[0].code} — ${slots[0].subject}` : '—';
      let cursor = 0,
        seatNum = 1;
      data.rooms.forEach((room) => {
        for (let i = 0; i < room.capacity && cursor < roster.length; i++, cursor++, seatNum++) {
          const r = roster[cursor];
          rows += `<tr><td>${slots[0] ? slots[0].date : '—'}</td><td>${slotLabel}</td><td>${r.id}</td><td>${r.name}</td><td>${room.name}</td><td>S${String(seatNum).padStart(3, '0')}</td></tr>`;
        }
      });
    }
    return rows ? `<table>${th(['Date', 'Subject', 'Student ID', 'Name', 'Room', 'Seat No.'])}${rows}</table>` : noData(['Date', 'Subject', 'Student ID', 'Name', 'Room', 'Seat No.'], 'No seating data available.');
  }
  if (reportName === 'Invigilator Duty Chart') {
    const slots = useTimetableStore.getState().slotsByExam['Sem IV Regular Apr 2026'] || [];
    const invig = useInvigilatorStore.getState();
    let rows = '';
    slots.forEach((slot, i) => {
      invig.getAssignments(i).forEach((a) => {
        const names = a.facultyIds.map((fid) => data.faculty.find((f) => f.id === fid)?.name).filter(Boolean);
        rows += `<tr><td>${slot.date}</td><td>${slot.session}</td><td>${a.room}</td><td>${names.length ? names.join(', ') : 'Not Assigned'}</td><td>${a.status}</td></tr>`;
      });
    });
    return rows ? `<table>${th(['Date', 'Session', 'Room', 'Invigilator', 'Status'])}${rows}</table>` : noData(['Date', 'Session', 'Room', 'Invigilator', 'Status'], 'No invigilator assignments yet.');
  }
  if (reportName === 'Attendance Report' || reportName === 'Answer Sheet Report') {
    const isAttendance = reportName === 'Attendance Report';
    const cols = isAttendance ? ['Date', 'Subject', 'Room', 'Student ID', 'Name', 'Attendance'] : ['Date', 'Subject', 'Room', 'Student', 'Answer Sheet #', 'Suppl. Booklet #'];
    if (examLabel === 'Sem IV Regular Apr 2026') {
      const sessions = useAttendanceStore.getState().sessions;
      let rows = '';
      const slots = useTimetableStore.getState().slotsByExam['Sem IV Regular Apr 2026'] || [];
      slots.forEach((slot) => {
        data.rooms.forEach((room) => {
          const session = sessions[attendanceKey(slot.date, slot.session, room.name)];
          if (!session) return;
          getAttendanceRoster(room.name).forEach((s) => {
            const e = session.entries[s.id];
            if (!e) return;
            rows += isAttendance
              ? `<tr><td>${slot.date}</td><td>${slot.subject}</td><td>${room.name}</td><td>${s.id}</td><td>${s.name}</td><td>${e.status}</td></tr>`
              : `<tr><td>${slot.date}</td><td>${slot.subject}</td><td>${room.name}</td><td>${s.id} - ${s.name}</td><td>${e.sheet || '—'}</td><td>${e.suppl || '—'}</td></tr>`;
          });
        });
      });
      return rows ? `<table>${th(cols)}${rows}</table>` : noData(cols, 'Attendance has not been submitted for this exam yet.');
    }
    return noData(cols, 'No attendance records are tracked for this exam in the demo.');
  }
  if (reportName === 'D-Form') {
    const cols = ['Subject', 'Date', 'Registered', 'Present', 'Absent', 'Malpractice', 'Answer Sheets'];
    if (data.examResults[examLabel]) {
      const summary = getExamResultSummary(examLabel);
      const slots = useTimetableStore.getState().slotsByExam['Sem IV Regular Apr 2026'] || [];
      const rows = summary.subjectStats
        .map((s) => {
          const slot = slots.find((t) => t.code === s.code);
          const dateShort = slot ? slot.date : '—';
          return `<tr><td>${s.name}</td><td>${dateShort}</td><td>${s.total}</td><td>${s.total}</td><td>0</td><td>0</td><td>${s.total}</td></tr>`;
        })
        .join('');
      return `<table>${th(cols)}${rows}</table>`;
    }
    return noData(cols, 'D-Form has not been generated for this exam yet.');
  }
  if (reportName === 'Malpractice Report') {
    const cols = ['Date', 'Student', 'Subject', 'Type', 'Remarks', 'Status'];
    const cases = useMalpracticeStore.getState().cases;
    if (examLabel === 'Sem IV Regular Apr 2026' && cases.length) {
      const rows = cases.map((c) => `<tr><td>${c.date}</td><td>${c.student}</td><td>${c.subject}</td><td>${c.type}</td><td>${c.remarks}</td><td>${c.status}</td></tr>`).join('');
      return `<table>${th(cols)}${rows}</table>`;
    }
    return noData(cols, 'No malpractice cases recorded for this exam.');
  }
  if (reportName === 'Collection & Dispatch Report') {
    const cols = ['Room', 'Subject', 'Present', 'Collected', 'Verified', 'Status'];
    if (examLabel === 'Sem IV Regular Apr 2026') {
      const rows = [
        ['Lab 101', 'DS & Algorithms', 30, 30, 'Yes', 'Verified'],
        ['Lab 102', 'DS & Algorithms', 28, 28, 'Yes', 'Verified'],
        ['Lecture Hall A', 'DS & Algorithms', 60, 59, 'No', 'Mismatch'],
        ['Lecture Hall B', 'DS & Algorithms', 60, 60, 'Yes', 'Verified'],
        ['Seminar Hall', 'DS & Algorithms', 70, 70, 'Yes', 'Verified'],
      ]
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('');
      return `<table>${th(cols)}${rows}</table>`;
    }
    return noData(cols, 'No collection records available for this exam.');
  }
  // Post-Exam / Analytics categories — no per-exam result dataset backs
  // these for exams outside the live Sem IV result-processing pipeline.
  return `<div style="padding:24px;text-align:center;color:#64748b;border:1px dashed #cbd5e1;border-radius:8px;margin-top:16px"><i class="fas fa-inbox" style="font-size:24px;display:block;margin-bottom:8px"></i>No detailed records are available to export for "${reportName}" on ${examLabel} in this demo.</div>`;
}

function downloadReportFile(examLabel, reportName, info) {
  const tableHTML = buildReportTable(examLabel, reportName);
  const content = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>${reportName} - ${examLabel}</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#1e293b}h1{color:#2563eb;border-bottom:2px solid #e2e8f0;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;font-size:13px}th{background:#f1f5f9;font-weight:600}</style>
</head><body>
<h1>${reportName}</h1>
<p><strong>Exam:</strong> ${examLabel}</p>
<p><strong>Category:</strong> ${info.category}</p>
<p><strong>Generated:</strong> ${info.lastGenerated || new Date().toLocaleDateString()}</p>
${tableHTML}
<hr>
<p>This is a computer-generated report from the Examination ERP system.</p>
<p>Generated on: ${new Date().toLocaleString()}</p>
</body></html>`;
  downloadHtmlDocument(`${reportName.replace(/\s+/g, '_')}_${examLabel.replace(/\s+/g, '_')}.html`, content);
}

function exportReportsFile(examLabel, phase, reports, type) {
  let entries = Object.entries(reports);
  if (phase !== 'All Phases') entries = entries.filter(([, info]) => info.category === phase);
  const tableRows = entries.map(([name, info]) => `<tr><td>${name}</td><td>${info.category}</td><td>${info.lastGenerated || 'Not generated'}</td></tr>`).join('');
  const content = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Reports Export - ${examLabel}</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#1e293b}h1{color:#2563eb;border-bottom:2px solid #e2e8f0;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;font-size:13px}th{background:#f1f5f9;font-weight:600}</style>
</head><body>
<h1>${type} Export — ${examLabel}</h1>
<p><strong>Phase filter:</strong> ${phase}</p>
<p><strong>Exported on:</strong> ${new Date().toLocaleString()}</p>
<table>
<tr><th>Report Name</th><th>Category</th><th>Last Generated</th></tr>
${tableRows}
</table>
<hr>
<p><em>Total reports: ${entries.length}</em></p>
<p>This is a computer-generated ${type} export from the Examination ERP system.</p>
</body></html>`;
  const ext = type === 'Excel' ? '_Excel' : '_PDF';
  downloadHtmlDocument(`Reports_${examLabel.replace(/\s+/g, '_')}${ext}.html`, content);
}

function getExamYear(examLabel) {
  const match = /(\d{4})/.exec(examLabel);
  return match ? match[1] : 'Unknown';
}

function getStudentMeta(examLabel, studentId) {
  const roster = (eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026']).students;
  return roster.find((s) => s.id === studentId) || data.students.find((s) => s.id === studentId) || {};
}

function average(values) {
  return values.length ? Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10 : 0;
}

function buildResultAnalytics(examLabel, programFilter = 'All Programs') {
  const summary = getExamResultSummary(examLabel);
  const enrichedStudents = summary.studentResults.map((student) => {
    const meta = getStudentMeta(examLabel, student.id);
    const marks = student.subjectResults.map((r) => r.mark);
    const totalMarks = marks.reduce((sum, mark) => sum + mark, 0);
    const percentage = marks.length ? Math.round((totalMarks / (marks.length * 100)) * 1000) / 10 : 0;
    return { ...student, program: meta.program || 'B.E. Computer', sem: meta.sem || '—', totalMarks, percentage };
  });
  const programs = ['All Programs', ...new Set(enrichedStudents.map((s) => s.program))];
  const students = programFilter === 'All Programs' ? enrichedStudents : enrichedStudents.filter((s) => s.program === programFilter);
  const allMarks = students.flatMap((s) => s.subjectResults.map((r) => r.mark));
  const passCount = students.filter((s) => !s.failed).length;
  const failCount = students.length - passCount;
  const subjectStats = summary.subjectStats.map((subject) => {
    const entries = students
      .map((student) => ({ student, result: student.subjectResults.find((r) => r.code === subject.code) }))
      .filter((entry) => entry.result);
    const marks = entries.map((entry) => entry.result.mark);
    const pass = entries.filter((entry) => entry.result.mark >= 40).length;
    const fail = entries.length - pass;
    const topper = entries.reduce((best, entry) => (!best || entry.result.mark > best.result.mark ? entry : best), null);
    return {
      code: subject.code,
      name: subject.name,
      total: entries.length,
      pass,
      fail,
      avg: average(marks),
      max: marks.length ? Math.max(...marks) : 0,
      min: marks.length ? Math.min(...marks) : 0,
      topperName: topper ? topper.student.name : '—',
    };
  });
  const sortedByFail = [...subjectStats].sort((a, b) => b.fail - a.fail || a.name.localeCompare(b.name));
  const toppers = [...students].sort((a, b) => b.percentage - a.percentage).slice(0, 5);
  const yearTrend = Object.keys(data.examResults).map((label) => {
    const s = getExamResultSummary(label);
    const marks = s.studentResults.flatMap((student) => student.subjectResults.map((r) => r.mark));
    return { label, year: getExamYear(label), avg: average(marks), passPercent: s.passPercent, pass: s.passCount, fail: s.failCount };
  });
  return {
    programs,
    students,
    subjectStats,
    toppers,
    yearTrend,
    totalStudents: students.length,
    passCount,
    failCount,
    passPercent: students.length ? Math.round((passCount / students.length) * 1000) / 10 : 0,
    avgMarks: average(allMarks),
    maxMarks: allMarks.length ? Math.max(...allMarks) : 0,
    minMarks: allMarks.length ? Math.min(...allMarks) : 0,
    mostFailedSubject: sortedByFail[0] || null,
    leastFailedSubject: [...subjectStats].sort((a, b) => a.fail - b.fail || a.name.localeCompare(b.name))[0] || null,
  };
}

function DonutChart({ pass, fail }) {
  const total = pass + fail;
  const passPct = total ? Math.round((pass / total) * 100) : 0;
  return (
    <div className="result-donut-wrap">
      <div className="result-donut" style={{ background: `conic-gradient(var(--success) 0 ${passPct}%, var(--danger) ${passPct}% 100%)` }}>
        <div>
          <strong>{passPct}%</strong>
          <span>Pass</span>
        </div>
      </div>
      <div className="result-legend">
        <span><i style={{ background: 'var(--success)' }} /> Pass: {pass}</span>
        <span><i style={{ background: 'var(--danger)' }} /> Fail: {fail}</span>
      </div>
    </div>
  );
}

function BarChart({ rows, valueKey, labelKey = 'code', maxValue }) {
  const max = maxValue || Math.max(1, ...rows.map((row) => row[valueKey]));
  return (
    <div className="result-bar-chart">
      {rows.map((row) => (
        <div className="result-bar-row" key={row.code || row.label}>
          <span>{row[labelKey]}</span>
          <div className="result-bar-track">
            <div className="result-bar-fill" style={{ width: `${Math.max(3, (row[valueKey] / max) * 100)}%` }} />
          </div>
          <strong>{row[valueKey]}</strong>
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const [analyticsProgram, setAnalyticsProgram] = useState('All Programs');
  const recentExams = useExamCreationStore((s) => s.recentExams);
  const selectedReportsExam = useReportsStore((s) => s.selectedReportsExam);
  const selectedReportsPhase = useReportsStore((s) => s.selectedReportsPhase);
  const changeReportsExam = useReportsStore((s) => s.changeReportsExam);
  const changeReportsPhase = useReportsStore((s) => s.changeReportsPhase);
  const getExamReports = useReportsStore((s) => s.getExamReports);
  const ensureExamReports = useReportsStore((s) => s.ensureExamReports);
  const generateReport = useReportsStore((s) => s.generateReport);
  // Subscribed directly so Zustand re-renders once ensureExamReports' layout
  // effect seeds a new exam's report cache.
  useReportsStore((s) => s.reportsExamsCache);

  useLayoutEffect(() => {
    ensureExamReports(selectedReportsExam, recentExams);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedReportsExam]);

  const exam = getExamReports(selectedReportsExam, recentExams);
  let filteredReports = Object.entries(exam.reports);
  if (selectedReportsPhase !== 'All Phases') filteredReports = filteredReports.filter(([, info]) => info.category === selectedReportsPhase);
  const { query, setQuery, filtered: displayReports } = useTableSearch(
    filteredReports.map(([name, info]) => ({ name, info })),
    (r) => `${r.name} ${r.info.category}`,
  );

  const preCount = Object.values(exam.reports).filter((r) => r.category === 'Pre-Exam').length;
  const inCount = Object.values(exam.reports).filter((r) => r.category === 'Exam Day').length;
  const postCount = Object.values(exam.reports).filter((r) => r.category === 'Post-Exam').length;
  const analyticCount = Object.values(exam.reports).filter((r) => r.category === 'Analytics').length;
  const stageIdx = REPORT_STAGE_ORDER.indexOf(exam.stage || 'Analytics');
  const resultAnalytics = buildResultAnalytics(selectedReportsExam, analyticsProgram);
  const topFailSubjects = [...resultAnalytics.subjectStats].sort((a, b) => b.fail - a.fail || a.name.localeCompare(b.name)).slice(0, 6);
  const avgSubjectRows = [...resultAnalytics.subjectStats].sort((a, b) => b.avg - a.avg).slice(0, 6);
  const trendMax = Math.max(100, ...resultAnalytics.yearTrend.map((row) => row.avg));

  const badgeClassFor = (category) => (category === 'Pre-Exam' ? 'badge-info' : category === 'Exam Day' ? 'badge-warning' : category === 'Post-Exam' ? 'badge-success' : 'badge-neutral');

  const openGenerateReportModal = (reportName) => {
    const info = exam.reports[reportName];
    if (!info) return;
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-magic" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Report</td>
              <td>{reportName}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Category</td>
              <td>
                <span className={`badge ${badgeClassFor(info.category)}`}>{info.category}</span>
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Exam</td>
              <td>{selectedReportsExam}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td>
              <td>
                <span className="badge badge-warning">Not generated yet</span>
              </td>
            </tr>
          </tbody>
        </table>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            generateReport(reportName);
            closeModal();
            showToast(reportName + ' generated successfully');
          }}
        >
          <i className="fas fa-magic" /> Generate
        </button>
      </>
    );
    openModal(`Generate ${reportName}`, body, footer);
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Generate and export examination reports across all phases. Reports beyond this exam's current stage (<strong>{exam.stage}</strong>) aren't available yet.
      </div>
      <div className="phase-bar" style={{ marginBottom: 16 }}>
        <div className="phase">
          <i className="fas fa-calendar-check" /> Select Exam
        </div>
        <div className="phase">
          <i className="fas fa-filter" /> Select Report Type
        </div>
        <div className="phase">
          <i className="fas fa-magic" /> Generate Report
        </div>
        <div className="phase">
          <i className="fas fa-file-export" /> Export PDF / Excel
        </div>
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedReportsExam} onChange={(e) => changeReportsExam(e.target.value)}>
          {recentExams.map((e) => (
            <option key={e.label} value={e.label}>
              {e.label}
            </option>
          ))}
        </select>
        <select className="form-control" value={selectedReportsPhase} onChange={(e) => changeReportsPhase(e.target.value)}>
          {['All Phases', 'Pre-Exam', 'Exam Day', 'Post-Exam', 'Analytics'].map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={() => exportReportsFile(selectedReportsExam, selectedReportsPhase, exam.reports, 'PDF')}>
          <i className="fas fa-file-pdf" /> Export PDF
        </button>
        <button className="btn btn-sm" onClick={() => exportReportsFile(selectedReportsExam, selectedReportsPhase, exam.reports, 'Excel')}>
          <i className="fas fa-file-excel" /> Export Excel
        </button>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Pre-Exam Reports</div>
          <div className="value" style={{ fontSize: 16 }}>
            {preCount}
          </div>
          <div className="sub">Eligibility, Registration, Timetable, Hall Ticket, Seating, Invigilator</div>
        </div>
        <div className="stat-card">
          <div className="label">Exam Day Reports</div>
          <div className="value" style={{ fontSize: 16 }}>
            {inCount}
          </div>
          <div className="sub">Attendance, Answer Sheet, Malpractice, D-Form, Collection</div>
        </div>
        <div className="stat-card">
          <div className="label">Post-Exam Reports</div>
          <div className="value" style={{ fontSize: 16 }}>
            {postCount}
          </div>
          <div className="sub">Bundle, Evaluator, Marks, Scrutiny, Result, Memo, Revaluation</div>
        </div>
        <div className="stat-card">
          <div className="label">Analytics</div>
          <div className="value" style={{ fontSize: 16 }}>
            {analyticCount}
          </div>
          <div className="sub">Pass/Fail, Backlog, Subject-wise, Toppers, Trend</div>
        </div>
      </div>
      <div className="result-analytics-shell">
        <div className="result-analytics-header">
          <div>
            <h3><i className="fas fa-chart-line" /> Result Analytics Dashboard</h3>
            <p>{selectedReportsExam} result insights by program, year, marks, pass/fail, and subject performance.</p>
          </div>
          <div className="flex gap-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="form-control" value={analyticsProgram} onChange={(e) => setAnalyticsProgram(e.target.value)}>
              {resultAnalytics.programs.map((program) => (
                <option key={program}>{program}</option>
              ))}
            </select>
            <span className="chip"><i className="fas fa-calendar" /> {getExamYear(selectedReportsExam)}</span>
          </div>
        </div>

        <div className="result-kpi-grid">
          <div className="result-kpi-card">
            <span>Total Students</span>
            <strong>{resultAnalytics.totalStudents}</strong>
            <small>Result records analyzed</small>
          </div>
          <div className="result-kpi-card success">
            <span>Passed</span>
            <strong>{resultAnalytics.passCount}</strong>
            <small>{resultAnalytics.passPercent}% pass rate</small>
          </div>
          <div className="result-kpi-card danger">
            <span>Failed</span>
            <strong>{resultAnalytics.failCount}</strong>
            <small>Backlog / failed students</small>
          </div>
          <div className="result-kpi-card info">
            <span>Avg Marks</span>
            <strong>{resultAnalytics.avgMarks}</strong>
            <small>Across all subject entries</small>
          </div>
          <div className="result-kpi-card">
            <span>Max Marks</span>
            <strong>{resultAnalytics.maxMarks}</strong>
            <small>Highest subject score</small>
          </div>
          <div className="result-kpi-card warning">
            <span>Most Failed Subject</span>
            <strong>{resultAnalytics.mostFailedSubject?.fail ?? 0}</strong>
            <small>{resultAnalytics.mostFailedSubject ? `${resultAnalytics.mostFailedSubject.name} (${resultAnalytics.mostFailedSubject.code})` : 'No data'}</small>
          </div>
        </div>

        <div className="result-analytics-grid">
          <div className="card result-chart-card">
            <div className="card-header">
              <h3><i className="fas fa-chart-pie" /> Pass / Fail Split</h3>
            </div>
            <div className="card-body">
              <DonutChart pass={resultAnalytics.passCount} fail={resultAnalytics.failCount} />
            </div>
          </div>
          <div className="card result-chart-card">
            <div className="card-header">
              <h3><i className="fas fa-chart-bar" /> Subject Fail Count</h3>
            </div>
            <div className="card-body">
              <BarChart rows={topFailSubjects} valueKey="fail" />
            </div>
          </div>
          <div className="card result-chart-card">
            <div className="card-header">
              <h3><i className="fas fa-chart-bar" /> Subject Avg Marks</h3>
            </div>
            <div className="card-body">
              <BarChart rows={avgSubjectRows} valueKey="avg" maxValue={100} />
            </div>
          </div>
          <div className="card result-chart-card">
            <div className="card-header">
              <h3><i className="fas fa-history" /> Year Wise Trend</h3>
            </div>
            <div className="card-body">
              <BarChart rows={resultAnalytics.yearTrend} valueKey="avg" labelKey="year" maxValue={trendMax} />
              <div className="result-trend-note">
                {resultAnalytics.yearTrend.map((row) => (
                  <span key={row.label}>{row.year}: {row.passPercent}% pass</span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="result-table-grid">
          <div className="card">
            <div className="card-header">
              <h3><i className="fas fa-book-open" /> Subject Analysis</h3>
            </div>
            <div className="card-body">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Subject</th><th>Avg</th><th>Max</th><th>Min</th><th>Pass</th><th>Fail</th></tr>
                  </thead>
                  <tbody>
                    {resultAnalytics.subjectStats.map((subject) => (
                      <tr key={subject.code}>
                        <td><strong>{subject.name}</strong><div className="text-muted" style={{ fontSize: 11, fontFamily: 'monospace' }}>{subject.code}</div></td>
                        <td>{subject.avg}</td>
                        <td>{subject.max}</td>
                        <td>{subject.min}</td>
                        <td><span className="badge badge-success">{subject.pass}</span></td>
                        <td><span className={subject.fail ? 'badge badge-danger' : 'badge badge-neutral'}>{subject.fail}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div className="card">
            <div className="card-header">
              <h3><i className="fas fa-trophy" /> Top Students</h3>
            </div>
            <div className="card-body">
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Student</th><th>Program</th><th>%</th><th>SGPA</th><th>Result</th></tr>
                  </thead>
                  <tbody>
                    {resultAnalytics.toppers.map((student) => (
                      <tr key={student.id}>
                        <td><strong>{student.name}</strong><div className="text-muted" style={{ fontSize: 11 }}>{student.id}</div></td>
                        <td>{student.program}</td>
                        <td>{student.percentage}%</td>
                        <td>{student.sgpa.toFixed(2)}</td>
                        <td><span className={`badge ${student.failed ? 'badge-danger' : 'badge-success'}`}>{student.failed ? 'Fail' : 'Pass'}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="result-insight-strip">
                <span><strong>Max failures:</strong> {resultAnalytics.mostFailedSubject ? `${resultAnalytics.mostFailedSubject.name} (${resultAnalytics.mostFailedSubject.fail})` : '—'}</span>
                <span><strong>Min failures:</strong> {resultAnalytics.leastFailedSubject ? `${resultAnalytics.leastFailedSubject.name} (${resultAnalytics.leastFailedSubject.fail})` : '—'}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-file-alt" /> Available Reports
          </h3>
          <SearchInput value={query} onChange={setQuery} placeholder="Search reports..." />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Report Name</th>
                  <th>Category</th>
                  <th>Last Generated</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayReports.length === 0 && (
                  <tr>
                    <td colSpan={4} className="text-center text-muted" style={{ padding: 20 }}>
                      No reports found for the selected phase.
                    </td>
                  </tr>
                )}
                {displayReports.map(({ name, info }) => {
                  const isLocked = REPORT_STAGE_ORDER.indexOf(info.category) > stageIdx;
                  const isGenerated = info.lastGenerated !== null;
                  return (
                    <tr key={name} style={isLocked ? { opacity: 0.55 } : undefined}>
                      <td>{name}</td>
                      <td>
                        <span className={`badge ${badgeClassFor(info.category)}`}>{info.category}</span>
                      </td>
                      <td>{info.lastGenerated || '—'}</td>
                      <td>
                        {isLocked ? (
                          <span className="text-muted" style={{ fontSize: 12 }}>
                            <i className="fas fa-lock" /> Not available yet
                          </span>
                        ) : isGenerated ? (
                          <button className="btn btn-sm" onClick={() => downloadReportFile(selectedReportsExam, name, info)}>
                            <i className="fas fa-download" /> Download
                          </button>
                        ) : (
                          <button className="btn btn-sm btn-primary" onClick={() => openGenerateReportModal(name)}>
                            <i className="fas fa-magic" /> Generate
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
