import fs from 'node:fs';
import type { BankTransaction, SessionRecord } from './types.js';

type TimelineRow = {
  date: string;
  kind: 'played' | 'payment';
  amountPence: number;
  label: string;
};

function sessionLabel(description: string): string {
  const outing = description.match(/^Outing \((.+)\)$/);
  if (outing) return `${outing[1]} outing`;
  return description.replace(/^Played /, '');
}

function isoDisplay(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export function buildTimeline(
  sessions: SessionRecord[],
  payments: BankTransaction[]
): TimelineRow[] {
  const rows: TimelineRow[] = [];

  for (const s of sessions) {
    rows.push({
      date: s.date,
      kind: 'played',
      amountPence: s.amountPence,
      label: sessionLabel(s.description),
    });
  }

  for (const p of payments) {
    rows.push({
      date: p.date,
      kind: 'payment',
      amountPence: Math.abs(p.amountPence),
      label: `£${(Math.abs(p.amountPence) / 100).toFixed(2)}`,
    });
  }

  rows.sort((a, b) => {
    const byDate = a.date.localeCompare(b.date);
    if (byDate !== 0) return byDate;
    return a.kind === 'played' ? -1 : 1;
  });

  return rows;
}

export type TimelineSummary = {
  outstandingPence: number;
  overpaidPence: number;
};

export function formatTimeline(
  rows: TimelineRow[],
  summary?: TimelineSummary
): string {
  const lines: string[] = [
    'Chronological timeline — played sessions and FROME INDOOR PICKLEBALL payments',
    '',
    'Date        Type      Amount   Detail',
    '----------  --------  -------  ----------------------------------------',
  ];

  for (const r of rows) {
    const type = r.kind === 'played' ? 'PLAYED  ' : 'PAYMENT ';
    const amount =
      r.kind === 'played'
        ? `£${(r.amountPence / 100).toFixed(2)}`
        : r.label.startsWith('£')
          ? r.label.split(' ')[0]!
          : `£${(r.amountPence / 100).toFixed(2)}`;
    let detail = r.label;
    if (r.kind === 'payment') {
      detail = r.label.replace(/^£[\d.]+/, '').trim();
      if (!detail) detail = 'FROME INDOOR PICKLEBALL';
    }
    lines.push(
      `${isoDisplay(r.date)}  ${type}  ${amount.padStart(7)}  ${detail}`.trimEnd()
    );
  }

  const played = rows.filter((r) => r.kind === 'played');
  const pay = rows.filter((r) => r.kind === 'payment');
  const playedTotal = played.reduce((s, r) => s + r.amountPence, 0);
  const payTotal = pay.reduce((s, r) => s + r.amountPence, 0);

  lines.push(
    '',
    `Summary: ${played.length} played/outing row(s) = £${(playedTotal / 100).toFixed(2)}  |  ${pay.length} payment(s) = £${(payTotal / 100).toFixed(2)}`
  );

  if (summary) {
    lines.push(
      `Outstanding (sessions still to pay): £${(summary.outstandingPence / 100).toFixed(2)}`
    );
    if (summary.overpaidPence > 0) {
      lines.push(
        `Unallocated payment balance: £${(summary.overpaidPence / 100).toFixed(2)}`
      );
    }
    const net = summary.outstandingPence - summary.overpaidPence;
    if (net > 0) {
      lines.push(`Net you owe: £${(net / 100).toFixed(2)}`);
    } else if (net < 0) {
      lines.push(`Net credit (paid ahead): £${((-net) / 100).toFixed(2)}`);
    } else if (summary.outstandingPence === 0 && summary.overpaidPence === 0) {
      lines.push('Net: balanced');
    }
  }

  return lines.join('\n');
}

export function writeTimelineFile(contents: string, path = 'timeline.txt'): void {
  fs.writeFileSync(path, contents + '\n', 'utf-8');
}