import { useMemo, useState } from 'react';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { bundleSeatNumbers, DISPLAY_NAME_POOL } from './bundleShared.jsx';

// A row's Seat No. is this bundle's own seat number (see
// bundleShared.bundleSeatNumbers) — the same number Bundle Creation's Seat
// Range and this row's own Answer Sheet # are built from, so all three
// always agree for a given bundle (e.g. Bundle B-004, sheets 76-100 -> seat
// COMP/25/076 -> AS-076). Student names come from bundleShared's
// DISPLAY_NAME_POOL (shared with Scrutiny's roster fallback) rather than
// data.students, for the same reason documented there.

// Remounted (React `key` = bundle id) whenever the selected bundle changes,
// resetting the in-progress marks draft — same effect as the old app's
// uncontrolled DOM inputs being rendered fresh for a newly selected bundle.
function MarksEntryCard({ bundle, awaitingEntry, onChangeBundle }) {
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const submitFinalMarks = useBundleStore((s) => s.submitFinalMarks);
  const existingEntries = useBundleStore((s) => s.marksEntries[bundle.id]);
  const rows = useMemo(() => {
    const seats = bundleSeatNumbers(bundle);
    // Offsets which name each bundle starts from, purely so different
    // bundles don't all show the same person in row 1 — cosmetic variety
    // only, since these names aren't tied to any real seat anyway.
    const bundleOffset = (Number(bundle.id.replace(/\D/g, '')) || 0) * 3;
    return seats.map((seatNo, idx) => {
      const sheet = `AS-${seatNo.split('/').pop()}`;
      const existing = existingEntries?.find((e) => e.sheet === sheet);
      // Deterministic (not real) default marks so the form isn't empty —
      // an evaluator returned here after Scrutiny sends a bundle back sees
      // whatever they previously entered instead.
      const defaultInternal = existing ? existing.internal : 15 + (idx % 9) * 3;
      const defaultExternal = existing ? existing.external : 20 + (idx % 9) * 5;
      const studentName = DISPLAY_NAME_POOL[(idx + bundleOffset) % DISPLAY_NAME_POOL.length];
      return { sheet, seatNo, studentName, defaultInternal, defaultExternal, defaultRemarks: existing?.remarks || '' };
    });
  }, [bundle, existingEntries]);
  const [internalMarks, setInternalMarks] = useState(() => Object.fromEntries(rows.map((r) => [r.sheet, String(r.defaultInternal)])));
  const [externalMarks, setExternalMarks] = useState(() => Object.fromEntries(rows.map((r) => [r.sheet, String(r.defaultExternal)])));
  const [remarks, setRemarks] = useState(() => Object.fromEntries(rows.map((r) => [r.sheet, r.defaultRemarks])));
  const [invalidRows, setInvalidRows] = useState(new Set());
  const { query, setQuery, filtered: displayRows } = useTableSearch(rows, (r) => `${r.seatNo} ${r.sheet} ${r.studentName}`);

  // A row's Total is Internal + External combined, so the evaluator can see
  // the combined figure without adding it up by hand.
  const rowTotal = (sheet) => {
    const internal = Number(internalMarks[sheet]);
    const external = Number(externalMarks[sheet]);
    return isNaN(internal) || isNaN(external) ? null : internal + external;
  };
  // Running sum of every row's combined Total so far, shown as a chip —
  // updates live as the evaluator types, so the grand total is visible in
  // one place instead of having to add up 25+ rows by eye.
  const totalMarksSoFar = rows.reduce((sum, r) => sum + (rowTotal(r.sheet) || 0), 0);
  const submittedCount = rows.filter((r) => rowTotal(r.sheet) != null).length;
  const pendingCount = rows.length - submittedCount;
  const averageMark = submittedCount > 0 ? totalMarksSoFar / submittedCount : 0;
  const maxMarksPerSeat = 100;
  const evaluatorName = bundle.evaluator && bundle.evaluator !== '—' ? bundle.evaluator : 'Unassigned';
  const evaluatorInitials = evaluatorName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('') || '—';
  const summaryCards = [
    {
      label: 'No. of Seats',
      value: rows.length,
      sub: 'Answer sheets in this bundle',
      icon: 'fa-chair',
    },
    {
      label: 'Marks Submitted',
      value: submittedCount,
      sub: 'Rows with internal and external marks',
      icon: 'fa-check-circle',
    },
    {
      label: 'Pending',
      value: pendingCount,
      sub: 'Rows still awaiting marks',
      icon: 'fa-hourglass-half',
    },
    {
      label: 'Avg Mark',
      value: submittedCount > 0 ? averageMark.toFixed(1) : '0.0',
      sub: 'Average total per seat',
      icon: 'fa-chart-line',
    },
    {
      label: 'Max Marks',
      value: maxMarksPerSeat,
      sub: `Per seat · ${rows.length * maxMarksPerSeat} overall`,
      icon: 'fa-award',
    },
  ];

  const handleSubmit = () => {
    const bad = new Set();
    rows.forEach((r) => {
      const rawInternal = internalMarks[r.sheet];
      const rawExternal = externalMarks[r.sheet];
      const internalVal = Number(rawInternal);
      const externalVal = Number(rawExternal);
      const internalOk = rawInternal.trim() !== '' && !isNaN(internalVal) && internalVal >= 0 && internalVal <= 40;
      const externalOk = rawExternal.trim() !== '' && !isNaN(externalVal) && externalVal >= 0 && externalVal <= 60;
      if (!internalOk || !externalOk) bad.add(r.sheet);
    });
    if (bad.size > 0) {
      setInvalidRows(bad);
      showToast('Internal marks must be 0-40 and External marks 0-60 for every student');
      return;
    }
    setInvalidRows(new Set());

    const totalInternal = rows.reduce((sum, r) => sum + Number(internalMarks[r.sheet]), 0);
    const totalExternal = rows.reduce((sum, r) => sum + Number(externalMarks[r.sheet]), 0);
    const grandTotal = totalInternal + totalExternal;

    const body = (
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-check-circle" style={{ fontSize: 40, color: 'var(--success)' }} />
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <tbody>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Bundle</td>
              <td>{bundle.id}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Subject</td>
              <td>{bundle.subject}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Evaluator</td>
              <td>{bundle.evaluator}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Students</td>
              <td>{rows.length}</td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Total Internal</td>
              <td>
                {totalInternal} / {rows.length * 40}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Total External</td>
              <td>
                {totalExternal} / {rows.length * 60}
              </td>
            </tr>
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Combined Total</td>
              <td>
                <strong>
                  {grandTotal} / {rows.length * 100}
                </strong>
              </td>
            </tr>
          </tbody>
        </table>
        <p className="text-muted" style={{ marginTop: 12, marginBottom: 0 }}>
          Once submitted, this bundle moves to scrutiny and cannot be edited by the evaluator.
        </p>
      </>
    );
    const footer = (
      <>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button
          className="btn btn-success"
          onClick={() => {
            const entries = rows.map((r) => ({
              sheet: r.sheet,
              seatNo: r.seatNo,
              student: r.studentName,
              internal: Number(internalMarks[r.sheet]),
              external: Number(externalMarks[r.sheet]),
              total: Number(internalMarks[r.sheet]) + Number(externalMarks[r.sheet]),
              remarks: remarks[r.sheet],
            }));
            submitFinalMarks(bundle.id, entries);
            closeModal();
            showToast('Bundle ' + bundle.id + ' submitted for scrutiny');
          }}
        >
          <i className="fas fa-check" /> Submit
        </button>
      </>
    );
    openModal('Submit Final Marks', body, footer);
  };

  return (
    <>
      <div className="stats-grid" style={{ marginBottom: 16 }}>
        {summaryCards.map((card) => (
          <div key={card.label} className="stat-card">
            <div className="icon">
              <i className={`fas ${card.icon}`} />
            </div>
            <div className="label">{card.label}</div>
            <div className="value">{card.value}</div>
            <div className="sub">{card.sub}</div>
          </div>
        ))}
        <div className="stat-card" style={{ gridColumn: 'span 1' }}>
          <div className="icon">
            <i className="fas fa-user-tie" />
          </div>
          <div className="label">Evaluator</div>
          <div className="value" style={{ fontSize: 20 }}>{evaluatorName}</div>
          <div className="sub">Bundle {bundle.id} · {bundle.subject}</div>
          <div className="chip" style={{ marginTop: 10, width: 'fit-content' }}>
            <i className="fas fa-id-badge" /> {evaluatorInitials}
          </div>
        </div>
      </div>
      <div className="filter-bar">
        <select className="form-control" value={bundle.id} onChange={(e) => onChangeBundle(e.target.value)}>
          {awaitingEntry.map((b) => (
            <option key={b.id} value={b.id}>
              {b.id} — {b.subject} ({b.evaluator})
            </option>
          ))}
        </select>
        <span className="chip">
          <i className="fas fa-check" /> Max Marks: 100
        </span>
        <span className="chip">
          <i className="fas fa-hourglass-half" /> {bundle.progress}% Complete
        </span>
        <span className="chip">
          <i className="fas fa-calculator" /> Total Marks: {totalMarksSoFar} / {rows.length * 100}
        </span>
        <button className="btn btn-success btn-sm" style={{ marginLeft: 'auto' }} onClick={handleSubmit}>
          <i className="fas fa-check" /> Submit Final Marks
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-pencil-alt" /> Marks Entry — Bundle {bundle.id} ({bundle.subject})
          </h3>
          <div className="flex gap-2">
            <SearchInput value={query} onChange={setQuery} placeholder="Search seat no..." />
            <button
              className="btn btn-sm"
              onClick={() =>
                showActionModal('Draft Saved', `Your marks entry progress for Bundle ${bundle.id} has been saved as a draft.`, {
                  icon: 'fa-save',
                  iconColor: 'var(--success)',
                  showCancel: false,
                  confirmLabel: 'OK',
                })
              }
            >
              <i className="fas fa-save" /> Save Draft
            </button>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Student</th>
                  <th>Seat No.</th>
                  <th>Answer Sheet #</th>
                  <th>Internal Marks (Max 40)</th>
                  <th>External Marks (Max 60)</th>
                  <th>Total</th>
                  <th>Remarks</th>
                </tr>
              </thead>
              <tbody>
                {displayRows.map((r, i) => (
                  <tr key={r.sheet}>
                    <td>{i + 1}</td>
                    <td>{r.studentName}</td>
                    <td style={{ fontFamily: 'monospace' }}>{r.seatNo}</td>
                    <td>{r.sheet}</td>
                    <td>
                      <input
                        className="form-control"
                        style={{ width: 80, padding: '4px 8px', borderColor: invalidRows.has(r.sheet) ? 'var(--danger)' : '' }}
                        value={internalMarks[r.sheet]}
                        onChange={(e) => setInternalMarks((prev) => ({ ...prev, [r.sheet]: e.target.value }))}
                      />
                    </td>
                    <td>
                      <input
                        className="form-control"
                        style={{ width: 80, padding: '4px 8px', borderColor: invalidRows.has(r.sheet) ? 'var(--danger)' : '' }}
                        value={externalMarks[r.sheet]}
                        onChange={(e) => setExternalMarks((prev) => ({ ...prev, [r.sheet]: e.target.value }))}
                      />
                    </td>
                    <td style={{ fontWeight: 600 }}>{rowTotal(r.sheet) ?? '—'}</td>
                    <td>
                      <input className="form-control" style={{ padding: '4px 8px' }} placeholder="Optional" value={remarks[r.sheet]} onChange={(e) => setRemarks((prev) => ({ ...prev, [r.sheet]: e.target.value }))} />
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

export default function MarksEntry() {
  const bundles = useBundleStore((s) => s.bundles);
  const marksEntrySelectedBundleId = useBundleStore((s) => s.marksEntrySelectedBundleId);
  const changeMarksEntryBundle = useBundleStore((s) => s.changeMarksEntryBundle);

  const modeAlert = 'Evaluator: Enter marks for assigned bundles. Validate before submission.';

  const awaitingEntry = bundles.filter((b) => b.status === 'Assigned');
  if (awaitingEntry.length === 0) {
    return (
      <div className="page-content">
        <div className="alert alert-info">
          <i className="fas fa-info-circle" /> {modeAlert}
        </div>
        <div className="card">
          <div className="card-body">
            <div className="text-center empty-state">
              <i className="fas fa-check-circle" style={{ color: 'var(--success)' }} />
              <p>No bundle is currently assigned and awaiting marks entry. All assigned bundles have been submitted.</p>
            </div>
          </div>
        </div>
      </div>
    );
  }
  const bundle = awaitingEntry.find((b) => b.id === marksEntrySelectedBundleId) || awaitingEntry[0];

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
        {awaitingEntry.length > 1 ? ` ${awaitingEntry.length} bundles awaiting marks entry.` : ''}
      </div>
      <MarksEntryCard key={bundle.id} bundle={bundle} awaitingEntry={awaitingEntry} onChangeBundle={changeMarksEntryBundle} />
    </div>
  );
}
