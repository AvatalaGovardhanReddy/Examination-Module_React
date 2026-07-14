import { Fragment, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { data } from '../../data/seed.js';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { getAllProgramShortNames, getProgramCode } from '../../data/programs.js';
import { useAuthStore, CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useExamCreationStore } from '../../store/useExamCreationStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useExamFormStore } from '../../store/useExamFormStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useSeatingStore, seatingKey } from '../../store/useSeatingStore.js';
import { useInvigilatorStore } from '../../store/useInvigilatorStore.js';
import { useAttendanceStore } from '../../store/useAttendanceStore.js';
import { useMalpracticeStore } from '../../store/useMalpracticeStore.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useResultStore } from '../../store/useResultStore.js';
import { studentSemData } from '../../data/studentHistory.js';
import { getExamResultSummary, getLiveSemIVResult } from '../../data/resultHelpers.js';
import { attendanceKey } from '../../lib/attendance.js';
import { effectiveEligibility } from '../../lib/eligibility.js';
import { getRegistrationRoster } from '../../lib/registration.js';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

// Curated stops through the module's real routes — the dashboard's own
// clickable map of the workflow, complementing WorkflowStrip's per-section view.
const EXAM_FLOW_STAGES = [
  { label: 'Create Exam', sub: 'Setup & configuration', icon: 'fa-plus-circle', path: '/exam-creation' },
  { label: 'Pre-Exam', sub: 'Registration · Hall Ticket', icon: 'fa-calendar-alt', path: '/registration' },
  { label: 'Exam Day', sub: 'Attendance · Answer Sheet', icon: 'fa-pen-alt', path: '/attendance' },
  { label: 'Post-Exam', sub: 'Evaluation · Scrutiny', icon: 'fa-check-double', path: '/bundle' },
  { label: 'Result', sub: 'Declaration · Marks Memo', icon: 'fa-chart-bar', path: '/result-declaration' },
];

const PROGRAM_PHASES = [
  { key: 'exam', label: 'Exam Creation', icon: 'fa-plus-circle', route: '/exam-creation' },
  { key: 'eligibility', label: 'Eligibility', icon: 'fa-user-check', route: '/eligibility' },
  { key: 'fee', label: 'Fee Structure', icon: 'fa-rupee-sign', route: '/fee-structure' },
  { key: 'form', label: 'Exam Form', icon: 'fa-file-signature', route: '/registration' },
  { key: 'timetable', label: 'Timetable', icon: 'fa-calendar-alt', route: '/timetable' },
  { key: 'seating', label: 'Seating Plan', icon: 'fa-chair', route: '/seating' },
  { key: 'invigilator', label: 'Invigilator Duty', icon: 'fa-user-tie', route: '/invigilator' },
  { key: 'examDay', label: 'Exam Day', icon: 'fa-clipboard-check', route: '/attendance' },
  { key: 'result', label: 'Result', icon: 'fa-chart-bar', route: '/result-declaration' },
];

function phaseStatus(done, partial = false) {
  if (done) return 'Completed';
  if (partial) return 'In Progress';
  return 'Pending';
}

function statusClass(status) {
  if (status === 'Completed') return 'done';
  if (status === 'In Progress') return 'active';
  if (status === 'Locked') return 'locked';
  return 'pending';
}

