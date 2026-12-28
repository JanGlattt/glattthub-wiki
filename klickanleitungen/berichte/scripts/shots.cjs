/* Aufnahmelauf „Berichte" — alle Statistikseiten in einem Durchlauf.
   Der Lauf **liest nur**: Berichte ändern nichts, das Export-Fenster wird geöffnet und verworfen.

   Jede Zeile ist ein Screenshot. „kopf" zeigt den Seitenanfang mit Kopf-Karte und Kennzahlen-
   Zeile; die Abschnitts-Bilder scrollen zur jeweiligen Analyse-Karte und schneiden sie aus —
   so zeigt jedes Bild genau den Abschnitt, den die Anleitung erklärt (seit 18.09.2026, vorher
   war jedes Bild der Seitenanfang).

   Aufruf:  node scripts/shots.cjs             (alle)
            node scripts/shots.cjs r1-kopf     (einzeln)                                              */
const L = require('./lib.cjs');
const P = require('../../shared/lib/plan.cjs');

const KOPF = [
  { id: 'kopf', kind: 'frame', color: 'teal', sel: '.stats-page-header-glattt, .page-header-glattt' },
  { id: 'kpis', kind: 'frame', sel: '.kpi-dashboard' },
];
const kopf = (name, url, marks = KOPF) => ({ name, url, wait: 5000, steps: [['loaded'], ['wait', 1500]], marks });
const karte = (name, url, titel, extra = {}) => ({ name, url, wait: 5000,
  steps: [['loaded'], ['scroll', '.card-glattt-title, h2, h3', titel], ['wait', 1200], ...(extra.steps || [])],
  clip: 'card:' + titel, marks: extra.marks || [] });

