const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../js/tickets.js');

const H = 3600 * 1000;
const neu = (x = {}) => T.erstellen({ titel: 'Test', melder: 'A', kategorie: 'Software', auswirkung: 'Hoch', dringlichkeit: 'Hoch', ...x }, 1, 0);

test('Priorität folgt der Matrix', () => {
  assert.equal(T.prioritaet('Hoch', 'Hoch'), 'P1');
  assert.equal(T.prioritaet('Niedrig', 'Hoch'), 'P3');
  assert.throws(() => T.prioritaet('Extrem', 'Hoch'));
});
test('Frist hängt von der Priorität ab', () => assert.equal(neu().faellig, 4 * H));
test('Pflichtfelder werden geprüft', () => assert.throws(() => neu({ titel: '  ' })));
test('Nur erlaubte Statuswechsel', () => {
  assert.throws(() => T.statusAendern(neu(), 'Gelöst', 1));
  assert.equal(T.statusAendern(neu(), 'In Arbeit', 1).status, 'In Arbeit');
});
test('Wieder öffnen löscht die Lösungszeit', () => {
  let t = T.statusAendern(T.statusAendern(neu(), 'In Arbeit', 1), 'Gelöst', 2);
  assert.equal(t.geloest, 2);
  assert.equal(T.statusAendern(t, 'In Arbeit', 3).geloest, null);
});
test('Kennzahlen zählen verspätete Tickets', () => {
  const l = (z) => T.statusAendern(T.statusAendern(neu(), 'In Arbeit', 1), 'Gelöst', z);
  assert.deepEqual(T.kennzahlen([neu(), l(H), l(5 * H)], 6 * H), { aktiv: 1, ueberfaellig: 1, geloest: 2, slaQuote: 50 });
});
test('Suche und Sortierung', () => {
  const tief = { ...neu({ titel: 'Maus', auswirkung: 'Niedrig', dringlichkeit: 'Niedrig' }), nummer: 2 };
  assert.deepEqual(T.filtern([tief, neu()]).map((t) => t.nummer), [1, 2]);
  assert.deepEqual(T.filtern([tief, neu()], { suche: 'maus' }).map((t) => t.nummer), [2]);
});
test('CSV entschärft Formeln und Anführungszeichen', () => {
  const csv = T.alsCsv([neu({ titel: '=1+1 "x"' })]);
  assert.ok(csv.includes(`"'=1+1 ""x"""`));
});
