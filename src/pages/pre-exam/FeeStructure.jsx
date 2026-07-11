import { useState } from 'react';
import { eligibilityExams } from '../../data/eligibilityExams.js';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useSubjectCatalogStore } from '../../store/useSubjectCatalogStore.js';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useModal } from '../../lib/ModalProvider.jsx';
import { toISODate, fromISODate } from '../../lib/demoDate.js';

// Add Subject form — its own component so its draft fields (name/code/
// program/fee) reset cleanly on every successful add without touching the
// page's own state. Program is a dropdown of programs that already have
// subjects on this exam (not free text) since a genuinely new program would
// also need an entry in data/programs.js's seat-number-code mapping —
// out of scope for "add a subject to price."
function AddSubjectForm({ examLabel, programs }) {
  const { showToast } = useToast();
  const addSubject = useSubjectCatalogStore((s) => s.addSubject);
  const setSubjectFee = useFeeStructureStore((s) => s.setSubjectFee);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [program, setProgram] = useState(programs[0] || '');
  const [fee, setFee] = useState('');

  const handleAdd = () => {
    const trimmedName = name.trim();
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedName || !trimmedCode || !program) {
      showToast('Enter a subject name, code and program before adding');
      return;
    }
    const error = addSubject(examLabel, { code: trimmedCode, name: trimmedName, program });
    if (error) {
      showToast(error);
      return;
    }
    if (fee) setSubjectFee(examLabel, trimmedCode, Number(fee) || 0);
    showToast(`${trimmedName} (${trimmedCode}) added to ${examLabel}`);
    setName('');
    setCode('');
    setFee('');
  };

  return (
    <div className="filter-bar" style={{ marginBottom: 0 }}>
      <input className="form-control" style={{ minWidth: 200 }} placeholder="Subject name" value={name} onChange={(e) => setName(e.target.value)} />
      <input className="form-control" style={{ width: 120, fontFamily: 'monospace' }} placeholder="Code" value={code} onChange={(e) => setCode(e.target.value)} />
      <select className="form-control" value={program} onChange={(e) => setProgram(e.target.value)}>
        {programs.map((p) => (
          <option key={p}>{p}</option>
        ))}
      </select>
      <input type="number" className="form-control" style={{ width: 110 }} placeholder="Fee (₹)" min="0" step="50" value={fee} onChange={(e) => setFee(e.target.value)} />
      <button className="btn btn-sm btn-primary" onClick={handleAdd}>
        <i className="fas fa-plus" /> Add Subject
      </button>
    </div>
  );
}

