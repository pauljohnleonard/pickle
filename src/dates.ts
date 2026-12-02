export const MONTH_INDEX: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

/** e.g. `wed 25 nov` or `fri 4 sep 2025` */
export function parsePlayedDateLine(line: string, defaultYear: number): Date {
  const match = line.trim().match(
    /^(?:[a-z]{3}\s+)?(\d{1,2})\s+([a-z]+)(?:\s+(\d{4}))?$/i
  );
  if (!match) {
    throw new Error(`Could not parse played line: ${line}`);
  }
  const [, dayStr, monthStr, yearStr] = match;
  const monthKey = monthStr.toLowerCase();
  const month = MONTH_INDEX[monthKey];
  if (month === undefined) {
    throw new Error(`Unknown month in line: ${line}`);
  }
  const day = Number(dayStr);
  if (yearStr) {
    const d = new Date(Number(yearStr), month, day, 12, 0, 0, 0);
    const statedWeekday = weekdayFromPlayedPrefix(line);
    if (statedWeekday !== null && d.getDay() !== statedWeekday) {
      throw new Error(
        `Line "${line}" does not match the calendar for year ${yearStr}`
      );
    }
    return d;
  }

  const statedWeekday = weekdayFromPlayedPrefix(line);
  if (statedWeekday !== null) {
    for (const y of [defaultYear, defaultYear + 1, defaultYear - 1]) {
      const d = new Date(y, month, day, 12, 0, 0, 0);
      if (d.getDate() !== day) continue;
      if (d.getDay() === statedWeekday) return d;
    }
  }

  return new Date(defaultYear, month, day, 12, 0, 0, 0);
}

export function weekdayFromPlayedPrefix(line: string): number | null {
  const m = line.trim().match(/^([a-z]{3})\b/i);
  if (!m) return null;
  const key = m[1]!.toLowerCase();
  const map: Record<string, number> = {
    sun: 0,
    mon: 1,
    tue: 2,
    wed: 3,
    thu: 4,
    fri: 5,
    sat: 6,
  };
  return map[key] ?? null;
}

/** UK date at local noon to avoid DST edge cases. */
export function parseUkDate(input: string): Date {
  const cleaned = input
    .replace(/\u00a0/g, ' ')
    .replace(/\uFFFD/g, '')
    .replace(/^[^\d]+/, '')
    .trim();
  const dmy = cleaned.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    return new Date(Number(y), Number(m) - 1, Number(d), 12, 0, 0, 0);
  }
  const iso = cleaned.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) {
    const [, y, m, d] = iso;
    return new Date(Number(y), Number(m) - 1, Number(d), 12, 0, 0, 0);
  }
  const parsed = new Date(cleaned);
  if (!Number.isNaN(parsed.getTime())) {
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate(), 12, 0, 0, 0);
  }
  throw new Error(`Could not parse date: ${input}`);
}

export function formatUkDate(d: Date): string {
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round(Math.abs(a.getTime() - b.getTime()) / (24 * 60 * 60 * 1000));
}