const PLAN = [
  // ── Berichte 0: So funktionieren die Berichte (Übersicht + Beispiel Verkaufsstatistik)
  // Zeitraum „Jahr“: Staging ist eine ältere Prod-Kopie — „Monat“ zeigt sonst Nullwerte (10.10.2026)
  { name: 'r0-uebersicht', url: '/hub/reports', wait: 9000, steps: [['loaded'], ['wait', 3000], ['click', '.reports-range-glattt .segmented-control-glattt-option', 'Jahr', 7000], ['loaded'], ['wait', 1500], ['scrollSel', '[data-area="verkauf"]', 'start'], ['wait', 800]],
    marks: [
      { id: 'zeitraum', kind: 'badge', n: 3, sel: '.reports-range-glattt', at: 'l' },
      { id: 'info', kind: 'badge', n: 4, sel: '.report-card-compact-info-glattt', at: 'r' },
    ] },
  kopf('r0-kopf', '/hub/reports/sales-statistics', [
    { id: 'zeitraum', kind: 'frame', color: 'teal', sel: '.stats-page-header-glattt' },
    { id: 'export', kind: 'badge', n: 1, sel: '.btn-glattt-export', at: 'l' },
  ]),
  { name: 'r0-kpis', url: '/hub/reports/sales-statistics', wait: 5000, steps: [['loaded'], ['scrollSel', '.kpi-dashboard', 'start'], ['wait', 800]],
    clip: '.kpi-dashboard', marks: [{ id: 'anpassen', kind: 'badge', n: 1, sel: '.kpi-dashboard-edit-btn', at: 'l' }] },
  karte('r0-karte', '/hub/reports/sales-statistics', 'Körperzonen pro Institut', { marks: [
    { id: 'register', kind: 'badge', n: 1, sel: '.chart-view-toggle-glattt, .chart-register-glattt', at: 'l' },
    { id: 'info', kind: 'badge', n: 2, sel: '.btn-glattt-info-trigger', at: 'r' },
  ] }),
  { name: 'r0-export', url: '/hub/reports/sales-statistics', wait: 5000, steps: [['loaded'], ['click', '.btn-glattt-export', 'Export', 1800]],
    clip: '.modal-glattt', marks: [] },

  // ── 1 Verkaufsstatistik
  kopf('r1-kopf', '/hub/reports/sales-statistics'),
  karte('r1-institute', '/hub/reports/sales-statistics', 'Körperzonen pro Institut'),
  karte('r1-personen', '/hub/reports/sales-statistics', 'Monatliche Übersicht'),
  // ── 2 Zukünftige Beratungsgespräche
  kopf('r2-kopf', '/hub/reports/upcoming-consultations'),
  karte('r2-stufen', '/hub/reports/upcoming-consultations', 'Aktueller Buchungsstand'),
  karte('r2-stornos', '/hub/reports/upcoming-consultations', 'Buchungsvorlauf-Analyse'),
  // 18.10.2026: Termin vorziehen (Beispieldaten lokal)
  karte('r2-vorziehen', '/hub/reports/upcoming-consultations', 'Termin vorziehen'),
  // 03.11.2026: Buchungseingänge von „Vergangene“ hierher umgezogen — Karte mit „Stand HH:MM“ und Pfeil
  karte('r2-buchungseingaenge', '/hub/reports/upcoming-consultations', 'Buchungseingänge', { marks: [
    { id: 'stand', kind: 'badge', n: 1, sel: '.stat-stand-glattt', at: 'l' },
  ] }),
  // 03.11.2026: Tagesprotokoll — Klick auf den letzten Tag mit Buchungen vor heute, Fenster ausschneiden
  { name: 'r2-tagesprotokoll', url: '/hub/reports/upcoming-consultations', wait: 5000,
    steps: [['loaded'], ['scroll', '.card-glattt-title, h2, h3', 'Buchungseingänge'], ['wait', 1200],
      ['fn', async (page, L) => {
        const days = page.locator('.calendar-glattt-day-has-appointments');
        await days.nth((await days.count()) - 1).click();
        await L.wait(page, 3500);
      }]],
    clip: '.modal-glattt', marks: [
      { id: 'zahlen', kind: 'badge', n: 1, sel: '.booking-inbox .stat-strip-glattt', at: 'l' },
      { id: 'filter', kind: 'badge', n: 2, sel: '.booking-inbox-filters', at: 'l' },
      { id: 'liste', kind: 'badge', n: 3, sel: '.booking-inbox-table', at: 'l' },
    ] },
  // ── 3 Vergangene Beratungsgespräche
  kopf('r3-kopf', '/hub/reports/past-consultations'),
  // 24.11.2026: Rückblick-Kalender mit der Kennzahl „Vorher weg“ (storniert, verlegt, gelöscht)
  karte('r3-verbleib', '/hub/reports/past-consultations', 'Rückblick Beratungsgespräche', {
    steps: [['click', '.segmented-control-glattt-option', 'Vorher weg', 2500]] }),
  karte('r3-verlauf', '/hub/reports/past-consultations', 'Beratungsgespräche-Analyse'),
  karte('r3-ergebnis', '/hub/reports/past-consultations', 'Vorlauf & Termin-Erfolg'),
  // 18.10.2026: Online/Offline-Schalter der No-show-Matrix und das Nachfass-Ergebnis
  karte('r3-noshow', '/hub/reports/past-consultations', 'No-show-Matrix'),
  karte('r3-nachfass', '/hub/reports/past-consultations', 'Nachfass-Ergebnis', { marks: [
    { id: 'grund', kind: 'badge', n: 1, ...L.byText('.segmented-control-glattt-label', 'Überlegt noch'), at: 'l' },
  ] }),
  // ── 4 Stornierte und gelöschte Termine
  kopf('r4-kopf', '/hub/reports/rescheduled-cancelled'),
  karte('r4-vorlauf', '/hub/reports/rescheduled-cancelled', 'Stornierte Termine pro Monat'),
  karte('r4-muster', '/hub/reports/rescheduled-cancelled', 'Gelöschte Termine pro Monat'),
  // ── 5 Widerruf-Statistik
  kopf('r5-kopf', '/hub/reports/revocation-statistics'),
  karte('r5-quote', '/hub/reports/revocation-statistics', 'Entwicklung über Zeit'),
  karte('r5-gruende', '/hub/reports/revocation-statistics', 'Struktur der Widerrufe'),
  // ── 6 Terminstatistik
  kopf('r6-kopf', '/hub/reports/appointments-body-zones'),
  karte('r6-auslastung', '/hub/reports/appointments-body-zones', 'Monatliche Übersicht'),
  karte('r6-arten', '/hub/reports/appointments-body-zones', 'Service-Kombinationen pro Monat'),
  // ── 7 glattt-KPIs
  kopf('r7-kopf', '/hub/reports/glattt-kpis'),
  karte('r7-abschluss', '/hub/reports/glattt-kpis', 'Zeitraum-Übersicht'),
  karte('r7-neukunde', '/hub/reports/glattt-kpis', 'Institut-Vergleich'),
  // ── 8 Der glattt-Kunde
  kopf('r8-kopf', '/hub/reports/client-statistics'),
  karte('r8-demografie', '/hub/reports/client-statistics', 'Altersverteilung'),
  karte('r8-kanaele', '/hub/reports/client-statistics', 'Conversion Funnel'),
  { name: 'r8-auffrischung', url: '/hub/reports/client-statistics', wait: 5000,
    steps: [['loaded'], ['scroll', '.card-glattt-title', 'Auffrischung nach Paketende'], ['wait', 1500]],
    clip: '.stats-refresh-row-glattt', marks: [
      { id: 'anteil', kind: 'frame', color: 'teal', sel: '[data-statistic-key="kunden.refresh-share"] .card-glattt' },
      { id: 'abstand', kind: 'frame', color: 'teal', sel: '[data-statistic-key="kunden.refresh-gap"] .card-glattt' },
    ] },
  karte('r8-kanaele-standorte', '/hub/reports/client-statistics', 'Akquisekanäle je Standort', { steps: [['wait', 1500]], marks: [
    { id: 'kennzahl', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.acquisition-channel-branches"] .card-glattt-header-controls .segmented-control-glattt:first-child', at: 'l' },
    { id: 'regler', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.acquisition-channel-branches"] .chart-canvas-glattt', at: 'b' },
  ] }),
  // 05.11.2026: Sitzungen je Körperzone — Zonen-Karte, „unter 8 geblieben“, Auffrischungen einmal/mehrfach
  karte('r8-sitzungsbedarf', '/hub/reports/client-statistics', 'Sitzungen je Zone', { steps: [['wait', 1500]], marks: [
    { id: 'mass', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.session-need-zones"] .card-glattt-header-controls .segmented-control-glattt:nth-of-type(1)', at: 'l' },
    { id: 'art', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.session-need-zones"] .card-glattt-header-controls .segmented-control-glattt:nth-of-type(2)', at: 't' },
    { id: 'quote', kind: 'badge', n: 3, sel: '[data-statistic-key="kunden.session-need-zones"] .card-glattt-header-controls .badge-glattt', at: 'b' },
  ] }),
  karte('r8-sitzungsbedarf-abbruch', '/hub/reports/client-statistics', 'Unter 8 Sitzungen geblieben', { steps: [['wait', 1500]], marks: [
    { id: 'art', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.session-need-dropout"] .card-glattt-header-controls .segmented-control-glattt', at: 'l' },
    { id: 'quote', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.session-need-dropout"] .card-glattt-header-controls .badge-glattt', at: 'b' },
  ] }),
  karte('r8-auffrischung-mehrfach', '/hub/reports/client-statistics', 'Auffrischungen: einmal oder mehrfach', { steps: [['wait', 1500]], marks: [
    { id: 'streifen', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.refresh-frequency"] .stat-strip-glattt', at: 'l' },
    { id: 'saeulen', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.refresh-frequency"] .chart-canvas-glattt', at: 't' },
  ] }),
  // 24.11.2026: Aktive Körperzonen & Behandlungsrate, Bestand nach letzter Sitzung
  karte('r8-behandlungsrate', '/hub/reports/client-statistics', 'Aktive Körperzonen & Behandlungsrate', { steps: [['wait', 1500]], marks: [
    { id: 'einheit', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.zone-activity-trend"] .card-glattt-header-controls .segmented-control-glattt:nth-of-type(1)', at: 'l' },
    { id: 'art', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.zone-activity-trend"] .card-glattt-header-controls .segmented-control-glattt:nth-of-type(2)', at: 't' },
    { id: 'rate', kind: 'badge', n: 3, sel: '[data-statistic-key="kunden.zone-activity-trend"] .card-glattt-header-controls .badge-glattt', at: 'b' },
  ] }),
  karte('r8-bestand', '/hub/reports/client-statistics', 'Offene Pakete nach letzter Sitzung', { steps: [['wait', 1500]], marks: [
    { id: 'einheit', kind: 'badge', n: 1, sel: '[data-statistic-key="kunden.zone-activity-stock"] .card-glattt-header-controls .segmented-control-glattt:nth-of-type(1)', at: 'l' },
    { id: 'ruhend', kind: 'badge', n: 2, sel: '[data-statistic-key="kunden.zone-activity-stock"] .card-glattt-header-controls .badge-glattt', at: 'b' },
  ] }),
  // ── 9 Mitarbeiterperformance
  kopf('r9-kopf', '/hub/reports/staff-performance'),
  karte('r9-personen', '/hub/reports/staff-performance', 'Beratungs-Ranking'),
  karte('r9-ampel', '/hub/reports/staff-performance', 'Tagesmessung'),
  // 02.11.2026: Termine einer Mitarbeiterin — Tabelle des Behandlungs-Rankings, Klick auf den ersten Namen, Modal
  { name: 'r9-termine', url: '/hub/reports/staff-performance', wait: 5000,
    steps: [['loaded'], ['scroll', '.card-glattt-title, h2, h3', 'Behandlungs-Ranking'], ['wait', 1200],
            ['fn', async (page, L) => {
              await page.evaluate(() => {
                const card = [...document.querySelectorAll('.card-glattt')].find(c => c.querySelector('.card-glattt-title')?.textContent.includes('Behandlungs-Ranking'));
                card?.querySelector('input[name="view-treatments"][value="table"]')?.click();
              });
              await L.wait(page, 1500);
              // KLICK_STAFF wählt eine bestimmte Person (lokal die mit Hub-Einträgen), sonst die Erstplatzierte
              await page.evaluate((wanted) => {
                const card = [...document.querySelectorAll('.card-glattt')].find(c => c.querySelector('.card-glattt-title')?.textContent.includes('Behandlungs-Ranking'));
                const links = [...(card?.querySelectorAll('button.link-glattt') || [])];
                (links.find(b => wanted && b.textContent.includes(wanted)) || links[0])?.click();
              }, process.env.KLICK_STAFF || '');
              await L.wait(page, 3000);
            }]],
    clip: '.modal-glattt', marks: [{ id: 'kopf', kind: 'badge', n: 2, sel: '.modal-glattt-header-title', at: 'l' }] },
  // ── 10 Schulden
  kopf('r10-kopf', '/hub/reports/schulden'),
  karte('r10-rls', '/hub/reports/schulden', 'Rücklastschriften nach Grund'),
  karte('r10-bestand', '/hub/reports/schulden', 'Bestand nach Prozessstufe'),
  // ── 11 Office-Teammeeting
  kopf('r11-kopf', '/hub/reports/office-meeting'),
  karte('r11-service', '/hub/reports/office-meeting', 'Kundenservice-Tickets'),
  karte('r11-bloecke', '/hub/reports/office-meeting', 'SEPA: innerhalb 30 Tagen gezahlt'),
  // ── 12 Gutschein-Aktion
  kopf('r12-kopf', '/hub/reports/gutscheinaktion'),
  // 21.12.2026: ganze Karte „Gutscheinverkäufe“ mit der neuen Tabelle „Nach Institut“
  karte('r12-verkaeufe', '/hub/reports/gutscheinaktion', 'Gutscheinverkäufe', { marks: [
    { id: 'institut', kind: 'frame', color: 'teal', sel: '.voucher-sales-branches' },
  ] }),
  karte('r12-annahme', '/hub/reports/gutscheinaktion', 'Annahme der Gutschein-Aktion'),
  karte('r12-vergleich', '/hub/reports/gutscheinaktion', 'Gutscheinkäufer im Vergleich'),
  // ── 13 HR-Kennzahlen
  kopf('r13-kopf', '/hub/reports/hr-kennzahlen'),
  karte('r13-kapazitaet', '/hub/reports/hr-kennzahlen', 'Kapazität: Soll gegen Ist'),
  karte('r13-abwesenheit', '/hub/reports/hr-kennzahlen', 'Abwesenheiten und Krankenquote'),
  // ── 14 Ads-Analyse
  kopf('r14-kopf', '/hub/reports/ads-analysis'),
  karte('r14-kosten', '/hub/reports/ads-analysis', 'Kostenverlauf & Kosten pro Lead'),
  karte('r14-kette', '/hub/reports/ads-analysis', 'Buchungen pro Quelle & Monat'),
  karte('r14-ergebnis', '/hub/reports/ads-analysis', 'Buchungsergebnis nach Herkunft'),
  // ── 15 Besucher & Buchungs-Funnel
  kopf('r15-kopf', '/hub/reports/visitor-funnel'),
  karte('r15-herkunft', '/hub/reports/visitor-funnel', 'Herkunft der Besucher'),
  karte('r15-funnel', '/hub/reports/visitor-funnel', 'Buchungs-Funnel'),
  karte('r15-bewertungen', '/hub/reports/visitor-funnel', 'Google-Bewertungen', { marks: [
    { id: 'umschalter', kind: 'badge', n: 1, ...L.byText('.segmented-control-glattt-label', 'Google-Klicks'), at: 'l' },
  ] }),
  // ── 16 glattt-Pakete
  kopf('r16-kopf', '/hub/reports/client-courses'),
  karte('r16-verkauft', '/hub/reports/client-courses', 'Monatliche Übersicht'),
  // ── 17 Eigene Dashboards (18.10.2026): Links, Notizen, Notiz-Kachel — Beispiel-Dashboard des Test-Kontos
  { name: 'r17-kopf', url: '/hub/reports/custom-dashboard/20', wait: 6000, steps: [['loaded'], ['wait', 2000]], marks: [
    { id: 'links', kind: 'badge', n: 1, sel: '.dashboard-links-glattt', at: 'l' },
    { id: 'notiz', kind: 'badge', n: 2, sel: '.dashboard-note-form-glattt', at: 'l' },
    { id: 'verlauf', kind: 'badge', n: 3, sel: '.dashboard-notes-list-glattt', at: 'l' },
  ] },
  { name: 'r17-kachel', url: '/hub/reports/custom-dashboard/20', wait: 6000, steps: [['loaded'], ['scrollSel', '.dashboard-note-tile-glattt', 'center'], ['wait', 1500]],
    clip: '.dashboard-note-tile-glattt', marks: [] },
  { name: 'r17-assistent-links', url: '/hub/reports/custom-dashboard/20', wait: 6000, steps: [['loaded'], ['wait', 1500],
    ['click', '.dashboard-header-actions-glattt button', 'Bearbeiten', 2500]], clip: '.modal-glattt-xl', marks: [
    { id: 'links', kind: 'frame', color: 'teal', sel: '.wizard-links-glattt' },
  ] },
  { name: 'r17-assistent-notiz', url: '/hub/reports/custom-dashboard/20', wait: 6000, steps: [['loaded'], ['wait', 1500],
    ['click', '.dashboard-header-actions-glattt button', 'Bearbeiten', 2500],
    ['fn', async (page) => { await page.evaluate(() => { const el = document.querySelector('.modal-glattt-xl'); const a = Alpine.$data(el); a.step = 3; }); await page.waitForTimeout(1200); }]],
    clip: '.modal-glattt-xl', marks: [
    { id: 'editor', kind: 'frame', color: 'teal', sel: '.wizard-note-editor-glattt' },
  ] },
  { name: 'r16-nutzung', url: '/hub/reports/client-courses', wait: 5000, steps: [['loaded'], ['scrollSel', '.kpi-dashboard', 'start'], ['wait', 800]], clip: '.kpi-dashboard', marks: [] },
  // ── 19 Laser-Auswertung (28.12.2026)
  karte('r19-impulse', '/hub/reports/laser', 'Impulse pro Raum und Monat', { marks: [
    { id: 'schnitt', kind: 'badge', n: 2, sel: '[data-statistic-key="laser.impulse"] .chart-canvas-glattt', at: 'l' },
    { id: 'hohl', kind: 'badge', n: 3, ...L.byText('[data-statistic-key="laser.impulse"] .form-glattt-hint', 'Monate mit hohlem Punkt'), at: 'l' },
    { id: 'nicht', kind: 'badge', n: 4, ...L.byText('[data-statistic-key="laser.impulse"] button', 'Anzeigen'), at: 'r' },
  ] }),
  karte('r19-raeume', '/hub/reports/laser', 'Impulse pro Raum und Monat', { steps: [['click', '[data-statistic-key="laser.impulse"] .segmented-control-glattt-label', 'Räume', 2500]], marks: [
    { id: 'raeume', kind: 'badge', n: 1, ...L.byText('[data-statistic-key="laser.impulse"] .segmented-control-glattt-label', 'Räume'), at: 'l' },
  ] }),
  karte('r19-fehlercodes', '/hub/reports/laser', 'Häufigkeit je Fehlercode', { marks: [
    { id: 'balken', kind: 'badge', n: 1, sel: '[data-statistic-key="laser.fehlercodes"] .chart-canvas-glattt', at: 'l' },
    { id: 'offen', kind: 'badge', n: 2, sel: '[data-statistic-key="laser.fehlercodes"] .form-glattt-hint', at: 'l' },
  ] }),
  karte('r19-reparaturkosten', '/hub/reports/laser', 'Reparaturkosten der Laser'),
];

// Kartentitel je Bericht nachschärfen: Wer eine Karte umbenennt, trägt hier den neuen Titel ein.
const TITEL = JSON.parse(process.env.KLICK_TITEL || '{}');
for (const p of PLAN) if (TITEL[p.name]) { p.clip = 'card:' + TITEL[p.name]; p.steps[1] = ['scroll', '.card-glattt-title, h2, h3', TITEL[p.name]]; }

P.run(PLAN, L, { nur: process.argv.slice(2) });
