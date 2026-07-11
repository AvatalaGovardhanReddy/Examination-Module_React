import { data } from './seed.js';

// Per-exam student rosters, so switching the exam selector shows a genuinely
// different cohort instead of the same Sem IV list under a different label.
// The Sem VI / Sem II Supplementary cohorts reuse the same student
// identities already used on the Marks Memo page for those exams, so names
// stay consistent across the demo. Never mutated — safe as a static export.
export const eligibilityExams = {
  'Sem IV Regular Apr 2026': {
    // data.students (the 12 Post-Exam-tracked B.E. Computer students) plus
    // other-program students, so this exam's Program filter has real variety
    // too — each program below has both an eligible and a not-eligible
    // example. Post-Exam (Marks Entry, D-Form, Result Processing, Analytics,
    // Marks Memo) reads from the separate, independently fixed
    // data.examResults['Sem IV Regular Apr 2026'] rather than this roster, so
    // these extra students showing up as newly registered (with no marks yet
    // entered — same as any real student mid-cycle) doesn't touch it.
    students: [
      ...data.students,
      { id: 'S031', name: 'Devika Rane', program: 'B.E. Mechanical', sem: 'IV', status: 'Detained', attendance: 55, feeStatus: 'Paid' },
      { id: 'S032', name: 'Yusuf Khan', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 68, feeStatus: 'Paid' },
      { id: 'S033', name: 'Priyansh Joshi', program: 'B.E. Civil', sem: 'IV', status: 'Inactive', attendance: 80, feeStatus: 'Paid' },
      { id: 'S034', name: 'Alia Fernandes', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 60, feeStatus: 'Pending' },
      { id: 'S043', name: 'Naveen Kumar', program: 'B.E. Mechanical', sem: 'IV', status: 'Active', attendance: 85, feeStatus: 'Paid' },
      { id: 'S044', name: 'Ishita Chawla', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S045', name: 'Vivek Nambiar', program: 'B.E. Civil', sem: 'IV', status: 'Active', attendance: 78, feeStatus: 'Paid' },
      { id: 'S046', name: 'Pallavi Saxena', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 82, feeStatus: 'Paid' },
      // Four more eligible students per non-Computer program, so every
      // program has at least 5 registered students to show on Registration/
      // Hall Ticket once filtered — not just the one eligible example above.
      { id: 'S047', name: 'Kunal Bhosale', program: 'B.E. Mechanical', sem: 'IV', status: 'Active', attendance: 85, feeStatus: 'Paid' },
      { id: 'S048', name: 'Trisha Kulkarni', program: 'B.E. Mechanical', sem: 'IV', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S049', name: 'Rohan Ghosh', program: 'B.E. Mechanical', sem: 'IV', status: 'Active', attendance: 78, feeStatus: 'Paid' },
      { id: 'S050', name: 'Meera Desai', program: 'B.E. Mechanical', sem: 'IV', status: 'Active', attendance: 88, feeStatus: 'Paid' },
      { id: 'S051', name: 'Aarti Iyer', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 82, feeStatus: 'Paid' },
      { id: 'S052', name: 'Siddharth Rao', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S053', name: 'Neha Joshi', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 76, feeStatus: 'Paid' },
      { id: 'S054', name: 'Vivaan Shah', program: 'B.E. Electronics', sem: 'IV', status: 'Active', attendance: 89, feeStatus: 'Paid' },
      { id: 'S055', name: 'Ananya Bhatt', program: 'B.E. Civil', sem: 'IV', status: 'Active', attendance: 84, feeStatus: 'Paid' },
      { id: 'S056', name: 'Rajesh Kumar', program: 'B.E. Civil', sem: 'IV', status: 'Active', attendance: 93, feeStatus: 'Paid' },
      { id: 'S057', name: 'Sneha Patil', program: 'B.E. Civil', sem: 'IV', status: 'Active', attendance: 80, feeStatus: 'Paid' },
      { id: 'S058', name: 'Arjun Menon', program: 'B.E. Civil', sem: 'IV', status: 'Active', attendance: 87, feeStatus: 'Paid' },
      { id: 'S059', name: 'Priya Nair', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S060', name: 'Karthik Reddy', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 79, feeStatus: 'Paid' },
      { id: 'S061', name: 'Divya Sharma', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 86, feeStatus: 'Paid' },
      { id: 'S062', name: 'Manish Gupta', program: 'B.E. Electrical', sem: 'IV', status: 'Active', attendance: 92, feeStatus: 'Paid' },
      // A couple of students per other semester (I, II, III, V-VIII), spread
      // across programs, so the Sem filter also has real matches beyond IV —
      // same reasoning as the Program filter additions above.
      { id: 'S063', name: 'Yash Kulkarni', program: 'B.E. Computer', sem: 'I', status: 'Active', attendance: 88, feeStatus: 'Paid' },
      { id: 'S064', name: 'Rutuja More', program: 'B.E. Mechanical', sem: 'I', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S065', name: 'Aditi Verma', program: 'B.E. Electronics', sem: 'II', status: 'Active', attendance: 84, feeStatus: 'Paid' },
      { id: 'S066', name: 'Harshad Pawar', program: 'B.E. Civil', sem: 'II', status: 'Active', attendance: 79, feeStatus: 'Paid' },
      { id: 'S067', name: 'Sanika Joshi', program: 'B.E. Electrical', sem: 'III', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S068', name: 'Tanmay Deshpande', program: 'B.E. Computer', sem: 'III', status: 'Active', attendance: 85, feeStatus: 'Paid' },
      { id: 'S069', name: 'Radhika Shetty', program: 'B.E. Mechanical', sem: 'V', status: 'Active', attendance: 92, feeStatus: 'Paid' },
      { id: 'S070', name: 'Omkar Naik', program: 'B.E. Electronics', sem: 'V', status: 'Active', attendance: 77, feeStatus: 'Paid' },
      { id: 'S071', name: 'Pooja Kadam', program: 'B.E. Civil', sem: 'VI', status: 'Active', attendance: 89, feeStatus: 'Paid' },
      { id: 'S072', name: 'Abhishek Rane', program: 'B.E. Electrical', sem: 'VI', status: 'Active', attendance: 83, feeStatus: 'Paid' },
      { id: 'S073', name: 'Nikita Salvi', program: 'B.E. Computer', sem: 'VII', status: 'Active', attendance: 95, feeStatus: 'Paid' },
      { id: 'S074', name: 'Girish Thakur', program: 'B.E. Mechanical', sem: 'VII', status: 'Active', attendance: 81, feeStatus: 'Paid' },
      { id: 'S075', name: 'Shruti Kamble', program: 'B.E. Electronics', sem: 'VIII', status: 'Active', attendance: 87, feeStatus: 'Paid' },
      { id: 'S076', name: 'Devendra Pillai', program: 'B.E. Civil', sem: 'VIII', status: 'Active', attendance: 93, feeStatus: 'Paid' },
      // Fills every remaining gap in the Program x Semester grid (5 programs
      // x 8 semesters) so no combination on the filter returns zero results.
      { id: 'S077', name: 'Kiran Bedi', program: 'B.E. Computer', sem: 'II', status: 'Active', attendance: 86, feeStatus: 'Paid' },
      { id: 'S078', name: 'Rachit Malhotra', program: 'B.E. Computer', sem: 'V', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S079', name: 'Sonal Agarwal', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 82, feeStatus: 'Paid' },
      { id: 'S080', name: 'Vikas Chandra', program: 'B.E. Computer', sem: 'VIII', status: 'Active', attendance: 94, feeStatus: 'Paid' },
      { id: 'S081', name: 'Anjali Deshmukh', program: 'B.E. Mechanical', sem: 'II', status: 'Active', attendance: 88, feeStatus: 'Paid' },
      { id: 'S082', name: 'Suresh Pillai', program: 'B.E. Mechanical', sem: 'III', status: 'Active', attendance: 80, feeStatus: 'Paid' },
      { id: 'S083', name: 'Kavya Reddy', program: 'B.E. Mechanical', sem: 'VI', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S084', name: 'Rohit Bhatia', program: 'B.E. Mechanical', sem: 'VIII', status: 'Active', attendance: 78, feeStatus: 'Paid' },
      { id: 'S085', name: 'Neelam Choudhary', program: 'B.E. Electronics', sem: 'I', status: 'Active', attendance: 85, feeStatus: 'Paid' },
      { id: 'S086', name: 'Aakash Trivedi', program: 'B.E. Electronics', sem: 'III', status: 'Active', attendance: 92, feeStatus: 'Paid' },
      { id: 'S087', name: 'Bhavna Iyer', program: 'B.E. Electronics', sem: 'VI', status: 'Active', attendance: 79, feeStatus: 'Paid' },
      { id: 'S088', name: 'Yogesh Kulkarni', program: 'B.E. Electronics', sem: 'VII', status: 'Active', attendance: 87, feeStatus: 'Paid' },
      { id: 'S089', name: 'Meenal Sawant', program: 'B.E. Civil', sem: 'I', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S090', name: 'Prakash Yadav', program: 'B.E. Civil', sem: 'III', status: 'Active', attendance: 83, feeStatus: 'Paid' },
      { id: 'S091', name: 'Ishaan Kapoor', program: 'B.E. Civil', sem: 'V', status: 'Active', attendance: 88, feeStatus: 'Paid' },
      { id: 'S092', name: 'Ritu Malviya', program: 'B.E. Civil', sem: 'VII', status: 'Active', attendance: 95, feeStatus: 'Paid' },
      { id: 'S093', name: 'Sameer Qureshi', program: 'B.E. Electrical', sem: 'I', status: 'Active', attendance: 84, feeStatus: 'Paid' },
      { id: 'S094', name: 'Deepika Chauhan', program: 'B.E. Electrical', sem: 'II', status: 'Active', attendance: 89, feeStatus: 'Paid' },
      { id: 'S095', name: 'Nakul Bansal', program: 'B.E. Electrical', sem: 'V', status: 'Active', attendance: 81, feeStatus: 'Paid' },
      { id: 'S096', name: 'Tanya Sood', program: 'B.E. Electrical', sem: 'VII', status: 'Active', attendance: 93, feeStatus: 'Paid' },
      { id: 'S097', name: 'Vikram Solanki', program: 'B.E. Electrical', sem: 'VIII', status: 'Active', attendance: 77, feeStatus: 'Paid' },
    ],
  },
  'Sem VI Regular Apr 2026': {
    students: [
      { id: 'S011', name: 'Neha Sharma', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 89, feeStatus: 'Paid' },
      { id: 'S012', name: 'Aditya Verma', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S013', name: 'Isha Patel', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 72, feeStatus: 'Paid' },
      { id: 'S014', name: 'Karan Singh', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 85, feeStatus: 'Pending' },
      { id: 'S015', name: 'Meera Iyer', program: 'B.E. Computer', sem: 'VI', status: 'Detained', attendance: 60, feeStatus: 'Paid' },
      { id: 'S016', name: 'Rohit Deshmukh', program: 'B.E. Computer', sem: 'VI', status: 'Active', attendance: 88, feeStatus: 'Paid' },
      { id: 'S027', name: 'Farhan Sheikh', program: 'B.E. Mechanical', sem: 'VI', status: 'Active', attendance: 90, feeStatus: 'Paid' },
      { id: 'S028', name: 'Ritika Bansal', program: 'B.E. Electronics', sem: 'VI', status: 'Active', attendance: 70, feeStatus: 'Paid' },
      { id: 'S029', name: 'Manoj Pillai', program: 'B.E. Civil', sem: 'VI', status: 'Active', attendance: 84, feeStatus: 'Pending' },
      { id: 'S030', name: 'Sneha Kulkarni', program: 'B.E. Electrical', sem: 'VI', status: 'Detained', attendance: 66, feeStatus: 'Paid' },
      { id: 'S035', name: 'Ananya Rao', program: 'B.E. Mechanical', sem: 'VI', status: 'Active', attendance: 65, feeStatus: 'Paid' },
      { id: 'S036', name: 'Rahul Kapoor', program: 'B.E. Electronics', sem: 'VI', status: 'Active', attendance: 82, feeStatus: 'Paid' },
      { id: 'S037', name: 'Divya Shah', program: 'B.E. Civil', sem: 'VI', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S038', name: 'Aman Trivedi', program: 'B.E. Electrical', sem: 'VI', status: 'Active', attendance: 77, feeStatus: 'Paid' },
    ],
  },
  'Sem II Supplementary Jan 2026': {
    // These four extra students are deliberately Not Eligible (Detained /
    // attendance / Inactive) for the same reason as Sem IV's: this exam is
    // Closed with real Post-Exam results already tied to S017-S020, so any
    // new student that reached Registration would show up in Post-Exam with
    // no result data. Keeping them ineligible confines them to this
    // Eligibility list, where they still exercise the Program filter.
    students: [
      { id: 'S017', name: 'Akash Tiwari', program: 'B.E. Computer', sem: 'II', status: 'Active', attendance: 68, feeStatus: 'Pending' },
      { id: 'S018', name: 'Pooja Reddy', program: 'B.E. Computer', sem: 'II', status: 'Active', attendance: 82, feeStatus: 'Paid' },
      { id: 'S019', name: 'Siddharth Nair', program: 'B.E. Computer', sem: 'II', status: 'Active', attendance: 91, feeStatus: 'Paid' },
      { id: 'S020', name: 'Tanvi Kulkarni', program: 'B.E. Computer', sem: 'II', status: 'Inactive', attendance: 84, feeStatus: 'Paid' },
      { id: 'S039', name: 'Karthik Menon', program: 'B.E. Mechanical', sem: 'II', status: 'Active', attendance: 65, feeStatus: 'Paid' },
      { id: 'S040', name: 'Neha Bhatt', program: 'B.E. Electronics', sem: 'II', status: 'Detained', attendance: 70, feeStatus: 'Paid' },
      { id: 'S041', name: 'Om Prakash', program: 'B.E. Civil', sem: 'II', status: 'Inactive', attendance: 85, feeStatus: 'Paid' },
      { id: 'S042', name: 'Zara Sheikh', program: 'B.E. Electrical', sem: 'II', status: 'Active', attendance: 55, feeStatus: 'Pending' },
    ],
  },
};
