/* Nachaufnahme „Aktionscode oder Weihnachtssitzung“ (01.12.2026): Preis-Modul des Behandlungsvertrags
   mit dem Umschalter im goldenen Aktions-Hinweis (f5, Terminansicht 3). Voraussetzung lokal wie bei
   reshoot-bn.cjs, dazu eine heute laufende Zugabe-Aktion (bonus_session_campaigns). Liest nur, reicht
   nichts ein. */
const C = require('./common.cjs'); const L = C.L;
const F = () => Alpine.$data(document.querySelector('[x-data^="formFill"]'));

(async () => {
  const { browser, ctx, page } = await L.launch();
  page.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url().slice(0, 110)); });
  await L.login(page, ctx);
  await C.ensureSession(page);
  await C.openForm(page, 'Behandlungsvertrag');
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('body-zones-changed', { detail: { zones: ['achseln', 'bikini', 'unterschenkel_links', 'unterschenkel_rechts'] } })));
  await L.wait(page, 800);
  await page.evaluate(() => { F().values['radio_1770673856847'] = 'zahlung_in_monatlichen_raten'; });
  await L.wait(page, 1500);
  await page.waitForFunction(() => F().priceLoading === false && F().priceData, null, { timeout: 30000 }).catch(() => {});
  await page.waitForFunction(() => F().promoSuggestion !== null, null, { timeout: 8000 }).catch(async () => {
    await page.evaluate(async () => { await F().loadPromoSuggestion(S().appointment?.clientId); });
    await page.waitForFunction(() => F().promoSuggestion !== null, null, { timeout: 8000 }).catch(() => console.log('kein promoSuggestion'));
  });
  await L.wait(page, 800);
  await page.evaluate(() => { const d = F(); const opts = d.getCurrentPriceOptions(); const o = opts.find(x => x.months === 19) || opts[0]; if (o) d.selectPriceOption(o, d.getPriceFieldName()); });
  await L.wait(page, 800);
  const state = () => page.evaluate(() => JSON.stringify({ gewinn: F().promoSuggestion?.label, alternative: F().promoSuggestion?.alternative, rabatt: F().selectedDiscount?.name || null, feld: (() => { const e = document.querySelector('.contract-price-discounts select'); return e ? e.options[e.selectedIndex]?.text : null; })(), text: F().promoStateText(), preis: document.querySelector('.contract-price-summary, .contract-price-total')?.innerText.replace(/\s+/g, ' ').slice(0, 160) }));
  console.log('Vorwahl:', await state());
  const marks = [
    { id: 'opt', kind: 'badge', n: 2, sel: 'label.contract-price-option', at: 'l' },
    { id: 'rabatt', kind: 'badge', n: 3, sel: '.contract-price-discounts select', at: 'l' },
    { id: 'promo', kind: 'badge', n: 4, sel: '.contract-price-promo-hint', at: 'l' },
    { id: 'wahl', kind: 'badge', n: 5, sel: '.contract-price-promo-choice .segmented-control-glattt', at: 'r' },
  ];
  await C.scrollToSel(page, '.contract-price-promo-hint', 220);
  await L.shot(page, 'f5-vertrag-zahlungsoption', { noScroll: true, marks });
  // Zweites Bild: Kundin wählt die Weihnachtssitzung
  await page.click('.contract-price-promo-choice .segmented-control-glattt-option:nth-child(2) input', { force: true });
  await L.wait(page, 800);
  console.log('nach Wahl:', await state());
  await L.shot(page, 'f5b-vertrag-weihnachtssitzung', { noScroll: true, marks: [ { id: 'wahl', kind: 'badge', n: 5, sel: '.contract-price-promo-choice .segmented-control-glattt', at: 'r' }, { id: 'rabatt', kind: 'badge', n: 3, sel: '.contract-price-discounts select', at: 'l' } ]});
  await page.click('.contract-price-promo-choice .segmented-control-glattt-option:nth-child(1) input', { force: true });
  await L.wait(page, 600);
  console.log('zurück:', await state());
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
