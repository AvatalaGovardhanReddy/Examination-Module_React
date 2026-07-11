import { useLayoutEffect, useRef } from 'react';
import { data } from '../../data/seed.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useSeatingStore } from '../../store/useSeatingStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import SearchInput from '../../components/shared/SearchInput.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';

const STATUS_CLASS = { Full: 'badge-success', Partial: 'badge-warning', Unused: 'badge-neutral' };

function initials(name) {
  return name.trim().split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
}

function seatingAssignToast(roomName, result) {
  if (result.busyWith) return `${roomName} is already in use by ${result.busyWith} at this date/time — choose a different room.`;
  if (result.skipped) return `${roomName} only had space for ${result.placed} — ${result.skipped} student(s) could not be seated (room full)`;
  return `${result.placed} student(s) seated in ${roomName}`;
}

function SeatCard({ s, checkbox, removeBtn, selected, onDragStart, onToggleSelect, onRemove }) {
  return (
    <div className={`seat-card${selected ? ' selected' : ''}`} draggable onDragStart={() => onDragStart(s.id)}>
      <i className="fas fa-grip-vertical seat-drag-handle" />
      {checkbox && (
        <input
          type="checkbox"
          checked={selected}
          onClick={(e) => e.stopPropagation()}
          onChange={() => onToggleSelect(s.id)}
        />
      )}
      <div className="seat-avatar">{initials(s.name)}</div>
      <div className="seat-info">
        <div className="seat-name">{s.name}</div>
        <div className="seat-meta">{s.id} · {s.seatNo}</div>
      </div>
      {removeBtn && (
        <button className="seat-remove" title="Unassign" onClick={() => onRemove(s.id)}>
          <i className="fas fa-times" />
        </button>
      )}
    </div>
  );
}

