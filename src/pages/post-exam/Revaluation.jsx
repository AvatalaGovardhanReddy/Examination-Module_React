import { useState } from 'react';
import { data } from '../../data/seed.js';
import { useAuthStore, CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useRevaluationStore, REVAL_EXTRA_STUDENTS, REVAL_EXTRA_SUBJECTS } from '../../store/useRevaluationStore.js';
import { useStudentPortalStore } from '../../store/useStudentPortalStore.js';
import { REVAL_STAGE_INFO } from '../../lib/revaluationStages.js';
import { openDataUrlInNewTab } from '../../lib/openDataUrl.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

// Exam Branch's side of step one — an actual file picker read client-side
// via FileReader (no backend/file storage needed), so whatever PDF is
// chosen here is exactly what the student can view/download afterward.
function UploadScannedCopyForm({ app, onSubmit }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const [dataUrl, setDataUrl] = useState(null);
  const [fileName, setFileName] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf') {
      showToast('Please choose a PDF file');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDataUrl(reader.result);
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  return (
    <>
      <p className="text-muted" style={{ marginTop: 0 }}>
        Upload the scanned answer sheet for <strong>{app.studentName}</strong>'s {app.subject}. This exact file becomes viewable/downloadable on their Apply Revaluation page.
      </p>
      <div className="form-group">
        <label>Scanned Copy (PDF)</label>
        <input type="file" accept="application/pdf" className="form-control" onChange={handleFile} />
        {fileName && (
          <p className="text-muted" style={{ fontSize: 12, marginTop: 6 }}>
            <i className="fas fa-check-circle" style={{ color: 'var(--success)' }} /> {fileName} ready to upload
          </p>
        )}
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          disabled={!dataUrl}
          onClick={() => {
            onSubmit({ name: fileName, dataUrl });
            closeModal();
          }}
        >
          <i className="fas fa-upload" /> Upload
        </button>
      </div>
    </>
  );
}

// Exam Branch's side of step two — re-check against the same scanned copy
// they uploaded, then record the outcome (up or down).
function RecheckMarksForm({ app, onSubmit }) {
  const { closeModal } = useModal();
  const [marks, setMarks] = useState(String(app.obtained));
  return (
    <>
      {detailTable([
        ['Student', app.studentName],
        ['Subject', app.subject],
        ['Original Marks', app.obtained],
        ['Scanned Copy', app.scannedCopy ? (
          <a
            key="l"
            href="#"
            onClick={(e) => {
              e.preventDefault();
              openDataUrlInNewTab(app.scannedCopy.dataUrl);
            }}
          >
            <i className="fas fa-file-pdf" /> {app.scannedCopy.name}
          </a>
        ) : 'Not available'],
      ])}
      <div className="form-group" style={{ marginTop: 16 }}>
        <label>Revised Marks</label>
        <input type="number" className="form-control" min="0" max="100" value={marks} onChange={(e) => setMarks(e.target.value)} />
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-success"
          onClick={() => {
            onSubmit(Number(marks) || app.obtained);
            closeModal();
          }}
        >
          <i className="fas fa-check" /> Update Marks
        </button>
      </div>
    </>
  );
}

function detailTable(rows) {
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
      <tbody>
        {rows.map(([label, value], i) => (
          <tr key={i}>
            <td style={{ fontWeight: 600, padding: '6px 0', width: 150 }}>{label}</td>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AssignEvaluatorForm({ studentName, onDone }) {
  const { closeModal } = useModal();
  const [evaluator, setEvaluator] = useState(data.faculty[0].name);
  return (
    <>
      <div className="form-group">
        <label>Evaluator</label>
        <select className="form-control" value={evaluator} onChange={(e) => setEvaluator(e.target.value)}>
          {data.faculty.map((f) => (
            <option key={f.id} value={f.name}>
              {f.name} ({f.id})
            </option>
          ))}
        </select>
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            onDone(evaluator);
            closeModal();
          }}
        >
          Assign
        </button>
      </div>
    </>
  );
}

function NewApplicationForm({ onSubmit }) {
  const { closeModal } = useModal();
  const [student, setStudent] = useState(REVAL_EXTRA_STUDENTS[0]);
  const [subject, setSubject] = useState(REVAL_EXTRA_SUBJECTS[0]);
  return (
    <>
      <div className="form-group">
        <label>Student</label>
        <select className="form-control" value={student} onChange={(e) => setStudent(e.target.value)}>
          {REVAL_EXTRA_STUDENTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Subject</label>
        <select className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)}>
          {REVAL_EXTRA_SUBJECTS.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Reason</label>
        <textarea className="form-control" rows={3} placeholder="Why are you requesting revaluation?" />
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            onSubmit(student, subject);
            closeModal();
          }}
        >
          Submit Request
        </button>
      </div>
    </>
  );
}

