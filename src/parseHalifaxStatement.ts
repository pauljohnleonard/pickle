import fs from 'node:fs';
import { halifaxConfig } from './config.js';
import { parseUkDate } from './dates.js';
import type { BankTransaction } from './types.js';

function normaliseLine(line: string): string {
  return line.replace(/\u00a0/g, ' ').replace(/\uFEFF/g, '').trim();
}

function parseAmount(raw: string): number {
  const cleaned = raw.replace(/\u00a0/g, ' ').replace(/GBP/i, '').trim();
  const match = cleaned.match(/-?\d+(?:\.\d+)?/);
  if (!match) throw new Error(`Could not parse amount: ${raw}`);
  return Math.round(Number(match[0]) * 100);
}

export function loadHalifaxPicklePayments(filePath: string): BankTransaction[] {
  // Halifax exports use Latin-1 (0xA0 narrow no-break space); UTF-8 mis-decodes those bytes.
  const text = fs.readFileSync(filePath, 'latin1');
  const lines = text.split(/\r?\n/);

  let pendingDate: string | null = null;
  let pendingDesc: string | null = null;
  const txs: BankTransaction[] = [];

  const flush = () => {
    pendingDate = null;
    pendingDesc = null;
  };

  for (const rawLine of lines) {
    const line = normaliseLine(rawLine);
    if (!line) continue;

    if (line.startsWith('Date:')) {
      pendingDate = line.slice('Date:'.length).trim();
      pendingDesc = null;
      continue;
    }
    if (line.startsWith('Description:')) {
      pendingDesc = line.slice('Description:'.length).trim();
      continue;
    }
    if (line.startsWith('Amount:') && pendingDate && pendingDesc) {
      const amountRaw = line.slice('Amount:'.length).trim();
      const upper = pendingDesc.toUpperCase();
      if (upper.includes(halifaxConfig.merchantFilter)) {
        const d = parseUkDate(pendingDate);
        txs.push({
          date: formatIso(d),
          description: pendingDesc,
          amountPence: parseAmount(amountRaw),
          sourceFile: filePath,
        });
      }
      flush();
      continue;
    }
    if (line.startsWith('Balance:')) {
      flush();
    }
  }

  return txs.sort((a, b) => a.date.localeCompare(b.date));
}

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function resolveStatementPath(): string {
  const explicit = halifaxConfig.statementFile;
  if (explicit && fs.existsSync(explicit)) {
    return explicit;
  }
  const matches = fs
    .readdirSync(process.cwd())
    .filter((name) => name.startsWith('Statements') && name.endsWith('.txt'))
    .sort();
  if (matches.length === 0) {
    throw new Error('No Statements*.txt file found in project root');
  }
  return matches[matches.length - 1]!;
}