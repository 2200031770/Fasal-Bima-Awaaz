/**
 * 72-hour PMFBY reporting window calculation.
 * Never shows negative numbers; clamps eventTime so it is never later than now.
 */

export const WINDOW_HOURS = 72;
const HOUR_MS = 60 * 60 * 1000;
const WINDOW_MS = WINDOW_HOURS * HOUR_MS;
const URGENT_MS = 12 * HOUR_MS;

/**
 * Compute event Date from parsed { dayOffset, hour } relative to `now`.
 * Defaults to 6:00 AM if hour is null, and clamps to `now` if in the future.
 */
export function eventTime(whenParsed, now = new Date()) {
  const ref = now instanceof Date ? now : new Date(now);
  const offset = whenParsed && typeof whenParsed.dayOffset === 'number' ? whenParsed.dayOffset : 0;
  const hour = whenParsed && typeof whenParsed.hour === 'number' ? whenParsed.hour : 6;

  const event = new Date(
    ref.getFullYear(),
    ref.getMonth(),
    ref.getDate() - offset,
    hour,
    0,
    0,
    0
  );

  if (event.getTime() > ref.getTime()) {
    return new Date(ref.getTime());
  }
  return event;
}

/**
 * Compute deadline, remaining time, and urgency status.
 * status: "ok" (> 12 h), "urgent" (<= 12 h and > 0), "expired" (<= 0).
 */
export function getCountdown(eventDate, now = new Date()) {
  const start = eventDate instanceof Date ? eventDate : new Date(eventDate);
  const ref = now instanceof Date ? now : new Date(now);
  const deadline = new Date(start.getTime() + WINDOW_MS);
  const remainingMs = Math.max(0, deadline.getTime() - ref.getTime());

  const totalMinutes = Math.floor(remainingMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  let status = 'ok';
  if (remainingMs <= 0) {
    status = 'expired';
  } else if (remainingMs <= URGENT_MS) {
    status = 'urgent';
  }

  return {
    eventTime: start,
    deadline,
    remainingMs,
    hours,
    minutes,
    status,
  };
}

export function formatLeft(countdownOrEvent, now = new Date()) {
  const info =
    countdownOrEvent && typeof countdownOrEvent.hours === 'number'
      ? countdownOrEvent
      : getCountdown(countdownOrEvent, now);
  return `${info.hours} h ${info.minutes} min`;
}
