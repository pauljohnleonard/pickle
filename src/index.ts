import { loadBankTransactions } from './parseBank.js';
import { loadSessions } from './parseSessions.js';
import { reconcile } from './reconcile.js';

function formatPence(pence: number): string {
  return `£${(Math.abs(pence) / 100).toFixed(2)}`;
}

const sessions = loadSessions();
const payments = loadBankTransactions();

if (sessions.length === 0) {
  console.log('No session CSV files in data/sessions/ — add files and run again.');
  process.exit(0);
}

if (payments.length === 0) {
  console.log('No bank CSV files in data/bank/ — add exports and run again.');
  process.exit(0);
}

const result = reconcile(sessions, payments);

console.log(`Sessions: ${sessions.length}, bank lines: ${payments.length}`);
console.log(`Matched: ${result.matchedCount}`);

if (result.unpaidSessions.length > 0) {
  console.log('\nLikely unpaid sessions:');
  for (const s of result.unpaidSessions) {
    console.log(`  ${s.date}  ${formatPence(s.amountPence)}  ${s.description}  (${s.reference})`);
  }
} else {
  console.log('\nAll listed sessions have a matching payment.');
}

if (result.unmatchedPayments.length > 0) {
  console.log('\nPayments with no matching session:');
  for (const p of result.unmatchedPayments) {
    console.log(`  ${p.date}  ${formatPence(p.amountPence)}  ${p.description}`);
  }
}

const unpaidTotal = result.unpaidSessions.reduce((sum, s) => sum + s.amountPence, 0);
if (unpaidTotal > 0) {
  console.log(`\nOutstanding (unmatched sessions): ${formatPence(unpaidTotal)}`);
}

const expected = sessions.reduce((sum, s) => sum + s.amountPence, 0);
const matchedAmount = sessions
  .filter((s) => !result.unpaidSessions.includes(s))
  .reduce((sum, s) => sum + s.amountPence, 0);
console.log(`\nExpected: ${formatPence(expected)}, matched: ${formatPence(matchedAmount)}`);