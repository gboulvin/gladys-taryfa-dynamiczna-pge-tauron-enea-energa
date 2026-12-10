// Manifest `actions`: buttons of the Configuration screen.

import { refreshTariff } from './devices/tariff.js';
import { formatPrice } from './i18n.js';

export const ACTIONS = {
  // Read the prices now and say what was found, so the user knows the
  // connection to the PSE API works.
  async test_connection(gladys, { config }) {
    try {
      const snapshot = await refreshTariff(gladys, config, { force: true, emit: false });
      if (!snapshot) {
        return {
          en: 'The PSE API answered, but no price covers the current time.',
          fr: "L'API PSE répond, mais aucun prix ne couvre l'heure actuelle.",
          de: 'Die PSE-API antwortet, aber kein Preis deckt die aktuelle Zeit ab.',
          es: 'La API de PSE responde, pero ningún precio cubre la hora actual.',
        };
      }
      const price = formatPrice(snapshot.price);
      return {
        en: `Connection OK: current price ${price}.`,
        fr: `Connexion OK : prix actuel ${price}.`,
        de: `Verbindung OK: aktueller Preis ${price}.`,
        es: `Conexión correcta: precio actual ${price}.`,
      };
    } catch (err) {
      return {
        en: `Could not reach the PSE API: ${err.message}`,
        fr: `Impossible de joindre l'API PSE : ${err.message}`,
        de: `PSE-API nicht erreichbar: ${err.message}`,
        es: `No se pudo contactar con la API de PSE: ${err.message}`,
      };
    }
  },
};
