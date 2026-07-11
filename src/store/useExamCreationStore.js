import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';

// Mutable — "Create & Activate Exam" unshifts new records here so the Recent
// Exams table actually grows as exams are created, instead of staying
// static. Fee amounts/publishing live entirely in useFeeStructureStore now
// (per-subject fee heads, not one flat number per exam) — this store only
// owns the exam's own identity/schedule/mode/status.
// `type` is one of the same two options Create New Exam's Exam Type
// dropdown now offers (Internal Exam / External Exam) — autonomous, ERP-run
// exams are Internal; the affiliated, university-controlled one is External.
const INITIAL_RECENT_EXAMS = [
  { label: 'Sem IV Regular Apr 2026', program: 'B.E. Computer', programCode: 'COMP', sem: 'IV', type: 'Internal Exam', mode: 'autonomous', status: 'Active', startDate: '10 Apr 2026', endDate: '20 Apr 2026' },
  { label: 'Sem VI Regular Apr 2026', program: 'B.E. Computer', programCode: 'COMP', sem: 'VI', type: 'Internal Exam', mode: 'autonomous', status: 'Pre-Exam', startDate: '08 Apr 2026', endDate: '22 Apr 2026' },
  { label: 'Sem II Supplementary Jan 2026', program: 'B.E. Computer', programCode: 'COMP', sem: 'II', type: 'External Exam', mode: 'affiliated', status: 'Closed', startDate: '12 Jan 2026', endDate: '20 Jan 2026' },
];

// Clicking "Open"/"View" on any Recent Exams row shows a real info popup for
// that specific exam (program, semester, mode, status) with a CTA into the
// right next step.
export const EXAM_STATUS_INFO = {
  Active: { icon: 'fa-play-circle', color: 'var(--success)', text: 'This exam is currently active — the in-exam phase (attendance, answer sheet tracking) is underway.', cta: 'Go to Attendance', ctaIcon: 'fa-clipboard-check', route: '/attendance' },
  'Pre-Exam': { icon: 'fa-hourglass-half', color: 'var(--warning)', text: 'This exam has been created and is ready for the next Pre-Exam step: generating the eligible student list.', cta: 'Go to Eligibility', ctaIcon: 'fa-users', route: '/eligibility' },
  Closed: { icon: 'fa-lock', color: 'var(--text-muted)', text: 'This exam cycle is closed. Result was declared and marks memos were issued to all students.', cta: 'View Result Summary', ctaIcon: 'fa-chart-bar', route: '/result-declaration' },
};

export const useExamCreationStore = create((set, get) => ({
  recentExams: INITIAL_RECENT_EXAMS,

  getExam(examLabel) {
    return get().recentExams.find((e) => e.label === examLabel);
  },

  createExam({ programName, programCode, semester, examType, year, startDate, endDate }) {
    const semShort = semester.replace('Semester ', '');
    const programShort = 'B.E. ' + programName.replace('B.E. ', '').split(' ')[0];
    const label = `Sem ${semShort} ${examType} ${year}`;
    const currentMode = useAuthStore.getState().currentMode;
    set((state) => ({
      recentExams: [{ label, program: programShort, programCode, sem: semShort, type: examType, mode: currentMode, status: 'Pre-Exam', startDate, endDate }, ...state.recentExams],
    }));
    useAuthStore.getState().openExam(label);
    return label;
  },

  deleteExam(examLabel) {
    set((state) => {
      const recentExams = state.recentExams.filter((x) => x.label !== examLabel);
      const fallbackLabel = recentExams[0] ? recentExams[0].label : null;
      const auth = useAuthStore.getState();
      if (auth.currentExamLabel === examLabel && fallbackLabel) auth.openExam(fallbackLabel);
      return { recentExams };
    });
  },
}));
