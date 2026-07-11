import { create } from 'zustand';
import { useBundleStore } from './useBundleStore.js';

// Bundles with errors > 0 carry a real `issues` array (specific sheet
// number + issue type + the actual mark breakdown that's wrong) so the
// Scrutiny Review modal can show exactly what's flagged, instead of just a
// bare error count with generic boilerplate text.
const INITIAL_SCRUTINY_EXAMS = {
  'Sem IV Regular Apr 2026': {
    bundles: [
      { id: 'B-001', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '1 - 25', sheets: 25, evaluator: 'Dr. Meena Iyer', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '10 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-002', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '26 - 50', sheets: 25, evaluator: 'Prof. Amit Kumar', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '11 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-003', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '51 - 75', sheets: 25, evaluator: 'Prof. Rajesh Pillai', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '11 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      {
        id: 'B-004', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '76 - 100', sheets: 25, evaluator: 'Dr. Sunita Rao', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '13 Apr 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 2,
        issues: [
          { sheet: 84, type: 'Totaling Mismatch', detail: 'Q1: 18 + Q2: 20 + Q3: 22 + Q4: 15 = 75, but total entered as 80' },
          { sheet: 97, type: 'Missing Marks', detail: 'Q4 marks not entered (left blank)' },
        ],
      },
      { id: 'B-005', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '101 - 125', sheets: 25, evaluator: 'Prof. Amit Kumar', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '11 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      {
        id: 'B-006', subjectCode: 'CS401', subject: 'DS & Algorithms', range: '126 - 150', sheets: 25, evaluator: 'Dr. Sunita Rao', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '13 Apr 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 2,
        issues: [
          { sheet: 131, type: 'Totaling Mismatch', detail: 'Q1: 20 + Q2: 19 + Q3: 18 + Q4: 21 = 78, but total entered as 82' },
          { sheet: 145, type: 'Missing Marks', detail: 'Q2 marks not entered (left blank)' },
        ],
      },
      // Mirrors data.bundles' B-008..B-016 (see seed.js) — only the ones
      // already 'Completed' there, matching the same subject/range/evaluator
      // so Scrutiny and Marks Consolidation agree on these bundles instead of
      // this subject's other bundles existing in one store but not the other.
      { id: 'B-008', subjectCode: 'CS402', subject: 'Database Management Systems', range: '176 - 200', sheets: 25, evaluator: 'Dr. Meena Iyer', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '12 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-009', subjectCode: 'CS402', subject: 'Database Management Systems', range: '201 - 225', sheets: 25, evaluator: 'Prof. Amit Kumar', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '12 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-010', subjectCode: 'CS402', subject: 'Database Management Systems', range: '226 - 250', sheets: 25, evaluator: 'Dr. Sunita Rao', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '13 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-011', subjectCode: 'CS403', subject: 'Operating Systems', range: '251 - 270', sheets: 20, evaluator: 'Prof. Rajesh Pillai', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '14 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-013', subjectCode: 'CS404', subject: 'Computer Networks', range: '291 - 315', sheets: 25, evaluator: 'Dr. Meena Iyer', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '16 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-014', subjectCode: 'CS404', subject: 'Computer Networks', range: '316 - 340', sheets: 25, evaluator: 'Prof. Amit Kumar', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '16 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-015', subjectCode: 'CS405', subject: 'Software Engineering', range: '341 - 360', sheets: 20, evaluator: 'Dr. Sunita Rao', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '18 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      {
        id: 'B-016', subjectCode: 'CS405', subject: 'Software Engineering', range: '361 - 380', sheets: 20, evaluator: 'Prof. Rajesh Pillai', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '18 Apr 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 1,
        issues: [{ sheet: 365, type: 'Missing Marks', detail: 'Q3 marks not entered (left blank)' }],
      },
    ],
  },
  'Sem VI Regular Apr 2026': {
    bundles: [
      { id: 'B-101', subjectCode: 'CS601', subject: 'Machine Learning', range: '1 - 20', sheets: 20, evaluator: 'Dr. Neha Shah', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '08 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      { id: 'B-102', subjectCode: 'CS601', subject: 'Machine Learning', range: '21 - 40', sheets: 20, evaluator: 'Prof. Amit Kumar', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '09 Apr 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 0 },
      { id: 'B-103', subjectCode: 'CS602', subject: 'Cloud Computing', range: '1 - 25', sheets: 25, evaluator: 'Dr. Meena Iyer', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '09 Apr 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      {
        id: 'B-104', subjectCode: 'CS602', subject: 'Cloud Computing', range: '26 - 50', sheets: 25, evaluator: 'Dr. Sunita Rao', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '10 Apr 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 1,
        issues: [{ sheet: 38, type: 'Totaling Mismatch', detail: 'Q1: 22 + Q2: 24 + Q3: 20 + Q4: 18 = 84, but total entered as 88' }],
      },
    ],
  },
  'Sem II Supplementary Jan 2026': {
    bundles: [
      { id: 'B-201', subjectCode: 'CS201', subject: 'Programming in C', range: '1 - 15', sheets: 15, evaluator: 'Prof. Rajesh Pillai', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '22 Jan 2026', scrutiny: 'Approved', scrutinyClass: 'badge-success', errors: 0 },
      {
        id: 'B-202', subjectCode: 'CS202', subject: 'Discrete Maths', range: '1 - 12', sheets: 12, evaluator: 'Dr. Neha Shah', status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: '23 Jan 2026', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 3,
        issues: [
          { sheet: 3, type: 'Missing Marks', detail: 'Q2 marks not entered (left blank)' },
          { sheet: 7, type: 'Totaling Mismatch', detail: 'Q1: 12 + Q2: 15 + Q3: 10 = 37, but total entered as 40' },
          { sheet: 11, type: 'Missing Marks', detail: 'Q4 marks not entered (left blank)' },
        ],
      },
    ],
  },
};

