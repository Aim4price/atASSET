import type {Answers} from './register-paperwork';

// Preserve punctuation and leading zeros in policy numbers. Both identifiers are required.
export function insurancePolicyKey(answers: Answers) {
  const insurer = answers.insuranceInsurerName?.trim().toLowerCase();
  const number = answers.insurancePolicyNumber?.trim().toLowerCase();
  return insurer && number ? JSON.stringify([insurer, number]) : '';
}