function TrackApplicationForm({ existingStudents, existingSubjects, onSubmit }) {
  const { closeModal } = useModal();
  const [student, setStudent] = useState(existingStudents[0] || 'New Student');
  const [subject, setSubject] = useState(existingSubjects[0] || 'General');
  const [appNum, setAppNum] = useState('');
  return (
    <>
      <div className="form-group">
        <label>Student</label>
        <select className="form-control" value={student} onChange={(e) => setStudent(e.target.value)}>
          {(existingStudents.length ? existingStudents : ['New Student']).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Subject</label>
        <select className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)}>
          {(existingSubjects.length ? existingSubjects : ['General']).map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>University Application Number</label>
        <input className="form-control" placeholder="Enter application #" value={appNum} onChange={(e) => setAppNum(e.target.value)} />
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            onSubmit(student, subject);
            closeModal();
          }}
        >
          Track Application
        </button>
      </div>
    </>
  );
}

function UpdateUniStatusForm({ r, onSubmit }) {
  const { closeModal } = useModal();
  const [status, setStatus] = useState(r.uniStatus);
  const [revised, setRevised] = useState('');
  return (
    <>
      {detailTable([
        ['Subject', r.subject],
        ['Original Marks', r.marks],
        [
          'Current Status',
          <span key="s" className={`badge ${r.uniStatusClass}`}>
            {r.uniStatus}
          </span>,
        ],
      ])}
      <div className="form-group" style={{ marginTop: 16 }}>
        <label>New Status</label>
        <select className="form-control" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option>Submitted to University</option>
          <option>Awaiting University</option>
          <option value="Revised Result Received">Revised Result Received</option>
        </select>
      </div>
      {status === 'Revised Result Received' && (
        <div className="form-group">
          <label>Revised Marks</label>
          <input type="number" className="form-control" min="0" max="100" value={revised} onChange={(e) => setRevised(e.target.value)} />
        </div>
      )}
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            onSubmit(status, revised);
            closeModal();
          }}
        >
          Update
        </button>
      </div>
    </>
  );
}

