import { useAuthStore } from '../../store/useAuthStore.js';
import { useMarksMemoStore, MEMO_EXAMS, memoExamKey } from '../../store/useMarksMemoStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getMemoStudentResult, downloadMarksMemo } from '../../lib/marksMemo.js';

function studentMemoInfo(exam, examLabel, st, idx) {
  const memoNo = exam.memoPrefix + String(idx + 1 + exam.startIdx).padStart(3, '0');
  const real = getMemoStudentResult(examLabel, st.id);
  const sgpa = real ? real.sgpa : (exam.baseSgpa + (idx % 5) * 0.4).toFixed(1);
  const cgpa = real ? real.cgpa : (exam.baseCgpa + (idx % 5) * 0.35).toFixed(1);
  const failed = real ? real.failed : false;
  const subjects = real ? real.subjects : exam.subjects;
  return { memoNo, sgpa, cgpa, failed, subjects };
}

export default function MarksMemo() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const selectedMemoExam = useMarksMemoStore((s) => s.selectedMemoExam);
  const memosGenerated = useMarksMemoStore((s) => s.memosGenerated);
  const changeMemoExam = useMarksMemoStore((s) => s.changeMemoExam);
  const recordMemo = useMarksMemoStore((s) => s.recordMemo);

  const isAutonomous = currentMode === 'autonomous';
  const isAffiliated = currentMode === 'affiliated';
  const modeAlert = isAutonomous
    ? 'Generate official marks memos / grade cards with memo number, QR code, digital signature.'
    : isAffiliated
      ? 'Upload the university-issued marks memo and map it to students.'
      : 'Generate memos in ERP for internal/practical exams; upload the university memo for external subjects.';
  const exam = MEMO_EXAMS[selectedMemoExam] || MEMO_EXAMS['Sem IV Regular Apr 2026'];

  const memoRows = exam.students.map((st, idx) => ({ st, idx, ...studentMemoInfo(exam, selectedMemoExam, st, idx), generated: !!memosGenerated[memoExamKey(selectedMemoExam, st.id)] }));
  const { query, setQuery, filtered: displayRows } = useTableSearch(memoRows, (r) => `${r.st.name} ${r.st.id}`);

  const generateOne = (studentId) => {
    const idx = exam.students.findIndex((s) => s.id === studentId);
    const st = exam.students[idx];
    const info = studentMemoInfo(exam, selectedMemoExam, st, idx);
    recordMemo(selectedMemoExam, studentId, info.memoNo, info.sgpa, info.cgpa);
    downloadMarksMemo(studentId, st.name, info.memoNo, info.sgpa, info.cgpa, exam.semesterLabel, info.subjects, info.failed);
    showToast('Marks memo generated for ' + st.name);
  };

  const openGenerateMemoModal = (studentId) => {
    const idx = exam.students.findIndex((s) => s.id === studentId);
    const st = exam.students[idx];
    if (!st) return;
    const info = studentMemoInfo(exam, selectedMemoExam, st, idx);
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-id-card" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 140 }}>Student</td>
              <td>
                {st.name} ({st.id})
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Semester</td>
              <td>{exam.semesterLabel}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Memo Number</td>
              <td>{info.memoNo}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>SGPA / CGPA</td>
              <td>
                {info.sgpa} / {info.cgpa}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Result</td>
              <td>
                <span className={`badge ${info.failed ? 'badge-danger' : 'badge-success'}`}>{info.failed ? 'FAIL' : 'PASS'}</span>
              </td>
            </tr>
          </tbody>
        </table>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Code</th>
                <th>Subject</th>
                <th>Grade</th>
              </tr>
            </thead>
            <tbody>
              {info.subjects.map((sub) => (
                <tr key={sub.code}>
                  <td>{sub.code}</td>
                  <td>{sub.name}</td>
                  <td>{sub.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            closeModal();
            generateOne(studentId);
          }}
        >
          <i className="fas fa-magic" /> Generate
        </button>
      </>
    );
    openModal('Generate Marks Memo — ' + st.name, body, footer);
  };

  const openGenerateAllMemosModal = () => {
    const pending = exam.students.filter((st) => !memosGenerated[memoExamKey(selectedMemoExam, st.id)]);
    const body = pending.length ? (
      <>
        <p className="text-muted" style={{ marginBottom: 12 }}>
          Generate official marks memos for the following {pending.length} student(s)? Each memo gets a memo number, QR code and digital signature.
        </p>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th>
                <th>Memo No.</th>
                <th>SGPA</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {pending.map((st) => {
                const idx = exam.students.indexOf(st);
                const info = studentMemoInfo(exam, selectedMemoExam, st, idx);
                return (
                  <tr key={st.id}>
                    <td>
                      {st.name} ({st.id})
                    </td>
                    <td>{info.memoNo}</td>
                    <td>{info.sgpa}</td>
                    <td>
                      <span className={`badge ${info.failed ? 'badge-danger' : 'badge-success'}`}>{info.failed ? 'FAIL' : 'PASS'}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </>
    ) : (
      <p className="text-muted">All students already have a memo generated.</p>
    );
    const footer = pending.length ? (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            closeModal();
            pending.forEach((st) => {
              const idx = exam.students.indexOf(st);
              const info = studentMemoInfo(exam, selectedMemoExam, st, idx);
              recordMemo(selectedMemoExam, st.id, info.memoNo, info.sgpa, info.cgpa);
            });
            showToast('All marks memos generated successfully');
          }}
        >
          <i className="fas fa-magic" /> Generate All
        </button>
      </>
    ) : (
      <button className="btn btn-primary" onClick={closeModal}>
        OK
      </button>
    );
    openModal('Generate All Memos', body, footer);
  };

  const openPublishMemosModal = () => {
    const total = exam.students.length;
    const generated = exam.students.filter((st) => memosGenerated[memoExamKey(selectedMemoExam, st.id)]);
    const pending = exam.students.filter((st) => !memosGenerated[memoExamKey(selectedMemoExam, st.id)]);

    if (!generated.length) {
      const body = (
        <div className="empty-state" style={{ padding: '8px 0 4px' }}>
          <i className="fas fa-id-card" />
          <h3 style={{ fontSize: 16, color: 'var(--text)', marginBottom: 4 }}>No Marks Memos Generated Yet</h3>
          <p style={{ margin: 0 }}>
            0 of {total} students have a memo for <strong>{selectedMemoExam}</strong>.
            <br />
            Generate at least one before publishing to the student portal.
          </p>
        </div>
      );
      const footer = (
        <>
          <button className="btn" onClick={closeModal}>
            Close
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              closeModal();
              openGenerateAllMemosModal();
            }}
          >
            <i className="fas fa-magic" /> Generate All Memos
          </button>
        </>
      );
      openModal('Publish to Portal', body, footer);
      return;
    }

    const allDone = pending.length === 0;
    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-check-circle" style={{ fontSize: 40, color: 'var(--success)' }} />
          <h3 style={{ fontSize: 16, marginTop: 12 }}>Marks Memos Published</h3>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Exam</td>
              <td>{selectedMemoExam}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Memos Published</td>
              <td>
                {generated.length} of {total}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Still Pending</td>
              <td>{pending.length}</td>
            </tr>
          </tbody>
        </table>
        {allDone ? (
          <p className="text-muted" style={{ marginTop: 12 }}>
            Every student's memo is generated and now published.
          </p>
        ) : (
          <p className="text-muted" style={{ marginTop: 12 }}>
            These student(s) don't have a memo generated yet, so they won't appear on the portal until you generate theirs: {pending.map((s) => s.name).join(', ')}.
          </p>
        )}
      </>
    );
    const footer = allDone ? (
      <button className="btn btn-primary" onClick={closeModal}>
        OK
      </button>
    ) : (
      <>
        <button className="btn" onClick={closeModal}>
          Close
        </button>
        <button
          className="btn btn-primary"
          onClick={() => {
            closeModal();
            openGenerateAllMemosModal();
          }}
        >
          <i className="fas fa-magic" /> Generate Remaining
        </button>
      </>
    );
    openModal('Publish to Portal', body, footer);
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedMemoExam} onChange={(e) => changeMemoExam(e.target.value)}>
          {Object.keys(MEMO_EXAMS).map((key) => (
            <option key={key} value={key}>
              {MEMO_EXAMS[key].label}
            </option>
          ))}
        </select>
        {!isAffiliated && (
          <button className="btn btn-primary btn-sm" onClick={openGenerateAllMemosModal}>
            <i className="fas fa-magic" /> Generate All Memos
          </button>
        )}
        {!isAutonomous && (
          <button
            className={`btn ${isAffiliated ? 'btn-primary' : ''} btn-sm`}
            onClick={() =>
              openModal(
                'Upload University Memo',
                <p>Select the university-issued marks memo file to upload and map to students.</p>,
                <button className="btn btn-primary" onClick={closeModal}>
                  Choose File
                </button>,
              )
            }
          >
            <i className="fas fa-upload" /> Upload University Memo
          </button>
        )}
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={openPublishMemosModal}>
          <i className="fas fa-check" /> Publish to Portal
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-id-card" /> Marks Memo / Grade Card
          </h3>
          <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Memo No.</th>
                  <th>SGPA</th>
                  <th>CGPA</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((r) => (
                  <tr key={r.st.id}>
                    <td>
                      {r.st.name} ({r.st.id})
                    </td>
                    <td>{r.memoNo}</td>
                    <td>{r.sgpa}</td>
                    <td>{r.cgpa}</td>
                    <td>
                      <span className={`badge ${r.generated ? 'badge-success' : 'badge-warning'}`}>{r.generated ? 'Generated' : 'Pending'}</span>
                    </td>
                    <td>
                      {r.generated ? (
                        <button className="btn btn-sm" onClick={() => downloadMarksMemo(r.st.id, r.st.name, r.memoNo, r.sgpa, r.cgpa, exam.semesterLabel, r.subjects, r.failed)}>
                          <i className="fas fa-download" /> PDF
                        </button>
                      ) : (
                        <button className="btn btn-sm" onClick={() => openGenerateMemoModal(r.st.id)}>
                          Generate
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
