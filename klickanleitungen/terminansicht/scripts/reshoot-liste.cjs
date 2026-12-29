/* a2 Zeitachse eines Standorts und a3 Liste mit „Jetzt“ (28.12.2026). Nur lesen, am besten am Nachmittag
   eines Werktags; Namen kommen aus shared/lib/beispielnamen.cjs. KLICK_APT/KLICK_DATE beliebig.
   KLICK_JETZT='2026-12-28T16:54:00' stellt die Uhr des Browsers, KLICK_NUR=a2 lässt die Liste aus.       */
const L = require('./lib.cjs');
const ORT = process.env.KLICK_ORT || 'Hannover';   // Standort mit laufenden Terminen
(async () => {
  const { browser, ctx, page } = await L.launch({ fresh: true, ohneWorker: true, viewport: { width: 1440, height: 900 } });
  await require('../../shared/lib/beispielnamen.cjs')(page);
  // Die Begrüßung von glatttBert liegt sonst über der Zeitachse
  await page.addInitScript((tag) => { try { localStorage.setItem('bertGreetingShown', tag); } catch (e) {} }, (process.env.KLICK_JETZT || new Date().toISOString()).slice(0, 10));
  await L.login(page, ctx);
  if (process.env.KLICK_JETZT) await page.clock.install({ time: new Date(process.env.KLICK_JETZT) });
  const idle = () => page.waitForFunction(() => window.aptPage && !aptPage.isLoading && aptPage.staffDataLoaded && aptPage.dayColumns !== undefined && aptPage.contractStats, null, { timeout: 45000 }).then(() => page.waitForTimeout(700));
  await L.goto(page, '/hub/appointments', 500); await idle();
  await page.evaluate((ort) => { const id = [...aptPage.branchInfo.values()].find(b => b.name.includes(ort)).id; localStorage.setItem('selectedBranch', id); window.dispatchEvent(new CustomEvent('branchChanged', { detail: { branchId: id } })); }, ORT);
  await page.waitForTimeout(800); await idle();
  await page.evaluate(() => document.querySelector('[data-view=calendar]').click()); await page.waitForTimeout(700);
  // Lokal fehlt das Bild des Standorts — dann das glattt-Zeichen zeigen
  await page.evaluate(() => document.querySelectorAll('img').forEach(i => { if (i.complete && !i.naturalWidth) i.src = '/images/glattt-icon.png'; }));
  await page.waitForTimeout(400);
  await L.shot(page, 'a2-zeitachse', { noScroll: true, marks: [
    { id: 'umschalter', kind: 'badge', n: 1, sel: '[data-view=calendar]', at: 'l' },
    { id: 'termin', kind: 'badge', n: 2, at: 'l', fn: () => { const e = [...document.querySelectorAll('.apt-block')].find(x => { const b = x.getBoundingClientRect(); return b.top > 330 && b.bottom < 880; }); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; } },
    { id: 'frei', kind: 'badge', n: 3, at: 'r', fn: () => { const e = [...document.querySelectorAll('[data-free]')].find(x => { const b = x.getBoundingClientRect(); return b.bottom > 330 && b.top < 820 && b.right < 1430; }); if (!e) return null; const b = e.getBoundingClientRect(); const y = Math.max(b.y, 300); return { x: b.x, y, w: b.width, h: Math.min(b.bottom - y, 40) }; } },
    { id: 'beratung', kind: 'badge', n: 4, sel: '#filter-consultation', at: 'l' },
    { id: 'zahlen', kind: 'badge', n: 5, sel: '#appointments-kpi-line', at: 'l' },
  ] });
  if (process.env.KLICK_NUR !== 'a2') {
  await page.evaluate(() => document.querySelector('[data-view=list]').click()); await page.waitForTimeout(700);
  await L.shot(page, 'a3-liste-jetzt');
  }
  await page.evaluate(() => localStorage.removeItem('selectedBranch'));
  await browser.close();
})().catch(e => { console.log('FEHLER', e.message.slice(0, 400)); process.exit(1); });
