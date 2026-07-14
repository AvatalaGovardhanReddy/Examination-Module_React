import { CURRENT_STUDENT_ID } from '../../store/useAuthStore.js';
import { useResultStore } from '../../store/useResultStore.js';
import { useStudentPortalStore } from '../../store/useStudentPortalStore.js';
import { studentSemData, LIVE_STUDENT_SEM_LABEL } from '../../data/studentHistory.js';
import { getLiveSemIVResult } from '../../data/resultHelpers.js';
import { downloadMarksMemo } from '../../lib/marksMemo.js';

const MEMO_PREFIX_MAP = {
  'Sem I Regular Apr 2024': 'MM-2024-1',
  'Sem II Regular Jul 2024': 'MM-2024-2',
  'Sem III Regular Dec 2024': 'MM-2024-3',
};

function gradeColor(grade) {
  if (grade.startsWith('A')) return 'var(--success)';
  if (grade.startsWith('B+')) return 'var(--info)';
  if (grade === 'B') return '#ca8a04';
  if (grade === 'C') return 'var(--danger)';
  return 'var(--text)';
}

export default function MyResult() {
  const resultDeclaredSemIV = useResultStore((s) => s.resultDeclaredSemIV);
  const selectedStudentSem = useStudentPortalStore((s) => s.selectedStudentSem);
  const changeStudentSem = useStudentPortalStore((s) => s.changeStudentSem);

  const isLive = selectedStudentSem === LIVE_STUDENT_SEM_LABEL;
  const examOpts = (
    <>
      <option value={LIVE_STUDENT_SEM_LABEL}>Sem IV (2nd Year) — {resultDeclaredSemIV ? 'Declared' : 'In Progress'}</option>
      {Object.keys(studentSemData).map((key) => (
        <option key={key} value={key}>
          {studentSemData[key].label}
        </option>
      ))}
    </>
  );

  const header = (semLabel) => (
    <>
      <div style={{ background: 'var(--gradient-brand)', color: '#fff', padding: '24px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(255,255,255,.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 700 }}>AS</div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700 }}>Aarav Sharma</div>
              <div style={{ fontSize: 13, opacity: 0.85 }}>
                S001 · B.E. Computer Engineering · <strong>{semLabel}</strong>
              </div>
            </div>
          </div>
          <select className="form-control sem-select" value={selectedStudentSem} onChange={(e) => changeStudentSem(e.target.value)} style={{ background: 'rgba(255,255,255,.15)', color: '#fff', borderColor: 'rgba(255,255,255,.3)', maxWidth: 220 }}>
            {examOpts}
          </select>
        </div>
      </div>
    </>
  );

  if (isLive && !resultDeclaredSemIV) {
    return (
      <div className="page-content">
        <div className="card" style={{ overflow: 'hidden' }}>
          {header('Sem IV (2nd Year)')}
          <div className="card-body">
            <div className="alert alert-warning" style={{ marginBottom: 0 }}>
              <i className="fas fa-hourglass-half" /> Your result for Sem IV Regular Apr 2026 hasn't been declared yet — you're still sitting this exam. It will appear here automatically once the Exam Branch completes Result Processing, Result Review &amp;
              Freeze, and Result Declaration.
            </div>
          </div>
        </div>
      </div>
    );
  }

  const sem = isLive ? getLiveSemIVResult(CURRENT_STUDENT_ID) : studentSemData[selectedStudentSem] || studentSemData['Sem III Regular Dec 2024'];
  const isFail = sem.failed === true;
  const totalMax = sem.subjects.reduce((s, m) => s + m.max, 0);
  const totalObtained = sem.subjects.reduce((s, m) => s + m.obtained, 0);
  const totalCredits = sem.subjects.reduce((s, m) => s + m.credits, 0);
  const pct = Math.round((totalObtained / totalMax) * 100);
  const sgpaPct = Math.min(100, Math.round((sem.sgpa / 10) * 100));

  const downloadStudentMarksMemo = () => {
    const memoNo = isLive ? 'MM-2026-001' : (MEMO_PREFIX_MAP[selectedStudentSem] || 'MM-2024') + '-001';
    downloadMarksMemo(CURRENT_STUDENT_ID, 'Aarav Sharma', memoNo, sem.sgpa, sem.cgpa, selectedStudentSem, sem.subjects, sem.failed === true);
  };

  return (
    <div className="page-content">
      <div className="card" style={{ overflow: 'hidden' }}>
        {header(sem.label)}
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 16, marginBottom: 24 }}>
            <div className="stat-card" style={{ position: 'relative', overflow: 'hidden' }}>
              <div className="label">SGPA — {sem.label}</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="value" style={{ color: 'var(--primary)' }}>
                  {sem.sgpa}
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>/ 10</span>
              </div>
              <div style={{ marginTop: 8, height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${sgpaPct}%`, background: 'var(--gradient-brand)', borderRadius: 3 }} />
              </div>
            </div>
            <div className="stat-card">
              <div className="label">Cumulative CGPA</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="value" style={{ color: 'var(--success)' }}>
                  {sem.cgpa}
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>/ 10</span>
              </div>
              <div className="sub">Across all semesters</div>
            </div>
            <div className="stat-card">
              <div className="label">Total Marks</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="value" style={{ color: '#ca8a04' }}>
                  {totalObtained}
                </span>
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>/ {totalMax}</span>
              </div>
              <div className="sub">{pct}% aggregate</div>
            </div>
            <div className="stat-card">
              <div className="label">Credits &amp; Status</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="value" style={{ color: 'var(--primary)' }}>
                  {totalCredits}
                </span>
              </div>
              <div>
                <span className={`badge ${isFail ? 'badge-danger' : 'badge-success'}`} style={{ fontSize: 13, padding: '3px 10px' }}>
                  <i className={`fas ${isFail ? 'fa-times-circle' : 'fa-check-circle'}`} /> {isFail ? 'FAIL' : 'PASS'}
                </span>
              </div>
            </div>
          </div>
          <h4 style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            <i className="fas fa-book-open" /> Subject-wise Performance
          </h4>
          <div className="table-wrap">
            <table style={{ fontSize: 13 }}>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Subject</th>
                  <th className="text-center">Max</th>
                  <th className="text-center">Obtained</th>
                  <th className="text-center">Grade</th>
                  <th className="text-center">Credits</th>
                </tr>
              </thead>
              <tbody>
                {sem.subjects.map((m) => (
                  <tr key={m.code}>
                    <td style={{ fontWeight: 500 }}>{m.code}</td>
                    <td>{m.name}</td>
                    <td className="text-center">{m.max}</td>
                    <td className="text-center" style={{ fontWeight: 600 }}>
                      {m.obtained}
                    </td>
                    <td className="text-center">
                      <span style={{ color: gradeColor(m.grade), fontWeight: 700 }}>{m.grade}</span>
                    </td>
                    <td className="text-center">{m.credits}</td>
                  </tr>
                ))}
                <tr style={{ fontWeight: 700, background: 'var(--card-alt)' }}>
                  <td colSpan={2}>Total</td>
                  <td className="text-center">{totalMax}</td>
                  <td className="text-center" style={{ color: 'var(--primary)' }}>
                    {totalObtained}
                  </td>
                  <td className="text-center"></td>
                  <td className="text-center">{totalCredits}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 20, paddingTop: 16, borderTop: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12, color: 'var(--text-muted)' }}>
              <span>
                <span style={{ color: 'var(--success)', fontWeight: 700 }}>A+, A</span> — Excellent
              </span>
              <span>
                <span style={{ color: 'var(--info)', fontWeight: 700 }}>B+</span> — Very Good
              </span>
              <span>
                <span style={{ color: '#ca8a04', fontWeight: 700 }}>B</span> — Good
              </span>
              <span>
                <span style={{ color: 'var(--danger)', fontWeight: 700 }}>C, D</span> — Needs Improvement
              </span>
            </div>
            <button className="btn btn-primary" onClick={downloadStudentMarksMemo} style={{ padding: '10px 24px' }}>
              <i className="fas fa-download" /> Download Marks Memo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
