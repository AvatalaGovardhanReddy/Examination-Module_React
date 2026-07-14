import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { getStudentSubjects } from '../../data/registrationSubjects.js';
import { getAllProgramShortNames, getAllSemesterCodes, getProgramCode } from '../../data/programs.js';
import { computeEligibility, effectiveEligibility } from '../../lib/eligibility.js';
import { downloadHtmlDocument } from '../../lib/downloadHtmlDocument.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

function getEligibilityExamConfig(currentExamLabel) {
  return eligibilityExams[currentExamLabel] || eligibilityExams['Sem IV Regular Apr 2026'];
}

// Opens inline inside the "Set Eligibility Criteria" modal — own draft
// state, saved back to useEligibilityStore only on submit.
function CriteriaForm({ criteria, onSave }) {
  const { closeModal } = useModal();
  const [minAttendance, setMinAttendance] = useState(criteria.minAttendance);
  const [blockDetained, setBlockDetained] = useState(criteria.blockDetained);
  const [blockFeePending, setBlockFeePending] = useState(criteria.blockFeePending);
  const [blockInactive, setBlockInactive] = useState(criteria.blockInactive);

  const handleSave = () => {
    const value = Math.min(100, Math.max(0, Number(minAttendance) || 0));
    closeModal();
    onSave({ minAttendance: value, blockDetained, blockFeePending, blockInactive });
  };

  return (
    <>
      <div className="form-group">
        <label>Minimum Attendance %</label>
        <input type="number" min="0" max="100" className="form-control" value={minAttendance} onChange={(e) => setMinAttendance(e.target.value)} />
        <div className="hint">Students below this attendance are marked Not Eligible.</div>
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
          <input type="checkbox" checked={blockDetained} onChange={(e) => setBlockDetained(e.target.checked)} /> Block Detained students
        </label>
      </div>
      <div className="form-group">
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
          <input type="checkbox" checked={blockFeePending} onChange={(e) => setBlockFeePending(e.target.checked)} /> Block students with Fee Pending
        </label>
      </div>
      <div className="form-group" style={{ marginBottom: 0 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500 }}>
          <input type="checkbox" checked={blockInactive} onChange={(e) => setBlockInactive(e.target.checked)} /> Block Inactive students
        </label>
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSave}>
          <i className="fas fa-check" /> Save Criteria
        </button>
      </div>
    </>
  );
}

