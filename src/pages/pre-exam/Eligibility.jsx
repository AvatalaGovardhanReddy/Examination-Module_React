import { useNavigate } from 'react-router-dom';
import { eligibilityExams } from '../../data/eligibilityExams.js';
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

export default function Eligibility() {
  const navigate = useNavigate();
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const currentMode = useAuthStore((s) => s.currentMode);
  const openExam = useAuthStore((s) => s.openExam);

  const overrides = useEligibilityStore((s) => s.overrides);
  const approved = useEligibilityStore((s) => s.approved);
  const programFilter = useEligibilityStore((s) => s.programFilter);
  const semFilter = useEligibilityStore((s) => s.semFilter);
  const setOverride = useEligibilityStore((s) => s.setOverride);
  const regenerate = useEligibilityStore((s) => s.regenerate);
  const approve = useEligibilityStore((s) => s.approve);
  const setProgramFilter = useEligibilityStore((s) => s.setProgramFilter);
  const setSemFilter = useEligibilityStore((s) => s.setSemFilter);

  const students = getEligibilityExamConfig(currentExamLabel).students;
  const programChoices = getAllProgramShortNames();
  const semChoices = getAllSemesterCodes();

  const filteredByProgramSem = students.filter((s) => (!programFilter || s.program === programFilter) && (!semFilter || s.sem === semFilter));
  const { query, setQuery, filtered: displayStudents } = useTableSearch(filteredByProgramSem, (s) => `${s.id} ${s.name} ${s.program} ${s.sem} ${s.status}`);

  const eligibleCount = students.filter((s) => effectiveEligibility(s, overrides).eligible).length;
  const notEligibleCount = students.length - eligibleCount;

  const downloadEligibilityReport = (kind) => {
    const rows = students
      .map((s) => {
        const { eligible, reasons, overridden } = effectiveEligibility(s, overrides);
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
        <i className="fas fa-info-circle" /> Generate list of eligible students for the selected examination. Eligibility is checked against attendance ≥ 75%, fee status, detained and inactive status.
        {currentMode !== 'autonomous' ? ' This list can also be exported for university exam form submission.' : ''}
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
        <span className="chip"><i className="fas fa-check-circle" style={{ color: '#059669' }} /> {eligibleCount} Eligible</span>
        <span className="chip"><i className="fas fa-times-circle" style={{ color: '#dc2626' }} /> {notEligibleCount} Not Eligible</span>
        <span className="chip"><i className="fas fa-clock" /> Attendance ≥ 75%</span>
        {currentMode !== 'autonomous' && (
          <button className="btn btn-sm" onClick={() => downloadEligibilityReport('university')}>
            <i className="fas fa-file-export" /> Export for University Exam Form
          </button>
        )}
        <button
          className="btn btn-primary btn-sm"
          style={{ marginLeft: 'auto' }}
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
                <tr><th>Student ID</th><th>Name</th><th>Program</th><th>Program Code</th><th>Sem</th><th>Status</th><th>Eligibility</th><th>Select</th></tr>
              </thead>
              <tbody>
                {displayStudents.length === 0 && (
                  <tr><td colSpan={8} className="text-center text-muted" style={{ padding: 20 }}>No students match this Program/Semester filter.</td></tr>
                )}
                {displayStudents.map((s) => {
                  const { eligible, reasons, overridden } = effectiveEligibility(s, overrides);
                  const statusBadge = s.status === 'Active' ? 'badge-success' : s.status === 'Inactive' ? 'badge-neutral' : 'badge-danger';
                  return (
                    <tr key={s.id}>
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
