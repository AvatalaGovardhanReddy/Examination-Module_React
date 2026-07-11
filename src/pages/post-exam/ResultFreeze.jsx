import { useAuthStore } from '../../store/useAuthStore.js';
import { useResultStore, RESULT_EXAM_SESSIONS } from '../../store/useResultStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { getExamResultSummary } from '../../data/resultHelpers.js';

export default function ResultFreeze() {
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const currentMode = useAuthStore((s) => s.currentMode);
  const selectedResultExam = useResultStore((s) => s.selectedResultExam);
  const resultReviewSubjectFilter = useResultStore((s) => s.resultReviewSubjectFilter);
  const changeResultExam = useResultStore((s) => s.changeResultExam);
  const filterResultReviewSubject = useResultStore((s) => s.filterResultReviewSubject);

  const session = RESULT_EXAM_SESSIONS.find((e) => e.id === selectedResultExam) || RESULT_EXAM_SESSIONS[0];
  const modeAlert = !session.live
    ? `${selectedResultExam} — already reviewed, frozen and declared. Shown here for historical reference.`
    : currentMode === 'affiliated'
      ? 'University result imported. Review and lock the student/subject mapping before declaration.'
      : 'Results calculated. Review and freeze before declaration.';
  const summary = getExamResultSummary(selectedResultExam);

  const allEntries = [];
  summary.studentResults.forEach((sr) => {
    sr.subjectResults.forEach((sub) => {
      allEntries.push({ studentId: sr.id, studentName: sr.name, code: sub.code, subjectName: sub.name, mark: sub.mark, grade: sub.grade });
    });
  });
  const filteredEntries = resultReviewSubjectFilter ? allEntries.filter((e) => e.code === resultReviewSubjectFilter) : allEntries;
  // Rank is assigned once over the full (subject-filtered) list, before the
  // search box narrows what's displayed — searching hides rows without
  // renumbering them, same as the old app's DOM-hiding search.
  const rankedEntries = [...filteredEntries].sort((a, b) => b.mark - a.mark).map((e, i) => ({ ...e, rank: i + 1 }));

  // One row per student — total marks/percentage across every subject they
  // actually sat (not every student sits every subject, e.g. backlog-only
  // students), alongside the SGPA computeStudentResult already derived.
  // Ranked by percentage so "who's on top overall" is separate from the
  // per-entry "All Student Marks" ranking below (which ranks single
  // subject scores, not a student's combined performance).
  const studentSummary = summary.studentResults.map((sr) => {
    const totalMarks = sr.subjectResults.reduce((sum, r) => sum + r.mark, 0);
    const maxMarks = sr.subjectResults.length * 100;
    return {
      id: sr.id,
      name: sr.name,
      subjectCount: sr.subjectResults.length,
      totalMarks,
      maxMarks,
      percentage: maxMarks ? Math.round((totalMarks / maxMarks) * 1000) / 10 : 0,
      sgpa: sr.sgpa,
      failed: sr.failed,
    };
  });
  const rankedStudentSummary = [...studentSummary].sort((a, b) => b.percentage - a.percentage).map((s, i) => ({ ...s, rank: i + 1 }));

  const { query, setQuery, filtered: displaySubjectRows } = useTableSearch(summary.subjectStats, (s) => s.name);
  const { query: query3, setQuery: setQuery3, filtered: displayStudentSummary } = useTableSearch(rankedStudentSummary, (s) => `${s.name} ${s.id}`);
  const { query: query2, setQuery: setQuery2, filtered: displayRankedEntries } = useTableSearch(rankedEntries, (e) => `${e.studentName} ${e.studentId}`);

  const gradeColor = (grade) => (grade.startsWith('A') ? '#059669' : grade === 'B+' ? '#0284c7' : grade === 'B' ? '#ca8a04' : grade === 'F' ? '#dc2626' : 'var(--text)');

  const applyModeration = () => {
    showActionModal('Apply Moderation', 'Apply grace marks or moderation rules across subjects before freezing the result? This adjusts borderline pass/fail cases per institution policy.', {
      icon: 'fa-gavel',
      confirmLabel: 'Apply Moderation',
      confirmIcon: 'fa-gavel',
    });
  };
  const freezeResult = () => {
    showActionModal('Confirm Result Freeze', 'Once frozen, results cannot be modified without proper authorization. Are you sure?', {
      icon: 'fa-exclamation-triangle',
      iconColor: '#d97706',
      confirmLabel: 'Freeze Result',
      confirmIcon: 'fa-lock',
      confirmClass: 'btn-success',
      onConfirm: () => showToast('Result frozen — proceed to Result Declaration'),
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-success">
        <i className="fas fa-check-circle" /> {modeAlert}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedResultExam} onChange={(e) => changeResultExam(e.target.value)}>
          {RESULT_EXAM_SESSIONS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.id}
              {e.live ? '' : ' (Declared)'}
            </option>
          ))}
        </select>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="label">Total Students</div>
          <div className="value">{summary.totalStudents}</div>
        </div>
        <div className="stat-card">
          <div className="label">Pass</div>
          <div className="value" style={{ color: 'var(--success)' }}>
            {summary.passCount}
          </div>
          <div className="sub">{summary.passPercent}%</div>
        </div>
        <div className="stat-card">
          <div className="label">Fail / Backlog</div>
          <div className="value" style={{ color: 'var(--danger)' }}>
            {summary.failCount}
          </div>
          <div className="sub">{(100 - summary.passPercent).toFixed(1)}%</div>
        </div>
        <div className="stat-card">
          <div className="label">Withheld</div>
          <div className="value" style={{ color: 'var(--warning)' }}>
            0
          </div>
          <div className="sub">None flagged</div>
        </div>
      </div>
      <div className="card mt-2">
        <div className="card-header">
          <h3>
            <i className="fas fa-clipboard-check" /> Result Review
          </h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            {session.live ? (
              <>
                <button className="btn btn-sm" onClick={applyModeration}>
                  <i className="fas fa-gavel" /> Apply Moderation
                </button>
                <button className="btn btn-success" onClick={freezeResult}>
                  <i className="fas fa-lock" /> Freeze Result
                </button>
              </>
            ) : (
              <span className="badge badge-success" style={{ fontSize: 13, padding: '6px 12px' }}>
                <i className="fas fa-lock" /> Already Frozen
              </span>
            )}
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Total</th>
                  <th>Pass</th>
                  <th>Fail</th>
                  <th>Pass %</th>
                  <th>Topper</th>
                  <th>Marks</th>
                </tr>
              </thead>
              <tbody>
                {displaySubjectRows.map((s) => (
                  <tr key={s.code}>
                    <td>
                      {s.name} ({s.code})
                    </td>
                    <td>{s.total}</td>
                    <td>{s.pass}</td>
                    <td>{s.fail}</td>
                    <td>{s.passPercent}%</td>
                    <td>{s.topperName}</td>
                    <td>{s.topperMarks}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card mt-2">
        <div className="card-header">
          <h3>
            <i className="fas fa-user-graduate" /> Student-wise Result Summary
          </h3>
          <SearchInput value={query3} onChange={setQuery3} placeholder="Search students..." />
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Subjects</th>
                  <th>Total Marks</th>
                  <th>Percentage</th>
                  <th>SGPA</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {displayStudentSummary.map((s) => (
                  <tr key={s.id}>
                    <td>{s.rank}</td>
                    <td>
                      {s.name} ({s.id})
                    </td>
                    <td>{s.subjectCount}</td>
                    <td>
                      {s.totalMarks} / {s.maxMarks}
                    </td>
                    <td style={{ fontWeight: 600 }}>{s.percentage}%</td>
                    <td>{s.sgpa.toFixed(2)}</td>
                    <td>
                      <span className={`badge ${s.failed ? 'badge-danger' : 'badge-success'}`}>{s.failed ? 'Fail' : 'Pass'}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      <div className="card mt-2">
        <div className="card-header">
          <h3>
            <i className="fas fa-list-ol" /> All Student Marks
          </h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <select className="form-control" value={resultReviewSubjectFilter} onChange={(e) => filterResultReviewSubject(e.target.value)}>
              <option value="">All Subjects</option>
              {summary.subjectStats.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name} ({s.code})
                </option>
              ))}
            </select>
            <SearchInput value={query2} onChange={setQuery2} placeholder="Search students..." />
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student</th>
                  <th>Subject</th>
                  <th>Marks</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {displayRankedEntries.length === 0 && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted" style={{ padding: 20 }}>
                      No marks found.
                    </td>
                  </tr>
                )}
                {displayRankedEntries.map((e) => (
                  <tr key={`${e.studentId}-${e.code}`}>
                    <td>{e.rank}</td>
                    <td>
                      {e.studentName} ({e.studentId})
                    </td>
                    <td>
                      {e.subjectName} ({e.code})
                    </td>
                    <td style={{ fontWeight: 600 }}>{e.mark}</td>
                    <td>
                      <span style={{ color: gradeColor(e.grade), fontWeight: 700 }}>{e.grade}</span>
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
