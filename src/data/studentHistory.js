// The student's already-completed exam sittings (Sem I-III), reused by Hall
// Ticket (past tickets), My Result and Apply Revaluation (past grade cards)
// for the one hardcoded logged-in student (CURRENT_STUDENT_ID = S001, Aarav
// Sharma). Sem IV onward isn't here: this student is currently mid-way
// through Sem IV Regular Apr 2026 (the live exam tracked in
// data.examResults) — it hasn't been declared yet. Never mutated — static.
export const studentSemData = {
  'Sem I Regular Apr 2024': {
    label: 'Sem I (1st Year)',
    subjects: [
      { code: 'MA101', name: 'Engineering Maths I', max: 100, obtained: 72, grade: 'B+', credits: 4 },
      { code: 'PH101', name: 'Engineering Physics', max: 100, obtained: 68, grade: 'B', credits: 4 },
      { code: 'CY101', name: 'Engineering Chemistry', max: 100, obtained: 75, grade: 'B+', credits: 4 },
      { code: 'CS101', name: 'Programming for Problem Solving', max: 100, obtained: 81, grade: 'A', credits: 3 },
      { code: 'EN101', name: 'English Communication', max: 100, obtained: 85, grade: 'A', credits: 3 },
      { code: 'EG101', name: 'Engineering Graphics', max: 100, obtained: 70, grade: 'B+', credits: 3 },
    ],
    sgpa: 7.6,
    cgpa: 7.6,
  },
  'Sem II Regular Jul 2024': {
    label: 'Sem II (1st Year)',
    subjects: [
      { code: 'MA201', name: 'Engineering Maths II', max: 100, obtained: 74, grade: 'B+', credits: 4 },
      { code: 'CS201', name: 'Programming in C', max: 100, obtained: 78, grade: 'B+', credits: 4 },
      { code: 'EC201', name: 'Digital Electronics', max: 100, obtained: 71, grade: 'B+', credits: 4 },
      { code: 'EE201', name: 'Basic Electrical Engg.', max: 100, obtained: 65, grade: 'B', credits: 3 },
      { code: 'EN201', name: 'Communication Skills', max: 100, obtained: 88, grade: 'A', credits: 3 },
      { code: 'EV201', name: 'Environmental Studies', max: 100, obtained: 82, grade: 'A', credits: 3 },
    ],
    sgpa: 7.7,
    cgpa: 7.65,
  },
  'Sem III Regular Dec 2024': {
    label: 'Sem III (2nd Year)',
    subjects: [
      { code: 'MA301', name: 'Engineering Maths III', max: 100, obtained: 70, grade: 'B+', credits: 4 },
      { code: 'CS301', name: 'Data Structures', max: 100, obtained: 80, grade: 'A', credits: 4 },
      { code: 'CS302', name: 'Object Oriented Programming', max: 100, obtained: 84, grade: 'A', credits: 4 },
      { code: 'CS303', name: 'Computer Organization', max: 100, obtained: 72, grade: 'B+', credits: 3 },
      { code: 'CS304', name: 'Microprocessors', max: 100, obtained: 66, grade: 'B', credits: 3 },
      { code: 'CS305', name: 'Discrete Maths', max: 100, obtained: 76, grade: 'B+', credits: 3 },
    ],
    sgpa: 7.8,
    cgpa: 7.7,
  },
};

// The live, currently-in-progress exam this student actually has a hall
// ticket for — kept separate from studentSemData (completed past semesters)
// since its result doesn't exist until the Exam Branch actually declares it.
export const LIVE_STUDENT_SEM_LABEL = 'Sem IV Regular Apr 2026';

// Reuses the Sem I-III entries above — gives Hall Ticket a real multi-exam
// history for this student instead of just the one live Sem IV Regular Apr
// 2026 registration. Sem IV-VI are left out here since Sem IV is the
// current live exam (already listed via getRegistrationRoster) and Sem V/VI
// use exam-year labels that collide with other cohorts' current exams.
export const studentPastHallTickets = [
  { examLabel: 'Sem I Regular Apr 2024', hallTicketNo: 'HT-2024-S001-1' },
  { examLabel: 'Sem II Regular Jul 2024', hallTicketNo: 'HT-2024-S001-2' },
  { examLabel: 'Sem III Regular Dec 2024', hallTicketNo: 'HT-2024-S001-3' },
];
