import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildSnapshot,
  cheapestWindow,
  consumerPrice,
  fetchDay,
  hourlyPoints,
  nextDate,
  parseSlots,
  priceSlots,
  warsawDate,
  warsawTime,
  createPriceStore,
} from '../src/prices.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, dayRows, fakeFetch, publishedDays } from './fixtures.js';

const config = normalizeConfig({ vat: 0 });
const slots = [
  ...parseSlots(dayRows('2026-12-10')),
  ...parseSlots(dayRows('2026-12-11', () => 400)),
];

test('parseSlots reads the period END of dtime_utc and converts PLN/MWh to PLN/kWh', () => {
  const [first] = parseSlots(dayRows('2026-12-10'));
  assert.equal(new Date(first.start).toISOString(), '2026-12-09T23:00:00.000Z');
  assert.equal(first.market, 0.2);
});

test('Warsaw date and time follow the Polish wall clock', () => {
  assert.equal(warsawDate(Date.parse('2026-12-09T23:30:00Z')), '2026-12-10');
  assert.equal(warsawTime(NOW), '11:00');
  assert.equal(nextDate('2026-12-31'), '2027-01-01');
});

test('the consumer price adds the markup, then the VAT', () => {
  assert.equal(consumerPrice(0.5, { markup: 0.1, vat: 23 }), 0.6 * 1.23);
});

test('the snapshot gives current and next price, day stats and level', () => {
  const snapshot = buildSnapshot(slots, config, NOW);
  assert.equal(snapshot.price, 0.6);
  assert.equal(snapshot.next_price, 0.6);
  assert.equal(snapshot.min, 0.2);
  assert.equal(snapshot.max, 1.2);
  assert.equal(snapshot.level, 'normal');
  assert.equal(snapshot.tomorrow.min, 0.4);
  assert.equal(snapshot.tomorrow.date, '2026-12-11');
});

test('the level is cheap in the cheapest hours and expensive in the peak', () => {
  const night = buildSnapshot(slots, config, Date.parse('2026-12-10T02:00:00Z'));
  const peak = buildSnapshot(slots, config, Date.parse('2026-12-10T17:00:00Z'));
  assert.equal(night.level, 'cheap');
  assert.equal(peak.level, 'expensive');
});

test('the snapshot is null when no slot covers now', () => {
  assert.equal(buildSnapshot(slots, config, Date.parse('2030-01-01T00:00:00Z')), null);
});

test('the cheapest window is the cheapest run of consecutive hours', () => {
  const window = cheapestWindow(priceSlots(slots, config), 3, NOW);
  // Tomorrow is flat at 0.4, cheaper than today's 0.6: it wins.
  assert.equal(window.average, 0.4);
  assert.ok(window.start >= NOW);
  assert.equal(window.end - window.start, 3 * 3_600_000);
});

test('the cheapest window is null when the known prices are too short', () => {
  assert.equal(cheapestWindow(priceSlots(slots.slice(0, 4), config), 3, slots[0].start), null);
});

test('hourlyPoints averages the 15-minute slots', () => {
  const points = hourlyPoints(priceSlots(slots.slice(0, 8), config));
  assert.equal(points.length, 2);
  assert.equal(points[0].v, 0.2);
});

test('fetchDay refuses an HTTP error', async () => {
  const failing = async () => ({ ok: false, status: 503 });
  await assert.rejects(fetchDay('2026-12-10', failing), /503/);
});

test('the store caches the prices and re-reads them when the day changes', async () => {
  let now = NOW;
  const fetchImpl = fakeFetch(publishedDays());
  const store = createPriceStore({ fetchImpl, clock: () => now });
  await store.load();
  assert.equal(fetchImpl.calls.length, 2, 'today and tomorrow');
  now += 60_000;
  await store.load();
  assert.equal(fetchImpl.calls.length, 2, 'served from the cache');
  await store.load({ force: true });
  assert.equal(fetchImpl.calls.length, 4, 'forced');
  now += 24 * 3_600_000;
  await store.load();
  assert.equal(fetchImpl.calls.length, 6, 'a new day');
});

test('the store retries every 10 minutes while tomorrow is awaited in the afternoon', async () => {
  let now = Date.parse('2026-12-10T12:00:00Z');
  const fetchImpl = fakeFetch({ '2026-12-10': dayRows('2026-12-10') });
  const store = createPriceStore({ fetchImpl, clock: () => now });
  await store.load();
  now += 11 * 60_000;
  await store.load();
  assert.equal(fetchImpl.calls.length, 4);
});
