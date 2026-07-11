import { useState } from 'react';
import { CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useExamFormStore } from '../../store/useExamFormStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { getRegistrationRoster } from '../../lib/registration.js';
import { useSubjectCatalogStore } from '../../store/useSubjectCatalogStore.js';
import { LIVE_STUDENT_SEM_LABEL } from '../../data/studentHistory.js';
import { parseDisplayDate, DEMO_TODAY } from '../../lib/demoDate.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';

// The student side of the Fee Structure -> Exam Form -> Registration flow:
// Exam Branch declares a fee head per subject on Fee Structure, then builds
// the actual student-facing form on Registration's inline "Exam Form" panel
// (a curated subset of those priced subjects) and publishes *that* — this
// page only shows once the Exam Form itself is published, and only offers
// the subjects it included, not every subject their program has ever had a
// fee set for. The student picks among those, sees the resulting total,
// pays it, and — as an explicit step separate from paying — confirms the
// registration. Hall Ticket won't generate a ticket until both Approved
// (Exam Branch) and Confirmed (this page) are true, and only lists the
// subjects actually registered. Always for LIVE_STUDENT_SEM_LABEL
// specifically (the one exam this student portal's data is modeled for),
// independent of whatever exam is selected in the staff-facing dropdowns.
const FEE_BADGE = { Paid: 'badge-success', Pending: 'badge-warning', Failed: 'badge-danger' };
const APPROVAL_BADGE = { Approved: 'badge-success', Pending: 'badge-warning', Rejected: 'badge-danger' };

