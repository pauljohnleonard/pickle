import fs from 'node:fs';
import { bankCsvColumns, paths } from './config.js';
import { listCsvFiles, parseCsv, rowsToObjects } from './readCsvDir.js';
import type { BankTransaction } from './types.js';

function parseBankAmount(raw: string): number {
  const n = Number(raw.replace(/,/g, ''));
  return Math.round(n * 100);
}

export function loadBankTransactions(): BankTransaction[] {
  const files = listCsvFiles(paths.bankDir);
  const txs: BankTransaction[] = [];

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf-8');
    const objects = rowsToObjects(parseCsv(text));

    for (const row of objects) {
      const date = row[bankCsvColumns.date];
      const amountRaw = row[bankCsvColumns.amount];
      if (!date || amountRaw === undefined || amountRaw === '') continue;

      txs.push({
        date,
        description: row[bankCsvColumns.description] ?? '',
        amountPence: parseBankAmount(amountRaw),
        sourceFile: file,
      });
    }
  }

  return txs;
}