export default function Revaluation() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const revalExams = useRevaluationStore((s) => s.revalExams);
  const selectedRevalExam = useRevaluationStore((s) => s.selectedRevalExam);
  const changeRevalExam = useRevaluationStore((s) => s.changeRevalExam);
  const assignEvaluator = useRevaluationStore((s) => s.assignEvaluator);
  const newApplication = useRevaluationStore((s) => s.newApplication);
  const trackApplication = useRevaluationStore((s) => s.trackApplication);
  const updateUniStatus = useRevaluationStore((s) => s.updateUniStatus);
  const studentRevalApps = useStudentPortalStore((s) => s.revalApplications);
  const uploadScannedCopy = useStudentPortalStore((s) => s.uploadScannedCopy);
  const updateRevisedMarks = useStudentPortalStore((s) => s.updateRevisedMarks);
  const studentName = data.students.find((s) => s.id === CURRENT_STUDENT_ID)?.name || 'Student';

  const revalOptions = Object.keys(revalExams).map((key) => (
    <option key={key} value={key}>
      {revalExams[key].label || key}
    </option>
  ));
  const cfg = revalExams[selectedRevalExam] || revalExams['Sem IV Regular Apr 2026'];

  // Both hooks are called unconditionally (React's Rules of Hooks) even
  // though only one list is rendered, since which branch renders depends on
  // currentMode which can change between renders.
  const uniList = cfg.universityRevaluationTracking;
  const appList = cfg.revaluationApplications;
  const uniSearch = useTableSearch(uniList, (r) => `${r.student} ${r.subject} ${r.uniStatus}`);
  const appSearch = useTableSearch(appList, (r) => `${r.student} ${r.subject} ${r.status}`);

  const phaseBar = (isAffiliated) => (
    <div className="phase-bar" style={{ marginBottom: 16 }}>
      <div className="phase">
        <i className="fas fa-user-edit" /> Student Applies
      </div>
      <div className="phase">
        <i className="fas fa-receipt" /> Fee / Request Verification
      </div>
      <div className="phase">
        <i className={`fas ${isAffiliated ? 'fa-university' : 'fa-cogs'}`} /> {isAffiliated ? 'Track University Revaluation' : 'Revaluation in ERP'}
      </div>
      <div className="phase">
        <i className="fas fa-check-double" /> Update Revised Result
      </div>
    </div>
  );

  if (currentMode === 'affiliated') {
    const list = uniList;
    const awaiting = list.filter((r) => r.uniStatus === 'Awaiting University' || r.uniStatus === 'Submitted to University').length;
    const received = list.filter((r) => r.uniStatus === 'Revised Result Received').length;
    const { query, setQuery, filtered: displayList } = uniSearch;

    const openResultModal = (r) => {
      const revised = Number(r.revised);
      const delta = revised - r.marks;
      const deltaText = delta > 0 ? <span style={{ color: 'var(--success)' }}>+{delta} marks</span> : delta < 0 ? <span style={{ color: 'var(--danger)' }}>{delta} marks</span> : 'No change';
      openModal(
        `Revaluation Result — ${r.student}`,
        <>
          {detailTable([
            ['Student', r.student],
            ['Subject', r.subject],
            ['Original Marks', r.marks],
            ['Revised Marks', <strong key="r">{revised}</strong>],
            ['Change', deltaText],
          ])}
          <p className="text-muted" style={{ marginTop: 12 }}>
            The university has released the revised result.
          </p>
        </>,
        <button className="btn" onClick={closeModal}>
          Close
        </button>,
      );
    };
    const openFeeReminderModal = (r) => {
      openModal(
        'Send Fee Reminder',
        <>
          {detailTable([
            ['Student', r.student],
            ['Subject', r.subject],
            ['Original Marks', r.marks],
            ['Revaluation Fee', '₹500'],
            [
              'Fee Status',
              <span key="s" className="badge badge-danger">
                Pending
              </span>,
            ],
          ])}
          <p className="text-muted" style={{ marginTop: 12 }}>
            A reminder notification will be sent to the student to complete payment before this application can be submitted to the university.
          </p>
        </>,
        <>
          <button className="btn" onClick={closeModal}>
            Cancel
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              showToast(`Fee reminder sent to ${r.student} for ${r.subject}`);
            }}
          >
            <i className="fas fa-paper-plane" /> Send Reminder
          </button>
        </>,
      );
    };
    const openUpdateModal = (r) => {
      openModal(`Update University Status — ${r.student}`, <UpdateUniStatusForm r={r} onSubmit={(status, revised) => { updateUniStatus(r.student, status, revised); showToast(`University status updated for ${r.student}`); }} />, <></>);
    };
    const openTrack = () => {
      const students = [...new Set(list.map((r) => r.student))];
      const subjects = [...new Set(list.map((r) => r.subject))];
      openModal('Track University Revaluation', <TrackApplicationForm existingStudents={students} existingSubjects={subjects} onSubmit={(s, sub) => { trackApplication(s, sub); showToast(`Tracking application for ${s}`); }} />, <></>);
    };

    return (
      <div className="page-content">
        <div className="alert alert-info">
          <i className="fas fa-info-circle" /> Affiliated mode: Track the student's revaluation application submitted to the university. Update the record once the university releases the revised result.
        </div>
        {phaseBar(true)}
        <div className="filter-bar">
          <select className="form-control" value={selectedRevalExam} onChange={(e) => changeRevalExam(e.target.value)}>
            {revalOptions}
          </select>
          <span className="chip">{list.length} Applications</span>
          <span className="chip">{awaiting} Awaiting University</span>
          <span className="chip">{received} Revised Result Received</span>
          <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={openTrack}>
            <i className="fas fa-plus" /> Track New Application
          </button>
        </div>
        <div className="card">
          <div className="card-header">
            <h3>
              <i className="fas fa-redo-alt" /> University Revaluation Tracking
            </h3>
            <SearchInput value={query} onChange={setQuery} />
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Subject</th>
                    <th>Original Marks</th>
                    <th>Fee Status</th>
                    <th>University Status</th>
                    <th>Revised Result</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {displayList.map((r, i) => (
                    <tr key={i}>
                      <td>{r.student}</td>
                      <td>{r.subject}</td>
                      <td>{r.marks}</td>
                      <td>
                        <span className={`badge ${r.feePaid ? 'badge-success' : 'badge-danger'}`}>{r.feePaid ? 'Paid' : 'Pending'}</span>
                      </td>
                      <td>
                        <span className={`badge ${r.uniStatusClass}`}>{r.uniStatus}</span>
                      </td>
                      <td>{r.revised}</td>
                      <td>
                        {r.uniStatus === 'Revised Result Received' ? (
                          <button className="btn btn-sm" onClick={() => openResultModal(r)}>
                            View
                          </button>
                        ) : r.uniStatus === 'Fee Pending' ? (
                          <button className="btn btn-sm" onClick={() => openFeeReminderModal(r)}>
                            Remind
                          </button>
                        ) : (
                          <button className="btn btn-sm" onClick={() => openUpdateModal(r)}>
                            Update
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const modeAlert = currentMode === 'hybrid' ? 'Hybrid mode: Full revaluation cycle in ERP for internal/practical subjects; track university revaluation for external subjects.' : 'Students can apply for revaluation. Full cycle management in autonomous mode.';
  const list = appList;
  const inProgress = list.filter((r) => r.status === 'In Progress').length;
  const completed = list.filter((r) => r.status.startsWith('Revised')).length;
  const { query, setQuery, filtered: displayList } = appSearch;

  const openProgressModal = (r) => {
    openModal(
      `Revaluation Progress — ${r.student}`,
      <>
        {detailTable([
          ['Student', r.student],
          ['Subject', r.subject],
          ['Original Marks', r.marks],
          [
            'Fee Status',
            <span key="s" className={`badge ${r.feePaid ? 'badge-success' : 'badge-danger'}`}>
              {r.feePaid ? 'Paid' : 'Pending'}
            </span>,
          ],
          ['Evaluator', r.evaluator],
          [
            'Status',
            <span key="st" className={`badge ${r.statusClass}`}>
              {r.status}
            </span>,
          ],
        ])}
        <p className="text-muted" style={{ marginTop: 12 }}>
          {r.evaluator} is currently re-evaluating this answer sheet.
        </p>
      </>,
      <button className="btn" onClick={closeModal}>
        Close
      </button>,
    );
  };
  const openResultModal = (r) => {
    const revised = Number(r.status.replace('Revised: ', ''));
    const delta = revised - r.marks;
    const deltaText = delta > 0 ? <span style={{ color: 'var(--success)' }}>+{delta} marks</span> : delta < 0 ? <span style={{ color: 'var(--danger)' }}>{delta} marks</span> : 'No change';
    openModal(
      `Revaluation Result — ${r.student}`,
      <>
        {detailTable([
          ['Student', r.student],
          ['Subject', r.subject],
          ['Original Marks', r.marks],
          ['Revised Marks', <strong key="r">{revised}</strong>],
          ['Change', deltaText],
          ['Evaluator', r.evaluator],
        ])}
      </>,
      <button className="btn" onClick={closeModal}>
        Close
      </button>,
    );
  };
  const openFeeReminderModal = (r) => {
    openModal(
      'Send Fee Reminder',
      <>
        {detailTable([
          ['Student', r.student],
          ['Subject', r.subject],
          ['Original Marks', r.marks],
          ['Revaluation Fee', '₹500'],
          [
            'Fee Status',
            <span key="s" className="badge badge-danger">
              Pending
            </span>,
          ],
        ])}
        <p className="text-muted" style={{ marginTop: 12 }}>
          A reminder notification will be sent to the student to complete payment before an evaluator can be assigned.
        </p>
      </>,
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            closeModal();
            showToast(`Fee reminder sent to ${r.student} for ${r.subject}`);
          }}
        >
          <i className="fas fa-paper-plane" /> Send Reminder
        </button>
      </>,
    );
  };
  const openAssignModal = (r) => {
    openModal(
      `Assign Evaluator — ${r.student}`,
      <AssignEvaluatorForm
        studentName={r.student}
        onDone={(evaluator) => {
          assignEvaluator(r.student, evaluator);
          showToast(`${evaluator} assigned to re-evaluate ${r.student}'s ${r.subject}`);
        }}
      />,
      <></>,
    );
  };
  const openNewApplication = () => {
    openModal(
      'New Revaluation Request',
      <NewApplicationForm
        onSubmit={(student, subject) => {
          newApplication(student, subject);
          showToast('Revaluation request submitted for ' + student);
        }}
      />,
      <></>,
    );
  };

  // The real, functional revaluation queue — sourced from the student
  // portal's own applications (useStudentPortalStore), not the generic
  // multi-student demo table below. This is what actually connects to what
  // a student sees on Apply Revaluation: uploading a scanned copy here
  // makes it viewable there, and updating marks here shows up as Revised
  // Marks there.
  const openUploadScannedCopy = (app) => {
    openModal(
      `Upload Scanned Copy — ${app.subject}`,
      <UploadScannedCopyForm
        app={{ ...app, studentName }}
        onSubmit={(file) => {
          uploadScannedCopy(app.id, file);
          showToast('Scanned copy uploaded for ' + studentName + "'s " + app.subject);
        }}
      />,
      <></>,
    );
  };
  const openRecheckMarks = (app) => {
    openModal(
      `Recheck & Update Marks — ${app.subject}`,
      <RecheckMarksForm
        app={{ ...app, studentName }}
        onSubmit={(marks) => {
          updateRevisedMarks(app.id, marks);
          showToast(studentName + "'s " + app.subject + ' marks updated to ' + marks);
        }}
      />,
      <></>,
    );
  };
  const viewScannedCopy = (app) => {
    if (app.scannedCopy) openDataUrlInNewTab(app.scannedCopy.dataUrl);
  };

  const studentRevalCard = (
    <div className="card" style={{ marginBottom: 16 }}>
      <div className="card-header">
        <h3>
          <i className="fas fa-user-graduate" /> Student Revaluation Requests
        </h3>
      </div>
      <div className="card-body">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Semester</th>
                <th>Subject</th>
                <th>Original Marks</th>
                <th>Stage</th>
                <th>Scanned Copy</th>
                <th>Revised Marks</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {studentRevalApps.map((a) => {
                const stageInfo = REVAL_STAGE_INFO[a.stage] || REVAL_STAGE_INFO.scan_requested;
                return (
                  <tr key={a.id}>
                    <td>{studentName}</td>
                    <td>{a.semester}</td>
                    <td>{a.subject}</td>
                    <td>{a.obtained}</td>
                    <td>
                      <span className={`badge ${stageInfo.badgeClass}`}>{stageInfo.label}</span>
                    </td>
                    <td>
                      {a.scannedCopy ? (
                        <button className="btn btn-sm" onClick={() => viewScannedCopy(a)}>
                          <i className="fas fa-file-pdf" /> View
                        </button>
                      ) : (
                        <span className="text-muted" style={{ fontSize: 12 }}>
                          Not uploaded
                        </span>
                      )}
                    </td>
                    <td>{a.revised}</td>
                    <td>
                      {a.stage === 'scan_requested' && (
                        <button className="btn btn-sm btn-primary" onClick={() => openUploadScannedCopy(a)}>
                          <i className="fas fa-upload" /> Upload Scanned Copy
                        </button>
                      )}
                      {a.stage === 'recheck_requested' && (
                        <button className="btn btn-sm btn-primary" onClick={() => openRecheckMarks(a)}>
                          <i className="fas fa-search-plus" /> Recheck &amp; Update Marks
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
      </div>
      {phaseBar(false)}
      {studentRevalCard}
      <div className="filter-bar">
        <select className="form-control" value={selectedRevalExam} onChange={(e) => changeRevalExam(e.target.value)}>
          {revalOptions}
        </select>
        <span className="chip">{list.length} Applications</span>
        <span className="chip">{inProgress} In Progress</span>
        <span className="chip">{completed} Completed</span>
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={openNewApplication}>
          <i className="fas fa-plus" /> New Application
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-redo-alt" /> Revaluation Applications
          </h3>
          <SearchInput value={query} onChange={setQuery} />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Original Marks</th>
                  <th>Fee Status</th>
                  <th>Evaluator</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayList.map((r, i) => (
                  <tr key={i}>
                    <td>{r.student}</td>
                    <td>{r.subject}</td>
                    <td>{r.marks}</td>
                    <td>
                      <span className={`badge ${r.feePaid ? 'badge-success' : 'badge-danger'}`}>{r.feePaid ? 'Paid' : 'Pending'}</span>
                    </td>
                    <td>{r.evaluator}</td>
                    <td>
                      <span className={`badge ${r.statusClass}`}>{r.status}</span>
                    </td>
                    <td>
                      {r.status === 'Pending' ? (
                        <button className="btn btn-sm btn-primary" onClick={() => openAssignModal(r)}>
                          Assign
                        </button>
                      ) : r.status === 'Fee Pending' ? (
                        <button className="btn btn-sm" onClick={() => openFeeReminderModal(r)}>
                          Remind
                        </button>
                      ) : r.status.startsWith('Revised') ? (
                        <button className="btn btn-sm" onClick={() => openResultModal(r)}>
                          View
                        </button>
                      ) : (
                        <button className="btn btn-sm" onClick={() => openProgressModal(r)}>
                          Track
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