export default function ExamRegistration() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feeStructure = useFeeStructureStore((s) => s.getStructure(LIVE_STUDENT_SEM_LABEL));
  const examForm = useExamFormStore((s) => s.getForm(LIVE_STUDENT_SEM_LABEL));
  const approvals = useRegistrationStore((s) => s.approvals);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const payFee = useRegistrationStore((s) => s.payFee);
  const selectSubjects = useRegistrationStore((s) => s.selectSubjects);
  const confirmRegistration = useRegistrationStore((s) => s.confirmRegistration);
  const getSlots = useTimetableStore((s) => s.getSlots);
  const examLabel = LIVE_STUDENT_SEM_LABEL;
  const examSubjects = useSubjectCatalogStore((s) => s.getSubjects(examLabel));

  const roster = getRegistrationRoster(examLabel, { eligibilityOverrides, feePayments, approvals, subjectSelections, confirmations, feeStructure });
  const me = roster.find((r) => r.id === CURRENT_STUDENT_ID);

  // Declared before any early return — React Hooks must run in the same
  // order every render, and this page has two early "not eligible yet"
  // returns below. Sanitized against the Exam Form's own offered subjects
  // (examForm.subjectCodes, already in scope here) so a student whose old
  // auto-assigned default included a subject the form never actually
  // offered doesn't start with a hidden, unremovable selection.
  const [draftCodes, setDraftCodes] = useState(() => (me?.subjectCodes || []).filter((c) => examForm.subjectCodes.includes(c)));

  if (!examForm.published) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-file-signature" /> Exam Registration
            </h3>
          </div>
          <div className="card-body">
            <div className="alert alert-warning" style={{ marginBottom: 0 }}>
              <i className="fas fa-hourglass-half" /> The Exam Branch hasn't published the exam form for {examLabel} yet. Check back once it's published.
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!me) {
    return (
      <div className="page-content">
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-file-signature" /> Exam Registration
            </h3>
          </div>
          <div className="card-body">
            <div className="alert alert-danger" style={{ marginBottom: 0 }}>
              <i className="fas fa-exclamation-triangle" /> You aren't currently eligible to register for {examLabel} — contact the Exam Branch if you believe this is incorrect.
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Only subjects the Exam Form actually included — not every subject Fee
  // Structure has ever priced for this program. A subject can be priced
  // without being offered; only what Exam Branch added to the form counts.
  const catalog = examSubjects.filter((s) => s.program === me.program && examForm.subjectCodes.includes(s.code));
  const slots = getSlots(examLabel);
  const dateForCode = (code) => slots.find((s) => s.code === code)?.date;

  // Payment closes entirely one day before the earliest exam date among
  // the student's *currently registered* subjects (me.subjectCodes, not
  // the in-progress draft — the cutoff is about what they're actually
  // signed up for right now).
  const registeredDatePairs = me.subjectCodes.map(dateForCode).filter(Boolean).map((d) => ({ display: d, parsed: parseDisplayDate(d) }));
  const earliestDatePair = registeredDatePairs.reduce((min, d) => (!min || d.parsed < min.parsed ? d : min), null);
  const earliestExamDate = earliestDatePair?.parsed || null;
  const earliestExamDateDisplay = earliestDatePair?.display || null;
  const registrationClosed = !!earliestExamDate && DEMO_TODAY >= earliestExamDate;

  const locked = me.feeStatus === 'Paid'; // can't change subjects after paying
  const draftFeeTotal = draftCodes.reduce((sum, code) => sum + (feeStructure.subjectFees[code] || 0), 0);

  const toggleSubject = (code) => {
    if (locked) return;
    setDraftCodes((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  };

  const saveSelection = () => {
    if (draftCodes.length === 0) {
      showToast('Select at least one subject');
      return;
    }
    selectSubjects(CURRENT_STUDENT_ID, examLabel, draftCodes);
    showToast('Subject selection saved');
  };

  const payNow = () => {
    if (registrationClosed) return;
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-rupee-sign" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 4 }}>
          <tbody>
            {me.subjectCodes.map((code, i) => (
              <tr key={code}>
                <td style={{ padding: '4px 0', color: 'var(--text-muted)' }}>
                  {me.subjects[i]} <span style={{ fontFamily: 'monospace' }}>({code})</span>
                </td>
                <td style={{ padding: '4px 0', textAlign: 'right' }}>₹{feeStructure.subjectFees[code] || 0}</td>
              </tr>
            ))}
            <tr>
              <td style={{ padding: '8px 0', borderTop: '1px solid var(--border)', fontWeight: 600 }}>Subtotal</td>
              <td style={{ padding: '8px 0', borderTop: '1px solid var(--border)', textAlign: 'right', fontWeight: 600 }}>₹{me.feeDue}</td>
            </tr>
            {me.lateFeeApplies && (
              <tr>
                <td style={{ padding: '4px 0', color: 'var(--danger)' }}>
                  <i className="fas fa-exclamation-triangle" /> Late Fine (window closed {feeStructure.registrationEnd})
                </td>
                <td style={{ padding: '4px 0', textAlign: 'right', color: 'var(--danger)' }}>₹{feeStructure.lateFine}</td>
              </tr>
            )}
            <tr>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', fontWeight: 700, fontSize: 16 }}>Total Payable</td>
              <td style={{ padding: '10px 0 0', borderTop: '1px solid var(--border)', textAlign: 'right', fontWeight: 700, fontSize: 16, color: 'var(--primary)' }}>₹{me.totalDue}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted" style={{ fontSize: 12, marginTop: 12, marginBottom: 0 }}>
          <i className="fas fa-lock" /> Processed securely via the college's payment gateway. A receipt is emailed to your registered address once payment succeeds.
        </p>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-success"
          onClick={() => {
            closeModal();
            payFee(CURRENT_STUDENT_ID, examLabel);
            showToast('Payment successful — confirm your registration below to send it to the Exam Branch');
          }}
        >
          <i className="fas fa-lock" /> Pay ₹{me.totalDue} Now
        </button>
      </>
    );
    openModal(me.feeStatus === 'Failed' ? 'Pay Again' : 'Pay Registration Fee', body, footer);
  };

  const confirmNow = () => {
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-file-signature" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Exam</td>
              <td>{examLabel}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Subjects</td>
              <td>{me.subjects.join(', ')}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Amount Paid</td>
              <td>
                <span className="badge badge-success">₹{me.totalDue} Paid</span>
              </td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted" style={{ marginBottom: 0 }}>Once confirmed, your application goes to the Exam Branch for approval — your hall ticket becomes available once approved. This can't be undone from here.</p>
      </>
    );
    openModal(
      'Confirm Registration',
      body,
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            confirmRegistration(CURRENT_STUDENT_ID, examLabel);
            closeModal();
            showToast('Registration confirmed — sent to the Exam Branch for approval');
          }}
        >
          <i className="fas fa-check" /> Confirm Registration
        </button>
      </>,
    );
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Select your subjects, pay the fee, then confirm your registration. Your hall ticket becomes available only after the Exam Branch approves a paid, confirmed registration.
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3>
            <i className="fas fa-calendar-alt" /> Registration Window
          </h3>
        </div>
        <div className="card-body">
          <p style={{ margin: 0 }}>
            Open <strong>{feeStructure.registrationStart}</strong> to <strong>{feeStructure.registrationEnd}</strong>. Paying after the end date adds a late fine of <strong>₹{feeStructure.lateFine}</strong>. Payment closes entirely one day
            before your earliest subject's exam{earliestExamDate && <> (your earliest is {earliestExamDateDisplay})</>}.
          </p>
          {me.lateFeeApplies && !registrationClosed && (
            <div className="alert alert-warning" style={{ marginTop: 12, marginBottom: 0 }}>
              <i className="fas fa-exclamation-triangle" /> The registration window closed on {feeStructure.registrationEnd}. A ₹{feeStructure.lateFine} late fine now applies.
            </div>
          )}
          {registrationClosed && (
            <div className="alert alert-danger" style={{ marginTop: 12, marginBottom: 0 }}>
              <i className="fas fa-ban" /> Registration/payment is closed — your exam has begun or starts today.
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3>
            <i className="fas fa-list-check" /> Select Subjects — {me.program}
          </h3>
        </div>
        <div className="card-body">
          {me.backlog ? (
            <p className="text-muted" style={{ margin: 0 }}>
              Backlog registration — your subject(s) are fixed by academic history and can't be changed here: <strong>{me.subjects.join(', ')}</strong>.
            </p>
          ) : (
            <>
              {locked && (
                <p className="text-muted" style={{ marginTop: 0 }}>
                  <i className="fas fa-lock" /> Subjects are locked once paid. Contact the Exam Branch to change them.
                </p>
              )}
              {!locked && (
                <p className="text-muted" style={{ marginTop: 0, fontSize: 12 }}>
                  <i className="fas fa-hand-pointer" /> Click a row (or its checkbox) to select or deselect that subject, then Save Selection below.
                </p>
              )}
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: 36 }}>Select</th>
                      <th>Subject</th>
                      <th>Code</th>
                      <th>Exam Date</th>
                      <th>Fee (₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {catalog.map((s) => {
                      const selected = draftCodes.includes(s.code);
                      return (
                        <tr
                          key={s.code}
                          onClick={() => toggleSubject(s.code)}
                          style={{ cursor: locked ? 'default' : 'pointer', backgroundColor: selected ? 'var(--primary-light)' : undefined }}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input type="checkbox" checked={selected} disabled={locked} onChange={() => toggleSubject(s.code)} />
                          </td>
                          <td>{s.name}</td>
                          <td style={{ fontFamily: 'monospace' }}>{s.code}</td>
                          <td>{dateForCode(s.code) || '—'}</td>
                          <td>{feeStructure.subjectFees[s.code] || 0}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="flex-between mt-2">
                <span className="text-muted" style={{ fontSize: 13 }}>
                  Selected: <strong>{draftCodes.length}</strong> subject(s) — subtotal <strong>₹{draftFeeTotal}</strong>
                </span>
                {!locked && (
                  <button className="btn btn-primary btn-sm" onClick={saveSelection}>
                    <i className="fas fa-save" /> Save Selection
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-file-invoice-dollar" /> {examLabel} — Payment &amp; Confirmation
          </h3>
        </div>
        <div className="card-body">
          <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
            <tbody>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0', width: 200 }}>Registered Subjects</td>
                <td>{me.subjects.join(', ')}</td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Subject Fees</td>
                <td>₹{me.feeDue}</td>
              </tr>
              {me.lateFeeApplies && (
                <tr>
                  <td style={{ fontWeight: 600, padding: '6px 0' }}>Late Fine</td>
                  <td>₹{feeStructure.lateFine}</td>
                </tr>
              )}
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Total Due</td>
                <td>
                  <strong>₹{me.totalDue}</strong>
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Payment Status</td>
                <td>
                  <span className={`badge ${FEE_BADGE[me.feeStatus] || 'badge-warning'}`}>{me.feeStatus}</span>
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Registration Confirmed</td>
                <td>
                  <span className={`badge ${me.confirmed ? 'badge-success' : 'badge-warning'}`}>{me.confirmed ? 'Confirmed' : 'Not Confirmed'}</span>
                </td>
              </tr>
              <tr>
                <td style={{ fontWeight: 600, padding: '6px 0' }}>Approval Status</td>
                <td>
                  <span className={`badge ${APPROVAL_BADGE[me.approval] || 'badge-warning'}`}>{me.approval}</span>
                </td>
              </tr>
            </tbody>
          </table>

          {me.feeStatus === 'Failed' && (
            <div className="alert alert-danger">
              <i className="fas fa-exclamation-circle" /> Your last payment attempt failed. Pay again below.
            </div>
          )}

          {me.feeStatus !== 'Paid' && (
            <button className="btn btn-success" onClick={payNow} disabled={registrationClosed}>
              <i className="fas fa-rupee-sign" /> {me.feeStatus === 'Failed' ? 'Pay Again' : 'Pay Now'}
            </button>
          )}
          {me.feeStatus === 'Paid' && !me.confirmed && (
            <button className="btn btn-primary" onClick={confirmNow}>
              <i className="fas fa-check" /> Confirm Registration
            </button>
          )}
          {me.feeStatus === 'Paid' && me.confirmed && me.approval === 'Pending' && (
            <p className="text-muted" style={{ margin: 0 }}>
              <i className="fas fa-hourglass-half" /> Confirmed — awaiting Exam Branch approval.
            </p>
          )}
          {me.approval === 'Approved' && (
            <p style={{ margin: 0, color: 'var(--success)' }}>
              <i className="fas fa-check-circle" /> Approved — download your hall ticket from the Hall Ticket page.
            </p>
          )}
          {me.approval === 'Rejected' && (
            <p style={{ margin: 0, color: 'var(--danger)' }}>
              <i className="fas fa-times-circle" /> Your registration was rejected. Contact the Exam Branch for details.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
