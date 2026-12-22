/* Aufnahmelauf „Berichte 18 — BWA" (22.12.2026).

   Die BWA zeigt Gehälter und Buchungstexte — deshalb fängt dieser Lauf jeden Datenaufruf der Seite
   ab und antwortet mit erfundenen Werten (bwa-beispieldaten.cjs). Vom Hub kommt nur der Rahmen der
   Seite (Kopf, Monatsliste, leere Karten). So kann der Lauf gegen jede Umgebung fahren, auch gegen
   eine lokale Datenbank mit echter BWA, ohne dass eine echte Zahl ins Bild gerät.

   Der Lauf liest nur. Das Konto braucht das Recht `view_bwa` (admin/Super-Admin).

   Aufruf:  node scripts/shots-bwa.cjs              (alle)
            node scripts/shots-bwa.cjs r18-kopf     (einzeln)                                         */
const L = require('./lib.cjs');
const P = require('../../shared/lib/plan.cjs');
const B = require('./bwa-beispieldaten.cjs');

const URL = '/hub/reports/bwa';
const karte = (name, titel, extra = {}) => ({ name, url: URL, wait: 5000,
  steps: [['loaded'], ['scroll', '.card-glattt-title, h2, h3', titel], ['wait', 1500], ...(extra.steps || [])],
  clip: 'card:' + titel, marks: extra.marks || [] });

/** Komponente einer Registry-Karte (Alpine) — für Schritte, die im Diagramm (Canvas) klicken würden */
const inCard = (key, fn, arg) => ['fn', async (page) => {
  await page.evaluate(([k, f, a]) => {
    const el = document.querySelector(`[data-statistic-key="${k}"]`);
    const data = window.Alpine.$data(el);
    data[f](a);
  }, [key, fn, arg]);
  await page.waitForTimeout(2000);
}];

const PLAN = [
  { name: 'r18-kopf', url: URL, wait: 5000, steps: [['loaded'], ['wait', 1500]], marks: [
    { id: 'monat', kind: 'badge', n: 1, sel: '.stats-page-header-glattt .dropdown-glattt, .stats-page-header-glattt .form-glattt-group', at: 'l' },
    { id: 'kpis', kind: 'frame', color: 'teal', sel: '.kpi-dashboard' },
  ] },
  karte('r18-auffaellig', 'Was auffällt', { marks: [
    { id: 'stand', kind: 'badge', n: 1, sel: '.bwa-stand-glattt', at: 'l' },
    { id: 'eintrag', kind: 'badge', n: 2, sel: '.bwa-highlight-glattt', at: 'l' },
  ] }),
  karte('r18-institute', 'Institute im Vergleich', {
    steps: [['click', '[data-statistic-key="bwa.matrix"] .segmented-control-glattt-label', 'nach Umlage', 2500]],
    marks: [{ id: 'umlage', kind: 'badge', n: 1, ...L.byText('[data-statistic-key="bwa.matrix"] .segmented-control-glattt-label', 'nach Umlage'), at: 'l' }] }),
  karte('r18-institute-tabelle', 'Institute im Vergleich', {
    steps: [['fn', async (page) => {
      await page.evaluate(() => { window.Alpine.$data(document.querySelector('[data-statistic-key="bwa.matrix"]')).tableView.matrix = 'table'; });
      await page.waitForTimeout(1500);
    }]],
    marks: [{ id: 'auffaellig', kind: 'badge', n: 1, sel: '[data-statistic-key="bwa.matrix"] .bwa-cell-glattt.is-high', at: 'r' }] }),
  karte('r18-verlauf', 'Ergebnis im Verlauf'),
  karte('r18-plan', 'Plan/Ist'),
  // Sprung aus „Was auffällt“ (Bremen, Werbung) in die Kosten — Klick auf den ersten Eintrag
  karte('r18-kosten', 'Kosten aufschlüsseln', {
    steps: [['fn', async (page) => {
      await page.locator('.bwa-highlight-glattt').first().click();
      await page.waitForTimeout(2500);
    }]],
    marks: [{ id: 'pfad', kind: 'badge', n: 1, sel: '.bwa-path-glattt', at: 'l' }] }),
  karte('r18-buchungen', 'Kosten aufschlüsseln', {
    steps: [['fn', async (page) => {
      await page.locator('.bwa-highlight-glattt').first().click();
      await page.waitForTimeout(2000);
    }], inCard('bwa.costs', 'setPosition', 'werbung_google'), ['scroll', '.card-glattt-title, h2, h3', 'Kosten aufschlüsseln'], ['wait', 1000]],
    marks: [] }),
  karte('r18-suche', 'Kosten suchen', {
    steps: [['fn', async (page) => {
      await page.evaluate(() => {
        const data = window.Alpine.$data(document.querySelector('[data-statistic-key="bwa.bookings"]'));
        data.query = 'Suchmaschine';
        data.load();
      });
      await page.waitForTimeout(2500);
    }]],
    marks: [
      { id: 'suche', kind: 'badge', n: 1, sel: '[data-statistic-key="bwa.bookings"] .bwa-search-glattt', at: 'l' },
      { id: 'art', kind: 'badge', n: 2, sel: '[data-statistic-key="bwa.bookings"] .segmented-control-glattt', at: 'l' },
    ] }),
  karte('r18-korrekturen', 'Stand und Korrekturen'),
];

P.run(PLAN, L, { nur: process.argv.slice(2), before: (page) => B.install(page) });
