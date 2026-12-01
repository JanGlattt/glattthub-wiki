/* Hilfslauf zum App-Bild (App 3): füllt im lokalen Hub Zonen und Ratenzahlung des Behandlungsvertrags
   und speichert den Entwurf — der Simulator-Lauf (LaunchFlashUITests.testIpadContractPromoChoice)
   öffnet dasselbe Formular und findet die Angaben vor. Reicht nichts ein. */
const C = require('./common.cjs'); const L = C.L;
const F = () => Alpine.$data(document.querySelector('[x-data^="formFill"]'));
(async () => {
  const { browser, ctx, page } = await L.launch();
  await L.login(page, ctx);
  await C.ensureSession(page);
  await C.openForm(page, 'Behandlungsvertrag');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('body-zones-changed', { detail: { zones: ['achseln', 'bikini', 'unterschenkel_links', 'unterschenkel_rechts'] } })));
  await L.wait(page, 800);
  await page.evaluate(() => { F().values['radio_1770673856847'] = 'zahlung_in_monatlichen_raten'; });
  await L.wait(page, 1500);
  await page.waitForFunction(() => F().priceLoading === false && F().priceData, null, { timeout: 30000 }).catch(() => {});
  await page.evaluate(() => { const d = F(); const opts = d.getCurrentPriceOptions(); const o = opts.find(x => x.months === 19) || opts[0]; if (o) d.selectPriceOption(o, d.getPriceFieldName()); });
  await L.wait(page, 800);
  console.log('Felder:', await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(F().values).filter(([k, v]) => v && (Array.isArray(v) ? v.length : true)).map(([k, v]) => [k, typeof v === 'object' ? JSON.stringify(v).slice(0, 90) : String(v).slice(0, 40)])))));
  await page.evaluate(async () => { await F().saveDraft(); });
  await L.wait(page, 1500);
  console.log('Entwurf gespeichert');
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
