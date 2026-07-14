import { useState } from 'react';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useSubjectCatalogStore } from '../../store/useSubjectCatalogStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

const TIMETABLE_MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };
const TIMETABLE_SESSION_STYLE = { Morning: { cls: 'badge-warning', icon: 'fa-sun' }, Afternoon: { cls: 'badge-info', icon: 'fa-cloud-sun' } };

// Slot dates are stored as "DD Mon YYYY" strings (not ISO), so this parses
// them directly rather than relying on the browser's lenient Date parsing.
function weekdayOf(displayDate) {
  const [day, mon, year] = displayDate.split(' ');
  if (!(mon in TIMETABLE_MONTHS)) return '';
  return new Date(Number(year), TIMETABLE_MONTHS[mon], Number(day)).toLocaleDateString('en-US', { weekday: 'short' });
}
function parseTimetableDate(displayDate) {
  const [day, mon, year] = displayDate.split(' ');
  if (!(mon in TIMETABLE_MONTHS)) return null;
  return new Date(Number(year), TIMETABLE_MONTHS[mon], Number(day));
}
// "09-20 Nov" (same month) or "28 Mar - 02 Apr" (spanning months) — computed
// from the actual min/max slot dates rather than assuming array order.
function formatExamWindow(slots) {
  const dates = slots.map((s) => parseTimetableDate(s.date)).filter(Boolean);
  if (!dates.length) return '—';
  const min = new Date(Math.min(...dates));
  const max = new Date(Math.max(...dates));
  const d1 = String(min.getDate()).padStart(2, '0');
  const d2 = String(max.getDate()).padStart(2, '0');
  const mon1 = min.toLocaleDateString('en-US', { month: 'short' });
  const mon2 = max.toLocaleDateString('en-US', { month: 'short' });
  return mon1 === mon2 ? `${d1}-${d2} ${mon2}` : `${d1} ${mon1} - ${d2} ${mon2}`;
}