function summaryHasProgramResult(examLabel, program) {
  const result = data.examResults[examLabel];
  if (!result) return false;
  const roster = (eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026']).students;
  return result.students.some((student) => roster.find((s) => s.id === student.id)?.program === program);
}

function buildProgramPhaseAnalytics({ examLabel, exam, program, overrides, criteria, feeStructure, programForms, regDeps, slots, assignments, getInvigilatorAssignments, attendanceSessions, resultDeclaredSemIV }) {
  const examConfig = eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026'];
  const students = examConfig.students.filter((s) => s.program === program && (!exam?.sem || s.sem === exam.sem));
  const eligible = students.filter((s) => effectiveEligibility(s, overrides, criteria).eligible);
  const registered = getRegistrationRoster(examLabel, regDeps).filter((r) => r.program === program && (!exam?.sem || r.sem === exam.sem));
  const programSlots = slots.filter((s) => s.program === program);
  const form = Object.values(programForms).find((f) => f.program === program && (!exam?.sem || f.sem === exam.sem));
  const feeCodes = programSlots.map((s) => s.code);
  const pricedSubjects = feeCodes.filter((code) => (feeStructure.subjectFees || {})[code] > 0).length;
  const seatingSlotsDone = programSlots.filter((slot) => {
    const globalIndex = slots.indexOf(slot);
    const map = assignments[seatingKey(examLabel, globalIndex)] || {};
    return Object.keys(map).length > 0;
  }).length;
  const invigilatorDone = programSlots.filter((slot) => {
    const idx = slots.indexOf(slot);
    const duties = getInvigilatorAssignments(idx);
    return duties.length && duties.every((d) => d.status === 'Confirmed' && d.facultyIds.length > 0);
  }).length;
  const examDayDone = programSlots.filter((slot) => data.rooms.some((room) => attendanceSessions[attendanceKey(slot.date, slot.session, room.name)]?.submitted)).length;
  const resultDone = examLabel === 'Sem IV Regular Apr 2026' ? resultDeclaredSemIV : !!data.examResults[examLabel] && exam?.status === 'Closed';
  const resultAvailable = !!data.examResults[examLabel];

  const eligibilityGenerated = students.length > 0;
  const resultForProgram = resultAvailable && summaryHasProgramResult(examLabel, program);
  const phases = {
    exam: { status: phaseStatus(!!exam), detail: exam ? `${exam.type} · ${exam.status}` : 'Exam not created' },
    eligibility: { status: phaseStatus(eligibilityGenerated), detail: `${eligible.length}/${students.length} eligible` },
    fee: { status: phaseStatus(feeStructure.published && pricedSubjects === feeCodes.length && feeCodes.length > 0, feeStructure.published || pricedSubjects > 0), detail: `${pricedSubjects}/${feeCodes.length || 0} subjects priced` },
    form: { status: phaseStatus(!!form?.published, !!form), detail: form ? `${form.courses.length} course(s) · ${form.published ? 'Published' : 'Draft'}` : 'No exam form' },
    timetable: { status: phaseStatus(programSlots.length > 0 && programSlots.every((s) => s.published !== false), programSlots.length > 0), detail: `${programSlots.length} slot(s)` },
    seating: { status: phaseStatus(programSlots.length > 0 && seatingSlotsDone === programSlots.length, seatingSlotsDone > 0), detail: `${seatingSlotsDone}/${programSlots.length} slot(s) seated` },
    invigilator: { status: phaseStatus(programSlots.length > 0 && invigilatorDone === programSlots.length, invigilatorDone > 0), detail: `${invigilatorDone}/${programSlots.length} duty chart(s)` },
    examDay: { status: phaseStatus(programSlots.length > 0 && examDayDone === programSlots.length, examDayDone > 0 || exam?.status === 'Active'), detail: `${examDayDone}/${programSlots.length} session(s) submitted` },
    result: { status: phaseStatus(resultDone && resultForProgram, resultForProgram), detail: resultDone && resultForProgram ? 'Declared' : resultForProgram ? 'Marks available' : 'Pending evaluation' },
  };
  const orderedPhases = {};
  let blockedBy = null;
  PROGRAM_PHASES.forEach((phase) => {
    if (blockedBy) {
      orderedPhases[phase.key] = { status: 'Locked', detail: `Complete ${blockedBy} first` };
      return;
    }
    orderedPhases[phase.key] = phases[phase.key];
    if (phases[phase.key].status !== 'Completed') blockedBy = phase.label;
  });

  const completed = PROGRAM_PHASES.filter((phase) => orderedPhases[phase.key].status === 'Completed').length;
  const active = PROGRAM_PHASES.find((phase) => ['In Progress', 'Pending'].includes(orderedPhases[phase.key].status)) || PROGRAM_PHASES[PROGRAM_PHASES.length - 1];
  return { program, code: getProgramCode(program), students: students.length, registered: registered.length, slots: programSlots.length, phases: orderedPhases, completed, percent: Math.round((completed / PROGRAM_PHASES.length) * 100), activePhase: active.label };
}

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
  const [selectedProgram, setSelectedProgram] = useState('All Programs');
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const recentExams = useExamCreationStore((s) => s.recentExams);
  const overrides = useEligibilityStore((s) => s.overrides);
  const criteria = useEligibilityStore((s) => s.criteria);
  const feeStructure = useFeeStructureStore((s) => s.getStructure(currentExamLabel));
  const programForms = useExamFormStore((s) => s.programForms);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const approvals = useRegistrationStore((s) => s.approvals);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const slotsByExam = useTimetableStore((s) => s.slotsByExam);
  const seatingAssignments = useSeatingStore((s) => s.assignments);
  const getInvigilatorAssignments = useInvigilatorStore((s) => s.getAssignments);
  const attendanceSessions = useAttendanceStore((s) => s.sessions);
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const exam = recentExams.find((e) => e.label === currentExamLabel) || recentExams[0];
  const examLabel = exam?.label || currentExamLabel;
  const slots = slotsByExam[examLabel] || [];
  const summary = getExamResultSummary('Sem IV Regular Apr 2026');
  const regDeps = { eligibilityOverrides: overrides, feePayments, approvals, subjectSelections, confirmations, feeStructure };
  const programs = getAllProgramShortNames().filter((program) => {
    const rosterHasProgram = (eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026']).students.some((s) => s.program === program);
    const timetableHasProgram = slots.some((s) => s.program === program);
    return rosterHasProgram || timetableHasProgram;
  });
  const analyticsRows = programs.map((program) =>
    buildProgramPhaseAnalytics({
      examLabel,
      exam,
      program,
      overrides,
      criteria,
      feeStructure,
      programForms,
      regDeps,
      slots,
      assignments: seatingAssignments,
      getInvigilatorAssignments,
      attendanceSessions,
      resultDeclaredSemIV,
    }),
  );
  const visibleAnalyticsRows = selectedProgram === 'All Programs' ? analyticsRows : analyticsRows.filter((row) => row.program === selectedProgram);
  const selectedAnalytics = visibleAnalyticsRows[0] || analyticsRows[0];
  const avgProgress = analyticsRows.length ? Math.round(analyticsRows.reduce((sum, row) => sum + row.percent, 0) / analyticsRows.length) : 0;
  const phaseBuckets = PROGRAM_PHASES.map((phase) => ({
    label: phase.label,
    icon: phase.icon,
    count: analyticsRows.filter((row) => row.activePhase === phase.label).length,
  })).filter((phase) => phase.count > 0);

  return (
    <div className="page-content">
      <div className="phase-bar">
        <div className="phase done">
          <i className="fas fa-check-circle" /> Pre-Exam
        </div>
        <div className="phase active">
          <i className="fas fa-spinner" /> Exam Day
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
          <div className="sub">Exam Day phase</div>
        </div>
      </div>
      <div className="program-phase-dashboard">
        <div className="program-phase-header">
          <div>
            <h3><i className="fas fa-project-diagram" /> Program Phase Analytics</h3>
            <p>Track every program across exam creation, eligibility, fees, forms, timetable, seating, invigilation, exam day, and result stages.</p>
          </div>
          <div className="flex gap-2" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <select className="form-control" value={selectedProgram} onChange={(e) => setSelectedProgram(e.target.value)}>
              <option>All Programs</option>
              {programs.map((program) => (
                <option key={program}>{program}</option>
              ))}
            </select>
            <span className="chip"><i className="fas fa-calendar-check" /> {examLabel}</span>
          </div>
        </div>
        <div className="program-phase-summary">
          <div className="program-progress-card">
            <div>
              <span>Overall Program Progress</span>
              <strong>{avgProgress}%</strong>
              <small>{analyticsRows.length} program(s) tracked for this exam</small>
            </div>
            <div className="program-progress-ring" style={{ background: `conic-gradient(var(--success) 0 ${avgProgress}%, var(--border) ${avgProgress}% 100%)` }}>
              <span>{avgProgress}%</span>
            </div>
          </div>
          {selectedAnalytics && (
            <div className="program-current-card">
              <span>Current Focus</span>
              <strong>{selectedProgram === 'All Programs' ? 'All Programs' : selectedAnalytics.program}</strong>
              <small>{selectedProgram === 'All Programs' ? `${visibleAnalyticsRows.length} programs visible` : `${selectedAnalytics.activePhase} · ${selectedAnalytics.percent}% complete`}</small>
            </div>
          )}
          <div className="program-current-card">
            <span>Registered Students</span>
            <strong>{visibleAnalyticsRows.reduce((sum, row) => sum + row.registered, 0)}</strong>
            <small>Across selected program scope</small>
          </div>
          <div className="program-current-card">
            <span>Timetable Slots</span>
            <strong>{visibleAnalyticsRows.reduce((sum, row) => sum + row.slots, 0)}</strong>
            <small>Program-wise scheduled papers</small>
          </div>
        </div>
        <div className="program-phase-buckets">
          {phaseBuckets.map((phase) => (
            <div key={phase.label} className="program-phase-bucket">
              <i className={`fas ${phase.icon}`} />
              <div>
                <strong>{phase.count}</strong>
                <span>{phase.label}</span>
              </div>
            </div>
          ))}
        </div>
        {selectedAnalytics && selectedProgram !== 'All Programs' && (
          <div className="program-phase-cards">
            {PROGRAM_PHASES.map((phase) => {
              const info = selectedAnalytics.phases[phase.key];
              const locked = info.status === 'Locked';
              return (
                <Link key={phase.key} to={phase.route} className={`program-phase-card ${statusClass(info.status)}`} onClick={(e) => locked && e.preventDefault()} aria-disabled={locked}>
                  <i className={`fas ${phase.icon}`} />
                  <div>
                    <strong>{phase.label}</strong>
                    <span>{info.status}</span>
                    <small>{info.detail}</small>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
        <div className="card">
          <div className="card-header">
            <h3><i className="fas fa-table" /> Program Wise Phase Matrix</h3>
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Program</th>
                    <th>Students</th>
                    <th>Registered</th>
                    <th>Progress</th>
                    {PROGRAM_PHASES.map((phase) => (
                      <th key={phase.key}>{phase.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleAnalyticsRows.map((row) => (
                    <tr key={row.program}>
                      <td>
                        <strong>{row.program}</strong>
                        <div className="text-muted" style={{ fontSize: 11 }}>{row.code || '—'}</div>
                      </td>
                      <td>{row.students}</td>
                      <td>{row.registered}</td>
                      <td>
                        <div className="program-mini-progress">
                          <span style={{ width: `${row.percent}%` }} />
                        </div>
                        <div className="text-muted" style={{ fontSize: 11 }}>{row.percent}% · {row.activePhase}</div>
                      </td>
                      {PROGRAM_PHASES.map((phase) => {
                        const info = row.phases[phase.key];
                        return (
                          <td key={phase.key}>
                            <span className={`phase-pill ${statusClass(info.status)}`} title={info.detail}>
                              {info.status}
                            </span>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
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
                <h4>Exam Day Activities</h4>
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
          <div className="pipeline">
            {EXAM_FLOW_STAGES.map((stage, i) => (
              <Fragment key={stage.label}>
                <Link to={stage.path} className="pipeline-stage">
                  <div className="pipeline-stage-dot">
                    <i className={`fas ${stage.icon}`} />
                  </div>
                  <div className="pipeline-stage-label">{stage.label}</div>
                  <div className="pipeline-stage-sub">{stage.sub}</div>
                </Link>
                {i < EXAM_FLOW_STAGES.length - 1 && (
                  <div className="pipeline-arrow">
                    <i className="fas fa-arrow-right" />
                  </div>
                )}
              </Fragment>
            ))}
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
