import { data } from './seed.js';

// Each exam gets its own timetable and subject list. Sem IV's initial slots
// are a copy of data.timetableSlots (the same 30-entry seed Seating and
// Invigilator also read) — these are the INITIAL values for
// useTimetableStore; nothing here mutates directly.
export const initialExamTimetables = {
  'Sem IV Regular Apr 2026': [...data.timetableSlots],
  'Sem VI Regular Apr 2026': [
    { date: '08 Apr 2026', session: 'Morning', subject: 'Machine Learning', code: 'CS601', time: '10:00 - 13:00', duration: '3 hrs', program: 'B.E. Computer' },
    { date: '10 Apr 2026', session: 'Morning', subject: 'Cloud Computing', code: 'CS602', time: '10:00 - 13:00', duration: '3 hrs', program: 'B.E. Computer' },
    { date: '12 Apr 2026', session: 'Morning', subject: 'Big Data Analytics', code: 'CS603', time: '10:00 - 12:00', duration: '2 hrs', program: 'B.E. Computer' },
    { date: '14 Apr 2026', session: 'Morning', subject: 'Internet of Things', code: 'CS604', time: '10:00 - 12:00', duration: '2 hrs', program: 'B.E. Computer' },
    { date: '16 Apr 2026', session: 'Morning', subject: 'Deep Learning', code: 'CS605', time: '10:00 - 12:00', duration: '2 hrs', program: 'B.E. Computer' },
    { date: '18 Apr 2026', session: 'Morning', subject: 'Blockchain Technology', code: 'CS606', time: '10:00 - 13:00', duration: '3 hrs', program: 'B.E. Computer' },
  ],
  'Sem II Supplementary Jan 2026': [
    { date: '12 Jan 2026', session: 'Morning', subject: 'Mathematics I', code: 'SUP101', time: '10:00 - 13:00', duration: '3 hrs', program: 'B.E. Computer' },
    { date: '14 Jan 2026', session: 'Morning', subject: 'Physics', code: 'SUP102', time: '10:00 - 12:00', duration: '2 hrs', program: 'B.E. Computer' },
    { date: '16 Jan 2026', session: 'Morning', subject: 'Chemistry', code: 'SUP103', time: '10:00 - 12:00', duration: '2 hrs', program: 'B.E. Computer' },
    { date: '18 Jan 2026', session: 'Afternoon', subject: 'English', code: 'SUP104', time: '14:00 - 16:00', duration: '2 hrs', program: 'B.E. Computer' },
  ],
};

// Subjects offered when adding a slot, matched to the exam being scheduled —
// falls back to the Sem IV master subject catalog (data.subjects) for any
// exam without its own list. Sem IV's list spans all 5 programs (not just
// Computer) since a real exam day runs many programs' papers side by side —
// each entry is tagged with `program` so Add Slot can offer a Program
// selector and only block a genuine same-students overlap, not just any two
// exams sharing a date/time. Never mutated — static.
export const examSubjectCatalog = {
  'Sem IV Regular Apr 2026': [
    { code: 'CS401', name: 'Data Structures & Algorithms', program: 'B.E. Computer' },
    { code: 'CS402', name: 'Database Management Systems', program: 'B.E. Computer' },
    { code: 'CS403', name: 'Operating Systems', program: 'B.E. Computer' },
    { code: 'CS404', name: 'Computer Networks', program: 'B.E. Computer' },
    { code: 'CS405', name: 'Software Engineering', program: 'B.E. Computer' },
    { code: 'CS406', name: 'Mathematics IV', program: 'B.E. Computer' },
    { code: 'ME401', name: 'Thermodynamics', program: 'B.E. Mechanical' },
    { code: 'ME402', name: 'Fluid Mechanics', program: 'B.E. Mechanical' },
    { code: 'ME403', name: 'Machine Design', program: 'B.E. Mechanical' },
    { code: 'ME404', name: 'Manufacturing Processes', program: 'B.E. Mechanical' },
    { code: 'ME405', name: 'Strength of Materials', program: 'B.E. Mechanical' },
    { code: 'ME406', name: 'Engineering Mathematics IV', program: 'B.E. Mechanical' },
    { code: 'CE401', name: 'Structural Analysis', program: 'B.E. Civil' },
    { code: 'CE402', name: 'Hydraulics', program: 'B.E. Civil' },
    { code: 'CE403', name: 'Geotechnical Engineering', program: 'B.E. Civil' },
    { code: 'CE404', name: 'Surveying', program: 'B.E. Civil' },
    { code: 'CE405', name: 'Concrete Technology', program: 'B.E. Civil' },
    { code: 'CE406', name: 'Engineering Mathematics IV', program: 'B.E. Civil' },
    { code: 'EE401', name: 'Electrical Machines', program: 'B.E. Electrical' },
    { code: 'EE402', name: 'Power Systems', program: 'B.E. Electrical' },
    { code: 'EE403', name: 'Control Systems', program: 'B.E. Electrical' },
    { code: 'EE404', name: 'Electrical Measurements', program: 'B.E. Electrical' },
    { code: 'EE405', name: 'Power Electronics', program: 'B.E. Electrical' },
    { code: 'EE406', name: 'Engineering Mathematics IV', program: 'B.E. Electrical' },
    { code: 'EC401', name: 'Analog Electronics', program: 'B.E. Electronics' },
    { code: 'EC402', name: 'Digital Signal Processing', program: 'B.E. Electronics' },
    { code: 'EC403', name: 'Communication Systems', program: 'B.E. Electronics' },
    { code: 'EC404', name: 'Microprocessors', program: 'B.E. Electronics' },
    { code: 'EC405', name: 'VLSI Design', program: 'B.E. Electronics' },
    { code: 'EC406', name: 'Engineering Mathematics IV', program: 'B.E. Electronics' },
  ],
  'Sem VI Regular Apr 2026': [
    { code: 'CS601', name: 'Machine Learning', program: 'B.E. Computer' },
    { code: 'CS602', name: 'Cloud Computing', program: 'B.E. Computer' },
    { code: 'CS603', name: 'Big Data Analytics', program: 'B.E. Computer' },
    { code: 'CS604', name: 'Internet of Things', program: 'B.E. Computer' },
    { code: 'CS605', name: 'Deep Learning', program: 'B.E. Computer' },
    { code: 'CS606', name: 'Blockchain Technology', program: 'B.E. Computer' },
  ],
  'Sem II Supplementary Jan 2026': [
    { code: 'SUP101', name: 'Mathematics I', program: 'B.E. Computer' },
    { code: 'SUP102', name: 'Physics', program: 'B.E. Computer' },
    { code: 'SUP103', name: 'Chemistry', program: 'B.E. Computer' },
    { code: 'SUP104', name: 'English', program: 'B.E. Computer' },
  ],
};

export function getExamSubjects(examLabel) {
  return examSubjectCatalog[examLabel] || data.subjects;
}
