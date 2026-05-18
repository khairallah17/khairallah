/** "2026.03.18" → "2026-03-18" for `<time datetime>` */
export function toIsoDate(display: string): string {
  const [year, month, day] = display.split(".");
  if (!year || !month || !day) return display;
  return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
}
