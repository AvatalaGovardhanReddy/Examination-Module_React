import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { examCreationCatalog } from '../../data/programs.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { EXAM_STATUS_INFO, useExamCreationStore } from '../../store/useExamCreationStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

// Converts a native <input type="date"> value (YYYY-MM-DD) to the
// "DD Mon YYYY" display format already used across the timetable/exam data.
function formatExamDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const STATUS_BADGE_CLASS = { Active: 'badge-success', 'Pre-Exam': 'badge-warning', Closed: 'badge-danger' };

// Opens inline inside the "Create Exam" modal — the form owns its own
// draft state (year/type/dates), separate from the page, since it now only
// exists for the lifetime of the modal.
function CreateExamForm({ onCreate }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const [year, setYear] = useState('2025-26');
  const [examType, setExamType] = useState(examCreationCatalog.examTypes[0]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = () => {
    if (!startDate || !endDate) {
      showToast('Please select both a start date and an end date');
      return;
    }
    if (endDate < startDate) {
      showToast('End date cannot be before the start date');
      return;
    }
    closeModal();
    onCreate({ year, examType, startDate, endDate });
  };

  return (
    <>
      <div className="form-row">
        <div className="form-group">
          <label>Academic Year</label>
          <select className="form-control" value={year} onChange={(e) => setYear(e.target.value)}>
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
      <div className="form-row">
        <div className="form-group">
          <label>Start Date</label>
          <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>End Date</label>
          <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit}>
          <i className="fas fa-check" /> Create & Activate Exam
        </button>
      </div>
    </>
  );
}

