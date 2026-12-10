// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the `config_schema` of
// the manifest. The SDK fetches it (`gladys.getConfig()`) and notifies every
// change (`gladys.onConfigUpdated()`); this module gives the defaults and
// normalizes the received object so the rest of the code never meets
// `undefined` or a number sent as a string.
// -----------------------------------------------------------------------------

// MUST stay consistent with the `default` values of the manifest `config_schema`
// (checked by test/manifest.test.js).
export const DEFAULT_CONFIG = {
  // Supplier margin added to the market price, in PLN/kWh, before VAT.
  markup: 0,
  // VAT in percent, applied to (market price + markup).
  vat: 23,
  // Number of cheapest / most expensive hours of the day that flag a "cheap" /
  // "expensive" period.
  cheap_hours: 6,
  expensive_hours: 4,
  // Seconds between two refreshes. Gladys polls at most once a minute.
  poll_frequency: 60,
};

function numberOr(value, fallback) {
  const parsed = Number(value);
  return value === undefined || value === null || value === '' || !Number.isFinite(parsed)
    ? fallback
    : parsed;
}

/**
 * Merge the user config with the defaults.
 * @param {Record<string, unknown>} raw config returned by the SDK
 */
export function normalizeConfig(raw = {}) {
  return {
    markup: Math.max(0, numberOr(raw.markup, DEFAULT_CONFIG.markup)),
    vat: Math.max(0, numberOr(raw.vat, DEFAULT_CONFIG.vat)),
    cheap_hours: Math.min(12, Math.max(1, numberOr(raw.cheap_hours, DEFAULT_CONFIG.cheap_hours))),
    expensive_hours: Math.min(
      12,
      Math.max(1, numberOr(raw.expensive_hours, DEFAULT_CONFIG.expensive_hours)),
    ),
    poll_frequency: Math.max(60, numberOr(raw.poll_frequency, DEFAULT_CONFIG.poll_frequency)),
  };
}
