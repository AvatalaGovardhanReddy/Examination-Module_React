// Each program registers its own subject list for the exam — keyed by
// program so the same short name like "Maths IV" can mean a different real
// subject/code depending on which program's student it is. The one Sem II
// Supplementary exam is backlog-only, so every student registers for just
// their failed subject(s). Vikram Singh (Sem IV) is kept as a backlog
// example within an otherwise-regular exam. Never mutated — static.
export const registrationSubjects = {
  'Sem IV Regular Apr 2026': {
    defaultByProgram: {
      'B.E. Computer': ['DS', 'DBMS', 'OS', 'CN', 'SE', 'Maths IV'],
      'B.E. Mechanical': ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing Processes', 'Strength of Materials', 'Maths IV'],
      'B.E. Civil': ['Structural Analysis', 'Hydraulics', 'Geotechnical Engineering', 'Surveying', 'Concrete Technology', 'Maths IV'],
      'B.E. Electrical': ['Electrical Machines', 'Power Systems', 'Control Systems', 'Electrical Measurements', 'Power Electronics', 'Maths IV'],
      'B.E. Electronics': ['Analog Electronics', 'Digital Signal Processing', 'Communication Systems', 'Microprocessors', 'VLSI Design', 'Maths IV'],
    },
    // One backlog example per program — missing just that program's Maths IV
    // paper, so each shows up seated alongside its regular cohort for every
    // other subject (same room, same session) but is correctly absent from
    // the one paper they're not sitting this exam.
    overrides: {
      S005: { subjects: ['DS', 'DBMS', 'CN', 'SE'], backlog: true },
      S043: { subjects: ['Thermodynamics', 'Fluid Mechanics', 'Machine Design', 'Manufacturing Processes', 'Strength of Materials'], backlog: true },
      S045: { subjects: ['Structural Analysis', 'Hydraulics', 'Geotechnical Engineering', 'Surveying', 'Concrete Technology'], backlog: true },
      S046: { subjects: ['Electrical Machines', 'Power Systems', 'Control Systems', 'Electrical Measurements', 'Power Electronics'], backlog: true },
      S044: { subjects: ['Analog Electronics', 'Digital Signal Processing', 'Communication Systems', 'Microprocessors', 'VLSI Design'], backlog: true },
    },
    codes: {
      'B.E. Computer': { DS: 'CS401', DBMS: 'CS402', OS: 'CS403', CN: 'CS404', SE: 'CS405', 'Maths IV': 'CS406' },
      'B.E. Mechanical': { Thermodynamics: 'ME401', 'Fluid Mechanics': 'ME402', 'Machine Design': 'ME403', 'Manufacturing Processes': 'ME404', 'Strength of Materials': 'ME405', 'Maths IV': 'ME406' },
      'B.E. Civil': { 'Structural Analysis': 'CE401', Hydraulics: 'CE402', 'Geotechnical Engineering': 'CE403', Surveying: 'CE404', 'Concrete Technology': 'CE405', 'Maths IV': 'CE406' },
      'B.E. Electrical': { 'Electrical Machines': 'EE401', 'Power Systems': 'EE402', 'Control Systems': 'EE403', 'Electrical Measurements': 'EE404', 'Power Electronics': 'EE405', 'Maths IV': 'EE406' },
      'B.E. Electronics': { 'Analog Electronics': 'EC401', 'Digital Signal Processing': 'EC402', 'Communication Systems': 'EC403', Microprocessors: 'EC404', 'VLSI Design': 'EC405', 'Maths IV': 'EC406' },
    },
  },
  'Sem VI Regular Apr 2026': {
    default: ['ML', 'Cloud Computing', 'Big Data Analytics', 'IoT', 'Deep Learning', 'Blockchain'],
    overrides: {},
    codes: { ML: 'CS601', 'Cloud Computing': 'CS602', 'Big Data Analytics': 'CS603', IoT: 'CS604', 'Deep Learning': 'CS605', Blockchain: 'CS606' },
  },
  'Sem II Supplementary Jan 2026': {
    perStudentBacklog: { S017: ['Maths I'], S018: ['Physics'], S019: ['Chemistry'], S020: ['English'] },
    codes: { 'Maths I': 'SUP101', Physics: 'SUP102', Chemistry: 'SUP103', English: 'SUP104' },
  },
};

// Looks up a subject's code, whether cfg.codes is a flat { name: code } map
// (Sem VI, Sem II Supplementary — one program, one shared list) or a
// per-program nested map (Sem IV — 5 programs, so the same short name like
// "Maths IV" can legitimately mean a different code per program).
export function resolveSubjectCode(cfg, program, name) {
  if (!cfg.codes) return '';
  const perProgram = cfg.codes[program];
  if (perProgram && typeof perProgram === 'object') return perProgram[name] || '';
  return cfg.codes[name] || '';
}

// A single student's exam subjects — the same defaultByProgram/override/
// perStudentBacklog resolution getRegistrationRoster uses, but standalone
// (no fee/selection/approval state needed) so pages upstream of Registration
// — Eligibility's "View" modal — can show "subjects this student will
// appear for" without pulling in registration-specific store state.
export function getStudentSubjects(examLabel, student) {
  const cfg = registrationSubjects[examLabel] || registrationSubjects['Sem IV Regular Apr 2026'];
  let subjects;
  if (cfg.perStudentBacklog) {
    subjects = cfg.perStudentBacklog[student.id] || ['General'];
  } else {
    const override = cfg.overrides && cfg.overrides[student.id];
    subjects = override ? override.subjects : cfg.defaultByProgram ? cfg.defaultByProgram[student.program] || cfg.default || ['General'] : cfg.default;
  }
  return subjects.map((name) => ({ name, code: resolveSubjectCode(cfg, student.program, name) }));
}

// Subject options for the Registration page's subject filter dropdown — the
// exam's full subject list (or, for backlog-only exams, the distinct set of
// subjects actually assigned across students) paired with its code.
export function getExamSubjectOptions(examLabel) {
  const cfg = registrationSubjects[examLabel] || registrationSubjects['Sem IV Regular Apr 2026'];
  if (cfg.perStudentBacklog) {
    const names = [...new Set(Object.values(cfg.perStudentBacklog).flat())];
    return names.map((name) => ({ name, code: resolveSubjectCode(cfg, null, name) }));
  }
  if (cfg.defaultByProgram) {
    // Flattened across every program, deduped by name — a name like "Maths
    // IV" only needs to appear once in the filter dropdown even though each
    // program's own code for it differs underneath.
    const seen = new Map();
    Object.keys(cfg.defaultByProgram).forEach((program) => {
      cfg.defaultByProgram[program].forEach((name) => {
        if (!seen.has(name)) seen.set(name, resolveSubjectCode(cfg, program, name));
      });
    });
    return [...seen.entries()].map(([name, code]) => ({ name, code }));
  }
  return cfg.default.map((name) => ({ name, code: resolveSubjectCode(cfg, null, name) }));
}
