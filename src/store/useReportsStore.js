import { create } from 'zustand';

export const REPORT_STAGE_ORDER = ['Pre-Exam', 'Exam Day', 'Post-Exam', 'Analytics'];

// Every report named in the stat card subtitles has a real entry here so the
// counts never undercount what's promised.
export const REPORT_CATALOG = {
  'Eligible Student List': 'Pre-Exam', 'Registered Student List': 'Pre-Exam', 'Exam Timetable': 'Pre-Exam',
  'Hall Ticket List': 'Pre-Exam', 'Seating Plan': 'Pre-Exam', 'Invigilator Duty Chart': 'Pre-Exam',
  'Attendance Report': 'Exam Day', 'D-Form': 'Exam Day', 'Answer Sheet Report': 'Exam Day',
  'Malpractice Report': 'Exam Day', 'Collection & Dispatch Report': 'Exam Day',
  'Bundle Summary': 'Post-Exam', 'Evaluator Assignment Report': 'Post-Exam', 'Marks Entry Status': 'Post-Exam',
  'Scrutiny Report': 'Post-Exam', 'Result Summary': 'Post-Exam', 'Marks Memo Report': 'Post-Exam', 'Revaluation Report': 'Post-Exam',
  'Pass / Fail Analysis': 'Analytics', 'Backlog Report': 'Analytics', 'Subject-wise Analysis': 'Analytics',
  'Toppers List': 'Analytics', 'Trend Analysis': 'Analytics',
};
export const REPORT_CATEGORY_COUNTS = { 'Pre-Exam': 6, 'Exam Day': 5, 'Post-Exam': 7, Analytics: 5 };

// Maps an exam's real Exam Creation status to how far its reports can have
// progressed — mirrors the Pre-Exam -> Exam Day -> Post-Exam -> Analytics
// phases reports actually happen in.
function reportExamStage(exam) {
  if (!exam) return 'Analytics';
  if (exam.status === 'Pre-Exam') return 'Pre-Exam';
  if (exam.status === 'Closed') return 'Analytics';
  return 'Exam Day';
}

function addDaysToDate(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Per-exam report state (which reports are generated, and when) is derived
// once from that exam's own real start/end date and cached, so a manual
// "Generate" click sticks across re-renders instead of resetting.
function seedExamReports(examLabel, recentExams) {
  const exam = recentExams.find((e) => e.label === examLabel);
  const stage = reportExamStage(exam);
  const stageIdx = REPORT_STAGE_ORDER.indexOf(stage);
  const isClosed = !!(exam && exam.status === 'Closed');
  const seenInCategory = {};
  const reports = {};
  Object.entries(REPORT_CATALOG).forEach(([name, category]) => {
    const catIdx = REPORT_STAGE_ORDER.indexOf(category);
    seenInCategory[category] = (seenInCategory[category] || 0) + 1;
    const posInCategory = seenInCategory[category];
    let lastGenerated = null;
    if (exam && catIdx <= stageIdx) {
      const isLastPending = !isClosed && catIdx === stageIdx && posInCategory === REPORT_CATEGORY_COUNTS[category];
      if (!isLastPending) {
        const baseDate = category === 'Pre-Exam' || category === 'Exam Day' ? exam.startDate : exam.endDate;
        const offset = category === 'Pre-Exam' ? -8 + posInCategory : category === 'Exam Day' ? posInCategory : category === 'Post-Exam' ? 2 + posInCategory : 6 + posInCategory;
        lastGenerated = addDaysToDate(baseDate, offset);
      }
    }
    reports[name] = { category, lastGenerated };
  });
  return { stage, reports };
}

export const useReportsStore = create((set, get) => ({
  reportsExamsCache: {},
  selectedReportsExam: 'Sem IV Regular Apr 2026',
  selectedReportsPhase: 'All Phases',

  changeReportsExam(value) {
    set({ selectedReportsExam: value });
  },
  changeReportsPhase(value) {
    set({ selectedReportsPhase: value });
  },

  // Pure read — returns the seeded default if not yet ensured, without
  // mutating state (safe to call during render).
  getExamReports(examLabel, recentExams) {
    return get().reportsExamsCache[examLabel] || seedExamReports(examLabel, recentExams);
  },
  // Mutating: seeds this exam's report cache if it doesn't exist yet. Call
  // from an effect, not during render.
  ensureExamReports(examLabel, recentExams) {
    if (!get().reportsExamsCache[examLabel]) {
      set((state) => ({ reportsExamsCache: { ...state.reportsExamsCache, [examLabel]: seedExamReports(examLabel, recentExams) } }));
    }
  },

  generateReport(reportName) {
    set((state) => {
      const examLabel = state.selectedReportsExam;
      const exam = state.reportsExamsCache[examLabel];
      if (!exam || !exam.reports[reportName]) return state;
      const reports = { ...exam.reports, [reportName]: { ...exam.reports[reportName], lastGenerated: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) } };
      return { reportsExamsCache: { ...state.reportsExamsCache, [examLabel]: { ...exam, reports } } };
    });
  },
}));
