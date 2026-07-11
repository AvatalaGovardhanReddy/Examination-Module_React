// Mirrors spec 3.2's four eligibility conditions: attendance shortage, fee
// pending, detained status, inactive student status. Pure — shared by the
// Eligibility page (computes + lets Exam Branch override) and Registration
// page (isRegistrationEligible layers its own narrower rule on top).
export function computeEligibility(s) {
  const reasons = [];
  if (s.status === 'Detained') reasons.push('Detained');
  if (s.attendance < 75) reasons.push(`Attendance ${s.attendance}% (below 75%)`);
  if (s.feeStatus === 'Pending') reasons.push('Fee pending');
  if (s.status === 'Inactive') reasons.push('Inactive student');
  return { eligible: reasons.length === 0, reasons };
}

// Layers a manual override (if any) on top of the computed result — reasons
// shown are always the *computed* ones, so an overridden student still shows
// why they'd normally fail/pass.
export function effectiveEligibility(s, overrides) {
  const computed = computeEligibility(s);
  const overridden = Object.prototype.hasOwnProperty.call(overrides, s.id);
  return { eligible: overridden ? overrides[s.id] : computed.eligible, reasons: computed.reasons, overridden };
}
