import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import {
  DEVICE_BLUEPRINTS,
  buildDiscoveredDevices,
  createPoller,
  findBlueprintByDevice,
} from '../src/devices/index.js';
import {
  PRICE_LEVEL_CHANGED_TRIGGER,
  TOMORROW_PRICES_TRIGGER,
  refreshTariff,
  resetTariffState,
  setPriceStore,
  tariffIds,
  FEATURE,
} from '../src/devices/tariff.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, dayRows, publishedDays, storeFor } from './fixtures.js';

const config = normalizeConfig();

function setup(t, days = publishedDays(), now = NOW) {
  t.mock.timers.enable({ apis: ['Date'], now });
  resetTariffState();
  setPriceStore(storeFor(days));
  return createFakeGladys();
}

const stateOf = (gladys, key) =>
  gladys.fake.states.findLast(
    (s) => s.device_feature_external_id === tariffIds(gladys).feature(key),
  )?.state;

test('Gladys accepts the discovery payload', async () => {
  const gladys = createFakeGladys();
  await gladys.publishDiscoveredDevices(buildDiscoveredDevices(gladys, config));
  assert.equal(gladys.fake.discoveredDevices.length, DEVICE_BLUEPRINTS.length);
});

test('every feature carries the columns Gladys needs to create it', () => {
  const gladys = createFakeGladys();
  for (const device of buildDiscoveredDevices(gladys, config)) {
    for (const feature of device.features) {
      for (const column of ['name', 'min', 'max', 'read_only', 'has_feedback']) {
        assert.notEqual(feature[column], undefined, `${feature.external_id} lacks ${column}`);
      }
    }
  }
});

test('device external_ids are unique and routed back to their blueprint', () => {
  const gladys = createFakeGladys();
  const ids = DEVICE_BLUEPRINTS.map((bp) => bp.deviceExternalId(gladys));
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(findBlueprintByDevice(gladys, { external_id: ids[0] }), DEVICE_BLUEPRINTS[0]);
  assert.equal(findBlueprintByDevice(gladys, { external_id: 'nope' }), undefined);
});

test('a refresh publishes the price states', async (t) => {
  const gladys = setup(t);
  const snapshot = await refreshTariff(gladys, normalizeConfig({ vat: 0 }));
  assert.equal(snapshot.price, 0.6);
  assert.equal(stateOf(gladys, FEATURE.PRICE), 0.6);
  assert.equal(stateOf(gladys, FEATURE.MIN_PRICE), 0.2);
  assert.equal(stateOf(gladys, FEATURE.CHEAP), 0);
  assert.equal(stateOf(gladys, FEATURE.EXPENSIVE), 0);
});

test('the first refresh fires no trigger, a level change then fires one', async (t) => {
  const gladys = setup(t, { '2026-12-10': dayRows('2026-12-10') });
  const cfg = normalizeConfig({ vat: 0 });
  await refreshTariff(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 0);
  // 17:00 Warsaw: the evening peak.
  t.mock.timers.setTime(Date.parse('2026-12-10T16:00:00Z'));
  await refreshTariff(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 1);
  const [event] = gladys.fake.sceneEvents;
  assert.equal(event.key, PRICE_LEVEL_CHANGED_TRIGGER);
  assert.equal(event.data.level, 'expensive');
  assert.equal(event.data.previous_level, 'normal');
  assert.equal(stateOf(gladys, FEATURE.EXPENSIVE), 1);
  await refreshTariff(gladys, cfg);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'no change, no event');
});

test('the publication of tomorrow fires its trigger once', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  resetTariffState();
  const days = { '2026-12-10': dayRows('2026-12-10') };
  setPriceStore(storeFor(days));
  const gladys = createFakeGladys();
  await refreshTariff(gladys, config);
  days['2026-12-11'] = dayRows('2026-12-11', () => 400);
  await refreshTariff(gladys, config, { force: true });
  await refreshTariff(gladys, config, { force: true });
  const events = gladys.fake.sceneEvents.filter((e) => e.key === TOMORROW_PRICES_TRIGGER);
  assert.equal(events.length, 1);
  assert.equal(events[0].data.date, '2026-12-11');
  assert.equal(events[0].data.min_price, 0.4 * 1.23);
});

test('tomorrow already published at start is recorded, not announced', async (t) => {
  const gladys = setup(t);
  await refreshTariff(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 0);
});

test('a refresh without emit never fires a trigger', async (t) => {
  const gladys = setup(t, { '2026-12-10': dayRows('2026-12-10') });
  await refreshTariff(gladys, config);
  t.mock.timers.setTime(Date.parse('2026-12-10T16:00:00Z'));
  await refreshTariff(gladys, config, { emit: false });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  await refreshTariff(gladys, config);
  assert.equal(gladys.fake.sceneEvents.length, 1, 'the change is still announced by the poll');
});

test('the poller reads at the configured interval and ignores unknown devices', async (t) => {
  const gladys = setup(t);
  const poll = createPoller();
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(gladys) };
  const cfg = { ...config, poll_frequency: 300 };
  assert.equal(await poll(gladys, device, cfg), true);
  t.mock.timers.tick(60_000);
  assert.equal(await poll(gladys, device, cfg), false);
  t.mock.timers.tick(250_000);
  assert.equal(await poll(gladys, device, cfg), true);
  assert.equal(await poll(gladys, { external_id: 'other' }, cfg), false);
});

test('the poller retries a failed read at the next poll', async (t) => {
  const gladys = setup(t);
  setPriceStore({
    load: async () => {
      throw new Error('network down');
    },
  });
  const poll = createPoller();
  const device = { external_id: DEVICE_BLUEPRINTS[0].deviceExternalId(gladys) };
  await assert.rejects(poll(gladys, device, config), /network down/);
  setPriceStore(storeFor(publishedDays()));
  assert.equal(await poll(gladys, device, config), true);
});
