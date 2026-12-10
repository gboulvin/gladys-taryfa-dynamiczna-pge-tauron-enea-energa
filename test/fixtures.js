// Shared test helpers: a fake PSE API, no network.
import { createPriceStore } from '../src/prices.js';

// 10 December 2026, 11:00 in Warsaw (UTC+1): a winter day.
export const NOW = Date.parse('2026-12-10T10:00:00Z');

const HOUR = 3_600_000;

// Market price in PLN/MWh for the hour of the day (Warsaw): cheap at night
// (200), expensive in the evening peak (1200), 600 otherwise.
export function marketForHour(hour) {
  if (hour < 6) return 200;
  if (hour >= 17 && hour < 21) return 1200;
  return 600;
}

/** The 96 API rows of a Warsaw winter day (UTC+1), `dtime_utc` = period end. */
export function dayRows(date, market = marketForHour) {
  const startUtc = Date.parse(`${date}T00:00:00Z`) - HOUR;
  return Array.from({ length: 96 }, (_, i) => {
    const end = new Date(startUtc + (i + 1) * 900_000);
    return {
      dtime_utc: end.toISOString().slice(0, 19).replace('T', ' '),
      rce_pln: market(Math.floor(i / 4)),
    };
  });
}

/** A fetch answering with the given days (`{ 'YYYY-MM-DD': rows }`), counting calls. */
export function fakeFetch(days) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const date = decodeURIComponent(url).match(/business_date eq '([\d-]+)'/)[1];
    return { ok: true, status: 200, json: async () => ({ value: days[date] ?? [] }) };
  };
  impl.calls = calls;
  return impl;
}

export const publishedDays = () => ({
  '2026-12-10': dayRows('2026-12-10'),
  '2026-12-11': dayRows('2026-12-11', () => 400),
});

export const storeFor = (days, clock = Date.now) =>
  createPriceStore({ fetchImpl: fakeFetch(days), clock });
