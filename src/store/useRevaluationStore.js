import { create } from 'zustand';

export const REVAL_EXAMS_SEED = {
  'Sem IV Regular Apr 2026': {
    label: 'Sem IV Regular Apr 2026',
    revaluationApplications: [
      { student: 'Rahul Verma', subject: 'OS', marks: 38, feePaid: true, evaluator: '—', status: 'Pending', statusClass: 'badge-warning' },
      { student: 'Arjun Desai', subject: 'DS', marks: 42, feePaid: true, evaluator: 'Dr. Neha Shah', status: 'In Progress', statusClass: 'badge-info' },
      { student: 'Divya Kulkarni', subject: 'SE', marks: 35, feePaid: true, evaluator: 'Dr. Meena Iyer', status: 'Revised: 48', statusClass: 'badge-success' },
      { student: 'Vikram Singh', subject: 'Maths IV', marks: 28, feePaid: false, evaluator: '—', status: 'Fee Pending', statusClass: 'badge-danger' },
    ],
    universityRevaluationTracking: [
      { student: 'Rahul Verma', subject: 'OS', marks: 38, feePaid: true, uniStatus: 'Submitted to University', uniStatusClass: 'badge-warning', revised: '—' },
      { student: 'Arjun Desai', subject: 'DS', marks: 42, feePaid: true, uniStatus: 'Awaiting University', uniStatusClass: 'badge-info', revised: '—' },
      { student: 'Divya Kulkarni', subject: 'SE', marks: 35, feePaid: true, uniStatus: 'Revised Result Received', uniStatusClass: 'badge-success', revised: '48' },
      { student: 'Vikram Singh', subject: 'Maths IV', marks: 28, feePaid: false, uniStatus: 'Fee Pending', uniStatusClass: 'badge-danger', revised: '—' },
    ],
  },
  'Sem VI Regular Apr 2026': {
    label: 'Sem VI Regular Apr 2026',
    revaluationApplications: [
      { student: 'Neha Sharma', subject: 'CN', marks: 36, feePaid: true, evaluator: '—', status: 'Pending', statusClass: 'badge-warning' },
      { student: 'Karan Singh', subject: 'SE', marks: 40, feePaid: true, evaluator: 'Prof. Rajesh Pillai', status: 'In Progress', statusClass: 'badge-info' },
      { student: 'Rohit Deshmukh', subject: 'DBMS', marks: 32, feePaid: true, evaluator: 'Dr. Sunita Rao', status: 'Revised: 45', statusClass: 'badge-success' },
    ],
    universityRevaluationTracking: [
      { student: 'Neha Sharma', subject: 'CN', marks: 36, feePaid: true, uniStatus: 'Submitted to University', uniStatusClass: 'badge-warning', revised: '—' },
      { student: 'Karan Singh', subject: 'SE', marks: 40, feePaid: true, uniStatus: 'Awaiting University', uniStatusClass: 'badge-info', revised: '—' },
      { student: 'Rohit Deshmukh', subject: 'DBMS', marks: 32, feePaid: true, uniStatus: 'Revised Result Received', uniStatusClass: 'badge-success', revised: '45' },
    ],
  },
  'Sem II Supplementary Jan 2026': {
    label: 'Sem II Supplementary Jan 2026',
    revaluationApplications: [
      { student: 'Akash Tiwari', subject: 'Maths I', marks: 22, feePaid: false, evaluator: '—', status: 'Fee Pending', statusClass: 'badge-danger' },
      { student: 'Pooja Reddy', subject: 'Physics', marks: 26, feePaid: true, evaluator: 'Dr. Meena Iyer', status: 'In Progress', statusClass: 'badge-info' },
    ],
    universityRevaluationTracking: [
      { student: 'Akash Tiwari', subject: 'Maths I', marks: 22, feePaid: false, uniStatus: 'Fee Pending', uniStatusClass: 'badge-danger', revised: '—' },
      { student: 'Pooja Reddy', subject: 'Physics', marks: 26, feePaid: true, uniStatus: 'Awaiting University', uniStatusClass: 'badge-info', revised: '—' },
    ],
  },
};

// create-flows.js's student/subject option pools for the "New Revaluation
// Request" / "Track University Revaluation" forms — dropdown-driven, not
// free text (this is the version index.html actually loads; post-exam.js's
// standalone-page copy uses different free-text fields, a stale fork).
export const REVAL_EXTRA_STUDENTS = ['Sneha Reddy', 'Ananya Gupta', 'Kavita Nair', 'Rohit Joshi', 'Aarav Sharma'];
export const REVAL_EXTRA_SUBJECTS = ['DS & Algorithms', 'DBMS', 'Operating Systems', 'Computer Networks', 'Software Engineering', 'Mathematics IV'];

export const useRevaluationStore = create((set, get) => ({
  revalExams: REVAL_EXAMS_SEED,
  selectedRevalExam: 'Sem IV Regular Apr 2026',

  changeRevalExam(value) {
    set({ selectedRevalExam: value });
  },

  getConfig() {
    const state = get();
    return state.revalExams[state.selectedRevalExam] || state.revalExams['Sem IV Regular Apr 2026'];
  },

  assignEvaluator(studentName, evaluator) {
    set((state) => {
      const examLabel = state.selectedRevalExam;
      const exam = state.revalExams[examLabel];
      const applications = exam.revaluationApplications.map((r) => (r.student === studentName ? { ...r, evaluator, status: 'In Progress', statusClass: 'badge-info' } : r));
      return { revalExams: { ...state.revalExams, [examLabel]: { ...exam, revaluationApplications: applications } } };
    });
  },

  newApplication(student, subject) {
    set((state) => {
      const examLabel = state.selectedRevalExam;
      const exam = state.revalExams[examLabel];
      const applications = [{ student, subject, marks: '—', feePaid: false, evaluator: '—', status: 'Fee Pending', statusClass: 'badge-danger' }, ...exam.revaluationApplications];
      return { revalExams: { ...state.revalExams, [examLabel]: { ...exam, revaluationApplications: applications } } };
    });
  },

  trackApplication(student, subject) {
    set((state) => {
      const examLabel = state.selectedRevalExam;
      const exam = state.revalExams[examLabel];
      const tracking = [{ student, subject, marks: '—', feePaid: true, uniStatus: 'Submitted to University', uniStatusClass: 'badge-warning', revised: '—' }, ...exam.universityRevaluationTracking];
      return { revalExams: { ...state.revalExams, [examLabel]: { ...exam, universityRevaluationTracking: tracking } } };
    });
  },

  updateUniStatus(studentName, status, revisedMarks) {
    set((state) => {
      const examLabel = state.selectedRevalExam;
      const exam = state.revalExams[examLabel];
      const uniStatusClass = status === 'Revised Result Received' ? 'badge-success' : status === 'Awaiting University' ? 'badge-info' : 'badge-warning';
      const tracking = exam.universityRevaluationTracking.map((r) => {
        if (r.student !== studentName) return r;
        const revised = status === 'Revised Result Received' ? revisedMarks || r.marks : r.revised;
        return { ...r, uniStatus: status, uniStatusClass, revised };
      });
      return { revalExams: { ...state.revalExams, [examLabel]: { ...exam, universityRevaluationTracking: tracking } } };
    });
  },
}));
