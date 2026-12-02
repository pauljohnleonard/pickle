import path from 'node:path';

export const paths = {
  sessionsDir: path.resolve('data/sessions'),
  bankDir: path.resolve('data/bank'),
};

/** Bank CSV column headers (lowercase keys after normalisation). */
export const bankCsvColumns = {
  date: 'date',
  description: 'description',
  amount: 'amount',
};

/** Session CSV column headers. */
export const sessionCsvColumns = {
  date: 'date',
  description: 'description',
  amountPence: 'amount_pence',
  reference: 'reference',
};

/** Match if bank description contains reference (case-insensitive) and dates within this many days. */
export const matchWindowDays = 7;