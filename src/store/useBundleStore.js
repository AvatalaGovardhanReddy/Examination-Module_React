import { create } from 'zustand';
import { data } from '../data/seed.js';
import { useScrutinyStore } from './useScrutinyStore.js';

// Unassigned -> Assigned (evaluator entering marks) -> Completed (submitted,
// awaiting scrutiny) -> scrutiny: Approved | back to Assigned if returned.
export const useBundleStore = create((set, get) => ({
  bundles: data.bundles,
  bundleSelectedSubjectCode: data.subjects[0].code,
  evaluatorSelectedSubjectCode: 'all',
  marksEntrySelectedBundleId: null,
  // Per-bundle, per-seat marks the evaluator actually entered on Marks
  // Entry — keyed by bundle id, each an array of { seatNo, internal,
  // external, total, remarks }. Read by Scrutiny (to review what's being
  // approved) and Marks Consolidation (to compute a subject's real External
  // mark from approved bundles instead of a placeholder).
  marksEntries: {},

  changeBundleSubject(code) {
    set({ bundleSelectedSubjectCode: code });
  },
  changeEvaluatorSubject(code) {
    set({ evaluatorSelectedSubjectCode: code });
  },
  changeMarksEntryBundle(id) {
    set({ marksEntrySelectedBundleId: id });
  },

  createBundle(subjectCode, size) {
    const state = get();
    const subject = data.subjects.find((s) => s.code === subjectCode) || data.subjects[0];
    const subjectBundles = state.bundles.filter((b) => b.subjectCode === subject.code);
    const lastEnd = subjectBundles.reduce((max, b) => {
      const end = Number(b.range.split(' - ')[1]);
      return isNaN(end) ? max : Math.max(max, end);
    }, 0);
    const start = lastEnd + 1;
    const end = lastEnd + size;
    const nextNum = state.bundles.length + 1;
    const id = 'B-' + String(nextNum).padStart(3, '0');
    const bundle = { id, subjectCode: subject.code, subject: subject.name, range: `${start} - ${end}`, sheets: size, evaluator: '—', status: 'Unassigned', statusClass: 'badge-warning', progress: 0, submitted: null, scrutiny: null, scrutinyClass: '', errors: 0 };
    set({ bundles: [...state.bundles, bundle] });
    return id;
  },

  assignEvaluator(bundleId, evaluator) {
    set((state) => ({
      bundles: state.bundles.map((b) => (b.id === bundleId ? { ...b, evaluator, status: 'Assigned', statusClass: 'badge-info', progress: 0 } : b)),
    }));
  },

  // `entries`: the per-seat marks the evaluator entered for this bundle
  // (array of { seatNo, internal, external, total, remarks }), saved
  // alongside the bundle's status flip so Scrutiny/Consolidation can read
  // real marks instead of a placeholder once this bundle is approved.
  submitFinalMarks(bundleId, entries) {
    let updated = null;
    set((state) => ({
      bundles: state.bundles.map((b) => {
        if (b.id !== bundleId) return b;
        updated = { ...b, status: 'Completed', statusClass: 'badge-success', progress: 100, submitted: 'Today', scrutiny: 'Pending Review', scrutinyClass: 'badge-warning', errors: 0 };
        return updated;
      }),
      marksEntries: entries ? { ...state.marksEntries, [bundleId]: entries } : state.marksEntries,
    }));
    if (updated) useScrutinyStore.getState().receiveSubmittedBundle(updated);
  },

  // Called by useScrutinyStore's return/approve actions to keep this
  // module's own bundle record in sync with the scrutiny copy — mirrors the
  // original app keeping two parallel arrays (data.bundles and
  // scrutinyExams[exam].bundles) manually synced at every mutation point.
  syncFromScrutiny(bundleId, fields) {
    set((state) => ({ bundles: state.bundles.map((b) => (b.id === bundleId ? { ...b, ...fields } : b)) }));
  },
}));
