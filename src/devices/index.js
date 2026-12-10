// -----------------------------------------------------------------------------
// Device registry. Each device type lives in its own file and exposes:
//   - key, deviceExternalId(gladys), buildDevice(gladys, config)
//   - onPoll(gladys, config)  (optional): periodic refresh
//   - sceneTriggers           (optional): keys of the manifest `scene_triggers`
//     the device fires with `gladys.publishSceneEvent`
// -----------------------------------------------------------------------------

import { tariff } from './tariff.js';

export const DEVICE_BLUEPRINTS = [tariff];

// Every scene trigger key the devices fire: each one must be declared in the
// manifest `scene_triggers` field, or the core answers 404 (see the tests).
export const SCENE_TRIGGER_KEYS = DEVICE_BLUEPRINTS.flatMap((bp) => bp.sceneTriggers ?? []);

/** Build the discovery payload for Gladys (all devices). */
export function buildDiscoveredDevices(gladys, config) {
  return DEVICE_BLUEPRINTS.map((bp) => bp.buildDevice(gladys, config));
}

/** Find the blueprint that owns a device, from its external_id. */
export function findBlueprintByDevice(gladys, device) {
  return DEVICE_BLUEPRINTS.find((bp) => bp.deviceExternalId(gladys) === device.external_id);
}

/**
 * Create the `onPoll` dispatcher. Gladys polls at most once a minute; a
 * slower `poll_frequency` is applied by skipping the polls in between.
 * Resolves `true` when the device was read, `false` when skipped. A read that
 * throws is retried at the next poll.
 */
export function createPoller() {
  const lastReads = new Map();
  // A tick due within the next half-minute runs now (Gladys' ticks drift).
  const tolerance = 30_000;
  return async function pollDevice(gladys, device, config) {
    const blueprint = findBlueprintByDevice(gladys, device);
    if (!blueprint || typeof blueprint.onPoll !== 'function') {
      return false;
    }
    const now = Date.now();
    const lastRead = lastReads.get(device.external_id);
    if (lastRead !== undefined && now - lastRead < config.poll_frequency * 1000 - tolerance) {
      return false;
    }
    await blueprint.onPoll(gladys, config);
    lastReads.set(device.external_id, now);
    return true;
  };
}
