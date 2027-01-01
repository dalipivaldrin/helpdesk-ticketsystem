// Oberfläche: liest Eingaben, ruft die Logik in tickets.js auf und zeichnet neu.
(function () {
  'use strict';
  const T = window.Tickets;
  const SPEICHER = 'helpdesk-tickets-v1';
  const $ = (id) => document.getElementById(id);

  function laden() {
    try {
      const d = JSON.parse(localStorage.getItem(SPEICHER));
      if (Array.isArray(d)) return d;
    } catch (e) { /* kein Speicher verfügbar: mit Beispielen starten */ }
    return T.beispiele(Date.now());
  }
  function speichern() {
    try { localStorage.setItem(SPEICHER, JSON.stringify(tickets)); } catch (e) { /* nur diese Sitzung */ }
  }

  let tickets = laden();
  let offen = null; // Nummer des geöffneten Tickets

  // Baut Elemente nur mit textContent: Eingaben werden nie als HTML ausgeführt.
  function el(tag, klasse, text) {
    const e = document.createElement(tag);
    if (klasse) e.className = klasse;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  const datum = (z) => new Date(z).toLocaleString('de-CH', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

  function frist(t) {
    const jetzt = Date.now();
    if (t.status === 'Gelöst') return T.ueberfaellig(t, jetzt) ? 'Zu spät gelöst' : 'Rechtzeitig gelöst';
    const min = Math.round(Math.abs(t.faellig - jetzt) / 60000);
    const dauer = min < 60 ? `${min} Min.` : `${Math.round(min / 60)} Std.`;
    return T.ueberfaellig(t, jetzt) ? `${dauer} überfällig` : `noch ${dauer}`;
  }

  function zeichnen() {
    const k = T.kennzahlen(tickets, Date.now());
    $('k-aktiv').textContent = k.aktiv;
    $('k-spaet').textContent = k.ueberfaellig;
    $('k-geloest').textContent = k.geloest;
    $('k-sla').textContent = k.slaQuote === null ? '–' : `${k.slaQuote}%`;

    const liste = T.filtern(tickets, { suche: $('suche').value, status: $('f-status').value, prio: $('f-prio').value });
    $('liste').replaceChildren(...liste.map((t) => {
      const b = el('button', 'ticket');
      b.type = 'button';
      b.append(el('span', `prio ${t.prioritaet}`, t.prioritaet));
      const mitte = el('span', 'mitte');
      mitte.append(el('strong', '', t.titel), el('small', '', `#${t.nummer} · ${t.melder} · ${t.kategorie}`));
      const rechts = el('span', 'rechts');
      const spaet = t.status !== 'Gelöst' && T.ueberfaellig(t, Date.now());
      rechts.append(el('span', '', t.status), el('small', spaet ? 'spaet' : '', frist(t)));
      b.append(mitte, rechts);
      b.addEventListener('click', () => { offen = t.nummer; detail(); $('detail').showModal(); });
      return b;
    }));
    $('leer').hidden = liste.length > 0;
  }

  function ersetzen(neu) {
    tickets = tickets.map((t) => (t.nummer === neu.nummer ? neu : t));
    speichern(); zeichnen(); detail();
  }

  function detail() {
    const t = tickets.find((x) => x.nummer === offen);
    if (!t) return;
    $('d-titel').textContent = t.titel;
    $('d-info').textContent = `#${t.nummer} · ${t.prioritaet} · ${t.kategorie} · ${t.melder} · ${frist(t)}`;
    $('d-text').textContent = t.beschreibung || 'Keine Beschreibung.';
    $('d-status').textContent = t.status;
    $('d-wechsel').replaceChildren(...T.WECHSEL[t.status].map((s) => {
      const b = el('button', 'neben', t.status === 'Gelöst' ? 'Wieder öffnen' : s);
      b.type = 'button';
      b.addEventListener('click', () => ersetzen(T.statusAendern(t, s, Date.now())));
      return b;
    }));
    $('d-verlauf').replaceChildren(...[...t.verlauf].reverse().map((v) => {
      const li = el('li');
      li.append(el('small', '', datum(v.zeit)), el('span', '', v.text));
      return li;
    }));
  }

  function optionen(id, werte) {
    $(id).append(...werte.map((w) => { const o = el('option', '', w); o.value = w; return o; }));
  }
  optionen('n-kategorie', T.KATEGORIEN);
  optionen('n-auswirkung', T.STUFEN);
  optionen('n-dringlichkeit', T.STUFEN);
  optionen('f-status', Object.keys(T.WECHSEL));
  optionen('f-prio', Object.keys(T.LOESUNGSZEIT));

  function vorschau() {
    const p = T.prioritaet($('n-auswirkung').value, $('n-dringlichkeit').value);
    $('n-prio').textContent = `Priorität ${p}, Lösung innert ${T.LOESUNGSZEIT[p]} Stunden`;
  }
  ['n-auswirkung', 'n-dringlichkeit'].forEach((id) => { $(id).value = 'Mittel'; $(id).addEventListener('change', vorschau); });
  vorschau();

  ['suche', 'f-status', 'f-prio'].forEach((id) => $(id).addEventListener('input', zeichnen));
  document.querySelectorAll('[data-zu]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
  $('neu').addEventListener('click', () => $('formular').showModal());

  $('n-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(e.target));
    const nummer = Math.max(1000, ...tickets.map((t) => t.nummer)) + 1;
    try { tickets = [...tickets, T.erstellen(d, nummer, Date.now())]; }
    catch (f) { $('n-fehler').textContent = f.message; return; }
    $('n-fehler').textContent = '';
    e.target.reset();
    ['n-auswirkung', 'n-dringlichkeit'].forEach((id) => { $(id).value = 'Mittel'; });
    vorschau(); speichern(); zeichnen();
    $('formular').close();
  });

  $('d-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const t = tickets.find((x) => x.nummer === offen);
    ersetzen(T.notiz(t, $('d-notiz').value, Date.now()));
    $('d-notiz').value = '';
  });

  $('export').addEventListener('click', () => {
    const url = URL.createObjectURL(new Blob(['\ufeff' + T.alsCsv(tickets)], { type: 'text/csv;charset=utf-8' }));
    const a = el('a'); a.href = url; a.download = 'tickets.csv'; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  let sicher = null;
  $('reset').addEventListener('click', () => {
    if (!sicher) { // zweiter Klick bestätigt
      $('reset').textContent = 'Wirklich? Nochmals tippen';
      sicher = setTimeout(() => { sicher = null; $('reset').textContent = 'Demo zurücksetzen'; }, 4000);
      return;
    }
    clearTimeout(sicher); sicher = null;
    $('reset').textContent = 'Demo zurücksetzen';
    tickets = T.beispiele(Date.now()); speichern(); zeichnen();
  });

  zeichnen();
  setInterval(zeichnen, 60000);
})();
