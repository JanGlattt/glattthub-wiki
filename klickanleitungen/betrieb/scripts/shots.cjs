/* Aufnahmelauf „Betrieb" — Institute, Formulare, Services.
   Der Lauf **liest nur**: Detailseiten werden geöffnet, Reiter gewechselt, Fenster geöffnet und
   mit Escape verworfen. Nichts wird gespeichert. Einzige Ausnahme: „Formular teilen" erzeugt
   einen 48-Stunden-Link (kein Versand) — so wie es die Terminansicht-Serie auch tut.

   Aufruf:  node scripts/shots.cjs            (alle)
            node scripts/shots.cjs b3-kennzahlen   (einzeln)                                        */
const L = require('./lib.cjs');
const P = require('../../shared/lib/plan.cjs');

const INSTITUT = '/hub/branches';
const oeffneInstitut = ['fn', async (page, L) => {
  await page.waitForSelector('a.institute-overview-card', { timeout: 20000 }).catch(() => console.log('INSTITUT-KARTEN FEHLEN'));
  await page.evaluate(() => document.querySelector('a.institute-overview-card')?.click());
  await L.wait(page, 3500); await L.waitLoaded(page);
}];
const reiter = (name) => ['tab', name, 3000];
// Formular-Karten: Knöpfe tragen nur Symbole und einen title („Formular testen" = Vorschau,
// „Formular bearbeiten" = Editor); der dritte Knopf ohne title öffnet das Menü.
const formKnopf = (title) => ['fn', async (page, L) => {
  const ok = await page.evaluate((t) => { const b = [...document.querySelectorAll('.card-glattt button')].find(b => b.offsetParent !== null && (t ? b.getAttribute('title') === t : !b.getAttribute('title'))); if (!b) return false; b.click(); return true; }, title);
  if (!ok) console.log('FORMULAR-KNOPF FEHLT:', title || 'Menü');
  await L.wait(page, 3500);
  await L.waitLoaded(page);
}];
const editor = formKnopf('Formular bearbeiten');
// Einstellungsfenster des Editors an einem Bereich öffnen (zuordnung | vertrag | mitunterzeichner | mail)
const oeffneEinstellungen = (tab) => ['fn', async (page, L) => {
  await page.evaluate((t) => { const el = document.querySelector('.form-editor-container'); Alpine.$data(el).openSettings(t); }, tab);
  await L.wait(page, 1500);
}];
// Editor eines bestimmten Formulars (Karte über den Namen finden)
const editorVon = (name) => ['fn', async (page, L) => {
  const ok = await page.evaluate((n) => { const card = [...document.querySelectorAll('.card-glattt')].find(c => c.offsetParent !== null && c.textContent.includes(n)); const b = card && [...card.querySelectorAll('button')].find(b => b.getAttribute('title') === 'Formular bearbeiten'); if (!b) return false; b.click(); return true; }, name);
  if (!ok) console.log('FORMULAR NICHT GEFUNDEN:', name);
  await L.wait(page, 3500);
  await L.waitLoaded(page);
}];
const vorschau = formKnopf('Formular testen');

// Kasse: Standort des Aufnahme-Laufs wählen (KLICK_KASSE_BRANCH, Standard Osnabrück) — die Seite merkt sich sonst den Sidebar-Filter
const kasseStandort = ['fn', async (page, L) => {
  await page.evaluate((id) => { const d = Alpine.$data(document.querySelector('[x-data^="cashClosingPage"]')); if (d && d.branchId !== id) d.branchId = id; }, process.env.KLICK_KASSE_BRANCH || '4Awk00OHdGhthWUrNgxakQ');
  await L.wait(page, 2500);
}];

// Inventar: eine Aktion auf der Seiten-Komponente ausführen und warten, bis sie geladen hat
const inv = (action) => ['fn', async (page, L) => {
  await page.evaluate(`(async () => { const d = Alpine.$data(document.querySelector('.inventory-page')); d.search = ''; await (${action.toString()})(d); })()`).catch((e) => console.log('INVENTAR:', e.message.slice(0, 200)));
  await page.waitForFunction(() => !Alpine.$data(document.querySelector('.inventory-page')).loading, null, { timeout: 15000 }).catch(() => {});
  await L.wait(page, 1500);
}];

