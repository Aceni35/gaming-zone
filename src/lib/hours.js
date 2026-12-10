import { config } from '../config';

const hourFormat = new Intl.DateTimeFormat('en-GB', { timeZone: config.timeZone, hour: 'numeric', hourCycle: 'h23' });

/** The current hour (0–23) in Podgorica, whatever time zone the visitor is in. */
export function venueHour(now = Date.now()) {
  return Number(hourFormat.formatToParts(now).find((p) => p.type === 'hour').value);
}

/** True during the nightly closing (01:00–08:00 Podgorica time by default). */
export function isClosedHours(now = Date.now()) {
  const h = venueHour(now);
  const { closedFromHour: from, openAtHour: to } = config;
  return from < to ? h >= from && h < to : h >= from || h < to;
}

export const openAtLabel = `${String(config.openAtHour).padStart(2, '0')}:00`;
