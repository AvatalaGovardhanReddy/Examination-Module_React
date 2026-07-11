import { useNavigate } from 'react-router-dom';
import { data } from '../../data/seed.js';
import { useAuthStore, MODE_INFO, CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useInvigilatorStore } from '../../store/useInvigilatorStore.js';
import { useAttendanceStore } from '../../store/useAttendanceStore.js';
import { useMalpracticeStore } from '../../store/useMalpracticeStore.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useResultStore } from '../../store/useResultStore.js';
import { studentSemData } from '../../data/studentHistory.js';
import { getExamResultSummary, getLiveSemIVResult } from '../../data/resultHelpers.js';
import { attendanceKey } from '../../lib/attendance.js';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

function QuickAction({ icon, text, sub, onClick }) {
  return (
    <div className="quick-action" onClick={onClick}>
      <i className={`fas ${icon}`} />
      <div>
        <div className="qa-text">{text}</div>
        <div className="qa-sub">{sub}</div>
      </div>
    </div>
  );
}

function ExamBranchDashboard() {
  const navigate = useNavigate();
  const currentMode = useAuthStore((s) => s.currentMode);
  const summary = getExamResultSummary('Sem IV Regular Apr 2026');
  const m = MODE_INFO[currentMode];

  return (
    <div className="page-content">
      <div className="phase-bar">
        <div className="phase done">
          <i className="fas fa-check-circle" /> Pre-Exam
        </div>
        <div className="phase active">
          <i className="fas fa-spinner" /> In-Exam
        </div>
        <div className="phase">
          <i className="fas fa-hourglass-half" /> Post-Exam
        </div>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-calendar-check" />
          </div>
          <div className="label">Active Exam</div>
          <div className="value">Sem IV</div>
          <div className="sub">B.E. Computer · Apr 2026</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-users" />
          </div>
          <div className="label">Registered Students</div>
          <div className="value">{summary.totalStudents}</div>
          <div className="sub">0 absent · 0 malpractice</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-book" />
          </div>
          <div className="label">Subjects</div>
          <div className="value">6</div>
          <div className="sub">All scheduled</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-chart-bar" />
          </div>
          <div className="label">Result Status</div>
          <div className="value">Pending</div>
          <div className="sub">In-Exam phase</div>
        </div>
      </div>
      <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 2, minWidth: 300 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-tasks" /> Quick Actions
            </h3>
          </div>
          <div className="card-body">
            <div className="quick-actions">
              <QuickAction icon="fa-clipboard-check" text="Mark Attendance" sub="Today's exam session" onClick={() => navigate('/attendance')} />
              <QuickAction icon="fa-file-alt" text="Answer Sheet Entry" sub="Capture booklet numbers" onClick={() => navigate('/answer-sheet')} />
              <QuickAction icon="fa-exclamation-triangle" text="Special Cases" sub="Report irregularities" onClick={() => navigate('/malpractice')} />
              <QuickAction icon="fa-ticket-alt" text="Hall Tickets" sub="Download / Print" onClick={() => navigate('/hallticket')} />
              <QuickAction icon="fa-file-export" text="Reports" sub="Generate & Export" onClick={() => navigate('/reports')} />
              <QuickAction icon="fa-user-plus" text="Registration" sub="Manage exam forms" onClick={() => navigate('/registration')} />
            </div>
          </div>
        </div>
        <div className="card" style={{ flex: 1, minWidth: 250 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-clock" /> Exam Progress
            </h3>
          </div>
          <div className="card-body">
            <div className="timeline">
              <div className="timeline-item done">
                <div className="time-label">Completed</div>
                <h4>Exam Created</h4>
                <p>Sem IV Regular Exam</p>
              </div>
              <div className="timeline-item done">
                <div className="time-label">Completed</div>
                <h4>Eligibility &amp; Registration</h4>
                <p>{summary.totalStudents} students registered</p>
              </div>
              <div className="timeline-item done">
                <div className="time-label">Completed</div>
                <h4>Timetable Published</h4>
                <p>6 subjects scheduled</p>
              </div>
              <div className="timeline-item active">
                <div className="time-label">In Progress</div>
                <h4>In-Exam Activities</h4>
                <p>Attendance &amp; Answer Sheet</p>
              </div>
              <div className="timeline-item">
                <div className="time-label">Pending</div>
                <h4>Post-Exam Processing</h4>
                <p>Evaluation to Declaration</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="card mt-4">
        <div className="card-header">
          <h3>
            <i className="fas fa-exchange-alt" /> Complete Examination Flow
          </h3>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', padding: '12px 0' }}>
            {[
              ['Create Exam', '#059669'],
              ['Pre-Exam', '#059669'],
              ['In-Exam', '#2563eb'],
              ['Post-Exam', '#d97706'],
              ['Result', '#7c3aed'],
            ].map(([label, color], i, arr) => (
              <div key={label} style={{ textAlign: 'center', padding: 8 }}>
                <div style={{ background: color, color: '#fff', padding: '8px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600 }}>{label}</div>
                {i < arr.length - 1 && <div style={{ fontSize: 18, color: '#94a3b8', margin: '4px 0' }}>↓</div>}
              </div>
            ))}
          </div>
          <div className="alert alert-info mt-2">
            <i className="fas fa-info-circle" /> Current Mode: <strong>{m.label}</strong> — {m.desc}. Switch mode via Exam Control Mode on the Exam Creation page.
          </div>
        </div>
      </div>
    </div>
  );
}

// The Invigilator login is one shared account (not tied to a specific
// faculty record) — F01 stands in as "you", same convention used on the
// Invigilator Duty and Attendance pages, so today's room/status here is
// consistent with what those pages actually show for the same person.
function InvigilatorDashboard() {
  const navigate = useNavigate();
  const getAssignments = useInvigilatorStore((s) => s.getAssignments);
  const sessions = useAttendanceStore((s) => s.sessions);
  const cases = useMalpracticeStore((s) => s.cases);
  const todaySlot = data.timetableSlots[0];
  const todayAssignments = getAssignments(0);
  const myAssignment = todayAssignments.find((a) => a.facultyIds.includes('F01'));
  const myRoom = myAssignment ? myAssignment.room : '—';
  const session = myAssignment ? sessions[attendanceKey(todaySlot.date, todaySlot.session, myRoom)] : null;
  const attendanceStatus = session && session.verified ? 'Verified & Locked' : session && session.submitted ? 'Submitted' : 'Not submitted yet';
  const attendanceStatusColor = session && session.verified ? 'var(--success)' : session && session.submitted ? 'var(--warning)' : 'var(--text-muted)';

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Welcome — here's your duty for today's session.
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-calendar-day" />
          </div>
          <div className="label">Today's Session</div>
          <div className="value" style={{ fontSize: 20 }}>
            {todaySlot.date}
          </div>
          <div className="sub">
            {todaySlot.session} — {todaySlot.subject}
          </div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-door-open" />
          </div>
          <div className="label">Your Assigned Room</div>
          <div className="value" style={{ fontSize: 22 }}>
            {myRoom}
          </div>
          <div className="sub">{myAssignment ? myAssignment.status : 'Not assigned'}</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-clipboard-check" />
          </div>
          <div className="label">Attendance Status</div>
          <div className="value" style={{ fontSize: 18, color: attendanceStatusColor }}>
            {attendanceStatus}
          </div>
          <div className="sub">For your room, today's session</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-exclamation-triangle" />
          </div>
          <div className="label">Special Cases Logged</div>
          <div className="value">{cases.length}</div>
          <div className="sub">Sem IV Regular Apr 2026</div>
        </div>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-tasks" /> Quick Actions
          </h3>
        </div>
        <div className="card-body">
          <div className="quick-actions">
            <QuickAction icon="fa-clipboard-check" text="Mark Attendance" sub="Today's exam session" onClick={() => navigate('/attendance')} />
            <QuickAction icon="fa-file-alt" text="Answer Sheet Entry" sub="Capture booklet numbers" onClick={() => navigate('/answer-sheet')} />
            <QuickAction icon="fa-exclamation-triangle" text="Special Cases" sub="Report irregularities" onClick={() => navigate('/malpractice')} />
            <QuickAction icon="fa-chalkboard-teacher" text="Invigilator Duty" sub="View the duty chart" onClick={() => navigate('/invigilator')} />
          </div>
        </div>
      </div>
    </div>
  );
}

function EvaluatorDashboard() {
  const navigate = useNavigate();
  const bundles = useBundleStore((s) => s.bundles);
  const total = bundles.length;
  const unassigned = bundles.filter((b) => b.status === 'Unassigned').length;
  const assigned = bundles.filter((b) => b.status === 'Assigned').length;
  const completed = bundles.filter((b) => b.status === 'Completed').length;
  const inProgress = bundles.filter((b) => b.status === 'Assigned');
  const { query, setQuery, filtered: displayRows } = useTableSearch(inProgress, (b) => `${b.id} ${b.subject} ${b.evaluator}`);

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Evaluation queue for Sem IV Regular Apr 2026.
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-layer-group" />
          </div>
          <div className="label">Total Bundles</div>
          <div className="value">{total}</div>
          <div className="sub">Across all subjects</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-hourglass-half" />
          </div>
          <div className="label">Unassigned</div>
          <div className="value" style={{ color: 'var(--warning)' }}>
            {unassigned}
          </div>
          <div className="sub">Awaiting assignment</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-pen" />
          </div>
          <div className="label">In Progress</div>
          <div className="value" style={{ color: 'var(--primary)' }}>
            {assigned}
          </div>
          <div className="sub">Currently being evaluated</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-check-circle" />
          </div>
          <div className="label">Completed</div>
          <div className="value" style={{ color: 'var(--success)' }}>
            {completed}
          </div>
          <div className="sub">Submitted for scrutiny</div>
        </div>
      </div>
      <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 280 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-tasks" /> Quick Actions
            </h3>
          </div>
          <div className="card-body">
            <div className="quick-actions">
              <QuickAction icon="fa-pen" text="Marks Entry" sub="Enter marks for assigned bundles" onClick={() => navigate('/marks-entry')} />
            </div>
          </div>
        </div>
        <div className="card" style={{ flex: 2, minWidth: 320 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-spinner" /> Bundles In Progress
            </h3>
            <SearchInput value={query} onChange={setQuery} style={{ maxWidth: 180 }} />
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bundle</th>
                    <th>Subject</th>
                    <th>Range</th>
                    <th>Evaluator</th>
                    <th>Progress</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center text-muted" style={{ padding: 20 }}>
                        No bundles currently in progress.
                      </td>
                    </tr>
                  )}
                  {displayRows.map((b) => (
                    <tr key={b.id}>
                      <td>{b.id}</td>
                      <td>{b.subject}</td>
                      <td>{b.range}</td>
                      <td>{b.evaluator}</td>
                      <td>
                        <div className="progress" style={{ width: 100 }}>
                          <div className="progress-bar" style={{ width: `${b.progress}%` }} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function ScrutinizerDashboard() {
  const navigate = useNavigate();
  const bundles = useBundleStore((s) => s.bundles);
  const submitted = bundles.filter((b) => b.scrutiny);
  const pending = bundles.filter((b) => b.scrutiny === 'Pending Review').length;
  const approved = bundles.filter((b) => b.scrutiny === 'Approved').length;
  const totalErrors = bundles.reduce((sum, b) => sum + (b.errors || 0), 0);
  const { query, setQuery, filtered: displayRows } = useTableSearch(submitted, (b) => `${b.id} ${b.subject} ${b.evaluator}`);

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Scrutiny queue for Sem IV Regular Apr 2026.
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-inbox" />
          </div>
          <div className="label">Submitted for Scrutiny</div>
          <div className="value">{submitted.length}</div>
          <div className="sub">Bundles evaluated so far</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-hourglass-half" />
          </div>
          <div className="label">Pending Review</div>
          <div className="value" style={{ color: 'var(--warning)' }}>
            {pending}
          </div>
          <div className="sub">Needs your review</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-check-circle" />
          </div>
          <div className="label">Approved</div>
          <div className="value" style={{ color: 'var(--success)' }}>
            {approved}
          </div>
          <div className="sub">Cleared for consolidation</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-exclamation-triangle" />
          </div>
          <div className="label">Flagged Errors</div>
          <div className="value" style={{ color: 'var(--danger)' }}>
            {totalErrors}
          </div>
          <div className="sub">Across submitted bundles</div>
        </div>
      </div>
      <div className="flex gap-4" style={{ flexWrap: 'wrap' }}>
        <div className="card" style={{ flex: 1, minWidth: 280 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-tasks" /> Quick Actions
            </h3>
          </div>
          <div className="card-body">
            <div className="quick-actions">
              <QuickAction icon="fa-search" text="Scrutiny" sub="Review submitted bundles" onClick={() => navigate('/scrutiny')} />
            </div>
          </div>
        </div>
        <div className="card" style={{ flex: 2, minWidth: 320 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-inbox" /> Submitted Bundles
            </h3>
            <SearchInput value={query} onChange={setQuery} style={{ maxWidth: 180 }} />
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Bundle</th>
                    <th>Subject</th>
                    <th>Range</th>
                    <th>Evaluator</th>
                    <th>Errors</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {displayRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="text-center text-muted" style={{ padding: 20 }}>
                        No bundles submitted for scrutiny yet.
                      </td>
                    </tr>
                  )}
                  {displayRows.map((b) => (
                    <tr key={b.id}>
                      <td>{b.id}</td>
                      <td>{b.subject}</td>
                      <td>{b.range}</td>
                      <td>{b.evaluator}</td>
                      <td>{b.errors || 0}</td>
                      <td>
                        <span className={`badge ${b.scrutinyClass}`}>{b.scrutiny}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// The Student login is one shared account — Aarav Sharma (S001) stands in
// as "you", the same identity already used on My Result / Marks Memo, so
// these numbers match exactly what those pages show for the same student.
function StudentDashboard() {
  const navigate = useNavigate();
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const isLive = resultDeclaredSemIV;
  const sem = isLive ? getLiveSemIVResult(CURRENT_STUDENT_ID) : studentSemData['Sem III Regular Dec 2024'];
  const totalMax = sem.subjects.reduce((s, m) => s + m.max, 0);
  const totalObtained = sem.subjects.reduce((s, m) => s + m.obtained, 0);
  const pct = Math.round((totalObtained / totalMax) * 100);

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Welcome, Aarav Sharma (S001) — B.E. Computer Engineering.
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-chart-line" />
          </div>
          <div className="label">SGPA — {sem.label}</div>
          <div className="value" style={{ color: 'var(--primary)' }}>
            {sem.sgpa}
          </div>
          <div className="sub">/ 10</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-graduation-cap" />
          </div>
          <div className="label">Cumulative CGPA</div>
          <div className="value" style={{ color: 'var(--success)' }}>
            {sem.cgpa}
          </div>
          <div className="sub">Across all semesters</div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-percentage" />
          </div>
          <div className="label">Aggregate</div>
          <div className="value">{pct}%</div>
          <div className="sub">
            {totalObtained} / {totalMax} marks
          </div>
        </div>
        <div className="stat-card">
          <div className="icon">
            <i className="fas fa-ticket-alt" />
          </div>
          <div className="label">Hall Ticket</div>
          <div className="value" style={{ fontSize: 20, color: 'var(--success)' }}>
            Generated
          </div>
          <div className="sub">HT-S001</div>
        </div>
      </div>
      {!isLive && (
        <div className="alert alert-warning">
          <i className="fas fa-hourglass-half" /> You're currently sitting Sem IV Regular Apr 2026 — its result hasn't been declared yet. The stats above are from your last completed semester.
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-tasks" /> Quick Actions
          </h3>
        </div>
        <div className="card-body">
          <div className="quick-actions">
            <QuickAction icon="fa-chart-bar" text="My Result" sub="Semester-wise marks & SGPA" onClick={() => navigate('/student-result')} />
            <QuickAction icon="fa-ticket-alt" text="Hall Ticket" sub="Download / Print" onClick={() => navigate('/hallticket')} />
            <QuickAction icon="fa-file-signature" text="Apply Revaluation" sub="Request a re-check" onClick={() => navigate('/student-revaluation')} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Overview() {
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const role = loggedInUser ? loggedInUser.role : 'exam-branch';
  if (role === 'invigilator') return <InvigilatorDashboard />;
  if (role === 'evaluator') return <EvaluatorDashboard />;
  if (role === 'scrutinizer') return <ScrutinizerDashboard />;
  if (role === 'student') return <StudentDashboard />;
  return <ExamBranchDashboard />;
}
