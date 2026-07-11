import { create } from 'zustand';
import { useAuthStore } from './useAuthStore.js';
import { registrationKey } from '../lib/registration.js';

export const useRegistrationStore = create((set) => ({
  // Which subject the Registration table is currently filtered to ('' = all).
  subjectFilter: '',
  // Registration approval is tracked per exam+student so switching exams (or
  // re-approving later) doesn't bleed state across exams. Defaults to
  // Approved when fee is already paid, Pending when fee is outstanding.
  approvals: {},
  // Per-exam fee payment status, keyed the same way as approvals. Defaults
  // to the student's base feeStatus until they pay the registration fee for
  // *this* exam, so paying is an explicit action tied to the exam's own fee.
  // Values: 'Paid' | 'Failed' (Pending is never stored explicitly — it's
  // whatever falls out of the default). Two seeded 'Failed' cases so the
  // "payment failed, pay again" retry path has something to show without a
  // real payment gateway to actually fail against: Arjun Desai (visible in
  // the staff Registration roster) and Aarav Sharma — CURRENT_STUDENT_ID,
  // the account the Student role always logs in as — so logging in as
  // Student and opening Exam Registration shows the retry flow immediately
  // instead of a screen with nothing left to do (he'd otherwise already be
  // Paid/Approved from his base profile).
  feePayments: { [registrationKey('S009', 'Sem IV Regular Apr 2026')]: 'Failed', [registrationKey('S001', 'Sem IV Regular Apr 2026')]: 'Failed' },
  // A non-backlog student's own subject picks (see lib/registration.js's
  // getRegistrationRoster) — array of subject codes, keyed the same way as
  // approvals/feePayments. Empty until the student saves a selection on the
  // Exam Registration page, at which point it overrides the old
  // auto-assigned default list for that one student+exam.
  subjectSelections: {},
  // Explicit "I confirm this registration" step, separate from payment —
  // Hall Ticket requires both Approved *and* Confirmed before a ticket can
  // be generated (see HallTicket.jsx).
  confirmations: {},

  setSubjectFilter(value) {
    set({ subjectFilter: value });
  },

  selectSubjects(studentId, examLabel, codes) {
    set((state) => ({ subjectSelections: { ...state.subjectSelections, [registrationKey(studentId, examLabel)]: codes } }));
  },

  confirmRegistration(studentId, examLabel) {
    set((state) => ({ confirmations: { ...state.confirmations, [registrationKey(studentId, examLabel)]: 'Confirmed' } }));
  },

  payFee(studentId, examLabel) {
    set((state) => ({ feePayments: { ...state.feePayments, [registrationKey(studentId, examLabel)]: 'Paid' } }));
  },

  // Lets a student's payment attempt be recorded as failed (e.g. from a mock
  // payment form) so they see the same "pay again" retry state Arjun Desai's
  // seeded example demonstrates, rather than silently staying Pending.
  failFee(studentId, examLabel) {
    set((state) => ({ feePayments: { ...state.feePayments, [registrationKey(studentId, examLabel)]: 'Failed' } }));
  },

  approveOne(studentId, examLabel) {
    set((state) => ({ approvals: { ...state.approvals, [registrationKey(studentId, examLabel)]: 'Approved' } }));
  },

  reject(studentId, examLabel) {
    set((state) => ({ approvals: { ...state.approvals, [registrationKey(studentId, examLabel)]: 'Rejected' } }));
  },

  // Approves every roster entry with fee already Paid that isn't already
  // Approved — students with pending fees stay untouched. Returns how many
  // were approved.
  approveAll(roster, examLabel) {
    let count = 0;
    set((state) => {
      const approvals = { ...state.approvals };
      roster.forEach((r) => {
        if (r.feeStatus === 'Paid' && r.approval !== 'Approved') {
          approvals[registrationKey(r.id, examLabel)] = 'Approved';
          count++;
        }
      });
      return { approvals };
    });
    return count;
  },

  // Simulates a university-approved list import: maps and approves EVERY
  // roster entry regardless of fee status — an intentional difference from
  // approveAll (Affiliated mode bypasses the fee gate here).
  importUniversityList(roster, examLabel) {
    set((state) => {
      const approvals = { ...state.approvals };
      roster.forEach((r) => {
        approvals[registrationKey(r.id, examLabel)] = 'Approved';
      });
      return { approvals };
    });
  },
}));

// Switching exams resets the subject filter (approvals/feePayments are
// already exam-scoped via their composite key, so they don't need resetting).
let lastExamLabel = useAuthStore.getState().currentExamLabel;
useAuthStore.subscribe((state) => {
  if (state.currentExamLabel !== lastExamLabel) {
    lastExamLabel = state.currentExamLabel;
    useRegistrationStore.setState({ subjectFilter: '' });
  }
});
