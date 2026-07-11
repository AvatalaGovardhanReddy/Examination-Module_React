// Shared stage -> display metadata for the student-driven revaluation
// lifecycle (see useStudentPortalStore.js), so the student's "My
// Applications" table and Exam Branch's "Student Revaluation Requests"
// table always describe the same stage the same way.
export const REVAL_STAGE_INFO = {
  scan_requested: { label: 'Scanned Copy Requested', badgeClass: 'badge-warning' },
  scan_ready: { label: 'Scanned Copy Ready', badgeClass: 'badge-info' },
  recheck_requested: { label: 'Recheck In Progress', badgeClass: 'badge-warning' },
  completed: { label: 'Completed', badgeClass: 'badge-success' },
};
