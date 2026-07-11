import { create } from 'zustand';

export const MEMO_EXAMS = {
  'Sem IV Regular Apr 2026': {
    label: 'Sem IV Regular Apr 2026', semesterLabel: 'IV (Regular) — Apr 2026',
    students: [
      { id: 'S001', name: 'Aarav Sharma', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S002', name: 'Priya Patel', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S003', name: 'Rahul Verma', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S004', name: 'Sneha Reddy', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S005', name: 'Vikram Singh', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S006', name: 'Ananya Gupta', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S021', name: 'Sanjay Mehta', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S008', name: 'Kavita Nair', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S009', name: 'Arjun Desai', program: 'B.E. Computer', sem: 'IV' },
      { id: 'S010', name: 'Divya Kulkarni', program: 'B.E. Computer', sem: 'IV' },
    ],
    subjects: [
      { code: 'CS401', name: 'Data Structures & Algorithms', credits: 4, grade: 'A' },
      { code: 'CS402', name: 'Database Management Systems', credits: 4, grade: 'B+' },
      { code: 'CS403', name: 'Operating Systems', credits: 3, grade: 'A' },
      { code: 'CS404', name: 'Computer Networks', credits: 3, grade: 'B+' },
      { code: 'CS405', name: 'Software Engineering', credits: 3, grade: 'A' },
      { code: 'CS406', name: 'Mathematics IV', credits: 3, grade: 'B' },
    ],
    memoPrefix: 'MM-2026-', startIdx: 0, baseSgpa: 7.5, baseCgpa: 7.2,
  },
  'Sem VI Regular Apr 2026': {
    label: 'Sem VI Regular Apr 2026', semesterLabel: 'VI (Regular) — Apr 2026',
    students: [
      { id: 'S011', name: 'Neha Sharma', program: 'B.E. Computer', sem: 'VI' },
      { id: 'S012', name: 'Aditya Verma', program: 'B.E. Computer', sem: 'VI' },
      { id: 'S013', name: 'Isha Patel', program: 'B.E. Computer', sem: 'VI' },
      { id: 'S014', name: 'Karan Singh', program: 'B.E. Computer', sem: 'VI' },
      { id: 'S015', name: 'Meera Iyer', program: 'B.E. Computer', sem: 'VI' },
      { id: 'S016', name: 'Rohit Deshmukh', program: 'B.E. Computer', sem: 'VI' },
    ],
    subjects: [
      { code: 'CS601', name: 'Machine Learning', credits: 4, grade: 'A' },
      { code: 'CS602', name: 'Cloud Computing', credits: 4, grade: 'A' },
      { code: 'CS603', name: 'Big Data Analytics', credits: 4, grade: 'B+' },
      { code: 'CS604', name: 'Internet of Things', credits: 3, grade: 'A' },
      { code: 'CS605', name: 'Deep Learning', credits: 3, grade: 'B+' },
      { code: 'CS606', name: 'Blockchain Technology', credits: 3, grade: 'A' },
    ],
    memoPrefix: 'MM-2026-2', startIdx: 0, baseSgpa: 8.2, baseCgpa: 8.0,
  },
  'Sem II Supplementary Jan 2026': {
    label: 'Sem II Supplementary Jan 2026', semesterLabel: 'II (Supplementary) — Jan 2026',
    students: [
      { id: 'S017', name: 'Akash Tiwari', program: 'B.E. Computer', sem: 'II' },
      { id: 'S018', name: 'Pooja Reddy', program: 'B.E. Computer', sem: 'II' },
      { id: 'S019', name: 'Siddharth Nair', program: 'B.E. Computer', sem: 'II' },
      { id: 'S020', name: 'Tanvi Kulkarni', program: 'B.E. Computer', sem: 'II' },
    ],
    subjects: [
      { code: 'MA201', name: 'Engineering Maths II', credits: 4, grade: 'B+' },
      { code: 'CS201', name: 'Programming in C', credits: 4, grade: 'B+' },
      { code: 'EC201', name: 'Digital Electronics', credits: 4, grade: 'B' },
      { code: 'EE201', name: 'Basic Electrical Engg.', credits: 3, grade: 'B' },
    ],
    memoPrefix: 'MM-2026-S', startIdx: 0, baseSgpa: 6.8, baseCgpa: 6.5,
  },
};

export function memoExamKey(examLabel, studentId) {
  return examLabel + '|' + studentId;
}

export const useMarksMemoStore = create((set) => ({
  selectedMemoExam: 'Sem IV Regular Apr 2026',
  memosGenerated: {},

  changeMemoExam(value) {
    set({ selectedMemoExam: value });
  },
  recordMemo(examLabel, studentId, memoNo, sgpa, cgpa) {
    set((state) => ({ memosGenerated: { ...state.memosGenerated, [memoExamKey(examLabel, studentId)]: { memoNo, sgpa, cgpa, generatedAt: new Date().toISOString() } } }));
  },
}));
