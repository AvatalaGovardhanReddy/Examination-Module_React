import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { getExamSubjectOptions } from '../../data/registrationSubjects.js';
import { getProgramCode } from '../../data/programs.js';
import { getRegistrationRoster, formatRegisteredSubjects } from '../../lib/registration.js';
import { downloadHtmlDocument } from '../../lib/downloadHtmlDocument.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useExamFormStore } from '../../store/useExamFormStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useSubjectCatalogStore } from '../../store/useSubjectCatalogStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

const APPROVAL_BADGE = { Approved: 'badge-success', Pending: 'badge-warning', Rejected: 'badge-danger' };
const FEE_BADGE = { Paid: 'badge-success', Pending: 'badge-warning', Failed: 'badge-danger' };

// Opens inline at the top of the Registration page (not a modal, not a
// separate route) when the "Exam Form" button is clicked. Builds the
// curated subset of subjects students actually see and can apply for —
// distinct from Fee Structure, which only declares each subject's fee.
// Selecting a subject here just fetches (read-only) whatever fee Fee
// Structure already set for it. Remounted (`key={examLabel}` at the call
// site) whenever the exam changes, so its draft state doesn't leak across
// exams.
function ExamFormPanel({ examLabel }) {
  const { showToast } = useToast();
  const feeStructure = useFeeStructureStore((s) => s.getStructure(examLabel));
  const examForm = useExamFormStore((s) => s.getForm(examLabel));
  const saveSubjects = useExamFormStore((s) => s.saveSubjects);
  const publishForm = useExamFormStore((s) => s.publish);
  const catalog = useSubjectCatalogStore((s) => s.getSubjects(examLabel));
  // This exam label spans every program sitting Sem IV the same week (see
  // examTimetables.js), so the raw catalog is a flat mix of every program's
  // subjects. Default the picker to just the first program instead of
  // showing all of them at once — "All Programs" is still one filter away
  // for anyone who does want the full cross-program list.
  const programs = [...new Set(catalog.map((s) => s.program).filter(Boolean))];
  const [programFilter, setProgramFilter] = useState(programs[0] || '');
  const filteredCatalog = programFilter ? catalog.filter((s) => s.program === programFilter) : catalog;

  const [draftCodes, setDraftCodes] = useState(examForm.subjectCodes);
  const [pickedCode, setPickedCode] = useState(filteredCatalog[0]?.code || '');

  const nameFor = (code) => catalog.find((s) => s.code === code)?.name || code;
  const feeFor = (code) => feeStructure.subjectFees[code] || 0;
  const programFor = (code) => catalog.find((s) => s.code === code)?.program;
  const visibleDraftCodes = programFilter ? draftCodes.filter((c) => programFor(c) === programFilter) : draftCodes;

  const handleProgramFilter = (value) => {
    setProgramFilter(value);
    const nextCatalog = value ? catalog.filter((s) => s.program === value) : catalog;
    setPickedCode(nextCatalog[0]?.code || '');
  };

  const addSubject = () => {
    if (!pickedCode || draftCodes.includes(pickedCode)) return;
    setDraftCodes((prev) => [...prev, pickedCode]);
  };
  const removeSubject = (code) => setDraftCodes((prev) => prev.filter((c) => c !== code));

  const handleSave = () => {
    saveSubjects(examLabel, draftCodes);
    showToast('Exam Form subjects saved');
  };

  const handlePublish = () => {
    if (draftCodes.length === 0) {
      showToast('Add at least one subject before publishing');
      return;
    }
    saveSubjects(examLabel, draftCodes);
    publishForm(examLabel);
    showToast('Exam Form published — students can now see and apply for it');
  };

  return (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <h3>
          <i className="fas fa-file-signature" /> Exam Form — {examLabel}
        </h3>
        <span className={`badge ${examForm.published ? 'badge-success' : 'badge-warning'}`}>{examForm.published ? 'Published to Students' : 'Not Published'}</span>
      </div>
      <div className="card-body">
        <p className="text-muted" style={{ marginTop: 0 }}>
          Add the subjects this exam's registration form should offer to students. Each subject's fee is fetched from Fee Structure — set it there first if it shows ₹0.
        </p>
        <div className="filter-bar" style={{ marginBottom: 16 }}>
          <select className="form-control" value={programFilter} onChange={(e) => handleProgramFilter(e.target.value)}>
            <option value="">All Programs</option>
            {programs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <select className="form-control" value={pickedCode} onChange={(e) => setPickedCode(e.target.value)}>
            {filteredCatalog.map((s) => (
              <option key={s.code} value={s.code}>
                {s.name} ({s.code}){s.program ? ` — ${s.program}` : ''}
              </option>
            ))}
          </select>
          <span className="chip">
            <i className="fas fa-rupee-sign" /> Fee: ₹{feeFor(pickedCode)} (from Fee Structure)
          </span>
          <button className="btn btn-sm btn-primary" onClick={addSubject}>
            <i className="fas fa-plus" /> Add
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Subject</th>
                <th>Code</th>
                <th>Fee (₹)</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {visibleDraftCodes.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center text-muted" style={{ padding: 16 }}>
                    {draftCodes.length === 0 ? 'No subjects added yet.' : `No ${programFilter} subjects added yet.`}
                  </td>
                </tr>
              )}
              {visibleDraftCodes.map((code) => (
                <tr key={code}>
                  <td>{nameFor(code)}</td>
                  <td style={{ fontFamily: 'monospace' }}>{code}</td>
                  <td>{feeFor(code)}</td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => removeSubject(code)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex-between mt-2">
          <button className="btn btn-sm" onClick={handleSave}>
            <i className="fas fa-save" /> Save
          </button>
          {examForm.published ? (
            <span className="badge badge-success" style={{ padding: '6px 10px' }}>
              <i className="fas fa-check-circle" /> Published to Students
            </span>
          ) : (
            <button className="btn btn-sm btn-success" onClick={handlePublish}>
              <i className="fas fa-bullhorn" /> Publish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Registration() {
  const navigate = useNavigate();
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const currentMode = useAuthStore((s) => s.currentMode);
  const openExam = useAuthStore((s) => s.openExam);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feeStructure = useFeeStructureStore((s) => s.getStructure(currentExamLabel));
  const [showExamForm, setShowExamForm] = useState(false);

  const subjectFilter = useRegistrationStore((s) => s.subjectFilter);
  const approvals = useRegistrationStore((s) => s.approvals);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const setSubjectFilter = useRegistrationStore((s) => s.setSubjectFilter);
  const payFee = useRegistrationStore((s) => s.payFee);
  const approveOne = useRegistrationStore((s) => s.approveOne);
  const reject = useRegistrationStore((s) => s.reject);
  const approveAll = useRegistrationStore((s) => s.approveAll);
  const importUniversityList = useRegistrationStore((s) => s.importUniversityList);

  const isAutonomous = currentMode === 'autonomous';
  const isAffiliated = currentMode === 'affiliated';
  const modeAlert = isAutonomous
    ? 'Autonomous mode: Students pick their own subjects and pay per the Fee Structure; confirm registration approval directly in ERP.'
    : isAffiliated
      ? 'Affiliated mode: Export exam form data to the university and import the university-approved student list.'
      : 'Hybrid mode: Approve internal/practical subjects in ERP; export external subjects to the university.';

  const roster = getRegistrationRoster(currentExamLabel, { eligibilityOverrides, feePayments, approvals, subjectSelections, confirmations, feeStructure });
  const approvedCount = roster.filter((r) => r.approval === 'Approved').length;
  const confirmedCount = roster.filter((r) => r.confirmed).length;
  const subjectOptions = getExamSubjectOptions(currentExamLabel);

  const subjectFiltered = subjectFilter ? roster.filter((r) => r.subjects.includes(subjectFilter)) : roster;
  const { query, setQuery, filtered: displayRoster } = useTableSearch(subjectFiltered, (r) => `${r.name} ${r.id} ${formatRegisteredSubjects(r)} ${r.feeStatus} ${r.approval}`);

  const viewRegistrationStudent = (studentId) => {
    const r = roster.find((x) => x.id === studentId);
    if (!r) return;
    const canApprove = r.approval !== 'Approved';
    const canReject = r.approval !== 'Rejected';
    const feeBadge = FEE_BADGE[r.feeStatus] || 'badge-warning';
    const icon = r.approval === 'Approved' ? 'fa-user-check' : r.approval === 'Rejected' ? 'fa-user-times' : 'fa-user-clock';
    const iconColor = r.approval === 'Approved' ? 'var(--success)' : r.approval === 'Rejected' ? 'var(--danger)' : 'var(--warning)';
    openModal(
      `${r.name} (${r.id})`,
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className={`fas ${icon}`} style={{ fontSize: 40, color: iconColor }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Student ID</td><td>{r.id}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Name</td><td>{r.name}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program</td><td>{r.program}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program Code</td><td>{getProgramCode(r.program) || '—'}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td><td>{r.sem}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Exam</td><td>{currentExamLabel}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Subjects Registered</td><td>{formatRegisteredSubjects(r)}{r.backlog ? ' (Backlog)' : ''}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Fee Due</td><td>₹{r.totalDue ?? 0}{r.lateFeeApplies ? ' (incl. late fine)' : ''}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Fee Status</td><td><span className={`badge ${feeBadge}`}>{r.feeStatus}</span></td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Confirmed</td><td><span className={`badge ${r.confirmed ? 'badge-success' : 'badge-warning'}`}>{r.confirmed ? 'Confirmed' : 'Not Confirmed'}</span></td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Approval</td><td><span className={`badge ${APPROVAL_BADGE[r.approval]}`}>{r.approval}</span></td></tr>
          </tbody>
        </table>
      </>,
      <>
        <button className="btn" onClick={closeModal}>Close</button>
        {canReject && (
          <button
            className="btn btn-danger"
            onClick={() => {
              closeModal();
              rejectRegistration(r.id);
            }}
          >
            <i className="fas fa-user-times" /> Reject
          </button>
        )}
        {canApprove && (
          <button
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              approveOne(r.id, currentExamLabel);
              showToast('Registration approved for ' + r.name);
            }}
          >
            <i className="fas fa-check" /> {r.approval === 'Rejected' ? 'Approve' : 'Approve Anyway'}
          </button>
        )}
      </>,
    );
  };

  const rejectRegistration = (studentId) => {
    const r = roster.find((x) => x.id === studentId);
    if (!r) return;
    showActionModal('Reject Registration', `Reject ${r.name}'s registration for ${currentExamLabel}? They will not be issued a hall ticket unless this is reversed.`, {
      icon: 'fa-user-times',
      iconColor: 'var(--danger)',
      confirmLabel: 'Reject',
      confirmClass: 'btn-danger',
      confirmIcon: 'fa-user-times',
      onConfirm: () => {
        reject(studentId, currentExamLabel);
        showToast('Registration rejected for ' + r.name);
      },
    });
  };

  const payRegistrationFee = (studentId) => {
    const r = roster.find((x) => x.id === studentId);
    if (!r) return;
    payFee(studentId, currentExamLabel);
    showToast(`${r.name} paid ₹${r.totalDue ?? 0} for ${currentExamLabel}`);
  };

  const finalApproveAllRegistrations = () => {
    const blockedByFee = roster.filter((r) => r.feeStatus !== 'Paid' && r.approval !== 'Approved');
    const toApprove = roster.filter((r) => r.feeStatus === 'Paid' && r.approval !== 'Approved');
    const message = toApprove.length
      ? `Approve registration for ${toApprove.length} student(s) with fees paid?${blockedByFee.length ? ` ${blockedByFee.length} student(s) with pending fees will remain on hold.` : ''}`
      : blockedByFee.length
        ? `All remaining student(s) (${blockedByFee.length}) have fee payments pending and cannot be approved yet.`
        : 'All students are already approved.';
    openModal(
      'Final Approve All',
      <p>{message}</p>,
      toApprove.length ? (
        <>
          <button className="btn" onClick={closeModal}>Cancel</button>
          <button
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              const count = approveAll(roster, currentExamLabel);
              showToast(count + ' student(s) approved for ' + currentExamLabel);
            }}
          >
            <i className="fas fa-check" /> Approve {toApprove.length}
          </button>
        </>
      ) : (
        <button className="btn btn-primary" onClick={closeModal}>OK</button>
      ),
    );
  };

  const importUniversityRegistrationList = () => {
    showActionModal('Import University List', 'Select the university-approved student list file to import — this maps every registered student to the university-confirmed approval status.', {
      icon: 'fa-file-import',
      confirmLabel: 'Choose File',
      confirmIcon: 'fa-upload',
      onConfirm: () => {
        importUniversityList(roster, currentExamLabel);
        showToast('University-approved list imported — ' + roster.length + ' student(s) mapped and approved');
      },
    });
  };

  const downloadRegistrationReport = () => {
    const rows = roster.map((r) => `<tr><td>${r.id}</td><td>${r.name}</td><td>${formatRegisteredSubjects(r)}${r.backlog ? ' (Backlog)' : ''}</td><td>₹${r.totalDue ?? 0}</td><td>${r.feeStatus}</td><td>${r.approval}</td></tr>`).join('');
    const content = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>Exam Registration - ${currentExamLabel}</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#1e293b}h1{color:#2563eb;border-bottom:2px solid #e2e8f0;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;font-size:13px}th{background:#f1f5f9;font-weight:600}</style>
</head><body>
<h1>Exam Registration / Exam Form</h1>
<p><strong>Exam:</strong> ${currentExamLabel}</p>
<p><strong>Registered:</strong> ${roster.length} &nbsp; <strong>Approved:</strong> ${approvedCount} &nbsp; <strong>Pending:</strong> ${roster.length - approvedCount}</p>
<p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
<table>
<tr><th>Student ID</th><th>Name</th><th>Subjects Registered</th><th>Fee Due</th><th>Fee Status</th><th>Approval</th></tr>
${rows}
</table>
</body></html>`;
    downloadHtmlDocument(`Exam_Registration_${currentExamLabel.replace(/\s+/g, '_')}.html`, content);
    showToast('Exam registration export downloaded');
  };

  return (
    <div className="page-content">
      <div className="alert alert-info"><i className="fas fa-info-circle" /> {modeAlert}</div>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
          {Object.keys(eligibilityExams).map((key) => (
            <option key={key} value={key}>{key}</option>
          ))}
        </select>
        <select className="form-control" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
          <option value="">All Subjects</option>
          {subjectOptions.map((o) => (
            <option key={o.name} value={o.name}>
              {o.name}{o.code ? ` (${o.code})` : ''}
            </option>
          ))}
        </select>
        <span className="chip"><i className="fas fa-users" /> {roster.length} Registered</span>
        <span className="chip"><i className="fas fa-check-circle" style={{ color: '#059669' }} /> {approvedCount} Approved</span>
        <span className="chip"><i className="fas fa-clipboard-check" /> {confirmedCount} Confirmed</span>
        <button className="btn btn-sm" onClick={() => navigate('/fee-structure')}>
          <i className="fas fa-rupee-sign" /> Fee Structure {feeStructure.published ? '' : '(Not Published)'}
        </button>
        <button className={`btn btn-sm ${showExamForm ? 'btn-primary' : ''}`} onClick={() => setShowExamForm((v) => !v)}>
          <i className="fas fa-file-signature" /> Exam Form
        </button>
        <div className="flex gap-2" style={{ marginLeft: 'auto' }}>
          {!isAutonomous && (
            <button className="btn btn-sm" onClick={downloadRegistrationReport}>
              <i className="fas fa-file-export" /> Export to University
            </button>
          )}
        </div>
      </div>
      {showExamForm ? (
        <ExamFormPanel key={currentExamLabel} examLabel={currentExamLabel} />
      ) : (
        <div className="card">
          <div className="card-header">
            <h3><i className="fas fa-file-signature" /> Exam Registration Roster</h3>
            <div className="flex gap-2">
              <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
              {isAffiliated ? (
                <button className="btn btn-success btn-sm" onClick={importUniversityRegistrationList}>
                  <i className="fas fa-file-import" /> Import University List
                </button>
              ) : (
                <button className="btn btn-success btn-sm" onClick={finalApproveAllRegistrations}>
                  <i className="fas fa-check" /> Final Approve All
                </button>
              )}
            </div>
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Student</th><th>Subjects Registered</th><th>Fee Due</th><th>Fee Status</th><th>Confirmed</th><th>Approval</th><th></th></tr>
                </thead>
                <tbody>
                  {displayRoster.length === 0 && (
                    <tr><td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>{subjectFilter ? 'No students registered for this subject.' : 'No eligible students to register for this exam.'}</td></tr>
                  )}
                  {displayRoster.map((r) => (
                    <tr key={r.id}>
                      <td>{r.name} ({r.id})</td>
                      <td>{formatRegisteredSubjects(r)}{r.backlog ? ' (Backlog)' : ''}</td>
                      <td>₹{r.totalDue ?? 0}{r.lateFeeApplies ? ' *' : ''}</td>
                      <td><span className={`badge ${FEE_BADGE[r.feeStatus] || 'badge-warning'}`}>{r.feeStatus}</span></td>
                      <td><span className={`badge ${r.confirmed ? 'badge-success' : 'badge-warning'}`}>{r.confirmed ? 'Confirmed' : '—'}</span></td>
                      <td><span className={`badge ${APPROVAL_BADGE[r.approval]}`}>{r.approval}</span></td>
                      <td>
                        <div className="flex gap-2">
                          {r.feeStatus !== 'Paid' && (
                            <button className="btn btn-sm btn-success" onClick={() => payRegistrationFee(r.id)}>
                              <i className="fas fa-rupee-sign" /> Pay Fee
                            </button>
                          )}
                          <button className="btn btn-sm btn-primary" onClick={() => viewRegistrationStudent(r.id)}>View</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="text-muted" style={{ fontSize: 12, marginTop: 12 }}>* includes the late fine — registration window has closed for this exam.</div>
          </div>
        </div>
      )}
    </div>
  );
}
