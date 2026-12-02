import {
  allocatePaymentsToSessions,
  describeLeftover,
  formatSessionLine,
} from './allocatePayments.js';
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
import { buildTimeline, formatTimeline, writeTimelineFile } from './timeline.js';
import { printPlayedValidation } from './validatePlayed.js';

function formatPence(pence: number): string {
  return `£${(pence / 100).toFixed(2)}`;
}

function mainHalifaxFlow(): void {
  const playedPath = resolvePlayedPath();
  const statementPath = halifaxConfig.statementFile || resolveStatementPath();

  const mismatchCount = printPlayedValidation(playedPath);
  if (mismatchCount > 0) {
    process.exit(1);
  }
  console.log('');

  const allSessions = loadPlayedSessions(playedPath);
  const { inScope: sessions, ignored: ignoredSessions } =
    filterSessionsByCutoff(allSessions);
  const allPayments = loadHalifaxPicklePayments(statementPath);
  const { inScope: payments, ignored: ignoredPayments } =
    filterPaymentsByCutoff(allPayments);

  const expectedTotal = sessions.reduce((sum, s) => sum + s.amountPence, 0);
  const paidTotal = payments.reduce((sum, p) => sum + Math.abs(p.amountPence), 0);
  const ignoredPayTotal = ignoredPayments.reduce((sum, p) => sum + Math.abs(p.amountPence), 0);

  console.log('Frome Indoor Pickleball — payment check\n');
  console.log(`Cutoff: on or after ${formatCutoffUk()}`);
  console.log(`Sessions played: ${sessions.length}  (expected ${formatPence(expectedTotal)})`);
  if (ignoredSessions.length > 0) {
    console.log(`  (${ignoredSessions.length} session(s) before cutoff not counted)`);
  }
  console.log(
    `Pickle payments in scope: ${payments.length}  (paid ${formatPence(paidTotal)})`
  );
  if (ignoredPayments.length > 0) {
    console.log(
      `Ignored ${ignoredPayments.length} payment(s) before cutoff (${formatPence(ignoredPayTotal)} — not counted)`
    );
  }
  console.log('Matching rule: payment on the session day or within 21 days after.');

  const balance = paidTotal - expectedTotal;
  if (balance === 0) {
    console.log(`\nIn-scope totals match exactly.`);
  } else if (balance > 0) {
    console.log(
      `\nIn-scope payments are ${formatPence(balance)} more than this played list (before date matching).`
    );
  } else {
    console.log(
      `\nIn-scope payments are ${formatPence(-balance)} less than this played list (before date matching).`
    );
  }

  const result = allocatePaymentsToSessions(sessions, payments);
  console.log(
    `\nAllocated ${result.allocatedSessionCount}/${sessions.length} sessions from itemised payments (incl. bulk £6/£8 splits).`
  );

  if (result.unpaidSessions.length > 0) {
    console.log('\nSessions with no payment allocated:');
    for (const s of result.unpaidSessions) {
      console.log(formatSessionLine(s));
    }
  } else {
    console.log('\nEvery listed session has enough payment allocated.');
  }

  if (result.leftoverPayments.length > 0) {
    console.log(`\nUnused payment balance: ${formatPence(result.overpaidPence)} (possible overpayment or sessions not listed)`);
    for (const p of result.leftoverPayments) {
      console.log(describeLeftover(p));
    }
  } else if (result.overpaidPence === 0) {
    console.log('\nNo leftover payment balance — nothing unallocated.');
  }

  if (result.unpaidSessions.length === 0 && result.overpaidPence === 0) {
    console.log('\n✓ All sessions paid, no overpayment detected.');
  }

  const outstandingPence = result.unpaidSessions.reduce(
    (sum, s) => sum + s.amountPence,
    0
  );
  const timeline = formatTimeline(buildTimeline(sessions, payments), {
    outstandingPence,
    overpaidPence: result.overpaidPence,
  });
  console.log('\n' + timeline);
  writeTimelineFile(timeline);
  console.log('\n(Full timeline also in timeline.txt — run npm run timeline)');
}

try {
  mainHalifaxFlow();
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  console.error(message);
  process.exit(1);
}