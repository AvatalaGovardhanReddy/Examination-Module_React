import { eligibilityExams } from '../data/eligibilityExams.js';
import { registrationSubjects, resolveSubjectCode } from '../data/registrationSubjects.js';
import { useSubjectCatalogStore } from '../store/useSubjectCatalogStore.js';
import { computeEligibility } from './eligibility.js';
import { parseDisplayDate, DEMO_TODAY } from './demoDate.js';

export function registrationKey(studentId, examLabel) {
  return `${examLabel}|${studentId}`;
}

// Registration eligibility is narrower than Eligibility-page eligibility: a
// student who is Detained, below the attendance threshold, or Inactive can't
// register at all, but "Fee pending" alone shouldn't block registration —
// fee is checked as its own separate gate on the *approval*, after the
// student has already registered. A manual override on the Eligibility page
// (either direction) is still honored outright.
export function isRegistrationEligible(s, eligibilityOverrides) {
  const overridden = Object.prototype.hasOwnProperty.call(eligibilityOverrides, s.id);
  if (overridden) return eligibilityOverrides[s.id];
  const blockingReasons = computeEligibility(s).reasons.filter((r) => r !== 'Fee pending');
  return blockingReasons.length === 0;
}

// Optional examLabel lets callers build another exam's roster without
// disturbing the globally "open" exam (e.g. a student's Hall Ticket history
// across every exam they've ever registered for, regardless of which exam
// is currently selected elsewhere in the app). eligibilityOverrides/
// feePayments/approvals/subjectSelections/confirmations/feeStructure are all
// passed in explicitly (rather than read from a store here) so this stays a
// pure function callers can subscribe to reactively from whichever store
// slice they need.
//
// `subjectSelections` (keyed by registrationKey, value = array of subject
// codes) lets a *non-backlog* student pick their own subjects from their
// program's full catalog (examSubjectCatalog) instead of the old
// auto-assigned defaultByProgram/override list — falls back to that old
// list until a student actually makes a selection, so nothing changes for
// anyone who hasn't touched the new Exam Registration page yet. Backlog
// students (perStudentBacklog, or an override with backlog:true) never get
// a free choice — their subject list is fixed by academic history.
//
// `feeStructure` (from useFeeStructureStore) turns the selected subject
// codes into an actual amount due (`feeDue`), and — compared against
// DEMO_TODAY (see lib/demoDate.js) and the structure's own
// registrationEnd/lateFine — whether a late fee currently applies
// (`lateFeeApplies`) and the resulting `totalDue`. Both are `null` when no
// fee structure was passed in, so callers that don't care about money
// (Hall Ticket, etc.) aren't forced to thread one through.
export function getRegistrationRoster(examLabel, { eligibilityOverrides, feePayments, approvals, subjectSelections = {}, confirmations = {}, feeStructure = null }) {
  const examConfig = eligibilityExams[examLabel] || eligibilityExams['Sem IV Regular Apr 2026'];
  const eligible = examConfig.students.filter((s) => isRegistrationEligible(s, eligibilityOverrides));
  const cfg = registrationSubjects[examLabel] || registrationSubjects['Sem IV Regular Apr 2026'];
  const catalog = useSubjectCatalogStore.getState().getSubjects(examLabel);
  const lateFeeApplies = !!(feeStructure && feeStructure.registrationEnd && DEMO_TODAY > parseDisplayDate(feeStructure.registrationEnd));

  return eligible.map((s) => {
    let subjects, subjectCodes, backlog, selectable;
    const key = registrationKey(s.id, examLabel);
    if (cfg.perStudentBacklog) {
      subjects = cfg.perStudentBacklog[s.id] || ['General'];
      subjectCodes = subjects.map((name) => resolveSubjectCode(cfg, s.program, name));
      backlog = true;
      selectable = false;
    } else {
      const override = cfg.overrides && cfg.overrides[s.id];
      backlog = !!(override && override.backlog);
      selectable = !backlog;
      const chosenCodes = selectable ? subjectSelections[key] : null;
      if (chosenCodes && chosenCodes.length) {
        subjectCodes = chosenCodes;
        subjects = chosenCodes.map((code) => catalog.find((c) => c.code === code)?.name || code);
      } else {
        const defaultSubjects = cfg.defaultByProgram ? cfg.defaultByProgram[s.program] || cfg.default || ['General'] : cfg.default;
        subjects = override ? override.subjects : defaultSubjects;
        subjectCodes = subjects.map((name) => resolveSubjectCode(cfg, s.program, name));
      }
    }
    const feeStatus = Object.prototype.hasOwnProperty.call(feePayments, key) ? feePayments[key] : s.feeStatus;
    const approval = Object.prototype.hasOwnProperty.call(approvals, key) ? approvals[key] : feeStatus === 'Paid' ? 'Approved' : 'Pending';
    const confirmed = confirmations[key] === 'Confirmed';
    const feeDue = feeStructure ? subjectCodes.reduce((sum, code) => sum + (feeStructure.subjectFees[code] || 0), 0) : null;
    const totalDue = feeDue != null ? feeDue + (lateFeeApplies ? feeStructure.lateFine || 0 : 0) : null;
    return { id: s.id, name: s.name, program: s.program, sem: s.sem, subjects, subjectCodes, backlog, selectable, feeStatus, approval, confirmed, feeDue, lateFeeApplies, totalDue };
  });
}

// "DS (CS401), DBMS (CS402)" — subject name paired with its code, falling
// back to the bare name when an exam has no code on file for it.
export function formatRegisteredSubjects(r) {
  return r.subjects.map((name, i) => (r.subjectCodes[i] ? `${name} (${r.subjectCodes[i]})` : name)).join(', ');
}
