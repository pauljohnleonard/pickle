import { halifaxConfig } from './config.js';
import {
  MONTH_INDEX,
  formatUkDate,
  parsePlayedDateLine,
  parseUkDate,
  weekdayFromPlayedPrefix,
} from './dates.js';
import { feeLabelForWeekday, feePenceForWeekday } from './sessionFee.js';
import type { SessionRecord } from './types.js';

const WEEKDAY_LINE = /^(mon|tue|wed|thu|fri|sat|sun)\b/i;
const OUTING_LINE =
  /^([a-z][a-z-]*)\s+(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?\s+(\d+(?:\.\d+)?)\s*$/i;

export function isWeekdaySessionLine(line: string): boolean {
  return WEEKDAY_LINE.test(line.trim());
}

export function isOutingLine(line: string): boolean {
  return OUTING_LINE.test(line.trim()) && !isWeekdaySessionLine(line);
}

function formatIso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseOutingLine(line: string): SessionRecord {
  const m = line.trim().match(OUTING_LINE);
  if (!m) {
    throw new Error(`Could not parse outing line: ${line}`);
  }
  const [, label, dayStr, monthStr, yearStr, poundsStr] = m;
  const month = MONTH_INDEX[monthStr!.toLowerCase()];
  if (month === undefined) {
    throw new Error(`Unknown month in line: ${line}`);
  }
  const year = yearStr ? Number(yearStr) : halifaxConfig.defaultSessionYear;
  const d = new Date(year, month, Number(dayStr), 12, 0, 0, 0);
  if (d.getDate() !== Number(dayStr)) {
    throw new Error(`Invalid date in line: ${line}`);
  }

  const labelPretty = label!.trim().replace(/\b\w/g, (c) => c.toUpperCase());

  return {
    date: formatIso(d),
    description: `Outing (${labelPretty})`,
    amountPence: Math.round(Number(poundsStr) * 100),
    reference: label!.toLowerCase(),
    sourceFile: halifaxConfig.playedFile,
  };
}

function parseWeekdaySessionLine(line: string): SessionRecord {
  const statedWeekday = weekdayFromPlayedPrefix(line);

  let d: Date;
  try {
    d = parsePlayedDateLine(line, halifaxConfig.defaultSessionYear);
  } catch {
    d = parseUkDate(line.split(/\s+/)[0]!);
  }

  const calendarDay = d.getDay();
  if (statedWeekday !== null && statedWeekday !== calendarDay) {
    throw new Error(
      `${line} is ${feeLabelForWeekday(statedWeekday)} but ${formatUkDate(d)} is ${feeLabelForWeekday(calendarDay)} — check date or add a year`
    );
  }

  const fee =
    statedWeekday !== null
      ? feePenceForWeekday(statedWeekday)
      : feePenceForWeekday(calendarDay);
  if (fee === null) {
    throw new Error(`Expected Mon/Wed/Fri session; got ${feeLabelForWeekday(calendarDay)}`);
  }

  return {
    date: formatIso(d),
    description: `Played (${feeLabelForWeekday(statedWeekday ?? calendarDay)})`,
    amountPence: fee,
    reference: formatUkDate(d),
    sourceFile: halifaxConfig.playedFile,
  };
}

export function parsePlayedLine(line: string): SessionRecord {
  if (isWeekdaySessionLine(line)) {
    return parseWeekdaySessionLine(line);
  }
  if (isOutingLine(line)) {
    return parseOutingLine(line);
  }
  throw new Error(
    `Unrecognised line: ${line} — use \`wed 25 nov\` or \`wells 2 dec 8\``
  );
}