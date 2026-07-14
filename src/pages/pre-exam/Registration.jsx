import { useState } from 'react';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { examSubjectCatalog } from '../../data/examTimetables.js';
import { examCreationCatalog, getAllProgramShortNames, getAllSemesterCodes, getProgramCode } from '../../data/programs.js';
import { getRegistrationRoster, formatRegisteredSubjects } from '../../lib/registration.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useExamFormStore } from '../../store/useExamFormStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

const APPROVAL_BADGE = { Approved: 'badge-success', Pending: 'badge-warning', Rejected: 'badge-danger' };
const FEE_BADGE = { Paid: 'badge-success', Pending: 'badge-warning', Failed: 'badge-danger' };

// The only semesters with a real seeded subject catalog (examSubjectCatalog
// is keyed by exam label, not by semester) — "Fetch Courses" looks a
// program's subjects up through whichever of these its selected semester
// maps to; every other semester has no catalog to fetch from yet.
const EXAM_LABEL_FOR_SEM = { IV: 'Sem IV Regular Apr 2026', VI: 'Sem VI Regular Apr 2026', II: 'Sem II Supplementary Jan 2026' };

function getCatalogCourses(program, sem) {
  const examLabel = EXAM_LABEL_FOR_SEM[sem];
  if (!examLabel) return [];
  return (examSubjectCatalog[examLabel] || []).filter((s) => s.program === program).map((s) => ({ name: s.name, code: s.code }));
}

