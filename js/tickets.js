// Fachlogik des Ticketsystems – ohne Browser-Zugriff, damit sie testbar bleibt.
(function (root) {
  'use strict';

  const STUFEN = ['Hoch', 'Mittel', 'Niedrig'];
  const KATEGORIEN = ['Hardware', 'Software', 'Netzwerk', 'Zugang', 'Drucker', 'Sonstiges'];

  // Priorität = Auswirkung x Dringlichkeit (übliche ITIL-Matrix)
  const MATRIX = {
    Hoch: { Hoch: 'P1', Mittel: 'P2', Niedrig: 'P3' },
    Mittel: { Hoch: 'P2', Mittel: 'P3', Niedrig: 'P4' },
    Niedrig: { Hoch: 'P3', Mittel: 'P4', Niedrig: 'P4' },
  };

  // Lösungszeit in Stunden (vereinfacht: rund um die Uhr gerechnet)
  const LOESUNGSZEIT = { P1: 4, P2: 8, P3: 24, P4: 72 };

  // Erlaubte Statuswechsel
  const WECHSEL = {
    Offen: ['In Arbeit'],
    'In Arbeit': ['Wartet auf Benutzer', 'An 2nd Level', 'Gelöst'],
    'Wartet auf Benutzer': ['In Arbeit', 'Gelöst'],
    'An 2nd Level': ['In Arbeit', 'Gelöst'],
    Gelöst: ['In Arbeit'],
  };

  const STUNDE = 3600 * 1000;

  function prioritaet(auswirkung, dringlichkeit) {
    const p = MATRIX[auswirkung] && MATRIX[auswirkung][dringlichkeit];
    if (!p) throw new Error('Ungültige Auswirkung oder Dringlichkeit');
    return p;
  }

  function erstellen(daten, nummer, jetzt) {
    const titel = (daten.titel || '').trim();
    const melder = (daten.melder || '').trim();
    if (!titel || !melder) throw new Error('Titel und Melder sind Pflichtfelder');
    if (!KATEGORIEN.includes(daten.kategorie)) throw new Error('Unbekannte Kategorie');
    const prio = prioritaet(daten.auswirkung, daten.dringlichkeit);
    return {
      nummer, titel, melder,
      beschreibung: (daten.beschreibung || '').trim(),
      kategorie: daten.kategorie,
      prioritaet: prio,
      status: 'Offen',
      erstellt: jetzt,
      faellig: jetzt + LOESUNGSZEIT[prio] * STUNDE,
      geloest: null,
      verlauf: [{ zeit: jetzt, text: 'Ticket erstellt' }],
    };
  }

  function statusAendern(ticket, neu, jetzt) {
    if (!WECHSEL[ticket.status].includes(neu)) {
      throw new Error(`Wechsel von "${ticket.status}" zu "${neu}" ist nicht erlaubt`);
    }
    return {
      ...ticket,
      status: neu,
      geloest: neu === 'Gelöst' ? jetzt : null,
      verlauf: [...ticket.verlauf, { zeit: jetzt, text: `Status: ${ticket.status} → ${neu}` }],
    };
  }

  function notiz(ticket, text, jetzt) {
    const t = text.trim();
    if (!t) return ticket;
    return { ...ticket, verlauf: [...ticket.verlauf, { zeit: jetzt, text: t }] };
  }

  const ueberfaellig = (t, jetzt) => (t.geloest === null ? jetzt : t.geloest) > t.faellig;

  function filtern(tickets, { suche = '', status = '', prio = '' } = {}) {
    const s = suche.trim().toLowerCase();
    return tickets
      .filter((t) => !status || (status === 'aktiv' ? t.status !== 'Gelöst' : t.status === status))
      .filter((t) => !prio || t.prioritaet === prio)
      .filter((t) => !s || `#${t.nummer} ${t.titel} ${t.melder} ${t.kategorie} ${t.beschreibung}`.toLowerCase().includes(s))
      .sort((a, b) =>
        (a.status === 'Gelöst') - (b.status === 'Gelöst') ||
        a.prioritaet.localeCompare(b.prioritaet) || a.faellig - b.faellig);
  }

  function kennzahlen(tickets, jetzt) {
    const geloest = tickets.filter((t) => t.status === 'Gelöst');
    const aktiv = tickets.filter((t) => t.status !== 'Gelöst');
    return {
      aktiv: aktiv.length,
      ueberfaellig: aktiv.filter((t) => ueberfaellig(t, jetzt)).length,
      geloest: geloest.length,
      // Anteil der gelösten Tickets, die innerhalb der Lösungszeit fertig wurden
      slaQuote: geloest.length
        ? Math.round((100 * geloest.filter((t) => !ueberfaellig(t, jetzt)).length) / geloest.length)
        : null,
    };
  }

  function alsCsv(tickets) {
    const feld = (w) => {
      let s = String(w);
      if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // verhindert, dass Excel Eingaben als Formel ausführt
      return `"${s.replace(/"/g, '""')}"`;
    };
    const zeit = (z) => (z === null ? '' : new Date(z).toISOString());
    const zeilen = tickets.map((t) => [t.nummer, t.titel, t.melder, t.kategorie, t.prioritaet,
      t.status, zeit(t.erstellt), zeit(t.faellig), zeit(t.geloest)]);
    return [['Nummer', 'Titel', 'Melder', 'Kategorie', 'Priorität', 'Status', 'Erstellt', 'Fällig', 'Gelöst'], ...zeilen]
      .map((z) => z.map(feld).join(';')).join('\r\n');
  }

  // Erfundene Beispieldaten für die Demo
  function beispiele(jetzt) {
    const roh = [
      ['WLAN im 2. Stock ausgefallen', 'L. Muster', 'Netzwerk', 'Hoch', 'Hoch', 'Seit heute Morgen hat niemand im 2. Stock WLAN. LAN funktioniert.', 2, ['In Arbeit']],
      ['Passwort abgelaufen, Login gesperrt', 'T. Beispiel', 'Zugang', 'Niedrig', 'Hoch', 'Benutzer kann sich nicht mehr am Laptop anmelden.', 1, []],
      ['Drucker druckt nur leere Seiten', 'M. Test', 'Drucker', 'Mittel', 'Mittel', 'Toner wurde gestern gewechselt.', 30, ['In Arbeit', 'Wartet auf Benutzer']],
      ['VPN trennt alle paar Minuten', 'S. Demo', 'Netzwerk', 'Mittel', 'Hoch', 'Tritt nur im Homeoffice auf.', 5, ['In Arbeit', 'An 2nd Level']],
      ['Neuer Monitor für Arbeitsplatz 14', 'L. Muster', 'Hardware', 'Niedrig', 'Niedrig', '', 20, []],
      ['Outlook startet nicht', 'A. Probe', 'Software', 'Niedrig', 'Hoch', 'Fehlermeldung beim Laden des Profils. Neues Profil erstellt.', 10, ['In Arbeit', 'Gelöst']],
    ];
    return roh.map(([titel, melder, kategorie, auswirkung, dringlichkeit, beschreibung, alter, schritte], i) => {
      const start = jetzt - alter * STUNDE;
      let t = erstellen({ titel, melder, kategorie, auswirkung, dringlichkeit, beschreibung }, 1001 + i, start);
      schritte.forEach((s, n) => { t = statusAendern(t, s, start + (n + 1) * 0.5 * STUNDE); });
      return t;
    });
  }

  const api = { STUFEN, KATEGORIEN, WECHSEL, LOESUNGSZEIT, prioritaet, erstellen, statusAendern, notiz, ueberfaellig, filtern, kennzahlen, alsCsv, beispiele };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Tickets = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
