# Taryfa dynamiczna

Dynamische Stromtarife, seit 2024 in Polen verpflichtend (PGE, Tauron, Enea, Energa). Die Integration liest den Day-Ahead-Marktpreis (PSE, 15-Minuten-Takt, am frühen Nachmittag für den Folgetag veröffentlicht) und macht daraus den Preis, den du zahlst, samt günstigen und teuren Phasen für deine Automationen.

## Installation

1. Öffne in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suche **Taryfa dynamiczna** und klicke auf **Installieren**.
3. Warte, bis der Container gestartet ist: Die Integration erscheint in der Liste.

Der Dienst läuft in der Cloud (offene PSE-API, kein Konto, kein Schlüssel) und ist für Polen gedacht.

## Konfiguration

- **Anbieter-Marge (PLN/kWh, netto)**: wird vor der MwSt. zum Marktpreis addiert.
- **MwSt. (%)**: 23 % für Haushalte.
- **Günstige / Teure Stunden pro Tag**: Wie viele der günstigsten / teuersten Stunden des Tages eine günstige / teure Phase markieren.
- **Aktualisierungsintervall (s)**: mindestens eine Minute.

Die Schaltfläche **PSE-Verbindung testen** liest die Preise sofort und zeigt den aktuellen an.

## Verwendung

Im Tab Entdeckung erscheint das Gerät **Dynamic tariff (Poland)**. Lege es an, um zu erhalten: aktueller Preis, nächster Preis, niedrigster, höchster und durchschnittlicher Preis des Tages (in PLN/kWh) sowie die binären Zustände **Cheap period** und **Expensive period**. Die Preise sind Marktpreis plus Marge, inklusive MwSt.

Der Marktpreis ist der Day-Ahead-Preis von PSE (RCE), der dem TGE-Markt folgt, auf dem die dynamischen Tarife beruhen; die genaue Formel deines Anbieters kann abweichen, daher die Marge-Einstellung.

## Szenen und Dashboards

**Auslöser**

- _Preisniveau geändert_: Der Preis wechselte auf das Niveau günstig, normal oder teuer (Filter auf das neue Niveau; Variablen: Niveau, vorheriges Niveau, Preis).
- _Preise für morgen veröffentlicht_: Variablen Datum, niedrigster, höchster und durchschnittlicher Preis.

**Aktionen**

- _Preise aktualisieren_: liefert aktuellen Preis und Niveau.
- _Günstigsten Zeitraum finden_: liefert für eine Dauer in Stunden Beginn, Ende, Durchschnittspreis und Minuten bis zum Beginn.

**Widget** _Dynamischer Tarif_: aktueller und nächster Preis live, Preiskurve von heute und morgen, Niveau, Tagesspanne, günstigste 3 Stunden und eine Aktualisieren-Schaltfläche.

## Hilfe

Eine Frage oder ein Problem? Frag im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffne ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-taryfa-dynamiczna-pge-tauron-enea-energa/issues).
