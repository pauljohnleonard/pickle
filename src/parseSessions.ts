import fs from 'node:fs';
import { sessionCsvColumns, paths } from './config.js';
import { listCsvFiles, parseCsv, rowsToObjects } from './readCsvDir.js';
import type { SessionRecord } from './types.js';

function parseAmountPence(row: Record<string, string>): number {
  const pence = row[sessionCsvColumns.amountPence];
  if (pence) {
    return Math.round(Number(pence));
  }
  const pounds = row['amount'];
  if (pounds) {
    return Math.round(Number(pounds) * 100);
  }
  throw new Error('Session row missing amount_pence or amount');
}

export function loadSessions(): SessionRecord[] {
  const files = listCsvFiles(paths.sessionsDir);
  const sessions: SessionRecord[] = [];

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf-8');
    const objects = rowsToObjects(parseCsv(text));

    for (const row of objects) {
      if (!row[sessionCsvColumns.date]) continue;
      sessions.push({
        date: row[sessionCsvColumns.date],
        description: row[sessionCsvColumns.description] ?? '',
        amountPence: parseAmountPence(row),
        reference: row[sessionCsvColumns.reference] ?? row[sessionCsvColumns.description] ?? '',
        sourceFile: file,
      });
    }
  }

  return sessions;
}