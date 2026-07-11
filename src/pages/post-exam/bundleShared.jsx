import { useState } from 'react';
import { data } from '../../data/seed.js';
import { getProgramCode } from '../../data/programs.js';
import { getExamYear, SEM_TO_YEAR_OF_STUDY } from '../../lib/seatNumbers.js';
import { useBundleStore } from '../../store/useBundleStore.js';
import { useModal } from '../../lib/ModalProvider.jsx';
import { useToast } from '../../lib/ToastProvider.jsx';

export const BUNDLE_EXAM_LABEL = 'Sem IV Regular Apr 2026';
const BUNDLE_PROGRAM = 'B.E. Computer';

// Synthetic-but-stable display names cycled onto rows that don't have a
// matching data.students record (Marks Entry, and Scrutiny's roster
// fallback below) — this subject only has ~12 modeled real students with
// independently-verified real seats (shown on Hall Ticket/Attendance), so
// reusing one of those names here would pair a real person with a seat
// that isn't actually theirs. This pool exists nowhere else in the app, so
// whichever seat it's paired with can never contradict another page.
export const DISPLAY_NAME_POOL = [
  'Kabir Malhotra', 'Ira Sengupta', 'Dev Ranganathan', 'Myra Kulshreshtha', 'Aryan Bhalla',
  'Zara Ahluwalia', 'Reyansh Chatterjee', 'Anaya Bhargava', 'Vihaan Krishnan', 'Saanvi Rastogi',
  'Advik Talwar', 'Kiara Subramaniam', 'Arnav Vaidya', 'Diya Chakraborty', 'Ronit Dsouza',
  'Aarohi Ramanathan', 'Kian Adiga', 'Myra Bhaskaran', 'Veer Chandrasekaran', 'Anvi Ramaswamy',
  'Shaurya Balasubramanian', 'Navya Iyengar', 'Reyaan Krishnamurthy', 'Amaira Venkataraman', 'Ayaan Raghunathan',
];

// Bundle Creation/Evaluator Assignment/Marks Entry all key off this same
// bundle-position-based numbering, so a bundle's Seat Range, its per-row
// Seat No., and its Answer Sheet # suffix always line up with each other
// (e.g. Bundle B-004, sheets 76-100 -> seats COMP/25/076-100 -> AS-076..100)
// instead of three different schemes that disagree with one another.
function bundleSeatPrefix() {
  const code = getProgramCode(BUNDLE_PROGRAM) || 'GEN';
  const examYear = getExamYear(BUNDLE_EXAM_LABEL);
  const yearOfStudy = SEM_TO_YEAR_OF_STUDY.IV || 1;
  const admissionYearShort = String(examYear - (yearOfStudy - 1)).slice(-2);
  return `${code}/${admissionYearShort}`;
}

function bundleRangeBounds(bundle) {
  const [startStr, endStr] = (bundle.range || '').split(' - ');
  const start = Number(startStr);
  const end = Number(endStr);
  return isNaN(start) || isNaN(end) ? null : { start, end };
}

export function bundleSeatRange(bundle) {
  const bounds = bundleRangeBounds(bundle);
  if (!bounds) return '—';
  const prefix = bundleSeatPrefix();
  const seat = (n) => `${prefix}/${String(n).padStart(3, '0')}`;
  return `${seat(bounds.start)} - ${seat(bounds.end)}`;
}

// Every individual seat number a bundle covers, one per answer sheet — used
// by Marks Entry so each row's Seat No. and Answer Sheet # are derived from
// the same number, matching this bundle's own Seat Range above.
export function bundleSeatNumbers(bundle) {
  const bounds = bundleRangeBounds(bundle);
  if (!bounds) return [];
  const prefix = bundleSeatPrefix();
  const seats = [];
  for (let n = bounds.start; n <= bounds.end; n++) {
    seats.push(`${prefix}/${String(n).padStart(3, '0')}`);
  }
  return seats;
}

// Seat numbers for a bundle outside the one exam/program the real
// admission-year scheme above is wired up for. Scrutiny reviews bundles
// from several exams (Sem VI, Sem II Supplementary) that were never
// assigned real seat numbers anywhere in the app — clearly-synthetic but
// stable: `<subjectCode>/<sheet no.>`.
function syntheticSeatNumbers(bundle) {
  const bounds = bundleRangeBounds(bundle);
  if (!bounds) return [];
  const seats = [];
  for (let n = bounds.start; n <= bounds.end; n++) {
    seats.push(`${bundle.subjectCode || 'GEN'}/${String(n).padStart(3, '0')}`);
  }
  return seats;
}