const PLAN = [
  // ── Betrieb 1: Institute
  { name: 'b1-institute', url: INSTITUT, steps: [['loaded']], marks: [
    { id: 'karte', kind: 'frame', color: 'teal', sel: '.institute-overview-card, .institute-card-glattt' },
    { id: 'details', kind: 'badge', n: 1, ...L.byText('.institute-overview-card span', 'Details ansehen'), at: 'l' },
  ] },
  { name: 'b2-steckbrief', url: INSTITUT, steps: [['loaded'], oeffneInstitut, ['loaded']], marks: [
    { id: 'steckbrief', kind: 'frame', color: 'teal', sel: '.institute-profile-glattt, .institut-steckbrief-glattt, aside' },
    { id: 'menueband', kind: 'frame', sel: '.tab-band-glattt' },
  ] },
  { name: 'b3-kennzahlen', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Kennzahlen'), ['loaded'], ['wait', 1500]] },
  { name: 'b4-team', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Team'), ['loaded']], marks: [
    { id: 'pin', kind: 'badge', n: 4, sel: '.institute-staff-pin-btn', at: 'l' },
  ] },
  // „Neue PIN" (seit 14.10.2026): Dialog öffnen, freie PIN vorschlagen lassen — gespeichert wird nichts
  { name: 'b4b-team-pin', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Team'), ['loaded'],
    ['fn', async (page, L) => {
      const ok = await page.evaluate(() => { const b = [...document.querySelectorAll('.institute-staff-pin-btn')].find(x => x.offsetParent); if (!b) return false; b.click(); return true; });
      if (!ok) console.log('PIN-KNOPF FEHLT (Recht set_team_pin?)');
      await L.wait(page, 800);
      await page.evaluate(() => [...document.querySelectorAll('.team-pin-form button')].find(x => /vorschlagen/.test(x.textContent))?.click());
      await L.wait(page, 6000);
    }]], marks: [
    { id: 'kaestchen', kind: 'frame', color: 'teal', sel: '#team-pin-boxes' },
    { id: 'status', kind: 'badge', n: 1, sel: '.team-pin-status', at: 'l' },
    { id: 'vorschlag', kind: 'badge', n: 2, sel: '.team-pin-body .btn-glattt-ghost', at: 'l' },
    { id: 'speichern', kind: 'badge', n: 3, sel: '.team-pin-form button[type=submit]', at: 'l' },
  ] },
  // ── Betrieb 2: Institut pflegen
  { name: 'b5-infos', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Infos'), ['loaded']] },
  { name: 'b6-bank', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Bank'), ['loaded']] },
  { name: 'b7-zugang', url: INSTITUT, steps: [['loaded'], oeffneInstitut, reiter('Extern'), ['loaded']] },   // Reiter heißt „Extern"
  // ── Betrieb 3: Formulare
  { name: 'b8-formulare', url: '/hub/forms', steps: [['loaded']], marks: [
    { id: 'neu', kind: 'badge', n: 1, sel: 'a.btn-glattt-primary', at: 'l' },
    { id: 'karte', kind: 'frame', color: 'teal', sel: '.card-glattt' },
  ] },
  { name: 'b9-editor', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500]] },
  // Fenster „Element hinzufügen" (seit 28.09.2026): Ersatz für die Palette am iPad hochkant
  { name: 'b9b-element-hinzufuegen', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500],
    ['fn', async (page, L) => { await page.evaluate(() => { document.querySelector('[data-editor-add-element]')?.click(); }); await L.wait(page, 1200); }]],
    clip: '.form-editor-add-modal' },
  { name: 'b10-bedingungen', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500],
    ['fn', async (page, L) => {
      // Erstes Feld auf der Arbeitsfläche anklicken, damit die Einstellungsspalte es zeigt
      await page.evaluate(() => { const f = [...document.querySelectorAll('.form-editor-field')].find(e => e.offsetParent !== null); if (f) f.click(); });
      await L.wait(page, 1200);
      // „Bedingte Anzeige" steckt in der feststehenden Einstellungsspalte (eigener Scrollbereich):
      // die Spalte selbst rollen, das Fenster bleibt am Kopf des Editors — window.scrollTo würde
      // stattdessen die Formular-Einstellungen unter der Arbeitsfläche ins Bild holen.
      const ok = await page.evaluate(() => {
        const el = [...document.querySelectorAll('.form-editor-settings .toggle-glattt-label')].find(e => e.offsetParent !== null && e.textContent.trim().startsWith('Bedingte Anzeige'));
        if (!el) return false;
        // Schalter einschalten (nur in der Ansicht, nichts wird gespeichert), damit die Regel-Karte zu sehen ist
        const input = el.closest('.toggle-glattt-wrapper')?.querySelector('input[type="checkbox"]');
        if (input && !input.checked) input.click();
        const panel = el.closest('.form-editor-settings');
        const layout = document.querySelector('.form-editor-layout');
        window.scrollTo({ top: Math.max(0, layout.getBoundingClientRect().top + window.scrollY - 24), behavior: 'instant' });
        return true;
      });
      await L.wait(page, 800);
      await page.evaluate(() => {
        const el = [...document.querySelectorAll('.form-editor-settings .toggle-glattt-label')].find(e => e.offsetParent !== null && e.textContent.trim().startsWith('Bedingte Anzeige'));
        const panel = el.closest('.form-editor-settings');
        panel.scrollTop += el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 140;
      });
      if (!ok) console.log('ABSCHNITT FEHLT: Bedingte Anzeige');
      await L.wait(page, 700);
    }]], noScroll: true },
  // Einstellungen leben seit 19.09.2026 im Fenster (Zahnrad / Chip) mit Menüband
  { name: 'b11-einstellungen', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500]], marks: [
    { id: 'chips', kind: 'frame', color: 'teal', sel: '[data-editor-status]' },
    { id: 'edit', kind: 'badge', n: 1, sel: '[data-editor-status] .form-editor-status-edit', at: 'l' },
  ] },
  { name: 'b11b-einstellungen-fenster', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500], oeffneEinstellungen('zuordnung')], clip: '.form-editor-config-modal', marks: [
    { id: 'band', kind: 'frame', sel: '[data-editor-settings-band]' },
    { id: 'services', kind: 'badge', n: 2, ...L.byText('.form-editor-config-modal h3', 'Dienstleistungen'), at: 'l' },
    { id: 'pflicht', kind: 'badge', n: 3, ...L.byText('.form-editor-config-modal .toggle-glattt-label', 'Pflichtformular'), at: 'l' },
  ] },
  { name: 'b11c-vertrag-sepa', url: '/hub/forms', steps: [['loaded'], editor, ['wait', 2500], oeffneEinstellungen('vertrag')], clip: '.form-editor-config-modal', marks: [
    { id: 'vertrag', kind: 'badge', n: 4, ...L.byText('.form-editor-config-modal .toggle-glattt-label', 'Vertrag erstellen'), at: 'l' },
    { id: 'sepa', kind: 'badge', n: 5, ...L.byText('.form-editor-config-modal .toggle-glattt-label', 'SEPA-Mandat'), at: 'l' },
  ] },
  // Betrieb 3, Seite 5: Editor des Formulars „Erlaubnis Minderjährige" (Schalter + Mitunterzeichner-Card + Feld-Schalter)
  { name: 'b17-minderjaehrig-schalter', url: '/hub/forms', steps: [['loaded'], editorVon('Erlaubnis Minderjährige'), ['wait', 2500], oeffneEinstellungen('zuordnung')], clip: '.form-editor-config-modal', marks: [
    { id: 'minor', kind: 'badge', n: 1, sel: '[data-editor-minor-toggle]', at: 'l' },
  ] },
  { name: 'b18-mitunterzeichner', url: '/hub/forms', steps: [['loaded'], editorVon('Erlaubnis Minderjährige'), ['wait', 2500], oeffneEinstellungen('mitunterzeichner')], clip: '[data-editor-cosigner-card]', marks: [
    { id: 'aktiv', kind: 'badge', n: 2, sel: '[data-editor-cosigner-card] .toggle-glattt-wrapper', at: 'l' },
    { id: 'frage', kind: 'badge', n: 3, ...L.byText('[data-editor-cosigner-card] .form-glattt-hint', 'Die Frage'), at: 'l' },
    { id: 'mail', kind: 'badge', n: 4, ...L.byText('[data-editor-cosigner-card] .form-glattt-hint', 'An diese Adresse'), at: 'l' },
  ] },
  { name: 'b19-zweite-person', url: '/hub/forms', steps: [['loaded'], editorVon('Erlaubnis Minderjährige'), ['wait', 2500],
    ['fn', async (page, L) => {
      // Feld „Unterschrift" der zweiten Person wählen und das Panel zum Schalter scrollen
      await page.evaluate(() => { const f = [...document.querySelectorAll('.form-editor-field')].filter(e => e.offsetParent !== null); const sig = f.filter(e => /Unterschrift/.test(e.textContent)); (sig[sig.length - 1] || f[0])?.click(); });
      await L.wait(page, 1200);
      await page.evaluate(() => { const el = [...document.querySelectorAll('.form-editor-settings .toggle-glattt-label')].find(e => e.offsetParent !== null && e.textContent.trim().startsWith('Gehört zur zweiten Person')); const panel = el?.closest('.form-editor-settings'); if (el && panel) { panel.scrollTop += el.getBoundingClientRect().top - panel.getBoundingClientRect().top - 160; } el?.closest('.form-editor-layout')?.scrollIntoView({ block: 'start' }); });
      await L.wait(page, 800);
    }]], marks: [
    { id: 'schalter', kind: 'badge', n: 5, ...L.byText('.form-editor-settings .toggle-glattt-label', 'Gehört zur zweiten Person'), at: 'l' },
  ] },
  // ── Betrieb 4: Formular teilen
  // Der Teilen-Knopf der Vorschau ist ein Symbol-Knopf mit title (kein Text)
  { name: 'b12-teilen', url: '/hub/forms', steps: [['loaded'], vorschau, ['wait', 2500],
    ['fn', async (page, L) => { await page.click('button[title="Formular teilen"]'); await L.wait(page, 1800); await page.evaluate(() => { const el = document.querySelector('[x-data^="formFill"]'); if (el) Alpine.$data(el).shareChannel = 'whatsapp'; }); await L.wait(page, 500); }]], clip: '.modal-glattt' },
  { name: 'b13-geteiltes-formular', url: '/hub/forms', steps: [['loaded'], vorschau, ['wait', 2000], ['fn', async (page, L) => { await page.click('button[title="Formular teilen"]'); await L.wait(page, 1800); }],
    ['click', '.modal-glattt button', 'Link erstellen', 2500],
    ['fn', async (page, L) => {
      const url = await page.evaluate(() => { const i = [...document.querySelectorAll('.modal-glattt input')].find(i => /^https?:/.test(i.value)); return i ? i.value : null; });
      if (!url) { console.log('GETEILTER LINK FEHLT'); return; }
      await page.goto(url, { waitUntil: 'domcontentloaded' });
      await L.wait(page, 3500);
    }]] },
  { name: 'b14-einreichung', url: '/hub/forms', steps: [['loaded'], formKnopf(null), ['click', '.dropdown-glattt-item, [role=menuitem], a, button', 'Einreichungen', 3000], ['loaded'],
    ['fn', async (page, L) => { await page.evaluate(() => { const a = [...document.querySelectorAll('a[href], button')].find(e => /Ansehen|Details|Öffnen/.test(e.textContent) && e.offsetParent !== null); if (a) a.click(); }); await L.wait(page, 3000); }]] },
  // ── Betrieb 5: Services
  { name: 'b15-services', url: '/hub/services', steps: [['loaded'], ['wait', 1500]] },
  { name: 'b16-beratungsservices', url: '/hub/services', steps: [['loaded'], ['click', 'button', 'Liste', 2000]] },
  { name: 'b17-zuordnung', url: '/hub/contracts/body-zone-mapping', steps: [['loaded']], marks: ['.card-glattt'] },
  // Laser hat seit 18.09.2026 eine eigene Serie (klickanleitungen/laser)
  // ── Betrieb 5: Kasse (seit 10.10.2026 mit den Bewegungen des Tages — Beispieldaten des Aufnahme-Standorts)
  { name: 'kasse-web-list-light', url: '/hub/kasse', steps: [['loaded'], kasseStandort, ['loaded'], ['wait', 1200]], marks: [
    { id: 'heute', kind: 'frame', color: 'gold', sel: '.cash-today' },
    { id: 'bewegung', kind: 'badge', n: 1, ...L.byText('.cash-today button', 'Bewegung erfassen'), at: 'l' },
    { id: 'zaehlen', kind: 'badge', n: 2, ...L.byText('.cash-today button', 'Abschluss zählen'), at: 'l' },
  ] },
  { name: 'kasse-web-modal-light', url: '/hub/kasse', steps: [['loaded'], kasseStandort, ['loaded'], ['fn', async (page, L) => {
    await page.evaluate(() => Alpine.$data(document.querySelector('[x-data^="cashClosingPage"]')).openToday());
    await page.waitForFunction(() => { const d = Alpine.$data(document.querySelector('[x-data^="cashClosingPage"]')); return d.modalOpen && !d.dayLoading; }, null, { timeout: 20000 }).catch(() => console.log('ZÄHLBLATT NICHT OFFEN'));
    await L.wait(page, 1200);
  }]], clip: '.modal-glattt.cash-modal', marks: [
    { id: 'tresor', kind: 'badge', n: 1, ...L.byText('.cash-modal .form-glattt-label, .cash-modal label, .cash-modal h4', 'Tresor'), at: 'l' },
    { id: 'bewegungen', kind: 'badge', n: 2, ...L.byText('.cash-modal h4, .cash-modal .cash-section-title', 'Bewegungen'), at: 'l' },
  ] },
  // ── Betrieb 6: Inventar (seit 27.12.2026 Liste und Akte — lokal mit Beispieldaten des Kellers aufgenommen)
  { name: 'inventar-web-ueberblick-light', url: '/hub/inventory', steps: [['loaded'], ['wait', 1500], ['fn', async (page) => { await page.setViewportSize({ width: 1440, height: 1240 }); await page.waitForTimeout(600); }]], after: async (page) => { await page.setViewportSize({ width: 1440, height: 900 }); }, marks: [
    { id: 'reiter', kind: 'frame', color: 'gold', sel: '.inventory-page .tab-band-glattt, .inventory-tabs' },
    { id: 'suche', kind: 'badge', n: 1, sel: '.inventory-page .search-glattt', at: 'l' },
    { id: 'erledigen', kind: 'badge', n: 2, ...L.byText('.inventory-page .card-glattt-title', 'Zu erledigen'), at: 'l' },
    { id: 'gebucht', kind: 'badge', n: 3, ...L.byText('.inventory-page .card-glattt-title', 'Zuletzt gebucht'), at: 'l' },
  ] },
  { name: 'inventar-web-lager-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => {
    await d.go('stock', 'items'); const i = d.items.find((x) => x.name === 'Wasserfilter Vectus'); await d.showItem(i.id); d.quickTarget = d.quickTargetOptions.find((t) => t.label === 'Bielefeld')?.value || d.quickTarget;
  })] },
  { name: 'inventar-web-anlegen-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('stock', 'items'); d.startItem(null); d.itemForm.name = 'Wasserfilter'; await d.findSimilar(); })] },
  { name: 'inventar-web-buchen-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => {
    await d.go('stock', 'items'); await d.showItem(d.items.find((x) => x.name === 'Wasserfilter Vectus').id); d.startBooking('withdraw'); d.booking.quantity = '2';
  })] },
  { name: 'inventar-web-aufteilen-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => {
    await d.go('stock', 'items'); await d.showItem(d.items.find((x) => x.name === 'Wasserfilter Vectus').id); d.startSplit();
    d.split.rows[0].quantity = '5'; d.split.rows[1].locationId = d.binOptions.find((o) => o.label.startsWith('K · R04 · B3'))?.value || d.binOptions[3].value; d.split.rows[1].quantity = '4';
  })] },
  { name: 'inventar-web-woist-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('stock', 'items'); d.search = 'filter'; await d.onSearch(); })] },
  { name: 'inventar-web-regalplan-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('stock', 'items'); await d.showOnMap(d.items.find((x) => x.name === 'Wasserfilter Vectus')); })] },
  { name: 'inventar-web-plaetze-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('stock', 'places'); const walk = (l) => l.flatMap((x) => [x, ...walk(x.children || [])]); await d.showLocation(walk(d.locationTree).find((l) => l.code === 'K-R03-B2').id); })] },
  { name: 'inventar-web-teile-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('parts'); await d.showUnit(d.units.find((u) => u.serial === 'VL3M26011').id); })] },
  { name: 'inventar-web-vormerken-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('parts'); await d.showUnit(d.units.find((u) => u.serial === 'VL3M26011').id); await d.runUnitAction('reserve'); d.act.laserId = d.act.laserId || String(d.lasers[0]?.id || d.lasers[0]?.value || ''); })] },
  { name: 'inventar-web-abgleich-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('parts', 'mismatch'); })] },
  // Teile ohne Info und neu eingetippte Nummern gibt es lokal nicht: Die Aufnahme setzt Beispielzeilen nur in der Ansicht
  { name: 'inventar-web-nochda-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => {
    await d.go('parts', 'noinfo'); const day = (n) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const parts = d.units.filter((u) => u.serial).slice(0, 4);
    d.noInfo = parts.map((u, i) => ({ key: 'x' + i, unit_id: u.id, title: u.item_name, serial: u.serial, code: u.code, place: ['K · R01 · B3', 'K · R01 · B2', 'Lager Bielefeld', 'Lager Hannover'][i], where: ['K · R01 · B3', 'K · R01 · B2', 'Lager Bielefeld', 'Lager Hannover'][i], last_info_at: day([104, 98, 41, 36][i]), days: [104, 98, 41, 36][i] }));
    d.tally.no_info = d.noInfo.length; d.dataVersion++;
  })], marks: [
    { id: 'teil', kind: 'badge', n: 1, sel: '.inventory-lines .inventory-link', at: 'l' },
    { id: 'nochda', kind: 'badge', n: 2, ...L.byText('.inventory-lines button', 'Noch da'), at: 'r' },
  ] },
  { name: 'inventar-web-nummern-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => {
    await d.go('parts', 'numbers');
    const label = (t) => 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="#cfd5dc"/><rect x="18" y="58" width="164" height="84" rx="6" fill="#fff"/><text x="100" y="92" font-family="Helvetica" font-size="17" text-anchor="middle" fill="#333">S/N</text><text x="100" y="122" font-family="Helvetica" font-weight="700" font-size="22" text-anchor="middle" fill="#111">' + t + '</text></svg>');
    const row = (id, typ, serial, where, by, days, real) => ({ id, typ_label: typ, serial, where, by, since: new Date(Date.now() - days * 864e5).toISOString(), prefixes: ['MHP'], path: '#', photo_thumb: label(real), photo_full: label(real) });
    d.serialReviews = [row(1, 'Handstück', 'MHPN04022', 'Laser 35-3150 (BI.02)', 'Lena B.', 2, 'MHPN04022'), row(2, 'Handstück', 'MHPM4708', 'Laser 35-1982 (OS.02)', 'Alberto L.', 5, 'MHPM47008')];
    d.tally.serial_reviews = 2; d.dataVersion++;
  })], marks: [
    { id: 'foto', kind: 'badge', n: 1, sel: '.inventory-serial-photo', at: 'l' },
    { id: 'stimmt', kind: 'badge', n: 2, ...L.byText('.inventory-lines button', 'Nummer stimmt'), at: 'r' },
    { id: 'korrigieren', kind: 'badge', n: 3, ...L.byText('.inventory-lines button', 'Korrigieren'), at: 'l' },
  ] },
  { name: 'inventar-web-sendungen-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'transfers'); })] },
  { name: 'inventar-web-nachschub-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'supply'); })] },
  { name: 'inventar-web-fehlmenge-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'shortages'); })] },
  { name: 'inventar-web-set-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'kits'); d.showKit(d.kits[0]); })] },
  { name: 'inventar-web-liste-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'picks'); if (d.pickLists.length) await d.showPick(d.pickLists[0].id); })] },
  { name: 'inventar-web-bestellung-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'orders'); if (d.orders.length) await d.showOrder(d.orders[0].id); })] },
  { name: 'inventar-web-inventur-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('flows', 'counts'); if (d.counts.length) await d.showCount(d.counts[0].id); })] },
  { name: 'inventar-web-auswertung-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { await d.go('stats'); }), ['wait', 5000]] },
  // Etiketten: Der Druck am Mac geht nur in der Desktop-App — für die Aufnahme wird ihr Zustand gesetzt
  // (kein Druck, die Brücke zur App fehlt im Browser).
  { name: 'inventar-web-etiketten-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { d.printer.available = true; d.printer.host = '10.10.10.120'; d.showPrinter('list'); })] },
  { name: 'inventar-web-format-light', url: '/hub/inventory', steps: [['loaded'], inv(async (d) => { d.showPrinter('formats'); const f = d.formats.find((x) => x.is_default) || d.formats[0]; d.startFormat(f); d.formatForm.offset_x_mm = '1'; d.formatForm.offset_y_mm = '1,5'; })] },
];

P.run(PLAN, L, { nur: process.argv.slice(2) });