export default function SeatingPlan() {
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const approvals = useRegistrationStore((s) => s.approvals);
  const regDeps = { eligibilityOverrides, feePayments, approvals };

  // Seating (like the old app) always operates on Sem IV's own timetable
  // regardless of which exam is globally selected elsewhere — a pre-existing
  // quirk preserved as-is.
  const slots = useTimetableStore((s) => s.slotsByExam['Sem IV Regular Apr 2026']) || [];

  const selectedSlotIndex = useSeatingStore((s) => s.selectedSlotIndex);
  const manualMode = useSeatingStore((s) => s.manualMode);
  const selectedIds = useSeatingStore((s) => s.selectedIds);
  // Subscribed to directly (even though not read here) so this component
  // re-renders once the layout effect below seeds a slot's assignment map —
  // computeSeatingAllocation/ensureSeatingAssignment are stable action
  // references, so without this Zustand wouldn't know assignments changed.
  useSeatingStore((s) => s.assignments);
  const changeSlot = useSeatingStore((s) => s.changeSlot);
  const toggleManualMode = useSeatingStore((s) => s.toggleManualMode);
  const toggleSelect = useSeatingStore((s) => s.toggleSelect);
  const toggleSelectAll = useSeatingStore((s) => s.toggleSelectAll);
  const clearSelection = useSeatingStore((s) => s.clearSelection);
  const computeSeatingAllocation = useSeatingStore((s) => s.computeSeatingAllocation);
  const ensureSeatingAssignment = useSeatingStore((s) => s.ensureSeatingAssignment);
  const assignStudentsToRoom = useSeatingStore((s) => s.assignStudentsToRoom);
  const unassignSeat = useSeatingStore((s) => s.unassignSeat);
  const runAutoAllocate = useSeatingStore((s) => s.runAutoAllocate);

  const idx = Math.min(selectedSlotIndex, slots.length - 1);
  const slot = slots[idx];
  const dragIdsRef = useRef([]);

  // Seeds this slot's room assignment (auto-allocating by capacity order) the
  // first time it's opened — done here, not during the render-time read, so
  // the store is never mutated while React is rendering. useLayoutEffect
  // (not useEffect) so this runs before paint — otherwise the first frame
  // would flash "everyone unassigned" before the seed applies.
  useLayoutEffect(() => {
    if (slot) ensureSeatingAssignment(slot, idx, currentExamLabel, slots, regDeps);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slot, idx, currentExamLabel]);

  if (!slot) {
    return (
      <div className="page-content">
        <div className="alert alert-warning">No timetable slots scheduled yet — add slots on the Timetable page first.</div>
      </div>
    );
  }

  const alloc = computeSeatingAllocation(slot, idx, currentExamLabel, slots, regDeps);

  const overflowAlert =
    alloc.unassigned.length > 0 ? (
      <div className="alert alert-warning">
        <i className="fas fa-exclamation-triangle" /> {alloc.unassigned.length} student(s) are currently unassigned. {manualMode ? 'Drag them onto a room below, or check them and use Move Selected.' : 'Switch to Manual Assignment to seat them, or use Auto Allocate.'}
      </div>
    ) : null;

  const handleDragStart = (id) => {
    dragIdsRef.current = selectedIds.has(id) ? [...selectedIds] : [id];
  };

  const handleDrop = (roomName) => {
    if (!dragIdsRef.current.length) return;
    const result = assignStudentsToRoom(slot, idx, currentExamLabel, slots, dragIdsRef.current, roomName, regDeps);
    dragIdsRef.current = [];
    clearSelection();
    showToast(seatingAssignToast(roomName, result));
  };

  const handleUnassignDrop = () => {
    if (!dragIdsRef.current.length) return;
    dragIdsRef.current.forEach((id) => unassignSeat(slot, idx, currentExamLabel, slots, id, regDeps));
    const count = dragIdsRef.current.length;
    dragIdsRef.current = [];
    clearSelection();
    showToast(`${count} student(s) moved back to Unassigned`);
  };

  const bulkAssignSelectedToRoom = (roomName) => {
    if (!roomName || selectedIds.size === 0) return;
    const result = assignStudentsToRoom(slot, idx, currentExamLabel, slots, [...selectedIds], roomName, regDeps);
    clearSelection();
    showToast(seatingAssignToast(roomName, result));
  };

  const removeSeatAssignment = (studentId) => {
    unassignSeat(slot, idx, currentExamLabel, slots, studentId, regDeps);
    showToast('Student moved back to Unassigned');
  };

  const viewSeatingRoomOccupants = (roomName) => {
    const row = alloc.rows.find((r) => r.room === roomName);
    const occupants = row ? row.occupants : [];
    openModal(
      `${roomName} — Occupants`,
      <div className="table-wrap">
        <table>
          <thead><tr><th>Seat No.</th><th>Student ID</th><th>Name</th><th>Program</th></tr></thead>
          <tbody>
            {occupants.length === 0 && <tr><td colSpan={4} className="text-center text-muted" style={{ padding: 16 }}>No students seated here yet.</td></tr>}
            {occupants.map((o) => (
              <tr key={o.id}><td>{o.seatNo}</td><td>{o.id}</td><td>{o.name}</td><td>{o.program}</td></tr>
            ))}
          </tbody>
        </table>
      </div>,
      <button className="btn" onClick={closeModal}>Close</button>,
    );
  };

  const openSeatingBulkUploadModal = () => {
    const processUpload = () => {
      let remainingIds = alloc.unassigned.map((s) => s.id);
      let seated = 0;
      data.rooms.forEach((r) => {
        if (!remainingIds.length) return;
        const row = alloc.rows.find((x) => x.room === r.name);
        if (row.busyWith) return;
        const free = r.capacity - row.allocated;
        if (free <= 0) return;
        const chunk = remainingIds.splice(0, free);
        seated += assignStudentsToRoom(slot, idx, currentExamLabel, slots, chunk, r.name, regDeps).placed;
      });
      closeModal();
      showToast(`Bulk upload processed — ${seated} student(s) seated from seating_upload.csv${remainingIds.length ? `, ${remainingIds.length} could not be seated (no capacity remaining)` : ''}`);
    };
    openModal(
      'Bulk Upload Seating',
      <>
        <div className="text-center" style={{ padding: '8px 0 16px' }}>
          <i className="fas fa-file-upload" style={{ fontSize: 40, color: 'var(--primary)' }} />
        </div>
        <p className="text-muted" style={{ marginBottom: 12 }}>
          Upload a CSV mapping Student ID to Room (e.g. <code>S001,Lab 101</code>) to seat every currently unassigned student for this session in one go. Rooms without enough remaining capacity will skip the extra rows.
        </p>
        <input type="file" className="form-control" accept=".csv" />
      </>,
      <>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={processUpload}>
          <i className="fas fa-file-upload" /> Upload &amp; Allocate
        </button>
      </>,
    );
  };

  const { query, setQuery, filtered: displayRoomRows } = useTableSearch(alloc.rows, (r) => `${r.room} ${r.status}`);

  const toolbar = (
    <div className="filter-bar">
      <select className="form-control" value={idx} onChange={(e) => changeSlot(Number(e.target.value))}>
        {slots.map((s, i) => (
          <option key={i} value={i}>{s.date} - {s.session} — {s.subject} ({s.code})</option>
        ))}
      </select>
      <select className="form-control" disabled value="">
        <option value="">{slot.subject} ({slot.code})</option>
      </select>
      <span className="chip"><i className="fas fa-user-graduate" /> {alloc.roster.length} Appearing</span>
      <button className={`btn btn-sm ${manualMode ? 'btn-primary' : ''}`} onClick={toggleManualMode}>
        <i className="fas fa-hand-pointer" /> {manualMode ? 'Exit Manual Mode' : 'Manual Assignment'}
      </button>
      <button className="btn btn-sm" onClick={openSeatingBulkUploadModal}>
        <i className="fas fa-file-upload" /> Bulk Upload
      </button>
      <button
        className="btn btn-primary btn-sm"
        onClick={() =>
          showActionModal(
            'Auto Allocate Seats',
            `Re-run automatic seat allocation for ${alloc.roster.length} appearing students (${slot.date} - ${slot.session}, ${slot.subject}) across available rooms by capacity. Any manual changes made for this session will be overwritten. Rooms already claimed by another exam running at the same date/time are skipped.`,
            {
              icon: 'fa-magic',
              confirmLabel: 'Allocate',
              confirmIcon: 'fa-magic',
              onConfirm: () => runAutoAllocate(slot, currentExamLabel, idx, slots, regDeps),
            },
          )
        }
      >
        <i className="fas fa-magic" /> Auto Allocate
      </button>
      <button
        className="btn btn-sm"
        style={{ marginLeft: 'auto' }}
        onClick={() =>
          showActionModal('Export Seating Chart', `The room-wise seating chart and student-wise seat numbers for ${slot.date} - ${slot.session} (${slot.subject}) have been exported.`, {
            icon: 'fa-file-pdf',
            confirmLabel: 'Download PDF',
            confirmIcon: 'fa-download',
          })
        }
      >
        <i className="fas fa-file-pdf" /> Export Seating Chart
      </button>
    </div>
  );

  if (!manualMode) {
    return (
      <div className="page-content">
        <div className="alert alert-info"><i className="fas fa-info-circle" /> Allocate rooms and seats for each exam date and session.</div>
        {toolbar}
        {overflowAlert}
        <div className="card">
          <div className="card-header">
            <h3><i className="fas fa-chair" /> Room Allocation — {slot.subject} ({slot.date} - {slot.session})</h3>
            <div className="flex gap-2" style={{ alignItems: 'center' }}>
              <SearchInput value={query} onChange={setQuery} placeholder="Search rooms..." />
              <span className="text-muted">{alloc.totalAllocated} / {alloc.totalCapacity} seats used</span>
            </div>
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Room</th><th>Capacity</th><th>Allocated</th><th>Available Seats</th><th>Seat Numbers</th><th>Status</th></tr></thead>
                <tbody>
                  {displayRoomRows.map((r) => (
                    <tr key={r.room}>
                      <td>{r.room}</td>
                      <td>{r.capacity}</td>
                      <td>{r.allocated}</td>
                      <td>{r.available}</td>
                      <td>
                        {r.occupants.length ? (
                          <button className="btn btn-sm" onClick={() => viewSeatingRoomOccupants(r.room)}>
                            <i className="fas fa-list" /> View {r.occupants.length}
                          </button>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td>
                        {r.busyWith ? (
                          <span className="badge badge-neutral" title="Claimed by another exam at this date/time">
                            <i className="fas fa-lock" /> In Use — {r.busyWith}
                          </span>
                        ) : (
                          <span className={`badge ${STATUS_CLASS[r.status]}`}>{r.status}</span>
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

  const allChecked = alloc.unassigned.length > 0 && alloc.unassigned.every((s) => selectedIds.has(s.id));
  const selectableRooms = data.rooms.filter((r) => !alloc.rows.find((x) => x.room === r.name).busyWith);

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Manual mode: drag a student onto a room, or check several and use Move Selected. Drag out of a room and onto Unassigned to undo.
      </div>
      {toolbar}
      {overflowAlert}
      <div className="seating-toolbar-row">
        <div className={`seating-selected-chip${selectedIds.size ? ' active' : ''}`}>
          <i className="fas fa-check-square" /> {selectedIds.size} selected
        </div>
        <select className="form-control" id="bulkAssignRoomSelect">
          <option value="">Move selected to room...</option>
          {selectableRooms.map((r) => (
            <option key={r.name} value={r.name}>{r.name}</option>
          ))}
        </select>
        <button className="btn btn-sm btn-primary" onClick={() => bulkAssignSelectedToRoom(document.getElementById('bulkAssignRoomSelect').value)}>
          <i className="fas fa-arrow-right" /> Move Selected
        </button>
      </div>
      <div className="seating-manual-grid">
        <div
          className="card seat-unassigned-panel"
          onDragOver={(e) => e.preventDefault()}
          onDragEnter={(e) => e.currentTarget.classList.add('drag-over')}
          onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
          onDrop={(e) => {
            e.currentTarget.classList.remove('drag-over');
            handleUnassignDrop();
          }}
        >
          <div className="card-header">
            <h3><i className="fas fa-user-graduate" /> Unassigned ({alloc.unassigned.length})</h3>
            <label className="seat-select-all">
              <input
                type="checkbox"
                checked={allChecked}
                onChange={(e) => toggleSelectAll(alloc.unassigned.map((s) => s.id), e.target.checked)}
              />{' '}
              Select all
            </label>
          </div>
          <div className="card-body">
            <div className="seat-unassigned-body">
              {alloc.unassigned.length === 0 ? (
                <div className="seat-room-empty"><i className="fas fa-check-circle" />Everyone is seated</div>
              ) : (
                alloc.unassigned.map((s) => (
                  <SeatCard key={s.id} s={s} checkbox selected={selectedIds.has(s.id)} onDragStart={handleDragStart} onToggleSelect={toggleSelect} />
                ))
              )}
            </div>
          </div>
        </div>
        <div className="seating-room-grid">
          {data.rooms.map((r) => {
            const row = alloc.rows.find((x) => x.room === r.name);
            const isBusyElsewhere = !!row.busyWith;
            const pct = Math.round((row.allocated / row.capacity) * 100);
            return (
              <div
                key={r.name}
                className={`seat-room${isBusyElsewhere ? ' seat-room-busy' : ''}`}
                data-status={row.status}
                onDragOver={isBusyElsewhere ? undefined : (e) => e.preventDefault()}
                onDragEnter={isBusyElsewhere ? undefined : (e) => e.currentTarget.classList.add('drag-over')}
                onDragLeave={isBusyElsewhere ? undefined : (e) => e.currentTarget.classList.remove('drag-over')}
                onDrop={
                  isBusyElsewhere
                    ? undefined
                    : (e) => {
                        e.currentTarget.classList.remove('drag-over');
                        handleDrop(r.name);
                      }
                }
              >
                <div className="seat-room-header">
                  <div className="seat-room-name"><i className="fas fa-door-open" /> {r.name}</div>
                  <span className="seat-room-count">{isBusyElsewhere ? 'In Use' : `${row.allocated}/${row.capacity}`}</span>
                </div>
                <div className="seat-room-bar"><div className="seat-room-bar-fill" style={{ width: `${isBusyElsewhere ? 100 : pct}%` }} /></div>
                <div className="seat-room-body">
                  {row.occupants.length > 0 ? (
                    row.occupants.map((o) => (
                      <SeatCard key={o.id} s={o} removeBtn selected={selectedIds.has(o.id)} onDragStart={handleDragStart} onRemove={removeSeatAssignment} />
                    ))
                  ) : isBusyElsewhere ? (
                    <div className="seat-room-empty"><i className="fas fa-lock" />In use by {row.busyWith}</div>
                  ) : (
                    <div className="seat-room-empty"><i className="fas fa-arrow-down" />Drop students here</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
