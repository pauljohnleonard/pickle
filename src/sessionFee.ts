const FEE_PENCE = {
  mon: 600,
  wed: 600,
  fri: 800,
} as const;

export function feePenceForWeekday(day: number): number | null {
  if (day === 1) return FEE_PENCE.mon;
  if (day === 3) return FEE_PENCE.wed;
  if (day === 5) return FEE_PENCE.fri;
  return null;
}

export function feeLabelForWeekday(day: number): string {
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const fee = feePenceForWeekday(day);
  if (fee === null) {
    return `${names[day]} (unexpected — only Mon/Wed £6, Fri £8)`;
  }
  return `${names[day]} (£${(fee / 100).toFixed(0)})`;
}