// Add Slot modal body — its own small component so it can hold controlled
// form state (Program/Subject cascade, Start/End Time auto-filling
// Duration) without threading a dozen setState calls through the page.
function AddSlotForm({ examLabel, onAdded }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const addSlot = useTimetableStore((s) => s.addSlot);
  const examSubjects = useSubjectCatalogStore((s) => s.getSubjects(examLabel));

  const todayISO = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayISO);
  const [session, setSession] = useState('Morning');
  const [code, setCode] = useState(examSubjects[0]?.code || '');
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('12:00');
  const [durationHrs, setDurationHrs] = useState('2');
  const [error, setError] = useState('');

  // Keeps the Duration stepper honest with whatever Start/End Time was just
  // picked, rounded to the nearest half hour — still just a starting point,
  // since the field itself stays independently editable afterward.
  const syncDuration = (start, end) => {
    if (!start || !end) return;
    const [sh, sm] = start.split(':').map(Number);
    const [eh, em] = end.split(':').map(Number);
    const diffMinutes = eh * 60 + em - (sh * 60 + sm);
    if (diffMinutes > 0) setDurationHrs(String(Math.round((diffMinutes / 60) * 2) / 2));
  };

  const handleSubmit = () => {
    const dateDisplay = date ? new Date(date + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'TBD';
    const subjectDef = examSubjects.find((s) => s.code === code);
    const subject = subjectDef?.name || code;
    const slotProgram = subjectDef?.program || null;
    const time = startTime && endTime ? `${startTime} - ${endTime}` : 'TBD';
    const duration = durationHrs ? `${Number(durationHrs)} ${Number(durationHrs) === 1 ? 'hr' : 'hrs'}` : 'TBD';
    const err = addSlot(examLabel, { date: dateDisplay, session, subject, code, time, duration, published: false, program: slotProgram });
    if (err) {
      setError(err);
      return;
    }
    closeModal();
    showToast('Slot added for ' + subject);
    onAdded?.();
  };

  return (
    <>
      {error && <div className="alert alert-danger">{error}</div>}
      <div className="form-row">
        <div className="form-group">
          <label>Date</label>
          <input type="date" className="form-control" value={date} min={todayISO} onChange={(e) => setDate(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Session</label>
          <select className="form-control" value={session} onChange={(e) => setSession(e.target.value)}>
            <option>Morning</option>
            <option>Afternoon</option>
          </select>
        </div>
      </div>
      <div className="form-group">
        <label>Subject</label>
        <select className="form-control" value={code} onChange={(e) => setCode(e.target.value)}>
          {examSubjects.map((s) => (
            <option key={s.code} value={s.code}>{s.name} ({s.code})</option>
          ))}
        </select>
      </div>
      <div className="form-row">
        <div className="form-group">
          <label>Start Time</label>
          <input
            type="time"
            className="form-control"
            value={startTime}
            onChange={(e) => {
              setStartTime(e.target.value);
              syncDuration(e.target.value, endTime);
            }}
          />
        </div>
        <div className="form-group">
          <label>End Time</label>
          <input
            type="time"
            className="form-control"
            value={endTime}
            onChange={(e) => {
              setEndTime(e.target.value);
              syncDuration(startTime, e.target.value);
            }}
          />
        </div>
      </div>
      <div className="form-group">
        <label>Duration</label>
        <div className="flex gap-2" style={{ alignItems: 'center' }}>
          <input type="number" className="form-control" min="1" max="6" step="0.5" style={{ maxWidth: 100 }} value={durationHrs} onChange={(e) => setDurationHrs(e.target.value)} />
          <span className="text-muted">hrs (auto-filled from Start/End Time — adjust if needed)</span>
        </div>
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSubmit}>Add Slot</button>
      </div>
    </>
  );
}

export default function Timetable() {
  const { openModal, closeModal, showActionModal } = useModal();
  const { showToast } = useToast();
  const [viewMode, setViewMode] = useState('table');
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const openExam = useAuthStore((s) => s.openExam);
  const slotsByExam = useTimetableStore((s) => s.slotsByExam);
  const removeSlot = useTimetableStore((s) => s.removeSlot);
  const publishAll = useTimetableStore((s) => s.publishAll);

  const slots = slotsByExam[currentExamLabel] || [];
  const publishedCount = slots.filter((s) => s.published !== false).length;
  const examWindow = formatExamWindow(slots);
  const uniqueSessions = [...new Set(slots.map((s) => s.session))];
  const sessionsSummary = slots.length ? `${uniqueSessions.join('/') || 'No'} session(s) for ${slots.length} theory paper${slots.length === 1 ? '' : 's'}` : 'No sessions scheduled yet';

  const { query, setQuery, filtered: displaySlots } = useTableSearch(slots.map((s, i) => ({ ...s, _index: i })), (s) => `${s.date} ${s.session} ${s.subject} ${s.code}`);

  const openAddSlotModal = () => {
    openModal('Add Timetable Slot', <AddSlotForm examLabel={currentExamLabel} />, <></>);
  };

  const handleRemoveSlot = (index) => {
    const slot = slots[index];
    if (!slot) return;
    showActionModal('Remove Slot', `Remove ${slot.subject} (${slot.code}) scheduled ${slot.date} (${slot.session}) from the timetable? This cannot be undone.`, {
      icon: 'fa-trash',
      iconColor: 'var(--danger)',
      confirmLabel: 'Remove',
      confirmClass: 'btn-danger',
      confirmIcon: 'fa-trash',
      onConfirm: () => {
        removeSlot(currentExamLabel, index);
        showToast(slot.subject + ' removed from the timetable');
      },
    });
  };

  const publishTimetable = () => {
    showActionModal('Publish Timetable', `${slots.length} subjects scheduled. No conflicts found. Publish the timetable so it becomes visible for hall ticket generation.`, {
      icon: 'fa-check-circle',
      iconColor: 'var(--success)',
      confirmLabel: 'Publish',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        publishAll(currentExamLabel);
        showToast('Timetable published');
      },
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info"><i className="fas fa-info-circle" /> Create the exam timetable directly in ERP.</div>
      <div className="stats-grid">
        <div className="stat-card">
          <i className="fas fa-calendar-check icon" />
          <div className="label">Published Slots</div>
          <div className="value">{publishedCount}/{slots.length}</div>
          <div className="sub">Published slots drive hall ticket and seating outputs</div>
        </div>
        <div className="stat-card">
          <i className="fas fa-clock icon" />
          <div className="label">Exam Window</div>
          <div className="value" style={{ fontSize: 22 }}>{examWindow}</div>
          <div className="sub">{sessionsSummary}</div>
        </div>
      </div>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
          {Object.keys(eligibilityExams).map((key) => (
            <option key={key} value={key}>{key}</option>
          ))}
        </select>
        <button className="btn btn-primary btn-sm" onClick={openAddSlotModal}>
          <i className="fas fa-plus" /> Add Slot
        </button>
        <button className="btn btn-success btn-sm" style={{ marginLeft: 'auto' }} onClick={publishTimetable}>
          <i className="fas fa-check" /> Publish Timetable
        </button>
      </div>
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-calendar-alt" /> Exam Timetable</h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <div className="timetable-view-toggle" aria-label="Timetable view mode">
              <button className={viewMode === 'table' ? 'active' : ''} onClick={() => setViewMode('table')} title="Table view">
                <i className="fas fa-list" /> Table View
              </button>
              <button className={viewMode === 'calendar' ? 'active' : ''} onClick={() => setViewMode('calendar')} title="Calendar card view">
                <i className="fas fa-calendar-alt" /> Calendar View
              </button>
            </div>
            <SearchInput value={query} onChange={setQuery} placeholder="Search subjects..." />
            <span className="text-muted">{slots.length} subject(s) scheduled</span>
          </div>
        </div>
        <div className="card-body">
          {viewMode === 'table' ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Date</th><th>Session</th><th>Subject</th><th>Time</th><th>Duration</th><th>Status</th><th></th></tr>
                </thead>
                <tbody>
                  {displaySlots.length === 0 && (
                    <tr><td colSpan={7} className="text-center text-muted" style={{ padding: 20 }}>No slots scheduled yet for this exam.</td></tr>
                  )}
                  {displaySlots.map((s) => {
                    const isPublished = s.published !== false;
                    const session = TIMETABLE_SESSION_STYLE[s.session] || { cls: 'badge-neutral', icon: 'fa-clock' };
                    return (
                      <tr key={s._index}>
                        <td style={{ borderLeft: `3px solid ${isPublished ? 'var(--success)' : 'var(--warning)'}`, whiteSpace: 'nowrap' }}>
                          <div style={{ fontWeight: 600 }}>{s.date}</div>
                          <div className="text-muted" style={{ fontSize: 11 }}>{weekdayOf(s.date)}</div>
                        </td>
                        <td><span className={`badge ${session.cls}`}><i className={`fas ${session.icon}`} /> {s.session}</span></td>
                        <td>
                          <div style={{ fontWeight: 600 }}>{s.subject}</div>
                          <div className="text-muted" style={{ fontSize: 11, fontFamily: 'monospace' }}>{s.code}</div>
                        </td>
                        <td><span className="badge badge-neutral"><i className="fas fa-clock" /> {s.time}</span></td>
                        <td><span className="text-muted"><i className="fas fa-stopwatch" /> {s.duration}</span></td>
                        <td><span className={`badge ${isPublished ? 'badge-success' : 'badge-warning'}`}><i className={`fas ${isPublished ? 'fa-check-circle' : 'fa-hourglass-half'}`} /> {isPublished ? 'Published' : 'Scheduled'}</span></td>
                        <td>
                          {!isPublished && (
                            <button className="btn btn-sm btn-danger" onClick={() => handleRemoveSlot(s._index)}>
                              <i className="fas fa-trash" /> Remove
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="timetable-card-grid">
              {displaySlots.length === 0 && (
                <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                  <i className="fas fa-calendar-times" />
                  <p>{query ? 'No slots match this search.' : 'No slots scheduled yet for this exam.'}</p>
                </div>
              )}
              {displaySlots.map((s) => {
                const isPublished = s.published !== false;
                const session = TIMETABLE_SESSION_STYLE[s.session] || { cls: 'badge-neutral', icon: 'fa-clock' };
                return (
                  <div key={s._index} className={`timetable-slot-card ${isPublished ? 'published' : 'scheduled'}`}>
                    <div className="timetable-slot-date">
                      <div>
                        <strong>{s.date}</strong>
                        <span>{weekdayOf(s.date)}</span>
                      </div>
                      <span className={`badge ${session.cls}`}><i className={`fas ${session.icon}`} /> {s.session}</span>
                    </div>
                    <div className="timetable-slot-subject">
                      <h4>{s.subject}</h4>
                      <span>{s.code}</span>
                    </div>
                    <div className="timetable-slot-meta">
                      <span><i className="fas fa-clock" /> {s.time}</span>
                      <span><i className="fas fa-stopwatch" /> {s.duration}</span>
                    </div>
                    <div className="timetable-slot-footer">
                      <span className={`badge ${isPublished ? 'badge-success' : 'badge-warning'}`}>
                        <i className={`fas ${isPublished ? 'fa-check-circle' : 'fa-hourglass-half'}`} /> {isPublished ? 'Published' : 'Scheduled'}
                      </span>
                      {!isPublished && (
                        <button className="btn btn-sm btn-danger" onClick={() => handleRemoveSlot(s._index)}>
                          <i className="fas fa-trash" /> Remove
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
