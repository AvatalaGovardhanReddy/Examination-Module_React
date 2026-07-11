import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { data } from '../../data/seed.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { bundleRosterRows, BUNDLE_EXAM_LABEL, DISPLAY_NAME_POOL } from './bundleShared.jsx';
import { hallTicketNoForSeat } from '../../lib/seatNumbers.js';

const CONSOLIDATION_EXAM_SESSIONS = [
  { id: 'sem4-2026', label: 'Sem IV Regular Apr 2026', live: true },
  { id: 'sem4-backlog-2026', label: 'Sem IV Backlog Jan 2026', live: false },
  { id: 'sem3-2025', label: 'Sem III Regular Nov 2025', live: false },
  { id: 'sem2-2025', label: 'Sem II Regular Apr 2025', live: false },
];
const CONSOLIDATION_HISTORICAL_DATA = {
  'sem4-backlog-2026': {
    note: 'Backlog exam for students carrying over Sem IV subjects — smaller cohort, results already declared.',
    rows: [
      { subject: 'Data Structures & Algorithms', internal: 30.0, external: 32.5, status: 'Locked' },
      { subject: 'Operating Systems', internal: 28.5, external: 30.0, status: 'Locked' },
      { subject: 'Mathematics IV', internal: 26.0, external: 29.0, status: 'Locked' },
    ],
  },
  'sem3-2025': {
    note: 'Sem III Regular Nov 2025 — fully processed and declared exam, shown here for historical reference.',
    rows: [
      { subject: 'Object Oriented Programming', internal: 37.0, external: 44.5, status: 'Locked' },
      { subject: 'Discrete Mathematics', internal: 34.2, external: 39.0, status: 'Locked' },
      { subject: 'Digital Logic Design', internal: 35.5, external: 41.0, status: 'Locked' },
      { subject: 'Data Communication', internal: 33.0, external: 37.5, status: 'Locked' },
    ],
  },
  'sem2-2025': {
    note: 'Sem II Regular Apr 2025 — fully processed and declared exam, shown here for historical reference.',
    rows: [
      { subject: 'Engineering Mathematics II', internal: 32.0, external: 36.0, status: 'Locked' },
      { subject: 'Applied Physics', internal: 30.5, external: 33.0, status: 'Locked' },
      { subject: 'Basic Electronics', internal: 31.0, external: 35.5, status: 'Locked' },
    ],
  },
};
const CONSOLIDATION_BASELINES = {
  CS401: { internal: 35.2 },
  CS402: { internal: 36.0 },
  CS403: { internal: 34.5 },
  CS404: { internal: 35.0 },
  CS405: { internal: 33.8 },
  CS406: { internal: 32.0 },
};

// Every seat covered by a subject's bundles, one row per student — Internal
// is this demo's subject-level baseline (not tracked per-student anywhere),
// so it repeats across every row; External is the real per-seat mark from
// Marks Entry when a bundle actually went through that flow, falling back
// to the bundle's synthetic roster (see bundleShared.bundleRosterRows)
// otherwise.
function subjectStudentRows(row) {
  return row.subjectBundles.flatMap((b) => {
    const realEntries = row.marksEntries[b.id];
    if (realEntries && realEntries.length) {
      return realEntries.map((e) => ({ seatNo: e.seatNo, sheet: e.sheet, student: e.student, external: e.external }));
    }
    return bundleRosterRows(b, BUNDLE_EXAM_LABEL).map((r) => ({ seatNo: r.seatNo, sheet: r.sheet, student: r.student, external: b.scrutiny === 'Approved' ? row.external : null }));
  });
}

// Historical/declared exams have no live bundles anywhere in the app (they
// predate this session, so there was never a Bundle Creation/Marks Entry
// record for them) — this generates a small, deterministic-but-synthetic
// per-student breakdown around the subject's already-declared averages, so
// picking one of these exams shows real-looking individual marks instead of
// just the one flat subject-level row. `internal`/`external` are set
// directly on each row (unlike the live exam's subjectStudentRows, where
// those are subject-wide baselines) since a declared result's whole point
// is that every student's numbers differ.
function historicalStudentRows(row, count = 12) {
  const seatPrefix = (row.code.match(/[A-Za-z]/g) || ['H']).join('').slice(0, 4).toUpperCase();
  return Array.from({ length: count }, (_, idx) => {
    const wobble = (idx % 5) - 2; // deterministic -2..+2 spread so students aren't all identical
    const internal = Math.max(0, Math.round((row.internal + wobble * 0.6) * 10) / 10);
    const external = Math.max(0, Math.round((row.external + wobble) * 10) / 10);
    const total = Math.round((internal + external) * 10) / 10;
    return {
      seatNo: `${seatPrefix}/${String(idx + 1).padStart(3, '0')}`,
      sheet: `AS-${String(idx + 1).padStart(3, '0')}`,
      student: DISPLAY_NAME_POOL[idx % DISPLAY_NAME_POOL.length],
      internal,
      external,
      total,
    };
  });
}

