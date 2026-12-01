import { nextSeq } from '../models/Counter.js';

export const receiptNoFrom = (startYear, seq) => `RCPT-${startYear}-${String(seq).padStart(6, '0')}`;
export const admissionNoFrom = (year, seq) => `ADM-${year}-${String(seq).padStart(4, '0')}`;

export async function nextReceiptNo(startYear, session) {
  return receiptNoFrom(startYear, await nextSeq(`receipt-${startYear}`, session));
}
export async function nextAdmissionNo() {
  return admissionNoFrom(new Date().getFullYear(), await nextSeq('admission'));
}
