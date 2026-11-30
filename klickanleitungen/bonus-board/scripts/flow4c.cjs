/* Dokument R, Nachtrag — Instituts-Challenge „Gutscheinverkäufe“ (Ziel je Institut, anteiliges Minimalziel)
   Braucht das Verwaltungs-Recht. Der Assistent wird nur GEÖFFNET, mit Beispielwerten gefüllt
   und wieder verworfen — es wird keine Challenge gespeichert.                                */
const L = require('./lib.cjs');

(async () => {
  const { browser, ctx, page } = await L.launch();
  await L.login(page, ctx);
  await L.openAdmin(page, 3000);

  await L.clickText(page, '.btn-glattt-primary', 'Neue Challenge', 1800);
  const month = process.env.KLICK_MONTH_OPEN || L.MONTH;
  await page.evaluate((m) => { window.A().form.challenge_month = m; }, month);
  await L.wait(page, 400);
  await page.evaluate((m) => {
    const a = window.A();
    const goals = { Bielefeld: '2000', Hannover: '1500', 'Osnabrück': '1500', Bremen: '1200', Braunschweig: '1200' };
    a.form.name = 'Cozy Christmas';
    a.form.recipient_type = 'class';
    a.form.metric = 'voucher_sales_value';
    a.form.metric_scope = 'branch';
    a.form.condition_type = 'threshold';
    a.form.threshold_value = '';
    // Nur die fünf Institute mit Ziel nehmen teil
    const picked = a.branches.filter((b) => Object.keys(goals).some((name) => b.name.includes(name)));
    a.form.recipient_branch_ids = picked.map((b) => b.id);
    a.form.branch_values = Object.fromEntries(picked.map((b) => [b.id, goals[Object.keys(goals).find((name) => b.name.includes(name))]]));
    a.form.requires_prorata_target = true;
    const [y, mo] = m.split('-').map(Number);
    const prev = new Date(y, mo - 2, 25);
    a.form.period_from = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-25`;
    a.form.period_until = m + '-24';
    a.wizardStep = 3;
  }, month);
  await L.wait(page, 1500);
  const state = await page.evaluate(() => {
    const a = window.A();
    return { branches: a.thresholdBranches().length, complete: a.branchValuesComplete(), proceed: a.canProceed, valid: a.periodValid(), payload: a.buildPayload().condition_config };
  });
  console.log('Formular:', JSON.stringify(state));

  // Nach unten rollen: Zählzeitraum, Ziele je Institut und die Zusatzbedingung stehen unter der Kennzahl
  await page.evaluate(() => { document.querySelectorAll('.modal-glattt-body, .modal-glattt *').forEach((el) => { if (el.scrollHeight > el.clientHeight + 40 && getComputedStyle(el).overflowY !== 'visible') el.scrollTop = el.scrollHeight; }); });
  await L.wait(page, 600);

  // Ausschnitt ohne Rand: hinter dem Fenster steht die Regel-Liste (Regelnamen mit echten Personen)
  await L.shot(page, 'r11-gutschein-challenge', { clip: await L.clipOf(page, '.modal-glattt', 0), noScroll: true, marks: [
    { id: 'zeitraum', kind: 'badge', n: 1, ...L.byText('.input-glattt-floating-label', 'Zählt ab'), at: 'l' },
    { id: 'ziele', kind: 'badge', n: 2, ...L.byText('.form-glattt-label', 'Eigenes Ziel je Institut'), at: 'l' },
  ]});

  await page.keyboard.press('Escape');
  await L.wait(page, 800);
  console.log('Hinweis: Assistent verworfen — keine Challenge gespeichert.');
  await browser.close();
})();
