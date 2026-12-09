import { env } from '../config/env';

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Computes the timezone offset in milliseconds for an IANA timezone at a given UTC instant.
 * Positive means ahead of UTC (e.g., Africa/Addis_Ababa is +10,800,000 ms = +03:00).
 */
function getTimezoneOffsetMs(date: Date, timeZone = env.APP_TIMEZONE): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type: Intl.DateTimeFormatPartTypes): number => {
    const val = parts.find((p) => p.type === type)?.value;
    return val ? Number(val) : 0;
  };

  const hour = getPart('hour') === 24 ? 0 : getPart('hour');
  const asUtc = Date.UTC(
    getPart('year'),
    getPart('month') - 1,
    getPart('day'),
    hour,
    getPart('minute'),
    getPart('second')
  );

  // Truncate sub-second ms from input date for accurate diff
  const truncatedInput = Math.floor(date.getTime() / 1000) * 1000;
  return asUtc - truncatedInput;
}

/**
 * Converts a local calendar date (YYYY-MM-DD) + time-of-day in APP_TIMEZONE into a UTC Date.
 */
function zonedWallTimeToUtc(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
  ms: number,
  timeZone = env.APP_TIMEZONE
): Date {
  const utcGuess = new Date(Date.UTC(year, month - 1, day, hour, minute, second, ms));
  const offset = getTimezoneOffsetMs(utcGuess, timeZone);
  return new Date(utcGuess.getTime() - offset);
}

/**
 * Returns YYYY-MM-DD for a Date instant in APP_TIMEZONE (default Africa/Addis_Ababa).
 */
export function getLocalDateString(date: Date = new Date(), timeZone = env.APP_TIMEZONE): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(date);
}

export function formatDateTimeInAppTimezone(
  date: Date,
  timeZone = env.APP_TIMEZONE
): string {
  return new Intl.DateTimeFormat('en-US', {
    timeZone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

function parseDateParts(dateString: string): { year: number; month: number; day: number } {
  if (!DATE_REGEX.test(dateString)) {
    throw new Error(`Invalid date format "${dateString}". Expected YYYY-MM-DD.`);
  }
  const [year, month, day] = dateString.split('-').map(Number);
  return { year, month, day };
}

function formatDateParts(year: number, month: number, day: number): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function getDayBoundsInUtc(
  dateString?: string,
  timeZone = env.APP_TIMEZONE
): { date: string; startUtc: Date; endUtc: Date } {
  const targetDate = dateString ?? getLocalDateString(new Date(), timeZone);
  const { year, month, day } = parseDateParts(targetDate);

  return {
    date: targetDate,
    startUtc: zonedWallTimeToUtc(year, month, day, 0, 0, 0, 0, timeZone),
    endUtc: zonedWallTimeToUtc(year, month, day, 23, 59, 59, 999, timeZone),
  };
}

/**
 * Computes Monday 00:00:00.000 through Sunday 23:59:59.999 in APP_TIMEZONE.
 */
export function getWeekBoundsInUtc(
  referenceDateString?: string,
  timeZone = env.APP_TIMEZONE
): {
  weekStartDate: string;
  weekEndDate: string;
  startUtc: Date;
  endUtc: Date;
} {
  const targetDate = referenceDateString ?? getLocalDateString(new Date(), timeZone);
  const { year, month, day } = parseDateParts(targetDate);

  const calendarDay = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = calendarDay.getUTCDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;

  const monday = new Date(Date.UTC(year, month - 1, day + diffToMonday));
  const sunday = new Date(Date.UTC(year, month - 1, day + diffToMonday + 6));

  const weekStartDate = formatDateParts(
    monday.getUTCFullYear(),
    monday.getUTCMonth() + 1,
    monday.getUTCDate()
  );
  const weekEndDate = formatDateParts(
    sunday.getUTCFullYear(),
    sunday.getUTCMonth() + 1,
    sunday.getUTCDate()
  );

  return {
    weekStartDate,
    weekEndDate,
    startUtc: zonedWallTimeToUtc(
      monday.getUTCFullYear(),
      monday.getUTCMonth() + 1,
      monday.getUTCDate(),
      0,
      0,
      0,
      0,
      timeZone
    ),
    endUtc: zonedWallTimeToUtc(
      sunday.getUTCFullYear(),
      sunday.getUTCMonth() + 1,
      sunday.getUTCDate(),
      23,
      59,
      59,
      999,
      timeZone
    ),
  };
}

export function getYearBoundsInUtc(
  year?: number,
  timeZone = env.APP_TIMEZONE
): { year: number; startUtc: Date; endUtc: Date } {
  const currentYear = Number(getLocalDateString(new Date(), timeZone).slice(0, 4));
  const targetYear = year ?? currentYear;

  return {
    year: targetYear,
    startUtc: zonedWallTimeToUtc(targetYear, 1, 1, 0, 0, 0, 0, timeZone),
    endUtc: zonedWallTimeToUtc(targetYear, 12, 31, 23, 59, 59, 999, timeZone),
  };
}
