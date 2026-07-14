import { useState } from 'react';
import { getAllProgramShortNames } from '../../data/programs.js';
import { SEM_TYPES, useFeeStructureStore } from '../../store/useFeeStructureStore.js';
import { useToast } from '../../lib/ToastProvider.jsx';
import { useModal } from '../../lib/ModalProvider.jsx';

const SEM_TYPE_LABEL = { odd: 'Odd Semesters (1, 3, 5, 7)', even: 'Even Semesters (2, 4, 6, 8)' };

// The college's own head-wise fee schedule — scoped to a single Program +
// Semester Type (Odd/Even) at a time, one column per semester of that type.
// Only the selected Program/Sem Type's structure is ever shown (never the
// whole catalog at once); if none exists yet for that combination, an empty
// state offers to create one.
export default function FeeStructure() {
  const { showToast } = useToast();
  const { showActionModal } = useModal();
  const programs = getAllProgramShortNames();
  const [program, setProgram] = useState(programs[0]);
  const [semType, setSemType] = useState('odd');
  const [headName, setHeadName] = useState('');

  const programFeeStructures = useFeeStructureStore((s) => s.programFeeStructures);
  const structure = useFeeStructureStore((s) => s.getProgramFeeStructure(program, semType));
  const createStructure = useFeeStructureStore((s) => s.createProgramFeeStructure);
  const addFeeHead = useFeeStructureStore((s) => s.addProgramFeeHead);
  const removeFeeHead = useFeeStructureStore((s) => s.removeProgramFeeHead);
  const setAmount = useFeeStructureStore((s) => s.setProgramFeeAmount);
  const publish = useFeeStructureStore((s) => s.publishProgramFeeStructure);

  const semesters = SEM_TYPES[semType];
  const feeHeads = structure?.feeHeads || [];
  const createdPrograms = new Set(Object.keys(programFeeStructures).map((key) => key.split('|')[0])).size;
  const totalFeeHeads = Object.values(programFeeStructures).reduce((sum, item) => sum + (item.feeHeads?.length || 0), 0);
  const summaryCards = [
    {
      label: 'Total Programs',
      value: programs.length,
      sub: 'Programs available in the catalog',
      icon: 'fa-layer-group',
    },
    {
      label: 'Fee Structures Created',
      value: createdPrograms,
      sub: 'Programs with at least one fee structure',
      icon: 'fa-check-circle',
    },
    {
      label: 'Pending Fee Structures',
      value: programs.length - createdPrograms,
      sub: 'Programs still waiting for setup',
      icon: 'fa-clock',
    },
    {
      label: 'Fee Heads',
      value: totalFeeHeads,
      sub: 'All fee heads across created structures',
      icon: 'fa-list',
    },
  ];
  const totalsBySem = semesters.reduce((acc, sem) => {
    acc[sem] = feeHeads.reduce((sum, h) => sum + (h.amounts[sem] || 0), 0);
    return acc;
  }, {});

  const handleAddHead = () => {
    const trimmed = headName.trim();
    if (!trimmed) {
      showToast('Enter a fee head name');
      return;
    }
    addFeeHead(program, semType, trimmed);
    showToast(`${trimmed} added`);
    setHeadName('');
  };

  const handleRemoveHead = (name) => {
    showActionModal('Remove Fee Head', `Remove "${name}" from this fee structure?`, {
      icon: 'fa-trash',
      iconColor: 'var(--danger)',
      confirmLabel: 'Remove',
      confirmClass: 'btn-danger',
      confirmIcon: 'fa-trash',
      onConfirm: () => {
        removeFeeHead(program, semType, name);
        showToast(name + ' removed');
      },
    });
  };

  const publishStructure = () => {
    if (feeHeads.length === 0) {
      showToast('Add at least one fee head before publishing');
      return;
    }
    showActionModal('Publish Fee Structure', `Publish the ${program} — ${SEM_TYPE_LABEL[semType]} fee structure?`, {
      icon: 'fa-bullhorn',
      confirmLabel: 'Publish',
      confirmIcon: 'fa-check',
      onConfirm: () => {
        publish(program, semType);
        showToast('Fee structure published');
      },
    });
  };

  return (
    <div className="page-content">
      <div className="stats-grid" style={{ marginBottom: 16 }}>
        {summaryCards.map((card) => (
          <div key={card.label} className="stat-card">
            <div className="icon">
              <i className={`fas ${card.icon}`} />
            </div>
            <div className="label">{card.label}</div>
            <div className="value">{card.value}</div>
            <div className="sub">{card.sub}</div>
          </div>
        ))}
      </div>
      <div className="alert alert-info">
        <i className="fas fa-info-circle" /> Set the head-wise fee structure for a program — one column per semester of the selected Odd/Even type. Only the selected program's structure is shown here; switch Program or Sem Type to view or
        create another.
      </div>
      <div className="filter-bar">
        <select className="form-control" value={program} onChange={(e) => setProgram(e.target.value)}>
          {programs.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select className="form-control" value={semType} onChange={(e) => setSemType(e.target.value)}>
          <option value="odd">Odd Semesters (1, 3, 5, 7)</option>
          <option value="even">Even Semesters (2, 4, 6, 8)</option>
        </select>
        {structure &&
          (structure.published ? (
            <span className="badge badge-success" style={{ padding: '6px 10px' }}>
              <i className="fas fa-check-circle" /> Published
            </span>
          ) : (
            <button className="btn btn-sm btn-primary" style={{ marginLeft: 'auto' }} onClick={publishStructure}>
              <i className="fas fa-bullhorn" /> Publish Fee Structure
            </button>
          ))}
      </div>

      {!structure ? (
        <div className="card">
          <div className="card-body">
            <div className="text-center empty-state">
              <i className="fas fa-file-invoice-dollar" />
              <p>
                No fee structure created yet for <strong>{program}</strong> — {SEM_TYPE_LABEL[semType]}.
              </p>
              <button className="btn btn-primary mt-2" onClick={() => createStructure(program, semType)}>
                <i className="fas fa-plus" /> Add Fee Structure
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 16 }}>
            <div className="card-header">
              <h3>
                <i className="fas fa-plus-circle" /> Add Fee Head
              </h3>
            </div>
            <div className="card-body">
              <div className="filter-bar" style={{ marginBottom: 0 }}>
                <input
                  className="form-control"
                  style={{ minWidth: 220 }}
                  placeholder="Fee head name (e.g. Tuition Fee)"
                  value={headName}
                  onChange={(e) => setHeadName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAddHead()}
                />
                <button className="btn btn-sm btn-primary" onClick={handleAddHead}>
                  <i className="fas fa-plus" /> Add Fee Head
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>
                <i className="fas fa-graduation-cap" /> {program} — {SEM_TYPE_LABEL[semType]}
              </h3>
            </div>
            <div className="card-body">
              {feeHeads.length === 0 ? (
                <div className="text-center empty-state">
                  <i className="fas fa-list" />
                  <p>No fee heads added yet. Add one above (e.g. Tuition Fee, Exam Fee, Library Fee, Lab Fee).</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Fee Head</th>
                        {semesters.map((sem) => (
                          <th key={sem}>Sem {sem} (₹)</th>
                        ))}
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {feeHeads.map((h) => (
                        <tr key={h.name}>
                          <td style={{ fontWeight: 600 }}>{h.name}</td>
                          {semesters.map((sem) => (
                            <td key={sem}>
                              <input
                                type="number"
                                className="form-control"
                                style={{ width: 110 }}
                                min="0"
                                step="50"
                                value={h.amounts[sem] || 0}
                                onChange={(e) => setAmount(program, semType, h.name, sem, Number(e.target.value) || 0)}
                              />
                            </td>
                          ))}
                          <td>
                            <button className="btn btn-sm" onClick={() => handleRemoveHead(h.name)} title="Remove fee head">
                              <i className="fas fa-trash" />
                            </button>
                          </td>
                        </tr>
                      ))}
                      <tr style={{ fontWeight: 700, background: 'var(--card-alt)' }}>
                        <td>Total</td>
                        {semesters.map((sem) => (
                          <td key={sem}>₹{totalsBySem[sem]}</td>
                        ))}
                        <td></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
