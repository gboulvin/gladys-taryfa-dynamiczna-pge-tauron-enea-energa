// -----------------------------------------------------------------------------
// Dashboard widget (SDK v0.14+, Gladys 5.1+): the dynamic tariff at a glance.
// Declarative content, rendered by the core with its own theme. Registered by
// index.js with `gladys.onWidgetGet` / `gladys.onWidgetAction`.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { FEATURE, refreshTariff, tariffIds } from './devices/tariff.js';
import { LEVEL_LABELS } from './i18n.js';
import { cheapestWindow, hourlyPoints, warsawTime } from './prices.js';

const logger = createLogger({ name: 'widgets' });

export const TARIFF_STATUS_WIDGET = 'tariff_status';
const ACTIONS = { REFRESH: 'refresh' };

const LEVEL_COLORS = {
  cheap: WIDGET_COLORS.SUCCESS,
  normal: WIDGET_COLORS.NEUTRAL,
  expensive: WIDGET_COLORS.DANGER,
};

const text = (en, fr, de, es) => ({ en, fr, de, es });

function unavailableContent() {
  return {
    ttl_seconds: 60,
    components: [
      {
        type: 'text',
        variant: 'body',
        text: text(
          'Prices not available yet.',
          'Prix pas encore disponibles.',
          'Preise noch nicht verfügbar.',
          'Precios aún no disponibles.',
        ),
      },
    ],
  };
}

export const WIDGETS = {
  [TARIFF_STATUS_WIDGET]: {
    async get(gladys, { config }) {
      logger.debug(`onWidgetGet <- ${TARIFF_STATUS_WIDGET}`);
      let snapshot;
      try {
        snapshot = await refreshTariff(gladys, config, { emit: false });
      } catch (err) {
        logger.warn('Widget refresh failed', err);
        return unavailableContent();
      }
      if (!snapshot) {
        return unavailableContent();
      }
      const ids = tariffIds(gladys);
      const window = cheapestWindow(snapshot.slots, 3);
      const items = [
        {
          label: text('Price level', 'Niveau de prix', 'Preisniveau', 'Nivel de precio'),
          icon: 'trending-up',
          value: LEVEL_LABELS[snapshot.level],
          color: LEVEL_COLORS[snapshot.level],
        },
        {
          label: text("Today's range", 'Plage du jour', 'Tagesspanne', 'Rango de hoy'),
          icon: 'bar-chart',
          value: `${snapshot.min.toFixed(2)} – ${snapshot.max.toFixed(2)}`,
          color: WIDGET_COLORS.NEUTRAL,
        },
      ];
      if (window) {
        items.push({
          label: text('Cheapest 3 h', '3 h les moins chères', 'Günstigste 3 h', '3 h más baratas'),
          icon: 'clock',
          value: `${warsawTime(window.start)} – ${warsawTime(window.end)}`,
          color: WIDGET_COLORS.SUCCESS,
        });
      }
      return {
        // Prices change every 15 minutes: the TTL is a safety net, the live
        // tiles follow the published states in real time.
        ttl_seconds: 300,
        components: [
          {
            type: 'value',
            label: text('Price now', 'Prix actuel', 'Aktueller Preis', 'Precio actual'),
            icon: 'zap',
            device_feature: ids.feature(FEATURE.PRICE),
          },
          {
            type: 'value',
            label: text('Next price', 'Prix suivant', 'Nächster Preis', 'Precio siguiente'),
            icon: 'arrow-right',
            device_feature: ids.feature(FEATURE.NEXT_PRICE),
          },
          {
            type: 'chart',
            title: text('Price (PLN/kWh)', 'Prix (PLN/kWh)', 'Preis (PLN/kWh)', 'Precio (PLN/kWh)'),
            chart_type: 'stepline',
            now_marker: true,
            series: [{ points: hourlyPoints(snapshot.slots) }],
          },
          { type: 'status', items },
          {
            type: 'button',
            label: text(
              'Refresh prices',
              'Actualiser les prix',
              'Preise aktualisieren',
              'Actualizar precios',
            ),
            icon: 'refresh-cw',
            style: 'secondary',
            action: { key: ACTIONS.REFRESH },
          },
        ],
      };
    },

    async action(gladys, { actionKey, config }) {
      logger.info(`onWidgetAction <- ${TARIFF_STATUS_WIDGET}.${actionKey}`);
      if (actionKey === ACTIONS.REFRESH) {
        await refreshTariff(gladys, config, { force: true, emit: false });
        return text(
          'Prices refreshed.',
          'Prix actualisés.',
          'Preise aktualisiert.',
          'Precios actualizados.',
        );
      }
      throw new Error(`Unknown widget action: ${actionKey}`);
    },
  },
};

/** Ask the core to re-pull the widgets now (after a config change). */
export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
