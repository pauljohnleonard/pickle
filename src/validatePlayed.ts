import fs from 'node:fs';
import { formatUkDate } from './dates.js';
import { isOutingLine, parsePlayedLine } from './parsePlayedLine.js';
import { weekdayFromPlayedPrefix } from './dates.js';

const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export type LineValidation = {
  line: string;
  ukDate: string;
  stated: string;
  calendar: string;
  ok: boolean;
  detail: string;
};

export function validatePlayedFile(filePath: string): LineValidation[] {
  const text = fs.readFileSync(filePath, 'utf-8');
  const results: LineValidation[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\uFEFF/g, '').trim();
    if (!line || line.startsWith('#')) continue;

    const session = parsePlayedLine(line);
    const d = new Date(
      Number(session.date.slice(0, 4)),
      Number(session.date.slice(5, 7)) - 1,
      Number(session.date.slice(8, 10)),
      12,
      0,
      0,
      0
    );
    const calendar = DAY_SHORT[d.getDay()]!;

    if (isOutingLine(line)) {
      results.push({
        line,
        ukDate: formatUkDate(d),
        stated: '—',
        calendar,
        ok: true,
        detail: session.description,
      });
      continue;
    }

    const stated = weekdayFromPlayedPrefix(line);
    const ok = stated === null || stated === d.getDay();
    results.push({
      line,
      ukDate: formatUkDate(d),
      stated: stated !== null ? DAY_SHORT[stated]! : '?',
      calendar,
      ok,
      detail: session.description,
    });
  }

  return results;
}

export function printPlayedValidation(filePath: string): number {
  const rows = validatePlayedFile(filePath);
  console.log('Played / outings\n');
  console.log('Line                 Resolved   Stated  Calendar  Notes');
  for (const r of rows) {
    const mark = r.ok ? '' : '  ← MISMATCH';
    const notes = isOutingLine(r.line) ? r.detail : '';
    console.log(
      `${r.line.padEnd(20)} ${r.ukDate}   ${r.stated.padEnd(5)}  ${r.calendar}  ${notes}${mark}`
    );
  }
  const bad = rows.filter((r) => !r.ok).length;
  const outings = rows.filter((r) => isOutingLine(r.line)).length;
  const sessions = rows.length - outings;
  if (bad > 0) {
    console.log(`\n${bad} weekday line(s) do not match the calendar — fix or add a year.`);
    return bad;
  }
  console.log(
    `\n${sessions} session line(s)${outings > 0 ? `, ${outings} outing line(s)` : ''} — all OK.`
  );
  return 0;
}