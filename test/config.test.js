import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeConfig, DEFAULT_CONFIG } from '../src/config.js';

test('normalizeConfig returns the defaults when called with no argument', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces numeric strings coming from a form', () => {
  const config = normalizeConfig({ markup: '0.15', vat: '8', poll_frequency: '600' });
  assert.equal(config.markup, 0.15);
  assert.equal(config.vat, 8);
  assert.equal(config.poll_frequency, 600);
});

test('normalizeConfig falls back to the default on a missing or invalid number', () => {
  const config = normalizeConfig({ vat: 'abc', markup: '' });
  assert.equal(config.vat, DEFAULT_CONFIG.vat);
  assert.equal(config.markup, DEFAULT_CONFIG.markup);
});

test('normalizeConfig clamps values to their safe range', () => {
  const config = normalizeConfig({ poll_frequency: 5, cheap_hours: 99, expensive_hours: 0 });
  assert.equal(config.poll_frequency, 60);
  assert.equal(config.cheap_hours, 12);
  assert.equal(config.expensive_hours, 1);
});