// Opens inline inside the "Create Exam Form" modal — basic fields, any
// custom fields the Exam Branch wants to add, and courses (fetched from the
// catalog and/or added manually) all collected up front, so a form can be
// created fully populated in one step.
function CreateExamFormForm({ existingKeys, onCreate }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const programs = getAllProgramShortNames();
  const semesters = getAllSemesterCodes();
  const [program, setProgram] = useState(programs[0]);
  const [sem, setSem] = useState(semesters[0]);
  const [academicYear, setAcademicYear] = useState(examCreationCatalog.academicYears[0]);
  const [examType, setExamType] = useState(examCreationCatalog.examTypes[0]);
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [lateFineDeadline, setLateFineDeadline] = useState('');
  const [lateFineAmount, setLateFineAmount] = useState('');
  const [extraordinaryLateFineDeadline, setExtraordinaryLateFineDeadline] = useState('');
  const [extraordinaryLateFineAmount, setExtraordinaryLateFineAmount] = useState('');

  const [customFields, setCustomFields] = useState([]);
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldValue, setFieldValue] = useState('');

  const [courses, setCourses] = useState([]);
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');

  const addCustomField = () => {
    const label = fieldLabel.trim();
    if (!label) {
      showToast('Enter a field name');
      return;
    }
    if (customFields.some((f) => f.label.toLowerCase() === label.toLowerCase())) {
      showToast('A field with that name already exists');
      return;
    }
    setCustomFields((prev) => [...prev, { label, value: fieldValue.trim() }]);
    setFieldLabel('');
    setFieldValue('');
  };
  const removeCustomField = (label) => setCustomFields((prev) => prev.filter((f) => f.label !== label));

  const addCourse = () => {
    const name = courseName.trim();
    const code = courseCode.trim().toUpperCase();
    if (!name || !code) {
      showToast('Enter a course name and code');
      return;
    }
    if (courses.some((c) => c.code === code)) {
      showToast('That course code is already added');
      return;
    }
    setCourses((prev) => [...prev, { name, code }]);
    setCourseName('');
    setCourseCode('');
  };
  const removeCourse = (code) => setCourses((prev) => prev.filter((c) => c.code !== code));

  const fetchCourses = () => {
    const found = getCatalogCourses(program, sem);
    if (found.length === 0) {
      showToast(`No course catalog found for ${program} — Sem ${sem}. Add courses manually below.`);
      return;
    }
    setCourses((prev) => [...prev, ...found.filter((c) => !prev.some((p) => p.code === c.code))]);
    showToast(`${found.length} course(s) fetched`);
  };

  const handleSubmit = () => {
    if (existingKeys.has(`${program}|${sem}`)) {
      showToast(`An exam form already exists for ${program} — Sem ${sem}`);
      return;
    }
    if (!registrationDeadline) {
      showToast('Select a registration deadline');
      return;
    }
    closeModal();
    onCreate(program, sem, {
      academicYear,
      examType,
      registrationDeadline,
      lateFineDeadline,
      lateFineAmount: Number(lateFineAmount) || 0,
      extraordinaryLateFineDeadline,
      extraordinaryLateFineAmount: Number(extraordinaryLateFineAmount) || 0,
      customFields,
      courses,
    });
  };

  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label>Program</label>
          <select className="form-control" value={program} onChange={(e) => setProgram(e.target.value)}>
            {programs.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Semester</label>
          <select className="form-control" value={sem} onChange={(e) => setSem(e.target.value)}>
            {semesters.map((s) => (
              <option key={s} value={s}>
                Sem {s}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Academic Year</label>
          <select className="form-control" value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}>
            {examCreationCatalog.academicYears.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Exam Type</label>
          <select className="form-control" value={examType} onChange={(e) => setExamType(e.target.value)}>
            {examCreationCatalog.examTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Registration Deadline</label>
        <input type="date" className="form-control" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Late Fine Deadline</label>
          <input type="date" className="form-control" value={lateFineDeadline} onChange={(e) => setLateFineDeadline(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Late Fine Amount (₹)</label>
          <input type="number" min="0" step="10" className="form-control" placeholder="0" value={lateFineAmount} onChange={(e) => setLateFineAmount(e.target.value)} />
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Extraordinary Late Fine Deadline</label>
          <input type="date" className="form-control" value={extraordinaryLateFineDeadline} onChange={(e) => setExtraordinaryLateFineDeadline(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Extraordinary Late Fine Amount (₹)</label>
          <input type="number" min="0" step="10" className="form-control" placeholder="0" value={extraordinaryLateFineAmount} onChange={(e) => setExtraordinaryLateFineAmount(e.target.value)} />
        </div>
      </div>

      <div className="section-title" style={{ fontSize: 14, marginBottom: 8 }}>
        <i className="fas fa-sliders-h" /> Custom Fields
      </div>
      <div className="filter-bar" style={{ marginBottom: 12 }}>
        <input className="form-control" style={{ minWidth: 150 }} placeholder="Field name" value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} />
        <input className="form-control" style={{ minWidth: 150 }} placeholder="Field value (optional)" value={fieldValue} onChange={(e) => setFieldValue(e.target.value)} />
        <button className="btn btn-sm" onClick={addCustomField}>
          <i className="fas fa-plus" /> Add Field
        </button>
      </div>
      {customFields.length > 0 && (
        <div style={{ display: 'grid', gap: 10, marginBottom: 16 }}>
          {customFields.map((f) => (
            <div key={f.label} className="form-row" style={{ marginBottom: 0, alignItems: 'flex-end' }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>{f.label}</label>
                <input className="form-control" value={f.value || ''} readOnly />
              </div>
              <button className="btn btn-sm btn-danger" style={{ height: 38, alignSelf: 'flex-end' }} onClick={() => removeCustomField(f.label)}>
                <i className="fas fa-times" /> Remove
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="section-title" style={{ fontSize: 14, marginBottom: 8 }}>
        <i className="fas fa-book" /> Courses
      </div>
      <div className="filter-bar" style={{ marginBottom: 12 }}>
        <button className="btn btn-sm btn-primary" onClick={fetchCourses}>
          <i className="fas fa-cloud-download-alt" /> Fetch Courses
        </button>
        <input className="form-control" style={{ minWidth: 160 }} placeholder="Course name" value={courseName} onChange={(e) => setCourseName(e.target.value)} />
        <input className="form-control" style={{ width: 110, fontFamily: 'monospace' }} placeholder="Code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} />
        <button className="btn btn-sm" onClick={addCourse}>
          <i className="fas fa-plus" /> Add
        </button>
      </div>
      {courses.length > 0 && (
        <div className="table-wrap" style={{ marginBottom: 8 }}>
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Code</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {courses.map((c) => (
                <tr key={c.code}>
                  <td>{c.name}</td>
                  <td style={{ fontFamily: 'monospace' }}>{c.code}</td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => removeCourse(c.code)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit}>
          <i className="fas fa-check" /> Create Exam Form
        </button>
      </div>
    </>
  );
}

// The list of every created exam form (Program + Sem level) — the page's
// landing view. "View" opens its basic fields + courses; "Registered
// Students" opens the filtered registration roster for that Program/Sem.
function ExamFormList({ forms, summaryCards, onCreate, onView, onRoster }) {
  const { openModal } = useModal();
  const existingKeys = new Set(forms.map((f) => `${f.program}|${f.sem}`));

  const openCreateModal = () => {
    openModal('Create Exam Form', <CreateExamFormForm existingKeys={existingKeys} onCreate={onCreate} />, <></>);
  };

  return (
    <>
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
      <div className="card">
      <div className="card-header">
        <h3>
          <i className="fas fa-file-signature" /> Exam Forms
        </h3>
        <button className="btn btn-primary btn-sm" onClick={openCreateModal}>
          <i className="fas fa-plus" /> Create Exam Form
        </button>
      </div>
      <div className="card-body">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Program</th>
                <th>Semester</th>
                <th>Academic Year</th>
                <th>Registration Deadline</th>
                <th>Late Fine</th>
                <th>Extraordinary Late Fine</th>
                <th>Courses</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {forms.length === 0 && (
                <tr>
                  <td colSpan={9} className="text-center text-muted" style={{ padding: 20 }}>
                    No exam forms created yet. Click "Create Exam Form" to add one.
                  </td>
                </tr>
              )}
              {forms.map((f) => (
                <tr key={`${f.program}|${f.sem}`}>
                  <td>
                    {f.program} <span className="text-muted">({getProgramCode(f.program) || '—'})</span>
                  </td>
                  <td>Sem {f.sem}</td>
                  <td>{f.academicYear}</td>
                  <td>{f.registrationDeadline || '—'}</td>
                  <td>{f.lateFineAmount ? `₹${f.lateFineAmount}${f.lateFineDeadline ? ` (till ${f.lateFineDeadline})` : ''}` : '—'}</td>
                  <td>{f.extraordinaryLateFineAmount ? `₹${f.extraordinaryLateFineAmount}${f.extraordinaryLateFineDeadline ? ` (till ${f.extraordinaryLateFineDeadline})` : ''}` : '—'}</td>
                  <td>{f.courses.length}</td>
                  <td>
                    <span className={`badge ${f.published ? 'badge-success' : 'badge-warning'}`}>{f.published ? 'Published' : 'Draft'}</span>
                  </td>
                  <td>
                    <div className="flex gap-2">
                      <button className="btn btn-sm" onClick={() => onView(f.program, f.sem)}>
                        <i className="fas fa-eye" /> View
                      </button>
                      <button className="btn btn-sm btn-primary" onClick={() => onRoster(f.program, f.sem)}>
                        <i className="fas fa-users" /> Registered Students
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
    </>
  );
}

// Basic fields (read-only) + courses (add/remove, free entry — name + code)
// for one Program/Sem exam form.
function ExamFormView({ program, sem, onBack }) {
  const { showToast } = useToast();
  const { showActionModal } = useModal();
  const form = useExamFormStore((s) => s.getProgramForm(program, sem));
  const addCourse = useExamFormStore((s) => s.addProgramFormCourse);
  const removeCourse = useExamFormStore((s) => s.removeProgramFormCourse);
  const addCustomField = useExamFormStore((s) => s.addProgramFormCustomField);
  const removeCustomField = useExamFormStore((s) => s.removeProgramFormCustomField);
  const publish = useExamFormStore((s) => s.publishProgramForm);
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldValue, setFieldValue] = useState('');

  if (!form) return null;

  const handleAddField = () => {
    const label = fieldLabel.trim();
    if (!label) {
      showToast('Enter a field name');
      return;
    }
    addCustomField(program, sem, { label, value: fieldValue.trim() });
    setFieldLabel('');
    setFieldValue('');
  };

  const handleAddCourse = () => {
    const name = courseName.trim();
    const code = courseCode.trim().toUpperCase();
    if (!name || !code) {
      showToast('Enter a course name and code');
      return;
    }
    addCourse(program, sem, { name, code });
    showToast(`${name} added`);
    setCourseName('');
    setCourseCode('');
  };

  const handleFetchCourses = () => {
    const found = getCatalogCourses(program, sem);
    if (found.length === 0) {
      showToast(`No course catalog found for ${program} — Sem ${sem}. Add courses manually.`);
      return;
    }
    found.forEach((c) => addCourse(program, sem, c));
    showToast(`${found.length} course(s) fetched`);
  };

  const handleRemoveCourse = (code, name) => {
    showActionModal('Remove Course', `Remove "${name}" from this exam form?`, {
      icon: 'fa-trash',
      iconColor: 'var(--danger)',
      confirmLabel: 'Remove',
      confirmClass: 'btn-danger',
      confirmIcon: 'fa-trash',
      onConfirm: () => {
        removeCourse(program, sem, code);
        showToast(name + ' removed');
      },
    });
  };

  const publishForm = () => {
    if (form.courses.length === 0) {
      showToast('Add at least one course before publishing');
      return;
    }
    showActionModal('Publish Exam Form', `Publish the ${program} — Sem ${sem} exam form? Students will be able to submit it once registration opens.`, {
      icon: 'fa-bullhorn',
      confirmLabel: 'Publish',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        publish(program, sem);
        showToast('Exam form published');
      },
    });
  };

  return (
    <div className="card">
      <div className="card-header">
        <h3>
          <i className="fas fa-file-signature" /> {program} — Sem {sem}
        </h3>
        <button className="btn btn-sm" onClick={onBack}>
          <i className="fas fa-arrow-left" /> Back to List
        </button>
      </div>
      <div className="card-body">
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 20 }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Program</td>
              <td>
                {program} ({getProgramCode(program) || '—'})
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td>
              <td>Sem {sem}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Academic Year</td>
              <td>{form.academicYear || '—'}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Exam Type</td>
              <td>{form.examType || '—'}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Registration Deadline</td>
              <td>{form.registrationDeadline || '—'}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Late Fine</td>
              <td>
                {form.lateFineDeadline || '—'}{form.lateFineAmount ? ` · ₹${form.lateFineAmount}` : ''}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Extraordinary Late Fine</td>
              <td>
                {form.extraordinaryLateFineDeadline || '—'}{form.extraordinaryLateFineAmount ? ` · ₹${form.extraordinaryLateFineAmount}` : ''}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td>
              <td>
                <span className={`badge ${form.published ? 'badge-success' : 'badge-warning'}`}>{form.published ? 'Published' : 'Draft'}</span>
              </td>
            </tr>
          </tbody>
        </table>

        <div className="section-title" style={{ marginBottom: 12 }}>
          <i className="fas fa-sliders-h" /> Custom Fields
        </div>
        <div className="filter-bar" style={{ marginBottom: 12 }}>
          <input className="form-control" style={{ minWidth: 150 }} placeholder="Field name" value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} />
          <input className="form-control" style={{ minWidth: 150 }} placeholder="Field value (optional)" value={fieldValue} onChange={(e) => setFieldValue(e.target.value)} />
          <button className="btn btn-sm btn-primary" onClick={handleAddField}>
            <i className="fas fa-plus" /> Add Field
          </button>
        </div>
        {form.customFields.length > 0 ? (
          <div style={{ display: 'grid', gap: 10, marginBottom: 20 }}>
            {form.customFields.map((f) => (
              <div key={f.label} className="form-row" style={{ marginBottom: 0, alignItems: 'flex-end' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label>{f.label}</label>
                  <input className="form-control" value={f.value || ''} readOnly />
                </div>
                <button className="btn btn-sm btn-danger" style={{ height: 38, alignSelf: 'flex-end' }} onClick={() => removeCustomField(program, sem, f.label)}>
                  <i className="fas fa-times" /> Remove
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-muted" style={{ fontSize: 12, marginBottom: 20 }}>No custom fields added.</p>
        )}

        <div className="section-title" style={{ marginBottom: 12 }}>
          <i className="fas fa-book" /> Courses
        </div>
        <div className="filter-bar" style={{ marginBottom: 16 }}>
          <button className="btn btn-sm btn-primary" onClick={handleFetchCourses}>
            <i className="fas fa-cloud-download-alt" /> Fetch Courses
          </button>
          <input className="form-control" style={{ minWidth: 220 }} placeholder="Course name" value={courseName} onChange={(e) => setCourseName(e.target.value)} />
          <input className="form-control" style={{ width: 130, fontFamily: 'monospace' }} placeholder="Code" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} />
          <button className="btn btn-sm" onClick={handleAddCourse}>
            <i className="fas fa-plus" /> Add Course
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Course</th>
                <th>Code</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {form.courses.length === 0 && (
                <tr>
                  <td colSpan={3} className="text-center text-muted" style={{ padding: 16 }}>
                    No courses added yet.
                  </td>
                </tr>
              )}
              {form.courses.map((c) => (
                <tr key={c.code}>
                  <td>{c.name}</td>
                  <td style={{ fontFamily: 'monospace' }}>{c.code}</td>
                  <td>
                    <button className="btn btn-sm btn-danger" onClick={() => handleRemoveCourse(c.code, c.name)}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex-between mt-2">
          <span />
          {form.published ? (
            <span className="badge badge-success" style={{ padding: '6px 10px' }}>
              <i className="fas fa-check-circle" /> Published
            </span>
          ) : (
            <button className="btn btn-sm btn-success" onClick={publishForm}>
              <i className="fas fa-bullhorn" /> Publish
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

// The registration roster, filtered down to the students an exam form
// actually applies to (its own Program + Sem) — same approve/reject/pay-fee
// machinery Registration always had, just scoped per form instead of shown
// unconditionally for the whole page.
function ExamFormRoster({ program, sem, onBack }) {
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const openExam = useAuthStore((s) => s.openExam);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feeStructure = useFeeStructureStore((s) => s.getStructure(currentExamLabel));

  const approvals = useRegistrationStore((s) => s.approvals);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const payFee = useRegistrationStore((s) => s.payFee);
  const approveOne = useRegistrationStore((s) => s.approveOne);
  const reject = useRegistrationStore((s) => s.reject);
  const approveAll = useRegistrationStore((s) => s.approveAll);

  const fullRoster = getRegistrationRoster(currentExamLabel, { eligibilityOverrides, feePayments, approvals, subjectSelections, confirmations, feeStructure });
  const roster = fullRoster.filter((r) => r.program === program && r.sem === sem);
  const approvedCount = roster.filter((r) => r.approval === 'Approved').length;

  const { query, setQuery, filtered: displayRoster } = useTableSearch(roster, (r) => `${r.name} ${r.id} ${formatRegisteredSubjects(r)} ${r.feeStatus} ${r.approval}`);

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

  return (
    <>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
          {Object.keys(eligibilityExams).map((key) => (
            <option key={key} value={key}>{key}</option>
          ))}
        </select>
        {!showExamForm && (
          <select className="form-control" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            {subjectOptions.map((o) => (
              <option key={o.name} value={o.name}>
                {o.name}{o.code ? ` (${o.code})` : ''}
              </option>
            ))}
          </select>
        )}
        {!showExamForm && (
          <>
            <span className="chip"><i className="fas fa-users" /> {roster.length} Registered</span>
            <span className="chip"><i className="fas fa-check-circle" style={{ color: '#059669' }} /> {approvedCount} Approved</span>
            <span className="chip"><i className="fas fa-clipboard-check" /> {confirmedCount} Confirmed</span>
          </>
        )}
        <button className="btn btn-sm" onClick={() => navigate('/fee-structure')}>
          <i className="fas fa-rupee-sign" /> Fee Structure {feeStructure.published ? '' : '(Not Published)'}
        </button>
        <button className={`btn btn-sm ${showExamForm ? 'btn-primary' : ''}`} onClick={() => setShowExamForm((v) => !v)}>
          <i className="fas fa-file-signature" /> Exam Form
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-users" /> {program} — Sem {sem} Registrations
          </h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            <button className="btn btn-success btn-sm" onClick={finalApproveAllRegistrations}>
              <i className="fas fa-check" /> Final Approve All
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Student</th><th>Subjects Registered</th><th>Fee Due</th><th>Fee Status</th><th>Approval</th><th></th></tr>
              </thead>
              <tbody>
                {displayRoster.length === 0 && (
                  <tr><td colSpan={6} className="text-center text-muted" style={{ padding: 20 }}>{query ? 'No students match this search.' : `No ${program} students at Sem ${sem} are eligible for this exam.`}</td></tr>
                )}
                {displayRoster.map((r) => (
                  <tr key={r.id}>
                    <td>{r.name} ({r.id})</td>
                    <td>{formatRegisteredSubjects(r)}{r.backlog ? ' (Backlog)' : ''}</td>
                    <td>₹{r.totalDue ?? 0}{r.lateFeeApplies ? ' *' : ''}</td>
                    <td><span className={`badge ${FEE_BADGE[r.feeStatus] || 'badge-warning'}`}>{r.feeStatus}</span></td>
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
    </>
  );
}

// Landing view is the list of created exam forms (Program + Sem level).
// "View" opens a form's basic fields + courses; "Registered Students"
// drills into the (Program+Sem-filtered) approval/payment roster that used
// to be this whole page.
export default function Registration() {
  const [view, setView] = useState('list'); // 'list' | 'form' | 'roster'
  const [active, setActive] = useState(null); // { program, sem }
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feeStructure = useFeeStructureStore((s) => s.getStructure(currentExamLabel));
  const approvals = useRegistrationStore((s) => s.approvals);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const programForms = useExamFormStore((s) => s.programForms);
  const forms = Object.values(programForms);
  const createForm = useExamFormStore((s) => s.createProgramForm);
  const fullRoster = getRegistrationRoster(currentExamLabel, { eligibilityOverrides, feePayments, approvals, subjectSelections, confirmations, feeStructure });
  const formRoster = forms.flatMap((form) => fullRoster.filter((r) => r.program === form.program && r.sem === form.sem));
  const publishedForms = forms.filter((form) => form.published).length;
  const submittedForms = formRoster.filter((r) => r.confirmed).length;
  const pendingStudents = formRoster.length - submittedForms;
  const approvedStudents = formRoster.filter((r) => r.approval === 'Approved').length;
  const feePendingStudents = formRoster.filter((r) => r.feeStatus !== 'Paid').length;
  const summaryCards = [
    { label: 'Total Forms', value: forms.length, sub: 'Program-semester forms', icon: 'fa-file-signature', tone: 'info' },
    { label: 'Published Forms', value: publishedForms, sub: 'Open for students', icon: 'fa-bullhorn', tone: 'success' },
    { label: 'Submitted Exam Forms', value: submittedForms, sub: 'Student submissions received', icon: 'fa-clipboard-check', tone: 'success' },
    { label: 'Pending Students', value: pendingStudents, sub: 'Awaiting form submission', icon: 'fa-user-clock', tone: 'warning' },
    { label: 'Approved Students', value: approvedStudents, sub: 'Ready for hall ticket', icon: 'fa-user-check', tone: 'success' },
    { label: 'Fee Pending Students', value: feePendingStudents, sub: 'Pending or failed payment', icon: 'fa-file-invoice-dollar', tone: 'danger' },
  ];

  const openView = (program, sem) => {
    setActive({ program, sem });
    setView('form');
  };
  const openRoster = (program, sem) => {
    setActive({ program, sem });
    setView('roster');
  };
  const backToList = () => {
    setActive(null);
    setView('list');
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Create an exam form per Program and Semester with its own courses, then track and approve the students who register against it.
      </div>
      {view === 'list' && <ExamFormList forms={forms} summaryCards={summaryCards} onCreate={createForm} onView={openView} onRoster={openRoster} />}
      {view === 'form' && active && <ExamFormView program={active.program} sem={active.sem} onBack={backToList} />}
      {view === 'roster' && active && <ExamFormRoster program={active.program} sem={active.sem} onBack={backToList} />}
    </div>
  );
}
