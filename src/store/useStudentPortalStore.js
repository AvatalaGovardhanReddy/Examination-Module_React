import { create } from 'zustand';
import { LIVE_STUDENT_SEM_LABEL } from '../data/studentHistory.js';

export const SCAN_FEE = 200;
export const RECHECK_FEE = 300;

// Revaluation lifecycle, cheapest-first (matches how most colleges actually
// run this): pay ₹200 for a scanned copy of the answer sheet (no marks
// change, just visibility) -> once Exam Branch uploads it, the student can
// optionally pay ₹300 for an actual recheck -> Exam Branch re-marks and
// updates the result. `scan_requested` -> `scan_ready` -> `recheck_requested`
// -> `completed`. The two seed applications are historical/already-resolved
// (no real uploaded file to demo), so their scannedCopy stays null — the
// view UI treats that as "not available" rather than erroring.
const INITIAL_APPLICATIONS = [
  { id: 1, semester: 'Sem III Regular Dec 2024', subject: 'Microprocessors', subjectCode: 'MP301', obtained: 66, date: '28 Dec 2024', stage: 'recheck_requested', scanFee: SCAN_FEE, scanFeePaid: true, scannedCopy: null, recheckFee: RECHECK_FEE, recheckFeePaid: true, recheckDate: '02 Jan 2025', revised: '—' },
  { id: 2, semester: 'Sem II Regular Jul 2024', subject: 'Basic Electrical Engg.', subjectCode: 'EE201', obtained: 65, date: '25 Jul 2024', stage: 'completed', scanFee: SCAN_FEE, scanFeePaid: true, scannedCopy: null, recheckFee: RECHECK_FEE, recheckFeePaid: true, recheckDate: '29 Jul 2024', revised: 70 },
];

function todayDisplay() {
  const d = new Date();
  return d.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()] + ' ' + d.getFullYear();
}

// selectedStudentSem is shared between My Result and Apply Revaluation (the
// old app kept it as one global `let` both pages read/wrote), so switching
// semester on one page carries over to the other.
export const useStudentPortalStore = create((set) => ({
  selectedStudentSem: LIVE_STUDENT_SEM_LABEL,
  revalApplications: INITIAL_APPLICATIONS,
  nextRevalAppId: 3,

  changeStudentSem(value) {
    set({ selectedStudentSem: value });
  },

  // First step of revaluation: pay the scanned-copy fee. Nothing about
  // marks yet — Exam Branch just owes the student a copy of their answer
  // sheet at this stage.
  applyRevaluation(semester, subject, subjectCode, obtained) {
    set((state) => ({
      revalApplications: [
        { id: state.nextRevalAppId, semester, subject, subjectCode, obtained, date: todayDisplay(), stage: 'scan_requested', scanFee: SCAN_FEE, scanFeePaid: true, scannedCopy: null, recheckFee: RECHECK_FEE, recheckFeePaid: false, recheckDate: null, revised: '—' },
        ...state.revalApplications,
      ],
      nextRevalAppId: state.nextRevalAppId + 1,
    }));
  },

  // Exam Branch's side of step one — attaches the actual uploaded file
  // (read client-side via FileReader, so no backend/file storage needed for
  // this to work end-to-end in the browser) and moves the application to
  // 'scan_ready' so the student can view it and optionally request a recheck.
  uploadScannedCopy(appId, file) {
    set((state) => ({
      revalApplications: state.revalApplications.map((a) => (a.id === appId ? { ...a, scannedCopy: file, stage: 'scan_ready' } : a)),
    }));
  },

  // Second step: student pays the recheck fee once they've seen the scanned
  // copy — only meaningful once a copy is actually available.
  requestRecheck(appId) {
    set((state) => ({
      revalApplications: state.revalApplications.map((a) => (a.id === appId ? { ...a, recheckFeePaid: true, recheckDate: todayDisplay(), stage: 'recheck_requested' } : a)),
    }));
  },

  // Exam Branch's side of step two — records the re-marked result.
  updateRevisedMarks(appId, revisedMarks) {
    set((state) => ({
      revalApplications: state.revalApplications.map((a) => (a.id === appId ? { ...a, revised: revisedMarks, stage: 'completed' } : a)),
    }));
  },
}));