export const useScrutinyStore = create((set, get) => ({
  scrutinyExams: INITIAL_SCRUTINY_EXAMS,
  selectedScrutinyExam: 'Sem IV Regular Apr 2026',
  selectedScrutinyStatus: 'All',

  changeScrutinyExam(value) {
    set({ selectedScrutinyExam: value });
  },
  changeScrutinyStatus(value) {
    set({ selectedScrutinyStatus: value });
  },

  getScrutinyBundles() {
    const state = get();
    const exam = state.scrutinyExams[state.selectedScrutinyExam] || state.scrutinyExams['Sem IV Regular Apr 2026'];
    let list = exam.bundles.filter((b) => b.status === 'Completed');
    if (state.selectedScrutinyStatus !== 'All') list = list.filter((b) => b.scrutiny === state.selectedScrutinyStatus);
    return list;
  },

  // Called by useBundleStore.submitFinalMarks once an evaluator submits —
  // pushed into whichever exam is CURRENTLY selected on Scrutiny (a
  // pre-existing quirk: not necessarily the bundle's own exam), matching
  // the original app's `scrutinyExams[selectedScrutinyExam].bundles`.
  // `issues: []` is forced here (not just spread from `bundle`, which never
  // carries one) so a fresh submission can't inherit a previous cycle's
  // stale issues/complaints still sitting on the old record at this id.
  receiveSubmittedBundle(bundle) {
    set((state) => {
      const examLabel = state.selectedScrutinyExam;
      const exam = state.scrutinyExams[examLabel];
      const existingIdx = exam.bundles.findIndex((b) => b.id === bundle.id);
      const bundles = existingIdx >= 0 ? exam.bundles.map((b, i) => (i === existingIdx ? { ...b, ...bundle, issues: [] } : b)) : [...exam.bundles, { ...bundle, issues: [] }];
      return { scrutinyExams: { ...state.scrutinyExams, [examLabel]: { ...exam, bundles } } };
    });
  },

  returnScrutinyBundle(bundleId) {
    const fields = { status: 'Assigned', statusClass: 'badge-info', progress: 50, submitted: null, scrutiny: null, scrutinyClass: '', errors: 0, issues: [] };
    set((state) => {
      const examLabel = state.selectedScrutinyExam;
      const exam = state.scrutinyExams[examLabel];
      const bundles = exam.bundles.map((b) => (b.id === bundleId ? { ...b, ...fields } : b));
      return { scrutinyExams: { ...state.scrutinyExams, [examLabel]: { ...exam, bundles } } };
    });
    useBundleStore.getState().syncFromScrutiny(bundleId, fields);
    return get().scrutinyExams[get().selectedScrutinyExam].bundles.find((b) => b.id === bundleId);
  },

  approveScrutinyBundle(bundleId) {
    const fields = { scrutiny: 'Approved', scrutinyClass: 'badge-success' };
    set((state) => {
      const examLabel = state.selectedScrutinyExam;
      const exam = state.scrutinyExams[examLabel];
      const bundles = exam.bundles.map((b) => (b.id === bundleId ? { ...b, ...fields } : b));
      return { scrutinyExams: { ...state.scrutinyExams, [examLabel]: { ...exam, bundles } } };
    });
    useBundleStore.getState().syncFromScrutiny(bundleId, fields);
  },

  // Lets the Scrutinizer flag a specific student's marks while reviewing a
  // bundle's per-seat entries (Scrutiny.jsx's marksEntriesTable), instead of
  // only being able to see whatever `issues` a bundle happened to be seeded
  // with. `complaint` carries the full identifying detail (seat number,
  // student name, hall ticket number, subject) alongside the issue itself,
  // so — unlike the seeded issues, which only ever recorded a bare sheet
  // number — a complaint is always traceable back to one seat/student.
  // Reopens the bundle for review (flips it back to Pending Review even if
  // it was already Approved) since a flagged complaint means it isn't
  // actually ready to be locked for result processing.
  raiseComplaint(bundleId, complaint) {
    let updatedBundle = null;
    set((state) => {
      const examLabel = state.selectedScrutinyExam;
      const exam = state.scrutinyExams[examLabel];
      const bundles = exam.bundles.map((b) => {
        if (b.id !== bundleId) return b;
        const issues = [...(b.issues || []), { ...complaint, raisedAt: 'Today' }];
        updatedBundle = { ...b, issues, errors: issues.length, scrutiny: 'Pending Review', scrutinyClass: 'badge-warning' };
        return updatedBundle;
      });
      return { scrutinyExams: { ...state.scrutinyExams, [examLabel]: { ...exam, bundles } } };
    });
    if (updatedBundle) {
      useBundleStore.getState().syncFromScrutiny(bundleId, { errors: updatedBundle.errors, scrutiny: updatedBundle.scrutiny, scrutinyClass: updatedBundle.scrutinyClass });
    }
    return updatedBundle;
  },

  scrutinyApproveAll() {
    const state = get();
    const examLabel = state.selectedScrutinyExam;
    const exam = state.scrutinyExams[examLabel];
    const pending = exam.bundles.filter((b) => b.status === 'Completed' && b.scrutiny === 'Pending Review' && b.errors === 0);
    const fields = { scrutiny: 'Approved', scrutinyClass: 'badge-success' };
    set((s) => {
      const ex = s.scrutinyExams[examLabel];
      const bundles = ex.bundles.map((b) => (pending.some((p) => p.id === b.id) ? { ...b, ...fields } : b));
      return { scrutinyExams: { ...s.scrutinyExams, [examLabel]: { ...ex, bundles } } };
    });
    pending.forEach((b) => useBundleStore.getState().syncFromScrutiny(b.id, fields));
    return pending;
  },
}));
