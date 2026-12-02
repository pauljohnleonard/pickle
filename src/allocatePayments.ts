import { daysBetween } from './dates.js';
import type { BankTransaction, SessionRecord } from './types.js';

export type PaymentPool = BankTransaction & { remainingPence: number };

export type AllocationResult = {
  unpaidSessions: SessionRecord[];
  leftoverPayments: PaymentPool[];
  overpaidPence: number;
  allocatedSessionCount: number;
};

/** Payment may fall on the session day or up to this many days later. */
const PAYMENT_MAX_DAYS_AFTER = 21;

function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y!, m! - 1, d!, 12, 0, 0, 0);
}

function paymentWindow(payment: BankTransaction, session: SessionRecord): boolean {
  const p = isoToDate(payment.date);
  const s = isoToDate(session.date);
  const daysAfterPayment = (p.getTime() - s.getTime()) / (24 * 60 * 60 * 1000);
  return daysAfterPayment >= 0 && daysAfterPayment <= PAYMENT_MAX_DAYS_AFTER;
}

export function allocatePaymentsToSessions(
  sessions: SessionRecord[],
  payments: BankTransaction[]
): AllocationResult {
  const pools: PaymentPool[] = payments.map((p) => ({
    ...p,
    remainingPence: Math.abs(p.amountPence),
  }));

  const unpaidSessions: SessionRecord[] = [];
  let allocatedSessionCount = 0;

  for (const session of sessions) {
    let need = session.amountPence;

    const sessionDate = isoToDate(session.date);
    const candidates = pools
      .filter((p) => p.remainingPence > 0 && paymentWindow(p, session))
      .sort((a, b) => {
        const da = daysBetween(isoToDate(a.date), sessionDate);
        const db = daysBetween(isoToDate(b.date), sessionDate);
        return da - db;
      });

    for (const pool of candidates) {
      if (need <= 0) break;
      const take = Math.min(need, pool.remainingPence);
      pool.remainingPence -= take;
      need -= take;
    }

    if (need > 0) {
      unpaidSessions.push(session);
    } else {
      allocatedSessionCount++;
    }
  }

  const leftoverPayments = pools.filter((p) => p.remainingPence > 0);
  const overpaidPence = leftoverPayments.reduce((sum, p) => sum + p.remainingPence, 0);

  return {
    unpaidSessions,
    leftoverPayments,
    overpaidPence,
    allocatedSessionCount,
  };
}

function isoDisplay(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function describeLeftover(pool: PaymentPool): string {
  const original = Math.abs(pool.amountPence);
  const used = original - pool.remainingPence;
  const display = isoDisplay(pool.date);
  if (used === 0) {
    return `  ${display}  full ${(pool.remainingPence / 100).toFixed(2)} unused  (${pool.description.slice(0, 50)}…)`;
  }
  return `  ${display}  ${(pool.remainingPence / 100).toFixed(2)} left of ${(original / 100).toFixed(2)}  (${pool.description.slice(0, 50)}…)`;
}

export function formatSessionLine(s: SessionRecord): string {
  return `  ${isoDisplay(s.date)}  £${(s.amountPence / 100).toFixed(2)}  ${s.description}`;
}