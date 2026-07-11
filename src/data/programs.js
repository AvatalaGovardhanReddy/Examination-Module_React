// Catalog backing Exam Creation's form dropdowns — several programs (each
// with their own branch list), academic years, semesters and exam types.
// Also the shared source of program-code lookups used across nearly every
// page (Eligibility/Registration/Hall Ticket/Seating filters, seat numbers).
export const examCreationCatalog = {
  academicYears: ['2024-25', '2025-26', '2026-27'],
  programs: [
    { name: 'B.E. Computer Engineering', code: 'COMP', branches: ['Computer Engineering', 'Information Technology', 'Computer Science & Engineering', 'Artificial Intelligence & Data Science', 'Artificial Intelligence & Machine Learning'] },
    { name: 'B.E. Mechanical Engineering', code: 'MECH', branches: ['Mechanical Engineering', 'Automobile Engineering', 'Production Engineering', 'Mechatronics Engineering'] },
    { name: 'B.E. Electronics & Telecommunication', code: 'EXTC', branches: ['Electronics & Telecommunication', 'Electronics & Computer Science', 'Electronics & Instrumentation', 'VLSI Design & Technology'] },
    { name: 'B.E. Civil Engineering', code: 'CIVIL', branches: ['Civil Engineering', 'Structural Engineering', 'Environmental Engineering'] },
    { name: 'B.E. Electrical Engineering', code: 'ELEC', branches: ['Electrical Engineering', 'Electrical & Electronics Engineering', 'Instrumentation & Control Engineering'] },
  ],
  semesters: ['Semester I', 'Semester II', 'Semester III', 'Semester IV', 'Semester V', 'Semester VI', 'Semester VII', 'Semester VIII'],
  examTypes: ['Internal Exam', 'External Exam'],
};

// Looks up a program's catalog code (e.g. 'B.E. Computer' -> 'COMP') from the
// same catalog backing the Exam Creation Program dropdown, so every table
// that shows a student/exam's short program name can show its code too
// without keeping a second hardcoded list in sync.
export function getProgramCode(programShort) {
  const program = examCreationCatalog.programs.find((p) => 'B.E. ' + p.name.replace('B.E. ', '').split(' ')[0] === programShort);
  return program ? program.code : '';
}

// Full Program/Sem choice lists for filter dropdowns — drawn from the whole
// catalog (not just whichever program/sem happens to be in the currently
// selected exam's roster), so the filter always offers every program and
// semester the college runs, even on an exam whose roster is all one cohort.
export function getAllProgramShortNames() {
  return examCreationCatalog.programs.map((p) => 'B.E. ' + p.name.replace('B.E. ', '').split(' ')[0]);
}
export function getAllSemesterCodes() {
  return examCreationCatalog.semesters.map((s) => s.replace('Semester ', ''));
}