export default function ExamCreation() {
  const navigate = useNavigate();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const recentExams = useExamCreationStore((s) => s.recentExams);
  const createExam = useExamCreationStore((s) => s.createExam);
  const deleteExam = useExamCreationStore((s) => s.deleteExam);

  const [year, setYear] = useState('2025-26');
  const [examType, setExamType] = useState(examCreationCatalog.examTypes[0]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [semester, setSemester] = useState('Semester IV');

  // Program is still fixed here — this app only ever has real seeded data
  // (students, subjects, results) for B.E. Computer Engineering, so every
  // exam created here is for that program. Semester is a real selection
  // (see above) since an exam's semester is meaningful metadata every
  // downstream page can read off the created exam record, not something to
  // silently assume.
  const programName = examCreationCatalog.programs[0].name;
  const program = useMemo(() => examCreationCatalog.programs.find((p) => p.name === programName) || examCreationCatalog.programs[0], [programName]);

  const { query, setQuery, filtered: filteredExams } = useTableSearch(recentExams, (e) => `${e.label} ${e.program} ${e.programCode} ${e.sem} ${e.type} ${e.status}`);

  const handleCreateExam = ({ year, examType, startDate, endDate }) => {
    const startDisplay = formatExamDate(startDate);
    const endDisplay = formatExamDate(endDate);
    const label = createExam({ programName, programCode: program.code, semester, examType, year, startDate: startDisplay, endDate: endDisplay });
    openModal(
      'Exam Created Successfully',
      <div className="text-center" style={{ padding: 20 }}>
        <i className="fas fa-check-circle" style={{ fontSize: 48, color: 'var(--success)' }} />
        <h3 style={{ marginTop: 12 }}>Exam Created Successfully</h3>
        <p className="text-muted">
          {label} has been created for {programName} [{program.code}], {semester}, under {m.label} mode, scheduled from {startDisplay} to {endDisplay}, and is ready for activation. Declare and publish its fee structure from the Fee Structure page.
        </p>
      </div>,
      <button
        className="btn btn-primary"
        onClick={() => {
          closeModal();
          navigate('/eligibility');
        }}
      >
        <i className="fas fa-arrow-right" /> Proceed to Eligibility
      </button>,
    );
    showToast('Exam created: ' + label);
  };

  const openCreateExamModal = () => {
    openModal('Create New Exam', <CreateExamForm onCreate={handleCreateExam} />, <></>);
  };

  const confirmDeleteExam = (examLabel) => {
    const e = recentExams.find((x) => x.label === examLabel);
    if (!e) return;
    openModal(
      'Delete Exam',
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-triangle-exclamation" style={{ fontSize: 40, color: 'var(--danger)' }} />
          <p className="text-muted" style={{ marginTop: 12, lineHeight: 1.5 }}>
            This will permanently remove <strong>{examLabel}</strong> from Recent Exams. It's still in Pre-Exam stage — no attendance, results or fees have been recorded against it — but this action cannot be undone.
          </p>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Exam Type</td><td>{e.type}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Exam Dates</td><td>{e.startDate} – {e.endDate}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td><td><span className="badge badge-warning">{e.status}</span></td></tr>
          </tbody>
        </table>
      </>,
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button
          className="btn btn-danger"
          onClick={() => {
            closeModal();
            deleteExam(examLabel);
            showToast(examLabel + ' deleted');
          }}
        >
          <i className="fas fa-trash" /> Delete Permanently
        </button>
      </>,
    );
  };

  const openExamModal = (examLabel) => {
    const e = recentExams.find((x) => x.label === examLabel);
    if (!e) return;
    const info = EXAM_STATUS_INFO[e.status] || EXAM_STATUS_INFO['Pre-Exam'];
    const goToNextStep = () => {
      closeModal();
      useAuthStore.getState().openExam(e.label);
      navigate(info.route);
    };
    // Only a Pre-Exam-stage exam is safe to delete outright — nothing has
    // happened against it yet (no attendance, results, fees collected). Once
    // it's Active or Closed, real downstream data exists elsewhere in the
    // app, so deleting it here would leave that data orphaned.
    const deleteBtn =
      e.status === 'Pre-Exam' ? (
        <button
          className="btn btn-danger"
          style={{ marginRight: 'auto' }}
          onClick={() => {
            closeModal();
            confirmDeleteExam(e.label);
          }}
        >
          <i className="fas fa-trash" /> Delete Exam
        </button>
      ) : null;
    openModal(
      e.label,
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className={`fas ${info.icon}`} style={{ fontSize: 40, color: info.color }} />
          <p className="text-muted" style={{ marginTop: 12, lineHeight: 1.5 }}>{info.text}</p>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Program</td><td>{e.program} [{e.programCode}]</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td><td>{e.sem}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Exam Type</td><td>{e.type}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Control Mode</td><td>{m.label} — {m.desc}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Exam Dates</td><td>{e.startDate} – {e.endDate}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td><td>{e.status}</td></tr>
          </tbody>
        </table>
      </>,
      <>
        {deleteBtn}
        <button className="btn" onClick={closeModal}>Close</button>
        <button className="btn btn-primary" onClick={goToNextStep}>
          <i className={`fas ${info.ctaIcon}`} /> {info.cta}
        </button>
      </>,
    );
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Manage examination instances — create a new exam or open an existing one to jump to its next step.
      </div>
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-plus-circle" /> Create New Exam</h3>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/')}>
            <i className="fas fa-arrow-left" /> Back
          </button>
        </div>
        <div className="card-body">
          <div className="form-row-3">
            <div className="form-group">
              <label>Academic Year</label>
              <select className="form-control" value={year} onChange={(e) => setYear(e.target.value)}>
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
            <div className="form-group">
              <label>Semester</label>
              <select className="form-control" value={semester} onChange={(e) => setSemester(e.target.value)}>
                {examCreationCatalog.semesters.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Start Date</label>
              <input type="date" className="form-control" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
            </div>
            <div className="form-group">
              <label>End Date</label>
              <input type="date" className="form-control" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>
          </div>
          <div className="form-group">
            <label>Exam Control Mode</label>
          </div>
          <div className="mode-selector">
            {Object.entries(MODE_INFO).map(([mode, info]) => (
              <div key={mode} className={`mode-card${currentMode === mode ? ' selected' : ''}`} onClick={() => setMode(mode)}>
                <i className={`fas ${info.icon}`} />
                <h4>{info.label}</h4>
                <p>{info.desc}</p>
              </div>
            ))}
          </div>
          <div className="flex-between mt-2">
            <span className="text-muted" style={{ fontSize: 13 }}>
              Selected: <strong>{MODE_INFO[currentMode].label}</strong> — {MODE_INFO[currentMode].desc}
            </span>
            <button className="btn btn-primary btn-lg" onClick={handleCreateExam}>
              <i className="fas fa-check" /> Create & Activate Exam
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Exam</th><th>Sem</th><th>Type</th><th>Mode</th><th>Start Date</th><th>End Date</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {filteredExams.map((e) => {
                  return (
                    <tr key={e.label}>
                      <td>{e.label}</td>
                      <td>{e.sem}</td>
                      <td>{e.type}</td>
                      <td>{e.startDate}</td>
                      <td>{e.endDate}</td>
                      <td><span className={`badge ${STATUS_BADGE_CLASS[e.status]}`}>{e.status}</span></td>
                      <td>
                        <button className="btn btn-sm" onClick={() => openExamModal(e.label)}>
                          {e.status === 'Closed' ? 'View' : 'Open'}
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
