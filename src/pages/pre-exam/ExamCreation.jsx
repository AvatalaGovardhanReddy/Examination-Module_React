import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { examCreationCatalog } from '../../data/programs.js';
import { MODE_INFO, useAuthStore } from '../../store/useAuthStore.js';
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

export default function ExamCreation() {
  const navigate = useNavigate();
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const setMode = useAuthStore((s) => s.setMode);
  const recentExams = useExamCreationStore((s) => s.recentExams);
  const createExam = useExamCreationStore((s) => s.createExam);
  const deleteExam = useExamCreationStore((s) => s.deleteExam);

  const [year, setYear] = useState('2025-26');
  const [examType, setExamType] = useState(examCreationCatalog.examTypes[0]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Program and Semester are no longer picked here — this app only ever has
  // real seeded data (students, subjects, results) for B.E. Computer
  // Engineering / Semester IV, so every exam created here is for that
  // program+semester. Program/Sem still show up read-only in Recent Exams
  // and the exam detail modals below (existing exams like Sem VI/Sem II
  // Supplementary already have other values from before this change).
  const programName = examCreationCatalog.programs[0].name;
  const semester = 'Semester IV';
  const program = useMemo(() => examCreationCatalog.programs.find((p) => p.name === programName) || examCreationCatalog.programs[0], [programName]);

  const { query, setQuery, filtered: filteredExams } = useTableSearch(recentExams, (e) => `${e.label} ${e.program} ${e.programCode} ${e.sem} ${e.type} ${e.status}`);

  const handleCreateExam = () => {
    if (!startDate || !endDate) {
      showToast('Please select both a start date and an end date');
      return;
    }
    if (endDate < startDate) {
      showToast('End date cannot be before the start date');
      return;
    }
    const startDisplay = formatExamDate(startDate);
    const endDisplay = formatExamDate(endDate);
    const label = createExam({ programName, programCode: program.code, semester, examType, year, startDate: startDisplay, endDate: endDisplay });
    const m = MODE_INFO[currentMode];
    openModal(
      'Exam Created Successfully',
      <div className="text-center" style={{ padding: 20 }}>
        <i className="fas fa-check-circle" style={{ fontSize: 48, color: '#059669' }} />
        <h3 style={{ marginTop: 12 }}>Exam Created Successfully</h3>
        <p className="text-muted">
          {label} has been created for {programName} [{program.code}], under {m.label} mode, scheduled from {startDisplay} to {endDisplay}, and is ready for activation. Declare and publish its fee structure from the Fee Structure page.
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

  const confirmDeleteExam = (examLabel) => {
    const e = recentExams.find((x) => x.label === examLabel);
    if (!e) return;
    const m = MODE_INFO[e.mode];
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
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Program</td><td>{e.program}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program Code</td><td>{e.programCode || '—'}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td><td>{e.sem}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Exam Type</td><td>{e.type}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Control Mode</td><td>{m.label}</td></tr>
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
    const m = MODE_INFO[e.mode];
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
            <tr><td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Program</td><td>{e.program}</td></tr>
            <tr><td style={{ fontWeight: 600, padding: '6px 0' }}>Program Code</td><td>{e.programCode || '—'}</td></tr>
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
        <i className="fas fa-info-circle" /> Create a new examination instance. Select academic details, exam type, and control mode.
      </div>
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-plus-circle" /> Create New Exam</h3>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('/')}>
            <i className="fas fa-arrow-left" /> Back
          </button>
        </div>
        <div className="card-body">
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
      </div>

      <div className="card mt-4">
        <div className="card-header">
          <h3><i className="fas fa-history" /> Recent Exams</h3>
          <SearchInput value={query} onChange={setQuery} placeholder="Search exams..." />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Exam</th><th>Program</th><th>Program Code</th><th>Sem</th><th>Type</th><th>Mode</th><th>Start Date</th><th>End Date</th><th>Status</th><th></th></tr>
              </thead>
              <tbody>
                {filteredExams.map((e) => {
                  const m = MODE_INFO[e.mode];
                  const modeBadgeClass = e.mode === 'affiliated' ? 'badge-neutral' : 'badge-info';
                  return (
                    <tr key={e.label}>
                      <td>{e.label}</td>
                      <td>{e.program}</td>
                      <td>{e.programCode || '—'}</td>
                      <td>{e.sem}</td>
                      <td>{e.type}</td>
                      <td><span className={`badge ${modeBadgeClass}`}>{m.label}</span></td>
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
