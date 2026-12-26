# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.2.2] - 2026-12-26

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

### Fixed

- Memory growth: date formatters are now built once and reused instead of at every call.

## [1.2.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.2.0] - 2026-12-10

## [1.1.0] - 2026-12-10

### Added

- Dynamic electricity prices in Poland (PGE, Tauron, Enea, Energa) from the open PSE API: a "Dynamic tariff (Poland)" device with the current, next, lowest, highest and average price in PLN/kWh (supplier markup and VAT configurable) and cheap / expensive period states.
- Scene triggers "Price level changed" and "Tomorrow's prices published", scene actions "Refresh the prices" and "Find the cheapest window", and the "Dynamic tariff" dashboard widget (live prices, curve, cheapest window).
- "Test the PSE connection" button in the configuration, and manifest texts, documentation and cover in English, French, German and Spanish.
- Cloud-only transport, limited to Poland (`countries: ["PL"]`, Gladys 5.3.0 or later).

### Changed

- The integration SDK is already at its latest version (`@gladysassistant/integration-sdk` 0.16.1).

### Removed

- The demo devices, scene trigger, action and widget, and the weather example of the template.

[Unreleased]: https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/compare/v1.2.2...HEAD
[1.2.2]: https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/compare/v1.2.1...v1.2.2
[1.2.1]: https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/compare/v1.2.0...v1.2.1
[1.2.0]: https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/releases/tag/v1.1.0
