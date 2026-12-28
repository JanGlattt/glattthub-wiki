/* i6 Filterblatt und i7 Filter-Marken der Kundenliste (28.12.2026). Nur lesen, Namen aus beispielnamen.cjs. */
const L = require('./lib.cjs');
(async () => {
  const { browser, ctx, page } = await L.launch({ fresh: true, ohneWorker: true, viewport: { width: 1440, height: 900 } });
  await require('../../shared/lib/beispielnamen.cjs')(page);
  await L.login(page, ctx);
  const idle = () => page.waitForFunction(() => { const e = document.querySelector('[x-data="clientsPage()"]'); return e && window.Alpine && !Alpine.$data(e).busy; }, null, { timeout: 30000 }).then(() => page.waitForTimeout(700));
  await L.goto(page, '/hub/clients', 500); await idle();
  await page.click('.clients-filter-button'); await page.waitForTimeout(500);
  for (const t of ['Läuft', 'Noch offen']) await page.click(`.filter-group-glattt button:has-text("${t}")`);
  await idle();
  await L.shot(page, 'i6-filterblatt', { noScroll: true, marks: [
    { id: 'auswahl', kind: 'badge', n: 1, sel: '.filter-group-glattt', at: 'l' },
    { id: 'anzeigen', kind: 'badge', n: 2, sel: '.clients-filter-apply', at: 'l' },
  ] });
  await page.click('.clients-filter-apply'); await page.waitForTimeout(700);
  await L.shot(page, 'i7-filter-marken', { marks: [
    { id: 'marken', kind: 'badge', n: 3, sel: '.clients-filter-chips', at: 'l' },
    { id: 'suche', kind: 'badge', n: 4, sel: '.search-glattt', at: 'l' },
  ] });
  await browser.close();
})().catch(e => { console.log('FEHLER', e.message.slice(0, 400)); process.exit(1); });
