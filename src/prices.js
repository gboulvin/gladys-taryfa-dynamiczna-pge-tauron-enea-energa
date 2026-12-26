// -----------------------------------------------------------------------------
// Polish day-ahead electricity prices (the basis of the dynamic tariffs of
// PGE, Tauron, Enea, Energa...), read from the open API of PSE, the national
// grid operator: the "RCE" market price, in PLN/MWh, one value per 15 minutes,
// published for the next day in the early afternoon. No account, no key.
//
// Pure functions: the network call takes an injectable `fetchImpl`, so the
// tests never touch the network.
// -----------------------------------------------------------------------------

export const API_URL = 'https://api.raporty.pse.pl/api/rce-pln';
export const TIME_ZONE = 'Europe/Warsaw';
export const SLOT_MS = 15 * 60 * 1000;

export const LEVELS = { CHEAP: 'cheap', NORMAL: 'normal', EXPENSIVE: 'expensive' };

// Formatters are built once and reused: each holds native memory the garbage
// collector does not see, so one per call grows the container's memory.
const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const timeParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/** `YYYY-MM-DD` of an instant, on the Polish wall clock. */
export function warsawDate(instant) {
  return dateParts.format(instant);
}

/** `HH:MM` of an instant, on the Polish wall clock. */
export function warsawTime(instant) {
  return timeParts.format(instant);
}

/** The Polish calendar day after `YYYY-MM-DD`. */
export function nextDate(date) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

/**
 * Fetch the slots of one Polish business day. Resolves `[]` when the day is
 * not published yet. Slots: `{ start (ms), end (ms), market }`, market price in
 * PLN/kWh.
 */
export async function fetchDay(date, fetchImpl = fetch) {
  const url = `${API_URL}?$filter=${encodeURIComponent(`business_date eq '${date}'`)}`;
  const response = await fetchImpl(url, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) {
    throw new Error(`PSE API answered HTTP ${response.status}`);
  }
  const body = await response.json();
  return parseSlots(body.value);
}

/** Convert the API rows into sorted slots (the row `dtime_utc` is the END of the period). */
export function parseSlots(rows = []) {
  return rows
    .map((row) => {
      // `dtime_utc` marks the end of the 15 minutes the price applies to.
      const end = Date.parse(`${row.dtime_utc.replace(' ', 'T')}Z`);
      return { start: end - SLOT_MS, end, market: Number(row.rce_pln) / 1000 };
    })
    .filter((slot) => Number.isFinite(slot.start) && Number.isFinite(slot.market))
    .sort((a, b) => a.start - b.start);
}

/** Price the consumer pays, in PLN/kWh: (market + markup) * (1 + VAT). */
export function consumerPrice(market, config) {
  return (market + config.markup) * (1 + config.vat / 100);
}

/** Round a price to 4 decimals (0.0001 PLN/kWh) for display and states. */
export function round(value) {
  return Math.round(value * 10_000) / 10_000;
}

/** Apply the user's markup and VAT to every slot (`price` added). */
export function priceSlots(slots, config) {
  return slots.map((slot) => ({ ...slot, price: consumerPrice(slot.market, config) }));
}

/** The slot covering `now`, if any. */
export function slotAt(slots, now) {
  return slots.find((slot) => slot.start <= now && now < slot.end);
}

function thresholdPrice(sortedPrices, count) {
  return sortedPrices[Math.min(sortedPrices.length, Math.max(1, count)) - 1];
}

function dayStats(day, date) {
  const prices = day.map((slot) => slot.price);
  return {
    date,
    min: round(Math.min(...prices)),
    max: round(Math.max(...prices)),
    average: round(prices.reduce((sum, p) => sum + p, 0) / prices.length),
  };
}

/**
 * Snapshot of the prices at `now`: current and next price, today's min / max /
 * average and the level (cheap / normal / expensive) of the current slot,
 * relative to the other slots of the same Polish day.
 * Returns `null` when no slot covers `now`.
 */
