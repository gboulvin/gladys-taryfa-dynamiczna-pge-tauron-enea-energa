// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and handled here by
// key (registered by index.js with `gladys.onSceneAction`). Scene TRIGGERS are
// fired by the device, see src/devices/tariff.js.
//
// Rules: fields arrive resolved; resolve an object of the declared scalar
// `outputs`; never fire a scene event as a consequence of a received action
// (a scene bound to it would loop), hence `emit: false`.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { getPriceStore, refreshTariff } from './devices/tariff.js';
import { cheapestWindow, priceSlots } from './prices.js';

const logger = createLogger({ name: 'scenes' });

export const SCENE_ACTIONS = {
  async refresh_prices(gladys, { config }) {
    logger.info('Scene action refresh_prices');
    const snapshot = await refreshTariff(gladys, config, { force: true, emit: false });
    if (!snapshot) {
      return { price: 0, level: 'unknown', found: false };
    }
    return { price: snapshot.price, level: snapshot.level, found: true };
  },

  async cheapest_window(gladys, { fields, config }) {
    const hours = Number(fields.hours);
    logger.info(`Scene action cheapest_window <- ${hours} h`);
    const slots = priceSlots(await getPriceStore().load(), config);
    const window = cheapestWindow(slots, hours);
    if (!window) {
      return { found: false, start: '', end: '', average_price: 0, starts_in_minutes: 0 };
    }
    return {
      found: true,
      start: new Date(window.start).toISOString(),
      end: new Date(window.end).toISOString(),
      average_price: window.average,
      starts_in_minutes: Math.max(0, Math.round((window.start - Date.now()) / 60_000)),
    };
  },
};
