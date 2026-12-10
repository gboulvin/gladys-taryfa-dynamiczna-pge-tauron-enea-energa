import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { ACTIONS } from '../src/actions.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import { resetTariffState, setPriceStore } from '../src/devices/tariff.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, publishedDays, storeFor } from './fixtures.js';

const manifest = JSON.parse(
  await readFile(new URL('../gladys-assistant-integration.json', import.meta.url), 'utf8'),
);
const config = normalizeConfig({ vat: 0 });

function setup(t) {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  resetTariffState();
  setPriceStore(storeFor(publishedDays()));
  return createFakeGladys();
}

const outputKeys = (action) =>
  manifest.scene_actions.find((a) => a.key === action).outputs.map((o) => o.key);

test('refresh_prices returns the current price and level, and fires no event', async (t) => {
  const gladys = setup(t);
  const out = await SCENE_ACTIONS.refresh_prices(gladys, { fields: {}, config });
  assert.deepEqual(out, { price: 0.6, level: 'normal', found: true });
  assert.equal(gladys.fake.sceneEvents.length, 0);
  assert.deepEqual(Object.keys(out).sort(), outputKeys('refresh_prices').sort());
});

test('cheapest_window returns the window as declared outputs', async (t) => {
  const gladys = setup(t);
  const out = await SCENE_ACTIONS.cheapest_window(gladys, { fields: { hours: 3 }, config });
  assert.equal(out.found, true);
  assert.equal(out.average_price, 0.4);
  assert.ok(out.starts_in_minutes >= 0);
  assert.ok(Date.parse(out.end) - Date.parse(out.start) === 3 * 3_600_000);
  assert.deepEqual(Object.keys(out).sort(), outputKeys('cheapest_window').sort());
});

test('cheapest_window answers found=false when the prices are too short', async (t) => {
  const gladys = setup(t);
  const out = await SCENE_ACTIONS.cheapest_window(gladys, { fields: { hours: 12 }, config });
  // 12 h fit in the known prices (till tomorrow's end): ask more than known.
  assert.equal(out.found, true);
  const none = await SCENE_ACTIONS.cheapest_window(gladys, { fields: { hours: 100 }, config });
  assert.equal(none.found, false);
  assert.deepEqual(Object.keys(none).sort(), outputKeys('cheapest_window').sort());
});

test('test_connection reports the price, or the failure, in the four languages', async (t) => {
  const gladys = setup(t);
  const ok = await ACTIONS.test_connection(gladys, { config });
  assert.match(ok.en, /0\.6000 PLN\/kWh/);
  setPriceStore({
    load: async () => {
      throw new Error('boom');
    },
  });
  const ko = await ACTIONS.test_connection(gladys, { config });
  for (const lang of ['en', 'fr', 'de', 'es']) {
    assert.match(ko[lang], /boom/);
  }
});