export function buildSnapshot(slots, config, now = Date.now()) {
  const priced = priceSlots(slots, config);
  const current = slotAt(priced, now);
  if (!current) {
    return null;
  }
  const today = warsawDate(now);
  const day = priced.filter((slot) => warsawDate(slot.start) === today);
  const prices = day.map((slot) => slot.price);
  const { min, max, average } = dayStats(day, today);
  const ascending = [...prices].sort((a, b) => a - b);
  // Slots per hour comes from the data (4 for 15-minute prices).
  const perHour = day.length >= 48 ? day.length / 24 : 4;
  const cheapMax = thresholdPrice(ascending, Math.round(config.cheap_hours * perHour));
  const expensiveMin = thresholdPrice(
    [...ascending].reverse(),
    Math.round(config.expensive_hours * perHour),
  );
  let level = LEVELS.NORMAL;
  if (current.price <= cheapMax) {
    level = LEVELS.CHEAP;
  } else if (current.price >= expensiveMin) {
    level = LEVELS.EXPENSIVE;
  }
  const next = priced.find((slot) => slot.start >= current.end);
  const tomorrow = priced.filter((slot) => warsawDate(slot.start) === nextDate(today));
  return {
    now,
    date: today,
    price: round(current.price),
    market: round(current.market),
    level,
    next_price: next ? round(next.price) : null,
    min,
    max,
    average,
    tomorrow: tomorrow.length > 0 ? dayStats(tomorrow, nextDate(today)) : null,
    slots: priced,
  };
}

/**
 * Cheapest window of `hours` consecutive hours that ends after `now`
 * (a window already started counts from its remaining part, never in the
 * past). Resolves `null` when the known prices do not cover that duration.
 */
export function cheapestWindow(slots, hours, now = Date.now()) {
  const size = Math.max(1, Math.round((hours * 3_600_000) / SLOT_MS));
  const upcoming = slots.filter((slot) => slot.end > now);
  let best = null;
  for (let i = 0; i + size <= upcoming.length; i++) {
    const window = upcoming.slice(i, i + size);
    const contiguous = window.every((slot, j) => j === 0 || slot.start === window[j - 1].end);
    if (!contiguous) {
      continue;
    }
    const average = window.reduce((sum, slot) => sum + slot.price, 0) / size;
    if (!best || average < best.average) {
      best = { start: window[0].start, end: window.at(-1).end, average };
    }
  }
  return best && { ...best, average: round(best.average) };
}

/** Hourly averages of the slots, for compact charts: `[{ t: ISO, v }]`. */
export function hourlyPoints(slots) {
  const byHour = new Map();
  for (const slot of slots) {
    const hour = Math.floor(slot.start / 3_600_000) * 3_600_000;
    byHour.set(hour, [...(byHour.get(hour) ?? []), slot.price]);
  }
  return [...byHour].map(([hour, values]) => ({
    t: new Date(hour).toISOString(),
    v: round(values.reduce((sum, v) => sum + v, 0) / values.length),
  }));
}

/**
 * Prices cache: today and tomorrow, re-read when the day changes, every
 * hour, or every 10 minutes while tomorrow is still awaited (published in the
 * early afternoon).
 */
export function createPriceStore({ fetchImpl = fetch, clock = Date.now } = {}) {
  let cache = null;

  return {
    async load({ force = false } = {}) {
      const now = clock();
      const today = warsawDate(now);
      const hour = Number(warsawTime(now).slice(0, 2));
      const ttl = cache && !cache.hasTomorrow && hour >= 12 ? 10 * 60_000 : 60 * 60_000;
      if (!force && cache && cache.date === today && now - cache.at < ttl) {
        return cache.slots;
      }
      const [todaySlots, tomorrowSlots] = await Promise.all([
        fetchDay(today, fetchImpl),
        fetchDay(nextDate(today), fetchImpl),
      ]);
      cache = {
        at: now,
        date: today,
        hasTomorrow: tomorrowSlots.length > 0,
        slots: [...todaySlots, ...tomorrowSlots],
      };
      return cache.slots;
    },
  };
}
