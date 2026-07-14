// Exam Branch-configurable via the Eligibility page's "Set Eligibility
// Criteria" modal (see useEligibilityStore's `criteria`) — these are the
// defaults every exam starts with.
export const DEFAULT_ELIGIBILITY_CRITERIA = {
  minAttendance: 75,
  blockDetained: true,
  blockFeePending: true,
  blockInactive: true,
};

// Mirrors spec 3.2's four eligibility conditions: attendance shortage, fee
// pending, detained status, inactive student status. Pure — shared by the
// Eligibility page (computes + lets Exam Branch override) and Registration
// page (isRegistrationEligible layers its own narrower rule on top).
export function computeEligibility(s, criteria = DEFAULT_ELIGIBILITY_CRITERIA) {
  const reasons = [];
  if (criteria.blockDetained && s.status === 'Detained') reasons.push('Detained');
  if (s.attendance < criteria.minAttendance) reasons.push(`Attendance ${s.attendance}% (below ${criteria.minAttendance}%)`);
  if (criteria.blockFeePending && s.feeStatus === 'Pending') reasons.push('Fee pending');
  if (criteria.blockInactive && s.status === 'Inactive') reasons.push('Inactive student');
  return { eligible: reasons.length === 0, reasons };
}

// Layers a manual override (if any) on top of the computed result — reasons
// shown are always the *computed* ones, so an overridden student still shows
// why they'd normally fail/pass.
export function effectiveEligibility(s, overrides, criteria = DEFAULT_ELIGIBILITY_CRITERIA) {
  const computed = computeEligibility(s, criteria);
  const overridden = Object.prototype.hasOwnProperty.call(overrides, s.id);
  return { eligible: overridden ? overrides[s.id] : computed.eligible, reasons: computed.reasons, overridden };
}
