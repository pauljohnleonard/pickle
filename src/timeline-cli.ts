import { halifaxConfig } from './config.js';
import {
  filterPaymentsByCutoff,
  filterSessionsByCutoff,
  formatCutoffUk,
} from './filterPayments.js';
import {
  loadHalifaxPicklePayments,
  resolveStatementPath,
} from './parseHalifaxStatement.js';
import { loadPlayedSessions, resolvePlayedPath } from './parsePlayed.js';
import { allocatePaymentsToSessions } from './allocatePayments.js';
import { buildTimeline, formatTimeline, writeTimelineFile } from './timeline.js';
import { printPlayedValidation } from './validatePlayed.js';

function main(): void {
  const playedPath = resolvePlayedPath();
  const statementPath = halifaxConfig.statementFile || resolveStatementPath();

  const mismatchCount = printPlayedValidation(playedPath);
  if (mismatchCount > 0) {
    process.exit(1);
  }
  console.log('');

  const allSessions = loadPlayedSessions(playedPath);
  const { inScope: sessions } = filterSessionsByCutoff(allSessions);
  const allPayments = loadHalifaxPicklePayments(statementPath);
  const { inScope: payments, ignored: ignoredPayments } =
    filterPaymentsByCutoff(allPayments);

  console.log(`Including on or after ${formatCutoffUk()} (${ignoredPayments.length} earlier payment(s) omitted)\n`);

  const allocation = allocatePaymentsToSessions(sessions, payments);
  const outstandingPence = allocation.unpaidSessions.reduce(
    (sum, s) => sum + s.amountPence,
    0
  );
  const rows = buildTimeline(sessions, payments);
  const text = formatTimeline(rows, {
    outstandingPence,
    overpaidPence: allocation.overpaidPence,
  });
  console.log(text);
  writeTimelineFile(text);
  console.log('\nSaved to timeline.txt');
}

try {
  main();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(message);
  process.exit(1);
}