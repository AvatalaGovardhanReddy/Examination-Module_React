import { useAuthStore } from '../../store/useAuthStore.js';
import { useCollectionStore } from '../../store/useCollectionStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { IN_EXAM_TIMETABLES, getCollectionSlots, getCollectionRows } from '../../lib/collection.js';

export default function Collection() {
  const { showActionModal } = useModal();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const currentMode = useAuthStore((s) => s.currentMode);
  const selectedSlotIndex = useCollectionStore((s) => s.selectedSlotIndex);
  const statusFilter = useCollectionStore((s) => s.statusFilter);
  const changeExam = useCollectionStore((s) => s.changeExam);
  const changeSlot = useCollectionStore((s) => s.changeSlot);
  const setStatusFilter = useCollectionStore((s) => s.setStatusFilter);

  const isAffiliated = currentMode === 'affiliated';
  const modeAlert = isAffiliated
    ? 'Affiliated: Verify answer sheet collection against attendance, then generate a dispatch report for submission to the university.'
    : 'Verify answer sheet collection matches attendance, then move to bundle creation for evaluation.';

  const slots = getCollectionSlots(currentExamLabel);
  const idx = Math.min(selectedSlotIndex, Math.max(slots.length - 1, 0));
  const slot = slots[idx];
  const allRows = getCollectionRows(idx);
  const displayRows = statusFilter ? allRows.filter((r) => r.status === statusFilter) : allRows;
  const { query, setQuery, filtered: searchedRows } = useTableSearch(displayRows, (r) => `${r.room} ${r.status}`);

  const verifyCollection = () => {
    if (isAffiliated) {
      showActionModal('Collection Verified', 'Answer sheets verified against attendance. Proceed to generate the dispatch report for the university.', {
        icon: 'fa-truck',
        confirmLabel: 'Generate Dispatch Report',
        confirmIcon: 'fa-truck',
      });
    } else {
      showActionModal('Collection Verified', 'Answer sheets verified. Next step is Bundle Creation (Post-Exam) for evaluation.', {
        icon: 'fa-check-circle',
        iconColor: '#059669',
        confirmLabel: 'OK',
        confirmIcon: 'fa-check',
      });
    }
  };

  const generateDispatchReport = () => {
    showActionModal('Generate Dispatch Report', 'A dispatch report listing all collected answer sheets has been generated for submission.', {
      icon: 'fa-truck',
      confirmLabel: 'Download',
      confirmIcon: 'fa-download',
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {modeAlert}
      </div>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => changeExam(e.target.value)}>
          {Object.keys(IN_EXAM_TIMETABLES).map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
        <select className="form-control" value={idx} onChange={(e) => changeSlot(Number(e.target.value))}>
          {slots.map((s, i) => (
            <option key={i} value={i}>
              {s.date} - {s.subject} ({s.code})
            </option>
          ))}
        </select>
        <select className="form-control" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="Verified">Verified</option>
          <option value="Mismatch">Mismatch</option>
        </select>
        <button className="btn btn-primary btn-sm" onClick={verifyCollection}>
          <i className="fas fa-check" /> Verify Collection
        </button>
        <button className="btn btn-sm" style={{ marginLeft: 'auto' }} onClick={generateDispatchReport}>
          <i className="fas fa-truck" /> Generate Dispatch Report
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3>
            <i className="fas fa-boxes" /> Answer Sheet Collection Status — {slot.subject} ({slot.date})
          </h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <SearchInput value={query} onChange={setQuery} />
            <span className="text-muted">{displayRows.length} room(s)</span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Room</th>
                  <th>Subject</th>
                  <th>Present</th>
                  <th>Collected</th>
                  <th>Verified</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {searchedRows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-muted" style={{ padding: 20 }}>
                      No rooms match this Status filter.
                    </td>
                  </tr>
                )}
                {searchedRows.map((r) => (
                  <tr key={r.room}>
                    <td>{r.room}</td>
                    <td>{slot.subject}</td>
                    <td>{r.present}</td>
                    <td>{r.collected}</td>
                    <td>
                      <span className={`badge ${r.verified ? 'badge-success' : 'badge-danger'}`}>{r.verified ? 'Yes' : 'No'}</span>
                    </td>
                    <td>
                      <span className={`badge ${r.status === 'Verified' ? 'badge-success' : 'badge-warning'}`}>{r.status}</span>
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