export default function Consolidation() {
  const navigate = useNavigate();
  const { showActionModal } = useModal();
  const currentMode = useAuthStore((s) => s.currentMode);
  const bundles = useBundleStore((s) => s.bundles);
  const marksEntries = useBundleStore((s) => s.marksEntries);
  const [selectedExam, setSelectedExam] = useState(CONSOLIDATION_EXAM_SESSIONS[0].id);
  const [selectedSubjectCode, setSelectedSubjectCode] = useState(null);

  const isAutonomous = currentMode === 'autonomous';
  const modeAlert = isAutonomous
    ? 'Marks Consolidation collects every mark component required for Result Processing — internal and external theory — before anything can be locked. External marks come from evaluator entry (Bundle Creation → Evaluator Assignment → Scrutiny).'
    : 'Marks Consolidation collects every mark component required for Result Processing — internal (college-assessed) and external theory. External marks (or the final result) are imported from the university.';

  const session = CONSOLIDATION_EXAM_SESSIONS.find((e) => e.id === selectedExam) || CONSOLIDATION_EXAM_SESSIONS[0];

  let rows, alertLine, phaseSteps;
  if (session.live) {
    const perSubject = data.subjects.map((s) => {
      const subjectBundles = bundles.filter((b) => b.subjectCode === s.code);
      const baseline = CONSOLIDATION_BASELINES[s.code] || { internal: 30.0 };
      const allApproved = subjectBundles.length > 0 && subjectBundles.every((b) => b.scrutiny === 'Approved');
      return { subject: s, baseline, subjectBundles, allApproved };
    });
    rows = perSubject.map(({ subject: s, baseline, subjectBundles, allApproved }) => {
      // Prefer the real average of what evaluators actually entered (Marks
      // Entry → Scrutiny-approved) over the placeholder formula — falls
      // back to the placeholder only for bundles approved before any real
      // marks were ever recorded against them.
      const enteredMarks = subjectBundles.flatMap((b) => marksEntries[b.id] || []);
      const realExternalAvg = enteredMarks.length ? Math.round((enteredMarks.reduce((sum, e) => sum + e.external, 0) / enteredMarks.length) * 10) / 10 : null;
      const external = allApproved ? (realExternalAvg != null ? realExternalAvg : 40 + (subjectBundles.length % 5)) : null;
      const canTotal = allApproved;
      const total = canTotal ? (baseline.internal + external).toFixed(1) : '—';
      const statusBadge = subjectBundles.length === 0 ? 'Incomplete' : canTotal ? 'Locked' : 'Pending External';
      return { code: s.code, name: s.name, internal: baseline.internal, external, subjectBundles, marksEntries, subjectBundlesLen: subjectBundles.length, allApproved, canTotal, total, statusBadge };
    });
    const externalDone = perSubject.every((p) => p.allApproved);
    const step = externalDone ? 2 : 1;
    phaseSteps = [
      { label: 'Fetch Internal Marks', state: 'done' },
      { label: 'Fetch External / University Marks', state: step < 1 ? '' : step === 1 ? 'active' : 'done' },
      { label: 'Validate Components', state: step < 2 ? '' : step === 2 ? 'active' : 'done' },
    ];
    alertLine = modeAlert;
  } else {
    const hist = CONSOLIDATION_HISTORICAL_DATA[session.id];
    rows = hist.rows.map((r) => ({
      code: r.subject,
      name: r.subject,
      internal: r.internal,
      external: r.external,
      total: (r.internal + r.external).toFixed(1),
      statusBadge: r.status,
      historical: true,
    }));
    phaseSteps = [
      { label: 'Fetch Internal Marks', state: 'done' },
      { label: 'Fetch External / University Marks', state: 'done' },
      { label: 'Validate Components', state: 'done' },
    ];
    alertLine = hist.note;
  }

  // The subject filter drives the student roster below — falls back to the
  // first subject in the current exam session whenever the previously
  // selected code doesn't exist here (e.g. after switching exams).
  const selectedRow = rows.find((r) => r.code === selectedSubjectCode) || rows[0];

  const studentRows = selectedRow.historical ? historicalStudentRows(selectedRow) : subjectStudentRows(selectedRow);
  const { query: studentQuery, setQuery: setStudentQuery, filtered: displayStudentRows } = useTableSearch(studentRows, (s) => `${s.student} ${s.seatNo}`);
  // Historical rows carry their own internal/external/total (declared
  // results genuinely vary per student); live rows only carry `external`
  // per-seat and fall back to the subject-wide baseline/gate for internal —
  // `??` picks whichever applies per field.
  const studentTotal = (s) => (s.total != null ? s.total.toFixed(1) : selectedRow.canTotal && s.external != null ? (selectedRow.internal + s.external).toFixed(1) : '—');

  const importUniversityMarks = () => {
    showActionModal('Import University Marks', 'Select the university external theory marks file to import and map to subjects.', {
      icon: 'fa-file-import',
      confirmLabel: 'Choose File',
      confirmIcon: 'fa-upload',
    });
  };

  const validateAllMarks = () => {
    showActionModal('All Marks Validated & Locked', 'All components verified. Ready for result processing.', {
      icon: 'fa-check-circle',
      iconColor: '#059669',
      confirmLabel: 'Proceed to Result Processing',
      confirmIcon: 'fa-arrow-right',
      onConfirm: () => navigate('/result-processing'),
    });
  };

  const statusBadgeClass = (status) => (status === 'Locked' ? 'badge-success' : status === 'Incomplete' ? 'badge-danger' : 'badge-warning');
  const phaseIcon = (state) => (state === 'done' ? 'fa-check-circle' : state === 'active' ? 'fa-spinner' : 'fa-hourglass-half');

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {alertLine}
      </div>
      <div className="phase-bar">
        {phaseSteps.map((p, i) => (
          <div key={i} className={`phase ${p.state}`}>
            <i className={`fas ${phaseIcon(p.state)}`} /> {p.label}
          </div>
        ))}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={selectedExam} onChange={(e) => setSelectedExam(e.target.value)}>
          {CONSOLIDATION_EXAM_SESSIONS.map((e) => (
            <option key={e.id} value={e.id}>
              {e.label}
            </option>
          ))}
        </select>
        <select className="form-control" value={selectedRow.code} onChange={(e) => setSelectedSubjectCode(e.target.value)}>
          {rows.map((r) => (
            <option key={r.code} value={r.code}>
              {r.name}
            </option>
          ))}
        </select>
        {!isAutonomous && (
          <button className="btn btn-sm" onClick={importUniversityMarks}>
            <i className="fas fa-file-import" /> Import University Marks
          </button>
        )}
        <button className="btn btn-primary btn-sm" style={{ marginLeft: 'auto' }} onClick={validateAllMarks}>
          <i className="fas fa-lock" /> Validate &amp; Lock All
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-users" /> Student-wise Marks — {selectedRow.name} <span className={`badge ${statusBadgeClass(selectedRow.statusBadge)}`}>{selectedRow.statusBadge}</span>
          </h3>
          {studentRows.length > 0 && <SearchInput value={studentQuery} onChange={setStudentQuery} placeholder="Search student or seat no..." />}
        </div>
        <div className="card-body">
          <div className="text-muted" style={{ fontSize: 12, marginBottom: 12, lineHeight: 1.6 }}>
            {selectedRow.historical ? (
              <>This is a declared, already-processed exam — Internal and External below are each student's own individual marks.</>
            ) : (
              <>
                Internal <strong>{selectedRow.internal.toFixed(1)}</strong> is this subject's fixed component, the same for every student below. External is per-student, from Marks Entry once Scrutiny approves it — shown as{' '}
                {selectedRow.subjectBundlesLen === 0 ? <strong>Not Available</strong> : selectedRow.allApproved ? <strong>{selectedRow.external.toFixed(1)}</strong> : <strong>Pending Scrutiny</strong>} until then.
              </>
            )}
          </div>
          {studentRows.length === 0 ? (
            <p className="text-muted" style={{ margin: 0 }}>
              No answer sheet bundles have been created for this subject yet (see Bundle Creation) — there's no seat roster to show.
            </p>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Seat No.</th>
                    <th>Booklet No.</th>
                    <th>Hall Ticket No.</th>
                    <th>Internal (40)</th>
                    <th>External (60)</th>
                    <th>Total (100)</th>
                  </tr>
                </thead>
                <tbody>
                  {displayStudentRows.map((s, i) => (
                    <tr key={s.sheet || i}>
                      <td>{s.student}</td>
                      <td style={{ fontFamily: 'monospace' }}>{s.seatNo}</td>
                      <td>{s.sheet}</td>
                      <td style={{ fontFamily: 'monospace' }}>{hallTicketNoForSeat(s.seatNo)}</td>
                      <td>{(s.internal ?? selectedRow.internal).toFixed(1)}</td>
                      <td>{s.external != null ? s.external.toFixed(1) : '—'}</td>
                      <td style={{ fontWeight: 600 }}>{studentTotal(s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
