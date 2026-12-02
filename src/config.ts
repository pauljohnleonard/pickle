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

/** Halifax export + played.txt flow (project root). */
export const halifaxConfig = {
  playedFile: 'played.txt',
  statementFile: '' as string,
  merchantFilter: 'FROME INDOOR PICKLEBALL',
  /** Used when played.txt lines omit the year (`mon 9 nov`); weekday picks 2025 vs 2026. */
  defaultSessionYear: 2026,
  /** Ignore played sessions and pickle payments before this day (ISO). */
  cutoffDateIso: '2026-09-04',
};