// Declares the fee structure for an exam — a fee head per subject (not one
// flat fee for the whole exam) plus the registration window and late fine —
// and publishes it so the student portal's Exam Registration page can show
// and charge it. Sits before Registration in the Pre-Exam flow: nothing on
// Registration or the student side can show a real amount until this page
// has set one.
export default function FeeStructure() {
  const { showActionModal } = useModal();
  const { showToast } = useToast();
  const currentExamLabel = useAuthStore((s) => s.currentExamLabel);
  const openExam = useAuthStore((s) => s.openExam);
  const structure = useFeeStructureStore((s) => s.getStructure(currentExamLabel));
  const setSubjectFee = useFeeStructureStore((s) => s.setSubjectFee);
  const setWindow = useFeeStructureStore((s) => s.setWindow);
  const publish = useFeeStructureStore((s) => s.publish);

  const subjects = useSubjectCatalogStore((s) => s.getSubjects(currentExamLabel));
  const byProgram = subjects.reduce((groups, s) => {
    const key = s.program || 'General';
    (groups[key] = groups[key] || []).push(s);
    return groups;
  }, {});
  const programs = Object.keys(byProgram);
  const totalSubjects = subjects.length;
  const pricedSubjects = subjects.filter((s) => (structure.subjectFees[s.code] || 0) > 0).length;

  const handleWindowChange = (field, value) => {
    setWindow(currentExamLabel, { registrationStart: structure.registrationStart, registrationEnd: structure.registrationEnd, lateFine: structure.lateFine, [field]: value });
  };

  // Each fee input already writes to the store on every keystroke — there's
  // no separate draft to commit. This button exists as a visible save
  // affordance (so there's something concrete to click after editing fees),
  // not because anything would otherwise be lost by navigating away.
  const saveFees = () => {
    showToast(`Fee structure saved — ${pricedSubjects} / ${totalSubjects} subjects priced`);
  };

  const publishStructure = () => {
    if (pricedSubjects === 0) {
      showToast('Set at least one subject fee before publishing');
      return;
    }
    if (!structure.registrationStart || !structure.registrationEnd) {
      showToast('Set the registration window (start and end date) before publishing');
      return;
    }
    showActionModal('Publish Fee Structure', `Publish ${currentExamLabel}'s fee structure (${pricedSubjects} of ${totalSubjects} subjects priced) to the student portal? Students will immediately be able to select subjects and pay.`, {
      icon: 'fa-bullhorn',
      confirmLabel: 'Publish',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        publish(currentExamLabel);
        showToast('Fee structure published to the student portal');
      },
    });
  };

  return (
    <div className="page-content">
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Declare a fee head for every subject, set the registration window and late fine, then publish. Students pick their own subjects on the Exam Registration page and pay the total for what they select —
        nothing shows there until this is published.
      </div>
      <div className="filter-bar">
        <select className="form-control" value={currentExamLabel} onChange={(e) => openExam(e.target.value)}>
          {Object.keys(eligibilityExams).map((key) => (
            <option key={key} value={key}>
              {key}
            </option>
          ))}
        </select>
        <span className="chip">
          <i className="fas fa-list-check" /> {pricedSubjects} / {totalSubjects} subjects priced
        </span>
        {structure.published ? (
          <span className="badge badge-success" style={{ padding: '6px 10px' }}>
            <i className="fas fa-check-circle" /> Published to Students
          </span>
        ) : (
          <button className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }} onClick={publishStructure}>
            <i className="fas fa-bullhorn" /> Publish Fee Structure
          </button>
        )}
      </div>

      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-header">
          <h3>
            <i className="fas fa-calendar-alt" /> Registration Window
          </h3>
        </div>
        <div className="card-body">
          <div className="form-row">
            <div className="form-group">
              <label>Registration Start Date</label>
              <input type="date" className="form-control" value={toISODate(structure.registrationStart)} onChange={(e) => handleWindowChange('registrationStart', fromISODate(e.target.value))} />
            </div>
            <div className="form-group">
              <label>Registration End Date</label>
              <input type="date" className="form-control" value={toISODate(structure.registrationEnd)} onChange={(e) => handleWindowChange('registrationEnd', fromISODate(e.target.value))} />
            </div>
            <div className="form-group">
              <label>Late Fine (₹, after end date)</label>
              <input type="number" className="form-control" min="0" value={structure.lateFine} onChange={(e) => handleWindowChange('lateFine', Number(e.target.value) || 0)} />
            </div>
          </div>
          <p className="text-muted" style={{ fontSize: 12, margin: 0 }}>
            Students can still register and pay after the end date, but the late fine is added on top. Payment closes entirely one day before a student's earliest selected subject's exam date, regardless of the window above.
          </p>
        </div>
      </div>

      {programs.length > 0 && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="card-header">
            <h3>
              <i className="fas fa-plus-circle" /> Add Subject
            </h3>
          </div>
          <div className="card-body">
            <AddSubjectForm examLabel={currentExamLabel} programs={programs} />
          </div>
        </div>
      )}

      {Object.entries(byProgram).map(([program, progSubjects]) => (
        <div className="card" style={{ marginBottom: 16 }} key={program}>
          <div className="card-header">
            <h3>
              <i className="fas fa-graduation-cap" /> {program}
            </h3>
          </div>
          <div className="card-body">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Subject</th>
                    <th>Code</th>
                    <th>Fee Head (₹)</th>
                  </tr>
                </thead>
                <tbody>
                  {progSubjects.map((s) => (
                    <tr key={s.code}>
                      <td>{s.name}</td>
                      <td style={{ fontFamily: 'monospace' }}>{s.code}</td>
                      <td>
                        <input
                          type="number"
                          className="form-control"
                          style={{ width: 120 }}
                          min="0"
                          step="50"
                          value={structure.subjectFees[s.code] || 0}
                          onChange={(e) => setSubjectFee(currentExamLabel, s.code, Number(e.target.value) || 0)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ))}

      <div className="flex-between">
        <span />
        <button className="btn btn-primary" onClick={saveFees}>
          <i className="fas fa-save" /> Save Fees
        </button>
      </div>
    </div>
  );
}
