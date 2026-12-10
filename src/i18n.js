// Texts shown by the code (action messages, widget content) in the four
// languages of the integration: the core picks the user's one.

export const LEVEL_LABELS = {
  cheap: { en: 'Cheap', fr: 'Bas', de: 'Günstig', es: 'Barato' },
  normal: { en: 'Normal', fr: 'Normal', de: 'Normal', es: 'Normal' },
  expensive: { en: 'Expensive', fr: 'Élevé', de: 'Teuer', es: 'Caro' },
};

/** Format a price for a message: `0.8123 PLN/kWh`. */
export function formatPrice(price) {
  return `${price.toFixed(4)} PLN/kWh`;
}
