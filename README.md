# Helpdesk-Ticketsystem

Ein kleines Ticketsystem für den 1st Level Support. Es läuft komplett im Browser, ohne Installation und ohne Server.

**▶ Demo ausprobieren:** https://dalipivaldrin.github.io/helpdesk-ticketsystem/

## Funktionen

- Tickets erfassen, suchen und filtern
- Priorität (P1–P4) automatisch aus Auswirkung und Dringlichkeit
- Lösungsfrist je Priorität, überfällige Tickets werden markiert
- Fester Ablauf: Offen → In Arbeit → Wartet auf Benutzer / An 2nd Level → Gelöst
- Notizen und lückenloser Verlauf pro Ticket
- Kennzahlen und CSV-Export für Excel

## Prioritäten

| Auswirkung \ Dringlichkeit | Hoch | Mittel | Niedrig |
|---|---|---|---|
| **Hoch** | P1 | P2 | P3 |
| **Mittel** | P2 | P3 | P4 |
| **Niedrig** | P3 | P4 | P4 |

Lösungszeit: P1 4 Std., P2 8 Std., P3 24 Std., P4 72 Std.

## Starten

`index.html` im Browser öffnen.

Tests (Node.js 20 oder neuer):

```
node --test tests/tickets.test.js
```

## Aufbau

- `js/tickets.js`: Fachlogik, unabhängig vom Browser und getestet
- `js/app.js`: Oberfläche
- `tests/`: automatische Tests

## Grenzen

Dies ist eine Demo mit erfundenen Daten. Tickets liegen nur im lokalen Speicher des Browsers, es gibt kein Login und keine gemeinsame Datenbank. Fristen laufen rund um die Uhr, nicht nur zu Bürozeiten.

Entwickelt mit Unterstützung von KI (Claude).
