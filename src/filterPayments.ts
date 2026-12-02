import { halifaxConfig } from './config.js';
import type { BankTransaction, SessionRecord } from './types.js';

function cutoffDate(): string {
  return halifaxConfig.cutoffDateIso;
}

export function filterSessionsByCutoff(
  sessions: SessionRecord[]
): { inScope: SessionRecord[]; ignored: SessionRecord[] } {
  const cut = cutoffDate();
  const inScope: SessionRecord[] = [];
  const ignored: SessionRecord[] = [];
  for (const s of sessions) {
    if (s.date < cut) {
      ignored.push(s);
    } else {
      inScope.push(s);
    }
  }
  return { inScope, ignored };
}

export function filterPaymentsByCutoff(
  payments: BankTransaction[]
): { inScope: BankTransaction[]; ignored: BankTransaction[] } {
  const cut = cutoffDate();
  const inScope: BankTransaction[] = [];
  const ignored: BankTransaction[] = [];
  for (const p of payments) {
    if (p.date < cut) {
      ignored.push(p);
    } else {
      inScope.push(p);
    }
  }
  return { inScope, ignored };
}

export function formatCutoffUk(): string {
  const [y, m, d] = cutoffDate().split('-');
  return `${d}/${m}/${y}`;
}