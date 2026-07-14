import { useState } from 'react';
import { data } from '../../data/seed.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { AssignEvaluatorForm, viewBundleModal, bundleSeatRange } from './bundleShared.jsx';

const BUNDLE_SIZE_PRESETS = [10, 15, 20, 25];

function CreateBundleForm({ subject, remaining, lastEnd }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const createBundle = useBundleStore((s) => s.createBundle);
  let sizeOptions = BUNDLE_SIZE_PRESETS.filter((n) => n <= remaining);
  if (sizeOptions.length === 0) sizeOptions = [remaining];
  const [size, setSize] = useState(sizeOptions[sizeOptions.length - 1]);

  const handleSubmit = () => {
    const id = createBundle(subject.code, size);
    closeModal();
    showToast('Bundle ' + id + ' created');
  };

  return (
    <>
      <div className="form-group">
        <label>Bundle Size</label>
        <select className="form-control" value={size} onChange={(e) => setSize(Number(e.target.value))}>
          {sizeOptions.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <p className="text-muted">
        Creating a new bundle for {subject.name} ({subject.code}), starting from sheet {lastEnd + 1}. {remaining} verified sheet(s) still available to bundle.
      </p>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit}>
          Create Bundle
        </button>
      </div>
    </>
  );
}

export default function Bundle() {
  const { openModal, closeModal } = useModal();
  const { showToast } = useToast();
  const bundles = useBundleStore((s) => s.bundles);
  const bundleSelectedSubjectCode = useBundleStore((s) => s.bundleSelectedSubjectCode);
  const changeBundleSubject = useBundleStore((s) => s.changeBundleSubject);

  const subject = data.subjects.find((s) => s.code === bundleSelectedSubjectCode) || data.subjects[0];
  const subjectBundles = bundles.filter((b) => b.subjectCode === subject.code);
  const bundledSheets = subjectBundles.reduce((sum, b) => sum + (b.sheets || 0), 0);
  const remainingSheets = Math.max(0, subject.verifiedSheets - bundledSheets);
  const assignedBundles = subjectBundles.filter((b) => b.status !== 'Unassigned').length;
  const unassignedBundles = subjectBundles.filter((b) => b.status === 'Unassigned').length;
  const lastEnd = subjectBundles.reduce((max, b) => {
    const end = Number(b.range.split(' - ')[1]);
    return isNaN(end) ? max : Math.max(max, end);
  }, 0);
  const summaryCards = [
    {
      label: 'Total Bundles',
      value: subjectBundles.length,
      sub: 'Created for this subject',
      icon: 'fa-layer-group',
    },
    {
      label: 'Total Seats',
      value: subject.verifiedSheets,
      sub: 'Verified answer sheets available',
      icon: 'fa-chair',
    },
    {
      label: 'Bundled Sheets',
      value: bundledSheets,
      sub: 'Already packed into bundles',
      icon: 'fa-box-archive',
    },
    {
      label: 'Remaining Sheets',
      value: remainingSheets,
      sub: 'Still available to bundle',
      icon: 'fa-hourglass-half',
    },
    {
      label: 'Assigned Bundles',
      value: assignedBundles,
      sub: 'Sent for evaluation',
      icon: 'fa-user-check',
    },
    {
      label: 'Unassigned Bundles',
      value: unassignedBundles,
      sub: 'Waiting for evaluator',
      icon: 'fa-user-clock',
    },
  ];

  const { query, setQuery, filtered: displayBundles } = useTableSearch(subjectBundles, (b) => `${b.id} ${b.subject} ${b.evaluator} ${b.status}`);

  const openCreateBundleModal = () => {
    if (remainingSheets === 0) return;
    openModal('Create Bundle', <CreateBundleForm subject={subject} remaining={remainingSheets} lastEnd={lastEnd} />, <></>);
  };

  const openAssignModal = (bundleId) => {
    const unassigned = bundles.filter((b) => b.status === 'Unassigned');
    if (unassigned.length === 0) {
      showToast('No unassigned bundles available');
      return;
    }
    openModal('Assign Evaluator', <AssignEvaluatorForm prefilledBundleId={bundleId} />, <></>);
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Create subject-wise answer sheet bundles for evaluation.
      </div>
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
      </div>
      <div className="filter-bar">
        <select className="form-control" value={subject.code} onChange={(e) => changeBundleSubject(e.target.value)}>
          {data.subjects.map((s) => (
            <option key={s.code} value={s.code}>
              {s.name} ({s.code})
            </option>
          ))}
        </select>
        <span className="chip">
          <i className="fas fa-check-circle" style={{ color: 'var(--success)' }} /> {subject.verifiedSheets} Verified Sheets
        </span>
        <span className="chip">
          <i className="fas fa-layer-group" /> {bundledSheets} Bundled
        </span>
        <span className="chip">
          <i className="fas fa-hourglass-half" /> {remainingSheets} Remaining
        </span>
        <button className="btn btn-primary btn-sm" onClick={openCreateBundleModal} disabled={remainingSheets === 0} title={remainingSheets === 0 ? 'All verified sheets for this subject are already bundled' : undefined}>
          <i className="fas fa-plus" /> Create Bundle
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-layer-group" /> Answer Sheet Bundles — {subject.name}
          </h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <SearchInput value={query} onChange={setQuery} />
            <span className="text-muted">
              {subjectBundles.length} bundle(s) · {bundledSheets} sheets
            </span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Bundle #</th>
                  <th>Subject</th>
                  <th>Answer Sheets</th>
                  <th>Seat Range</th>
                  <th>Evaluator</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {displayBundles.length === 0 && (
                  <tr>
                    <td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>
                      No bundles created yet for this subject.
                    </td>
                  </tr>
                )}
                {displayBundles.map((b) => (
                  <tr key={b.id}>
                    <td>{b.id}</td>
                    <td>{b.subject}</td>
                    <td>{b.range}</td>
                    <td className="text-muted" style={{ fontSize: 12 }}>
                      {bundleSeatRange(b)}
                    </td>
                    <td>{b.evaluator}</td>
                    <td>
                      <span className={`badge ${b.statusClass}`}>{b.status}</span>
                    </td>
                    <td>
                      {b.status === 'Unassigned' ? (
                        <button className="btn btn-sm btn-primary" onClick={() => openAssignModal(b.id)}>
                          Assign
                        </button>
                      ) : (
                        <button className="btn btn-sm" onClick={() => viewBundleModal(openModal, closeModal, b)}>
                          View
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
