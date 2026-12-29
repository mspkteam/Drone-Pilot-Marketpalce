/** RAS Payment v6 — jobs must END within 21 days of the booking (payment) date. */
export const BOOKING_WINDOW_DAYS = 21;

export const BOOKING_WINDOW_ERROR =
  "Jobs can only be booked up to 21 days in advance. Please choose an earlier date.";

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

function calendarDayUtc(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

function toCalendarDay(value: Date | string): number | null {
  if (typeof value === "string") {
    const trimmed = value.trim();
    const isoDay = trimmed.length >= 10 ? trimmed.slice(0, 10) : trimmed;
    const match = ISO_DATE.exec(isoDay);
    if (match) {
      return calendarDayUtc(Number(match[1]), Number(match[2]), Number(match[3]));
    }
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return calendarDayUtc(
      parsed.getUTCFullYear(),
      parsed.getUTCMonth() + 1,
      parsed.getUTCDate(),
    );
  }
  if (Number.isNaN(value.getTime())) return null;
  return calendarDayUtc(
    value.getUTCFullYear(),
    value.getUTCMonth() + 1,
    value.getUTCDate(),
  );
}

/** Latest selectable project date: today + 21 calendar days, as YYYY-MM-DD. */
export function bookingWindowMaxIsoDate(from: Date = new Date()): string {
  const max = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  max.setDate(max.getDate() + BOOKING_WINDOW_DAYS);
  const year = max.getFullYear();
  const month = String(max.getMonth() + 1).padStart(2, "0");
  const day = String(max.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** True when the end date is on or before bookingDate + 21 calendar days. */
export function isWithinBookingWindow(
  endDate: Date | string | null | undefined,
  bookingDate: Date = new Date(),
): boolean {
  if (endDate == null || endDate === "") return true;
  const endDay = toCalendarDay(endDate);
  const bookingDay = toCalendarDay(bookingDate);
  if (endDay == null || bookingDay == null) return false;
  return endDay - bookingDay <= BOOKING_WINDOW_DAYS;
}

/** Returns the exact error string when outside the window, otherwise null. */
export function validateBookingWindow(
  endDate: Date | string | null | undefined,
  bookingDate: Date = new Date(),
): string | null {
  return isWithinBookingWindow(endDate, bookingDate) ? null : BOOKING_WINDOW_ERROR;
}