// One roster row per seat: { seatNo, sheet, student, internal, external,
// total, remarks }. Used by Scrutiny to give every bundle — including
// seeded demo bundles that never went through a live Marks Entry submission
// in this session and so have no marksEntries record at all — something
// real to review, not just an identity list with no marks in it. `total` is
// simply internal+external (max 100) — matching MarksEntry.jsx's own
// placeholder formula for an un-entered row, so a bundle's numbers don't
// jump when it later does go through a real submission. Uses the real Sem
// IV Computer seat-numbering scheme only for bundles from that exam; every
// other exam's bundles get the synthetic scheme above, since no real
// per-student roster exists for them anywhere else in the app. `student` is
// always from DISPLAY_NAME_POOL — identifies a row for a complaint, not a
// claim that this seat really belongs to that named person.
export function bundleRosterRows(bundle, examLabel) {
  const seats = examLabel === BUNDLE_EXAM_LABEL ? bundleSeatNumbers(bundle) : syntheticSeatNumbers(bundle);
  const offset = (Number(bundle.id.replace(/\D/g, '')) || 0) * 3;
  return seats.map((seatNo, idx) => {
    const internal = 15 + (idx % 9) * 3;
    const external = 20 + (idx % 9) * 5;
    return {
      seatNo,
      sheet: `AS-${seatNo.split('/').pop()}`,
      student: DISPLAY_NAME_POOL[(idx + offset) % DISPLAY_NAME_POOL.length],
      internal,
      external,
      total: internal + external,
      remarks: '',
    };
  });
}

// Shared by Bundle Creation ("Assign" on a specific unassigned bundle) and
// Evaluator Assignment ("Assign Evaluator", optionally subject-scoped) —
// both open the exact same form, just with different prefilled/scoped
// starting values.
export function AssignEvaluatorForm({ prefilledBundleId, subjectCode }) {
  const { closeModal } = useModal();
  const { showToast } = useToast();
  const bundles = useBundleStore((s) => s.bundles);
  const assignEvaluator = useBundleStore((s) => s.assignEvaluator);
  let unassigned = bundles.filter((b) => b.status === 'Unassigned');
  if (subjectCode && subjectCode !== 'all') unassigned = unassigned.filter((b) => b.subjectCode === subjectCode);
  const initialBundleId = prefilledBundleId && unassigned.some((b) => b.id === prefilledBundleId) ? prefilledBundleId : unassigned[0]?.id;
  const [bundleId, setBundleId] = useState(initialBundleId);
  const [evaluator, setEvaluator] = useState(data.faculty[0].name);

  const handleSubmit = () => {
    assignEvaluator(bundleId, evaluator);
    closeModal();
    showToast(evaluator + ' assigned to ' + bundleId);
  };

  return (
    <>
      <div className="form-group">
        <label>Select Bundle</label>
        <select className="form-control" value={bundleId} onChange={(e) => setBundleId(e.target.value)}>
          {unassigned.map((b) => (
            <option key={b.id} value={b.id}>
              {b.id} — {b.subject} ({b.range})
            </option>
          ))}
        </select>
      </div>
      <div className="form-group">
        <label>Select Evaluator</label>
        <select className="form-control" value={evaluator} onChange={(e) => setEvaluator(e.target.value)}>
          {data.faculty.map((f) => (
            <option key={f.id}>{f.name}</option>
          ))}
        </select>
      </div>
      <div className="modal-footer-actions" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
        <button className="btn" onClick={closeModal}>
          Cancel
        </button>
        <button className="btn btn-primary" onClick={handleSubmit}>
          Assign
        </button>
      </div>
    </>
  );
}

// Bundle view/track modal — shared by Bundle Creation ("View") and Evaluator
// Assignment ("View"/"Track"), same real-data summary either way.
export function viewBundleModal(openModal, closeModal, b) {
  if (!b) return;
  const evaluatedSheets = Math.round((b.sheets * b.progress) / 100);
  const body = (
    <>
      <div className="text-center" style={{ padding: '8px 0 16px' }}>
        <i className="fas fa-layer-group" style={{ fontSize: 40, color: b.status === 'Completed' ? 'var(--success)' : 'var(--primary)' }} />
      </div>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <tbody>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0', width: 160 }}>Bundle</td>
            <td>{b.id}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Subject</td>
            <td>{b.subject}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Sheet Range</td>
            <td>
              {b.range} ({b.sheets} sheets)
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Seat Range</td>
            <td>{bundleSeatRange(b)}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Evaluator</td>
            <td>{b.evaluator}</td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Progress</td>
            <td>
              {b.progress}% evaluated{b.status === 'Assigned' ? ` (${evaluatedSheets} of ${b.sheets} sheets)` : ''}
            </td>
          </tr>
          <tr>
            <td style={{ fontWeight: 600, padding: '6px 0' }}>Status</td>
            <td>
              <span className={`badge ${b.statusClass}`}>{b.status}</span>
            </td>
          </tr>
          {b.submitted && (
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Submitted</td>
              <td>{b.submitted}</td>
            </tr>
          )}
          {b.scrutiny && (
            <tr>
              <td style={{ fontWeight: 600, padding: '6px 0' }}>Scrutiny</td>
              <td>
                <span className={`badge ${b.scrutinyClass}`}>{b.scrutiny}</span>
                {b.errors ? ` — ${b.errors} error(s) flagged` : ''}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
  openModal(
    `Bundle ${b.id}`,
    body,
    <button className="btn" onClick={closeModal}>
      Close
    </button>,
  );
}
