# Taryfa dynamiczna

Dynamic electricity tariffs, mandatory in Poland since 2024 (PGE, Tauron, Enea, Energa). The integration reads the day-ahead market price (PSE, 15-minute slots, published for the next day in the early afternoon) and turns it into the price you pay, with cheap and expensive periods for your automations.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Taryfa dynamiczna** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

The service is cloud-based (open PSE API, no account, no key) and meant for Poland.

## Configuration

- **Supplier markup (PLN/kWh, net)**: added to the market price before VAT.
- **VAT (%)**: 23 % for households.
- **Cheap hours / Expensive hours per day**: how many of the cheapest / most expensive hours of the day flag a cheap / expensive period.
- **Refresh interval (s)**: one minute minimum.

The **Test the PSE connection** button reads the prices now and shows the current one.

## Usage

A device **Dynamic tariff (Poland)** appears in the Discovery tab. Create it to get: current price, next price, today's lowest, highest and average price (all in PLN/kWh), and the binary **Cheap period** and **Expensive period** states. Prices are the market price plus your markup, with VAT.

The market price is the PSE day-ahead price (RCE), which follows the TGE day-ahead market the dynamic tariffs are based on; your supplier's exact formula can differ, hence the markup setting.

## Scenes and dashboards

**Triggers**

- _Price level changed_: the price moved to the cheap, normal or expensive level (filter on the new level; variables: level, previous level, price).
- _Tomorrow's prices published_: variables date, lowest, highest and average price.

**Actions**

- _Refresh the prices_: returns the current price and level.
- _Find the cheapest window_: for a duration in hours, returns the start, end, average price and minutes before it starts.

**Widget** _Dynamic tariff_: live current and next price, the price curve of today and tomorrow, the level, the day's range, the cheapest 3 hours and a refresh button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/issues).
