import { matchWindowDays } from './config.js';
import type { BankTransaction, ReconcileResult, SessionRecord } from './types.js';

function parseIsoDate(s: string): Date {
  const d = new Date(s + 'T12:00:00Z');
  if (Number.isNaN(d.getTime())) {
    throw new Error(`Invalid date: ${s}`);
  }
  return d;
}

function daysBetween(a: Date, b: Date): number {
  return Math.abs(a.getTime() - b.getTime()) / (24 * 60 * 60 * 1000);
}

function normaliseReference(s: string): string {
  return s.toLowerCase().replace(/\s+/g, ' ').trim();
}

function paymentMatchesSession(payment: BankTransaction, session: SessionRecord): boolean {
  const ref = normaliseReference(session.reference);
  if (!ref) return false;

  const desc = normaliseReference(payment.description);
  if (!desc.includes(ref) && !ref.split(' ').every((word) => word.length < 3 || desc.includes(word))) {
    return false;
  }

  const dayGap = daysBetween(parseIsoDate(payment.date), parseIsoDate(session.date));
  if (dayGap > matchWindowDays) return false;

  const paid = Math.abs(payment.amountPence);
  const expected = session.amountPence;
  return paid === expected;
}

export function reconcile(
  sessions: SessionRecord[],
  payments: BankTransaction[]
): ReconcileResult {
  const outbound = payments.filter((p) => p.amountPence < 0);
  const usedPayment = new Set<number>();
  const unpaidSessions: SessionRecord[] = [];
  let matchedCount = 0;

  for (const session of sessions) {
    const idx = outbound.findIndex(
      (p, i) => !usedPayment.has(i) && paymentMatchesSession(p, session)
    );
    if (idx === -1) {
      unpaidSessions.push(session);
    } else {
      usedPayment.add(idx);
      matchedCount++;
    }
  }

  const unmatchedPayments = outbound.filter((_, i) => !usedPayment.has(i));

  return { unpaidSessions, unmatchedPayments, matchedCount };
}