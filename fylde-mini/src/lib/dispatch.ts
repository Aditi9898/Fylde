/**
 * PART 2 - implement this.
 *
 * Return the UK calendar date ("YYYY-MM-DD") on which an order that our
 * prescriber approved at `approvedAt` will be dispatched by the pharmacy.
 *
 * Rules:
 *  - The pharmacy dispatches Monday to Friday only.
 *  - Orders approved BEFORE 12:00 (midday) UK time on a dispatch day go out
 *    the same day. At 12:00 or later, they go out on the next dispatch day.
 *  - `closures` lists extra closed dates ("YYYY-MM-DD", UK dates), e.g. bank
 *    holidays and Christmas. A closed date is never a dispatch day.
 *  - "UK time" means Europe/London, so remember GMT in winter and BST
 *    (GMT+1) in summer. The server itself runs in UTC.
 *
 * You may not add new npm dependencies for this part.
 */
export function nextDispatchDate(
  approvedAt: Date,
  closures: string[] = [],
): string {
  const uk = ukDateAndHour(approvedAt);
  const closed = new Set(closures);

  // Work on the calendar date at UTC midnight, so no clock change can affect it
  const day = new Date(`${uk.date}T00:00:00Z`);
  if (uk.hour >= CUTOFF_HOUR) day.setUTCDate(day.getUTCDate() + 1);

  while (!isDispatchDay(day, closed)) day.setUTCDate(day.getUTCDate() + 1);
  return isoDate(day);
}

const CUTOFF_HOUR = 12;

const ukFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Europe/London",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

/** The calendar date and hour (0-23) on a UK clock at the given moment. */
function ukDateAndHour(instant: Date): { date: string; hour: number } {
  const parts = Object.fromEntries(
    ukFormat.formatToParts(instant).map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    hour: Number(parts.hour),
  };
}

function isDispatchDay(day: Date, closed: Set<string>): boolean {
  const weekday = day.getUTCDay(); // 0 = Sunday, 6 = Saturday
  return weekday !== 0 && weekday !== 6 && !closed.has(isoDate(day));
}

function isoDate(day: Date): string {
  return day.toISOString().slice(0, 10);
}