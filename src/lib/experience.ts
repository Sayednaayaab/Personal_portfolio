import { useEffect, useState } from 'react';

/**
 * Experience is always calculated in the visitor's browser from the start date in
 * src/data/developer.ts, so it is correct on every visit without editing or redeploying.
 */

/**
 * Parses "YYYY-MM-DD" as a local calendar date. (new Date("YYYY-MM-DD") means midnight UTC,
 * which is still the previous day in time zones west of UTC and would skew the month count.)
 */
export function parseLocalDate(iso: string): Date {
  const [y, m = 1, d = 1] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Whole months completed between two dates. A month counts once the same day of the month is
 * reached (1 Apr → 1 May = 1 month); if the start day doesn't exist in the current month
 * (e.g. the 31st), the month's last day counts.
 */
export function monthsBetween(from: Date, to: Date): number {
  let months = (to.getFullYear() - from.getFullYear()) * 12 + (to.getMonth() - from.getMonth());
  const lastDayOfMonth = new Date(to.getFullYear(), to.getMonth() + 1, 0).getDate();
  if (to.getDate() < Math.min(from.getDate(), lastDayOfMonth)) months -= 1;
  return Math.max(0, months);
}

/** Completed experience since `start`, split into years and months */
export function experienceDuration(start: string, now: Date = new Date()) {
  const months = monthsBetween(parseLocalDate(start), now);
  return { months, years: Math.floor(months / 12), remainder: months % 12 };
}

/** "3 mos", "1 yr", "1 yr 4 mos", "2 yrs 1 mo"; "< 1 mo" in the first month */
export function formatDuration(start: string, now: Date = new Date()): string {
  const { months, years, remainder } = experienceDuration(start, now);
  if (months < 1) return '< 1 mo';
  const parts: string[] = [];
  if (years) parts.push(`${years} yr${years === 1 ? '' : 's'}`);
  if (remainder) parts.push(`${remainder} mo${remainder === 1 ? '' : 's'}`);
  return parts.join(' ');
}

/** Professional experience since `start`, as a short value + label for stat tiles */
export function experienceSince(start: string, now: Date = new Date()) {
  const { months, years } = experienceDuration(start, now);
  if (months < 1) return { value: '< 1 mo', label: 'Professional Experience' };
  if (months < 12) return { value: `${months} mo${months === 1 ? '' : 's'}`, label: 'Professional Experience' };
  return { value: `${years}+`, label: years === 1 ? 'Year Experience' : 'Years Experience' };
}

/** "Apr 2026" from "2026-04-01" */
export function formatMonthYear(iso: string): string {
  return parseLocalDate(iso).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

/**
 * Today's date that re-renders the component at local midnight, so a tab left open across a
 * month boundary still updates.
 */
export function useToday(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    const now = new Date();
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
    const timer = window.setTimeout(() => setToday(new Date()), nextMidnight.getTime() - now.getTime());
    return () => window.clearTimeout(timer);
  }, [today]);
  return today;
}
