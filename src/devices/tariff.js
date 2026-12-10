// -----------------------------------------------------------------------------
// Device type: DYNAMIC TARIFF (Poland).
//
// One virtual device carrying the current electricity price and its context.
// It is polled: each poll refreshes the (cached) day-ahead prices, publishes
// the states, and fires the scene triggers when something changed.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
  DEVICE_POLL_FREQUENCIES,
} from '@gladysassistant/integration-sdk';
import { buildSnapshot, createPriceStore, LEVELS } from '../prices.js';

const DEVICE_TYPE = 'tariff';
const PLATFORM_DEVICE_ID = 'pse-rce-poland';

export const PRICE_LEVEL_CHANGED_TRIGGER = 'price_level_changed';
export const TOMORROW_PRICES_TRIGGER = 'tomorrow_prices_published';

export const tariffIds = (gladys) => gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);

const logger = createLogger({ name: DEVICE_TYPE });

const HEARTBEAT_MS = 30 * 60 * 1000;

export const FEATURE = {
  PRICE: 'price',
  NEXT_PRICE: 'next-price',
  MIN_PRICE: 'min-price',
  MAX_PRICE: 'max-price',
  AVERAGE_PRICE: 'average-price',
  CHEAP: 'cheap',
  EXPENSIVE: 'expensive',
};

// Prices can be negative on the day-ahead market.
const priceFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.CURRENCY,
  type: DEVICE_FEATURE_TYPES.CURRENCY.DECIMAL,
  min: -10,
  max: 10,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

const flagFeature = (ids, key, name) => ({
  name,
  external_id: ids.feature(key),
  category: DEVICE_FEATURE_CATEGORIES.SWITCH,
  type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
  min: 0,
  max: 1,
  read_only: true,
  has_feedback: false,
  keep_history: true,
});

// Shared by the poller, the manifest action, the scene actions and the widget.
let priceStore = createPriceStore();
export const getPriceStore = () => priceStore;
/** Replace the prices source (tests inject a fake network). */
export function setPriceStore(store) {
  priceStore = store;
}

// What the triggers last announced (null until the first successful refresh,
// so a restart never fires a trigger for a state that did not change).
let lastLevel = null;
let announcedTomorrow = null;
// Latest snapshot, read by the widget.
let lastSnapshot = null;

export function getSnapshot() {
  return lastSnapshot;
}

/** Forget the in-memory state (tests). */
export function resetTariffState() {
  lastLevel = null;
  announcedTomorrow = null;
  lastSnapshot = null;
}

/**
 * Read the prices, publish the states and, with `emit`, fire the triggers
 * on a change. A scene action refreshes with `emit: false`: firing an event
 * as a consequence of a received action could loop through a scene.
 * Resolves the snapshot, `null` when the prices do not cover now.
 */
export async function refreshTariff(gladys, config, { emit = true, force = false } = {}) {
  const slots = await priceStore.load({ force });
  const snapshot = buildSnapshot(slots, config);
  if (!snapshot) {
    logger.warn('No published price covers the current time');
    return null;
  }
  lastSnapshot = snapshot;
  const ids = tariffIds(gladys);
  const states = [
    [FEATURE.PRICE, snapshot.price],
    [FEATURE.MIN_PRICE, snapshot.min],
    [FEATURE.MAX_PRICE, snapshot.max],
    [FEATURE.AVERAGE_PRICE, snapshot.average],
    [FEATURE.CHEAP, snapshot.level === LEVELS.CHEAP ? 1 : 0],
    [FEATURE.EXPENSIVE, snapshot.level === LEVELS.EXPENSIVE ? 1 : 0],
  ];
  if (snapshot.next_price !== null) {
    states.push([FEATURE.NEXT_PRICE, snapshot.next_price]);
  }
  await gladys.publishChangedStates(
    states.map(([key, state]) => ({ device_feature_external_id: ids.feature(key), state })),
    { heartbeat: HEARTBEAT_MS },
  );
  if (emit) {
    await fireTriggers(gladys, snapshot);
  }
  return snapshot;
}

async function fireTriggers(gladys, snapshot) {
  const initialized = lastLevel !== null;
  const previousLevel = lastLevel;
  lastLevel = snapshot.level;
  if (initialized && previousLevel !== snapshot.level) {
    await gladys.publishSceneEvent(PRICE_LEVEL_CHANGED_TRIGGER, {
      level: snapshot.level,
      previous_level: previousLevel,
      price: snapshot.price,
    });
  }
  const { tomorrow } = snapshot;
  if (tomorrow && announcedTomorrow !== tomorrow.date) {
    announcedTomorrow = tomorrow.date;
    // The first refresh after a start only records what is already known.
    if (initialized) {
      await gladys.publishSceneEvent(TOMORROW_PRICES_TRIGGER, {
        date: tomorrow.date,
        min_price: tomorrow.min,
        max_price: tomorrow.max,
        average_price: tomorrow.average,
      });
    }
  }
}

export const tariff = {
  key: DEVICE_TYPE,
  sceneTriggers: [PRICE_LEVEL_CHANGED_TRIGGER, TOMORROW_PRICES_TRIGGER],

  deviceExternalId(gladys) {
    return gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds(DEVICE_TYPE, PLATFORM_DEVICE_ID);
    return {
      name: 'Dynamic tariff (Poland)',
      external_id: ids.device,
      should_poll: true,
      poll_frequency: DEVICE_POLL_FREQUENCIES.EVERY_MINUTES,
      features: [
        priceFeature(ids, FEATURE.PRICE, 'Current price (PLN/kWh)'),
        priceFeature(ids, FEATURE.NEXT_PRICE, 'Next price (PLN/kWh)'),
        priceFeature(ids, FEATURE.MIN_PRICE, "Today's lowest price (PLN/kWh)"),
        priceFeature(ids, FEATURE.MAX_PRICE, "Today's highest price (PLN/kWh)"),
        priceFeature(ids, FEATURE.AVERAGE_PRICE, "Today's average price (PLN/kWh)"),
        flagFeature(ids, FEATURE.CHEAP, 'Cheap period'),
        flagFeature(ids, FEATURE.EXPENSIVE, 'Expensive period'),
      ],
    };
  },

  async onPoll(gladys, config) {
    await refreshTariff(gladys, config);
  },
};
