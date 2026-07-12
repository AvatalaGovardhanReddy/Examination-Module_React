import { eligibilityExams } from '../../data/eligibilityExams.js';
import { getAllProgramShortNames, getAllSemesterCodes, getProgramCode } from '../../data/programs.js';
import { studentPastHallTickets } from '../../data/studentHistory.js';
import { getRegistrationRoster } from '../../lib/registration.js';
import { computeSeatNumbers } from '../../lib/seatNumbers.js';
import { downloadHallTicket, downloadPastHallTicket } from '../../lib/hallTicket.js';
import { CURRENT_STUDENT_ID, MODE_INFO, useAuthStore } from '../../store/useAuthStore.js';
import { useEligibilityStore } from '../../store/useEligibilityStore.js';
import { useRegistrationStore } from '../../store/useRegistrationStore.js';
import { useHallTicketStore } from '../../store/useHallTicketStore.js';
import { useTimetableStore } from '../../store/useTimetableStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useTableSearch } from '../../lib/useTableSearch.js';
import SearchInput from '../../components/shared/SearchInput.jsx';

export default function HallTicket() {
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const currentMode = useAuthStore((s) => s.currentMode);
  const openExam = useAuthStore((s) => s.openExam);
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const eligibilityOverrides = useEligibilityStore((s) => s.overrides);
  const feePayments = useRegistrationStore((s) => s.feePayments);
  const approvals = useRegistrationStore((s) => s.approvals);
  const subjectSelections = useRegistrationStore((s) => s.subjectSelections);
  const confirmations = useRegistrationStore((s) => s.confirmations);
  const programFilter = useHallTicketStore((s) => s.programFilter);
  const semFilter = useHallTicketStore((s) => s.semFilter);
  const setProgramFilter = useHallTicketStore((s) => s.setProgramFilter);
  const setSemFilter = useHallTicketStore((s) => s.setSemFilter);
  const generatedByExam = useHallTicketStore((s) => s.generatedByExam);
  const generateAll = useHallTicketStore((s) => s.generateAll);
  const getSlots = useTimetableStore((s) => s.getSlots);

  const regDeps = { eligibilityOverrides, feePayments, approvals, subjectSelections, confirmations };
  const roster = getRegistrationRoster(currentExamLabel, regDeps);
  const isStudent = loggedInUser && loggedInUser.role === 'student';

  // A logged-in student must only ever see their own hall ticket, never the
  // whole class roster — this page is shared with the Exam Branch view. The
  // student's table also isn't limited to whichever exam happens to be
  // selected in the dropdown: it lists every exam they've ever registered
  // for (their hall ticket history), so switching the selector to an exam
  // they're not part of doesn't hide tickets they already have elsewhere.
  // Only exams where Registration is both Approved AND Confirmed show up
  // here — a hall ticket can't exist for an application that's still
  // Pending/Rejected/unpaid or paid-but-not-yet-confirmed (see
  // Registration.jsx / the student's Exam Registration page).
  const myTickets = isStudent
    ? Object.keys(eligibilityExams)
        .map((examLabel) => ({ examLabel, s: getRegistrationRoster(examLabel, regDeps).find((x) => x.id === CURRENT_STUDENT_ID) }))
        .filter((x) => x.s && x.s.approval === 'Approved' && x.s.confirmed)
    : [];
  const pastTickets = isStudent ? studentPastHallTickets : [];

  const programChoices = getAllProgramShortNames();
  const semChoices = getAllSemesterCodes();
  const displayRoster = roster.filter((s) => (!programFilter || s.program === programFilter) && (!semFilter || s.sem === semFilter));
  const generatedIds = new Set(generatedByExam[currentExamLabel] || []);

  // Computed against the full unfiltered roster, not displayRoster — seat
  // numbers group students by program+admission-year and assign serials
  // within each group, so computing them off whatever subset the Program/Sem
  // filter currently shows would reset every group's counter to 1 each time
  // (most rows collapsing to ".../001"), and a student's own seat number
  // would shift depending on which filter happened to be applied.
  const seatNumbers = computeSeatNumbers(roster, currentExamLabel);

  const isAffiliated = currentMode === 'affiliated';
  const modeAlert = isAffiliated
    ? 'Affiliated: Import university hall ticket numbers or PDFs and map them to students.'
    : currentMode === 'hybrid'
      ? 'Hybrid: Generate hall tickets in ERP for internal subjects; import university hall ticket data for external subjects.'
      : 'Autonomous: Generate hall ticket numbers and PDFs directly in ERP. Supports QR/barcode.';

  const searchRows = isStudent
    ? [...myTickets.map(({ examLabel, s }) => ({ kind: 'live', examLabel, s })), ...pastTickets.map((t) => ({ kind: 'past', t }))]
    : displayRoster.map((s) => ({ kind: 'roster', s }));
  const { query, setQuery, filtered: displayRows } = useTableSearch(searchRows, (r) => (r.kind === 'past' ? `${r.t.hallTicketNo} ${r.t.examLabel}` : `${r.s.id} ${r.s.name} ${r.s.program} ${r.s.sem}`));

  const visibleCount = isStudent ? myTickets.length + pastTickets.length : displayRoster.length;

  const handleDownloadHallTicket = (studentId, examLabel) => {
    const label = examLabel || currentExamLabel;
    const s = getRegistrationRoster(label, regDeps).find((st) => st.id === studentId);
    if (!s) return;
    const seatNumber = computeSeatNumbers(getRegistrationRoster(label, regDeps), label)[studentId];
    // Only the subjects this student actually registered for — not every
    // subject on the exam's timetable — so the hall ticket lists exactly
    // what they applied and paid for.
    const registeredSlots = getSlots(label).filter((slot) => s.subjectCodes.includes(slot.code));
    downloadHallTicket({ student: s, examLabel: label, seatNumber, mode: MODE_INFO[currentMode], timetableSlots: registeredSlots, showToast });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> {isStudent ? 'Download your hall ticket(s) below — every exam you have registered for, past and present. Carry it along with a valid photo ID to every exam session.' : modeAlert}
      </div>
      {!isStudent && (
        <div className="filter-bar">
          <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
            {Object.keys(eligibilityExams).map((key) => (
              <option key={key} value={key}>{key}</option>
            ))}
          </select>
          <select className="form-control" value={programFilter} onChange={(e) => setProgramFilter(e.target.value)}>
            <option value="">All Programs</option>
            {programChoices.map((p) => (
              <option key={p} value={p}>
                {p}{getProgramCode(p) ? ` (${getProgramCode(p)})` : ''}
              </option>
            ))}
          </select>
          <select className="form-control" value={semFilter} onChange={(e) => setSemFilter(e.target.value)}>
            <option value="">All Semesters</option>
            {semChoices.map((sem) => (
              <option key={sem} value={sem}>Sem {sem}</option>
            ))}
          </select>
          {!isAffiliated && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                const pending = roster.filter((s) => s.approval === 'Approved' && !s.confirmed && !generatedIds.has(s.id));
                showActionModal(
                  'Generate All Hall Tickets',
                  `Generate hall tickets for all ${roster.filter((s) => s.approval === 'Approved').length} fee-approved students of ${currentExamLabel}? This creates hall ticket numbers and PDFs for the whole batch in one go.`,
                  {
                    icon: 'fa-magic',
                    confirmLabel: 'Generate All',
                    confirmIcon: 'fa-check',
                    onConfirm: () => {
                      generateAll(currentExamLabel, pending.map((s) => s.id));
                      showToast(pending.length + ' hall ticket(s) generated');
                    },
                  },
                );
              }}
            >
              <i className="fas fa-magic" /> Generate All
            </button>
          )}
          {currentMode !== 'autonomous' && (
            <button
              className={`btn ${isAffiliated ? 'btn-primary' : ''} btn-sm`}
              onClick={() =>
                showActionModal('Import University Hall Tickets', 'Select the university-provided hall ticket file (PDFs or numbers) to import and map to students.', {
                  icon: 'fa-upload',
                  confirmLabel: 'Choose File',
                  confirmIcon: 'fa-upload',
                })
              }
            >
              <i className="fas fa-upload" /> Import University Hall Tickets
            </button>
          )}
          <button
            className="btn btn-sm"
            style={{ marginLeft: 'auto' }}
            onClick={() =>
              showActionModal('Publish to Portal', `Hall tickets for all ${roster.length} students of ${currentExamLabel} are now published and downloadable from the student portal.`, {
                icon: 'fa-check-circle',
                iconColor: 'var(--success)',
                showCancel: false,
                confirmLabel: 'OK',
              })
            }
          >
            <i className="fas fa-check" /> Publish to Portal
          </button>
        </div>
      )}
      <div className="card">
        <div className="card-header">
          <h3><i className="fas fa-ticket-alt" /> {isStudent ? 'My Hall Tickets' : 'Hall Tickets'}</h3>
          <div className="flex gap-2" style={{ alignItems: 'center' }}>
            <SearchInput value={query} onChange={setQuery} placeholder="Search students..." />
            <span className="text-muted">Total: {visibleCount}</span>
          </div>
        </div>
        <div className="card-body">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Student ID</th><th>Name</th><th>Hall Ticket No.</th><th>Seat No.</th><th>Program</th><th>Program Code</th><th>Sem</th>
                  {isStudent && <th>Exam</th>}
                  <th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {displayRows.length === 0 && (
                  <tr>
                    <td colSpan={isStudent ? 10 : 9} className="text-center text-muted" style={{ padding: 20 }}>
                      {isStudent ? 'No hall tickets yet — a hall ticket appears here once your Exam Registration application is approved.' : roster.length ? 'No students match this Program/Semester filter.' : 'No registered students for this exam yet.'}
                    </td>
                  </tr>
                )}
                {displayRows.map((r, i) => {
                  if (r.kind === 'past') {
                    const semMatch = r.t.examLabel.match(/^Sem (\S+)/);
                    return (
                      <tr key={`past-${i}`}>
                        <td>{CURRENT_STUDENT_ID}</td>
                        <td>Aarav Sharma</td>
                        <td>{r.t.hallTicketNo}</td>
                        <td className="text-muted">—</td>
                        <td>B.E. Computer</td>
                        <td>{getProgramCode('B.E. Computer') || '—'}</td>
                        <td>{semMatch ? semMatch[1] : '—'}</td>
                        <td>{r.t.examLabel}</td>
                        <td><span className="badge badge-neutral">Closed</span></td>
                        <td>
                          <button className="btn btn-sm" onClick={() => downloadPastHallTicket(r.t.examLabel, showToast)}>
                            <i className="fas fa-download" /> PDF
                          </button>
                        </td>
                      </tr>
                    );
                  }
                  const s = r.s;
                  const examLabelForRow = r.kind === 'live' ? r.examLabel : currentExamLabel;
                  const seatNo = r.kind === 'live' ? computeSeatNumbers(getRegistrationRoster(r.examLabel, regDeps), r.examLabel)[s.id] : seatNumbers[s.id];
                  // Staff can see every roster row regardless of approval,
                  // but a hall ticket can only actually be generated once
                  // Registration has both Approved and Confirmed it — or
                  // Exam Branch has bulk-generated it via "Generate All",
                  // which stands in for the student's own confirm step for
                  // a whole batch at once. Students never hit this branch
                  // at all (myTickets is pre-filtered already).
                  const approved = r.kind !== 'roster' || (s.approval === 'Approved' && (s.confirmed || generatedIds.has(s.id)));
                  return (
                    <tr key={`${examLabelForRow}-${s.id}`}>
                      <td>{s.id}</td>
                      <td>{s.name}</td>
                      <td>HT-{s.id}</td>
                      <td>{seatNo}</td>
                      <td>{s.program}</td>
                      <td>{getProgramCode(s.program) || '—'}</td>
                      <td>{s.sem}</td>
                      {isStudent && <td>{examLabelForRow}</td>}
                      <td>{approved ? <span className="badge badge-success">Generated</span> : <span className="badge badge-warning">Pending Approval</span>}</td>
                      <td>
                        {approved ? (
                          <button className="btn btn-sm" onClick={() => handleDownloadHallTicket(s.id, r.kind === 'live' ? r.examLabel : undefined)}>
                            <i className="fas fa-download" /> PDF
                          </button>
                        ) : (
                          <span className="text-muted" style={{ fontSize: 12 }}>
                            Registration not approved/confirmed
                          </span>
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
    </div>
  );
}
