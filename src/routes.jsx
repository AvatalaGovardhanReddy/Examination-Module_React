import { Navigate, useLocation } from 'react-router-dom';
import { ALL_LINKS, isLinkVisible } from './nav.js';
import { useAuthStore } from './store/useAuthStore.js';
import ComingSoon from './pages/ComingSoon.jsx';
import Overview from './pages/dashboard/Overview.jsx';
import ExamCreation from './pages/pre-exam/ExamCreation.jsx';
import Eligibility from './pages/pre-exam/Eligibility.jsx';
import FeeStructure from './pages/pre-exam/FeeStructure.jsx';
import Registration from './pages/pre-exam/Registration.jsx';
import Timetable from './pages/pre-exam/Timetable.jsx';
import HallTicket from './pages/pre-exam/HallTicket.jsx';
import SeatingPlan from './pages/pre-exam/SeatingPlan.jsx';
import InvigilatorDuty from './pages/pre-exam/InvigilatorDuty.jsx';
import Attendance from './pages/in-exam/Attendance.jsx';
import AnswerSheet from './pages/in-exam/AnswerSheet.jsx';
import Malpractice from './pages/in-exam/Malpractice.jsx';
import DForm from './pages/in-exam/DForm.jsx';
import Collection from './pages/in-exam/Collection.jsx';
import Bundle from './pages/post-exam/Bundle.jsx';
import Evaluator from './pages/post-exam/Evaluator.jsx';
import MarksEntry from './pages/post-exam/MarksEntry.jsx';
import Scrutiny from './pages/post-exam/Scrutiny.jsx';
import Consolidation from './pages/post-exam/Consolidation.jsx';
import ResultProcessing from './pages/post-exam/ResultProcessing.jsx';
import ResultFreeze from './pages/post-exam/ResultFreeze.jsx';
import ResultDeclaration from './pages/post-exam/ResultDeclaration.jsx';
import MarksMemo from './pages/post-exam/MarksMemo.jsx';
import Revaluation from './pages/post-exam/Revaluation.jsx';
import Reports from './pages/post-exam/Reports.jsx';
import ExamRegistration from './pages/student/ExamRegistration.jsx';
import MySeating from './pages/student/MySeating.jsx';
import MyResult from './pages/student/MyResult.jsx';
import ApplyRevaluation from './pages/student/ApplyRevaluation.jsx';

// Maps a page id to its component. Filled in page-by-page as each module is
// ported (see the migration plan's phase order) — anything missing here
// falls back to ComingSoon so every route is always reachable, even before
// its real implementation exists.
const PAGE_COMPONENTS = {
  dashboard: Overview,
  'exam-creation': ExamCreation,
  eligibility: Eligibility,
  'fee-structure': FeeStructure,
  registration: Registration,
  timetable: Timetable,
  hallticket: HallTicket,
  seating: SeatingPlan,
  invigilator: InvigilatorDuty,
  attendance: Attendance,
  'answer-sheet': AnswerSheet,
  malpractice: Malpractice,
  dform: DForm,
  collection: Collection,
  bundle: Bundle,
  evaluator: Evaluator,
  'marks-entry': MarksEntry,
  scrutiny: Scrutiny,
  consolidation: Consolidation,
  'result-processing': ResultProcessing,
  'result-freeze': ResultFreeze,
  'result-declaration': ResultDeclaration,
  'marks-memo': MarksMemo,
  revaluation: Revaluation,
  reports: Reports,
  'student-exam-registration': ExamRegistration,
  'student-seating': MySeating,
  'student-result': MyResult,
  'student-revaluation': ApplyRevaluation,
};

export function pageComponentFor(id, label) {
  const Component = PAGE_COMPONENTS[id];
  return Component ? <Component /> : <ComingSoon title={label} />;
}

// Wraps a route element so navigating to a page your role can't see redirects
// to the dashboard instead of rendering it — same effect as the old app's
// hidden nav links, but also enforced on direct URL entry (which the old
// app's pure CSS-display-none approach never actually blocked).
export function RequireRole({ link, children }) {
  const loggedInUser = useAuthStore((s) => s.loggedInUser);
  const location = useLocation();
  if (!loggedInUser) return null; // App shell isn't mounted while logged out anyway
  if (!isLinkVisible(link, loggedInUser.role)) return <Navigate to="/" replace state={{ from: location }} />;
  return children;
}

export { ALL_LINKS };