export default function Eligibility() {
  const navigate = useNavigate();
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const openExam = useAuthStore((s) => s.openExam);

  const overrides = useEligibilityStore((s) => s.overrides);
  const approved = useEligibilityStore((s) => s.approved);
  const programFilter = useEligibilityStore((s) => s.programFilter);
  const semFilter = useEligibilityStore((s) => s.semFilter);
  const criteria = useEligibilityStore((s) => s.criteria);
  const setOverride = useEligibilityStore((s) => s.setOverride);
  const regenerate = useEligibilityStore((s) => s.regenerate);
  const approve = useEligibilityStore((s) => s.approve);
  const setProgramFilter = useEligibilityStore((s) => s.setProgramFilter);
  const setSemFilter = useEligibilityStore((s) => s.setSemFilter);
  const setCriteria = useEligibilityStore((s) => s.setCriteria);

  const students = getEligibilityExamConfig(currentExamLabel).students;
  const programChoices = getAllProgramShortNames();
  const semChoices = getAllSemesterCodes();

  const filteredByProgramSem = students.filter((s) => (!programFilter || s.program === programFilter) && (!semFilter || s.sem === semFilter));
  const { query, setQuery, filtered: displayStudents } = useTableSearch(filteredByProgramSem, (s) => `${s.id} ${s.name} ${s.program} ${s.sem} ${s.status}`);

  const eligibleCount = students.filter((s) => effectiveEligibility(s, overrides, criteria).eligible).length;
  const notEligibleCount = students.length - eligibleCount;
  const lowAttendanceCount = students.filter((s) => s.attendance < criteria.minAttendance).length;
  const detainedCount = students.filter((s) => s.status === 'Detained').length;
  const outstandingCount = students.filter((s) => s.feeStatus === 'Pending').length;
  const summaryCards = [
    { label: 'Total Students', value: students.length, sub: currentExamLabel, icon: 'fa-users', tone: 'info' },
    { label: 'Eligible Students', value: eligibleCount, sub: 'Cleared for exam form', icon: 'fa-check-circle', tone: 'success' },
    { label: 'Not Eligible Students', value: notEligibleCount, sub: 'Blocked by current criteria', icon: 'fa-times-circle', tone: 'danger' },
    { label: 'Lack of Attendance', value: lowAttendanceCount, sub: `Below ${criteria.minAttendance}% attendance`, icon: 'fa-user-clock', tone: 'warning' },
    { label: 'Detained Students', value: detainedCount, sub: 'Academic detention status', icon: 'fa-user-lock', tone: 'danger' },
    { label: 'Outstanding Students', value: outstandingCount, sub: 'Fee pending students', icon: 'fa-file-invoice-dollar', tone: 'warning' },
  ];

  const downloadEligibilityReport = (kind) => {
    const rows = students
      .map((s) => {
        const { eligible, reasons, overridden } = effectiveEligibility(s, overrides, criteria);
        return `<tr><td>${s.id}</td><td>${s.name}</td><td>${s.program}</td><td>${getProgramCode(s.program) || '—'}</td><td>${s.sem}</td><td>${s.status}</td><td>${eligible ? 'Eligible' : 'Not Eligible'}${overridden ? ' (manual override)' : ''}</td><td>${reasons.length ? reasons.join(', ') : '—'}</td></tr>`;
      })
      .join('');
    const title = kind === 'university' ? 'University Exam Form — Eligible Student List' : 'Eligible Student List';
    const content = `<!DOCTYPE html>
<html><head><meta charset="UTF-8"><title>${title} - ${currentExamLabel}</title>
<style>body{font-family:Arial,sans-serif;margin:40px;color:#1e293b}h1{color:#2563eb;border-bottom:2px solid #e2e8f0;padding-bottom:8px}table{width:100%;border-collapse:collapse;margin-top:16px}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left;font-size:13px}th{background:#f1f5f9;font-weight:600}</style>
</head><body>
<h1>${title}</h1>
<p><strong>Exam:</strong> ${currentExamLabel}</p>
<p><strong>Total Students:</strong> ${students.length} &nbsp; <strong>Eligible:</strong> ${eligibleCount} &nbsp; <strong>Not Eligible:</strong> ${students.length - eligibleCount}</p>
<p><strong>Generated:</strong> ${new Date().toLocaleString()}</p>
<table>
<tr><th>Student ID</th><th>Name</th><th>Program</th><th>Program Code</th><th>Sem</th><th>Status</th><th>Eligibility</th><th>Reason(s)</th></tr>
${rows}
</table>
</body></html>`;
    downloadHtmlDocument(`Eligible_Student_List_${currentExamLabel.replace(/\s+/g, '_')}${kind === 'university' ? '_University' : ''}.html`, content);
    showToast((kind === 'university' ? 'University exam form export' : 'Eligible list export') + ' downloaded');
  };

  const regenerateEligibleList = () => {
    showActionModal('Regenerate Eligible List', 'This will re-check attendance, fee status, detained and inactive status for all students, and clear any manual overrides.', {
      icon: 'fa-sync',
      confirmLabel: 'Regenerate',
      confirmIcon: 'fa-sync',
      onConfirm: () => {
        regenerate();
        showToast('Eligible list regenerated');
      },
    });
  };

  const openCriteriaModal = () => {
    openModal(
      'Set Eligibility Criteria',
      <CriteriaForm
        criteria={criteria}
        onSave={(next) => {
          setCriteria(next);
          showToast('Eligibility criteria updated — list recalculated');
        }}
      />,
      <></>,
    );
  };

  const viewStudentModal = (s) => {
    const { eligible, reasons, overridden } = effectiveEligibility(s, overrides, criteria);
    const statusBadge = s.status === 'Active' ? 'badge-success' : s.status === 'Inactive' ? 'badge-neutral' : 'badge-danger';
    const subjects = getStudentSubjects(currentExamLabel, s);
    openModal(
      `${s.name} (${s.id})`,
      <>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Student ID</td><td>{s.id}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Name</td><td>{s.name}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program</td><td>{s.program}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program Code</td><td>{getProgramCode(s.program) || '—'}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td><td>{s.sem}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td><td><span className={`badge ${statusBadge}`}>{s.status}</span></td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Attendance</td><td>{s.attendance}%</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Fee Status</td><td>{s.feeStatus}</td></tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Eligibility</td>
              <td>
                <span className={`badge ${eligible ? 'badge-success' : 'badge-danger'}`}>{eligible ? 'Eligible' : 'Not Eligible'}</span>
                {reasons.length > 0 && <div className="text-muted" style={{ fontSize: 11, marginTop: 4 }}>{reasons.join(', ')}</div>}
                {overridden && <div className="text-muted" style={{ fontSize: 10, fontStyle: 'italic', marginTop: 2 }}>Manually overridden</div>}
              </td>
            </tr>
          </tbody>
        </table>
        <div style={{ marginTop: 16 }}>
          <div style={{ fontWeight: 600, marginBottom: 8 }}>Subjects to Appear</div>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            {subjects.map((sub) => (
              <span key={sub.code || sub.name} className="chip">
                {sub.name}{sub.code ? ` (${sub.code})` : ''}
              </span>
            ))}
          </div>
        </div>
      </>,
      <button className="btn" onClick={closeModal}>
        Close
      </button>,
    );
  };

  const approveEligibilityList = () => {
    openModal(
      'Approve Eligible List',
      <p>
        {eligibleCount} of {students.length} students are currently eligible for {currentExamLabel}. Approve and lock this list? This will proceed to registration.
      </p>,
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button
          className="btn btn-primary"
          onClick={() => {
            approve();
            closeModal();
            navigate('/registration');
          }}
        >
          <i className="fas fa-check" /> Approve & Proceed
        </button>
      </>,
    );
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Generate list of eligible students for the selected examination. Eligibility is checked against attendance ≥ {criteria.minAttendance}%, fee status, detained and inactive status — configurable via Set Eligibility Criteria.
      </div>
      <div className="eligibility-summary-grid">
        {summaryCards.map((card) => (
          <div key={card.label} className={`stat-card eligibility-stat-card stat-${card.tone}`}>
            <div className="icon"><i className={`fas ${card.icon}`} /></div>
            <div className="label">{card.label}</div>
            <div className="value">{card.value}</div>
            <div className="sub">{card.sub}</div>
          </div>
        ))}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
          {Object.keys(eligibilityExams).map((key) => (
            <option key={key} value={key}>{key}</option>
          ))}
        </select>
        <select className="form-control" value={programFilter} onChange={(e) => setProgramFilter(e.target.value)}>
          <option value="">All Programs</option>
          {programChoices.map((p) => (
            <option key={p} value={p}>
              {p}{getProgramCode(p) ? ` (${getProgramCode(p)})` : ''}
            </option>
          ))}
        </select>
        <select className="form-control" value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
          <option value="">All Semesters</option>
          {semChoices.map((sem) => (
            <option key={sem} value={sem}>Sem {sem}</option>
          ))}
        </select>
        <span className="chip"><i className="fas fa-clock" /> Attendance ≥ {criteria.minAttendance}%</span>
        <button className="btn btn-warning btn-sm" style={{ marginLeft: 'auto' }} onClick={openCriteriaModal}>
          <i className="fas fa-sliders-h" /> Set Eligibility Criteria
        </button>
        <button
          className="btn btn-primary btn-sm"
          onClick={regenerateEligibleList}
          disabled={approved}
          title={approved ? 'List is approved and locked — regenerate is unavailable until re-opened' : undefined}
        >
          <i className="fas fa-sync" /> Regenerate
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-users" /> Eligible Student List</h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            <button className="btn btn-sm" onClick={() => downloadEligibilityReport('standard')}>
              <i className="fas fa-download" /> Export
            </button>
            {approved ? (
              <span className="badge badge-success" style={{ fontSize: 13, padding: '6px 12px' }}>
                <i className="fas fa-check-circle" /> Approved & Locked
              </span>
            ) : (
              <button className="btn btn-primary btn-sm" onClick={approveEligibilityList}>
                <i className="fas fa-check" /> Approve List
              </button>
            )}
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Select</th><th>Student ID</th><th>Name</th><th>Program</th><th>Program Code</th><th>Sem</th><th>Status</th><th>Eligibility</th><th></th></tr>
              </thead>
              <tbody>
                {displayStudents.length === 0 && (
                  <tr><td colSpan={9} className="text-center text-muted" style={{ padding: 20 }}>No students match this Program/Semester filter.</td></tr>
                )}
                {displayStudents.map((s) => {
                  const { eligible, reasons, overridden } = effectiveEligibility(s, overrides, criteria);
                  const statusBadge = s.status === 'Active' ? 'badge-success' : s.status === 'Inactive' ? 'badge-neutral' : 'badge-danger';
                  return (
                    <tr key={s.id}>
                      <td>
                        <input
                          type="checkbox"
                          checked={eligible}
                          disabled={approved}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setOverride(s.id, checked);
                            showToast((checked ? s.name + ' marked Eligible' : s.name + ' marked Not Eligible') + ' (manual override)');
                          }}
                        />
                      </td>
                      <td>{s.id}</td>
                      <td>{s.name}</td>
                      <td>{s.program}</td>
                      <td>{getProgramCode(s.program) || '—'}</td>
                      <td>{s.sem}</td>
                      <td><span className={`badge ${statusBadge}`}>{s.status}</span></td>
                      <td>
                        <span className={`badge ${eligible ? 'badge-success' : 'badge-danger'}`}>{eligible ? 'Eligible' : 'Not Eligible'}</span>
                        {reasons.length > 0 && <div className="text-muted" style={{ fontSize: 11 }}>{reasons.join(', ')}</div>}
                        {overridden && <div className="text-muted" style={{ fontSize: 10, fontStyle: 'italic' }}>Manually overridden</div>}
                      </td>
                      <td>
                        <button className="btn btn-sm" onClick={() => viewStudentModal(s)}>
                          <i className="fas fa-eye" /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
