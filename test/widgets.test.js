import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { buildDiscoveredDevices } from '../src/devices/index.js';
import { resetTariffState, setPriceStore } from '../src/devices/tariff.js';
import { TARIFF_STATUS_WIDGET, WIDGETS, refreshWidgets } from '../src/widgets.js';
import { normalizeConfig } from '../src/config.js';
import { NOW, publishedDays, storeFor } from './fixtures.js';

const config = normalizeConfig();
const widget = WIDGETS[TARIFF_STATUS_WIDGET];

function setup(t) {
  t.mock.timers.enable({ apis: ['Date'], now: NOW });
  resetTariffState();
  setPriceStore(storeFor(publishedDays()));
  return createFakeGladys();
}

const getContent = (gladys) =>
  widget.get(gladys, { settings: {}, language: 'en', units: 'metric', config });

test('the tariff_status content is rendered exactly as sent', async (t) => {
  const gladys = setup(t);
  assert.deepEqual(validateWidgetContent(await getContent(gladys)), []);
});

test('the live tiles reference features the integration publishes', async (t) => {
  const gladys = setup(t);
  const featureIds = new Set(
    buildDiscoveredDevices(gladys, config).flatMap((d) => d.features.map((f) => f.external_id)),
  );
  const tiles = (await getContent(gladys)).components.filter((c) => c.device_feature);
  assert.ok(tiles.length > 0);
  for (const tile of tiles) {
    assert.ok(featureIds.has(tile.device_feature), `unknown feature ${tile.device_feature}`);
  }
});

test('the widget shows the day curve and the cheapest window', async (t) => {
  const gladys = setup(t);
  const { components } = await getContent(gladys);
  const chart = components.find((c) => c.type === 'chart');
  assert.ok(chart.series[0].points.length > 24);
  const status = components.find((c) => c.type === 'status');
  assert.ok(status.items.length >= 3);
});

test('the widget degrades to a message when the API is down', async (t) => {
  const gladys = setup(t);
  setPriceStore({
    load: async () => {
      throw new Error('down');
    },
  });
  const content = await getContent(gladys);
  assert.deepEqual(validateWidgetContent(content), []);
  assert.equal(content.components[0].type, 'text');
});

test('the refresh button is handled and answers a toast; an unknown action throws', async (t) => {
  const gladys = setup(t);
  const button = (await getContent(gladys)).components.find((c) => c.type === 'button');
  const toast = await widget.action(gladys, { actionKey: button.action.key, params: {}, config });
  assert.ok(toast.en);
  await assert.rejects(widget.action(gladys, { actionKey: 'nope', params: {}, config }), /Unknown/);
});

test('refreshWidgets nudges every declared widget', () => {
  const gladys = createFakeGladys();
  const nudged = [];
  gladys.requestWidgetRefresh = (key) => nudged.push(key);
  refreshWidgets(gladys);
  assert.deepEqual(nudged, Object.keys(WIDGETS));
});
