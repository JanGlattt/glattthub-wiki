/* Leitungsbonus mit Stufen (ab Januar 2027) — Bilder für Bonus-Board 3, 4 und 5.
   Aufgenommen lokal mit einem Testkonto der Klasse „Leitung“ und dem Verwaltungs-Recht. Namen und
   Hinweistexte werden im Browser durch Beispiele ersetzt; es wird nichts gespeichert.          */
const L = require('./lib.cjs');

// Karte an den oberen Rand holen und ihren Ausschnitt liefern
async function cardClip(page, sel, pad = 12) {
  await page.evaluate((q) => { document.querySelector(q).scrollIntoView({ block: 'start' }); window.scrollBy(0, -40); }, sel);
  await L.wait(page, 500);
  return L.clipOf(page, sel, pad);
}

(async () => {
  const { browser, ctx, page } = await L.launch();
  await L.login(page, ctx);

  // ── q6 Stufen-Karte auf „Mein Board“
  await L.openBoard(page, { view: 'own' });
  await page.evaluate(() => {
    const b = window.B();
    b.me.rules.filter((r) => r.stages).forEach((r) => {
      r.stages.goals.forEach((g) => { g.overridden = false; });
      if (r.stages.texts.joker) r.stages.texts.joker = r.stages.texts.joker.replace('2026', '2027');
    });
    b.dataVersion++;
  });
  await L.wait(page, 800);
  const card = 'section.card-glattt:has(.bonus-stage-stairs)';
  await L.shot(page, 'q6-leitungsbonus', { clip: await cardClip(page, card), noScroll: true, marks: [
    { id: 'treppe', kind: 'badge', n: 1, sel: '.bonus-stage-step.is-current', at: 'tr' },
    { id: 'satz', kind: 'badge', n: 2, sel: '.bonus-stage-main', at: 'r' },
    { id: 'ziele', kind: 'badge', n: 3, sel: '.bonus-stage-goal-head', at: 't' },
    { id: 'joker', kind: 'badge', n: 4, ...L.byText('.bonus-note-glattt', 'Joker'), at: 'r' },
  ]});

  // ── s7 Stufen in der Verwaltung, s8 Fenster „Stufe setzen“
  await L.openAdmin(page, 3500);
  await page.evaluate((m) => { const a = window.A(); if (a.month !== m) { a.month = m; } }, L.MONTH);
  await L.wait(page, 2500);
  await page.evaluate(() => {
    const names = ['Lena Koch', 'Mia Wolf', 'Sara Lind', 'Nora Beck', 'Julia Hahn', 'Ida Brandt'];
    const branches = ['Bielefeld', 'Hannover', 'Osnabrück', 'Bremen', 'Braunschweig'];
    const a = window.A();
    a.stageRows = branches.map((b, i) => ({ ...a.stageRows[0], user_id: 9000 + i, name: names[i], branch_name: b, stage: [3, 3, 1, 2, 3][i],
      goodie: false, jokers_used: i === 1 ? 1 : 0, joker_month: i === 1 ? '2026-10' : null,
      correction: i === 3 ? { id: 1, reason: 'Rückkehr aus der Elternzeit', created_by: null } : null }));
    a.dataVersion++;
  });
  await L.wait(page, 700);
  await page.evaluate(() => { [...document.querySelectorAll('h3')].find((h) => h.textContent.startsWith('Stufen im')).closest('.card-glattt').id = 'klick-stufen'; });
  await L.shot(page, 's7-stufen', { clip: await cardClip(page, '#klick-stufen'), noScroll: true, marks: [
    { id: 'stufe', kind: 'badge', n: 1, ...L.byText('#klick-stufen td', 'Stufe 3'), at: 'r' },
    { id: 'joker', kind: 'badge', n: 2, ...L.byText('#klick-stufen td', 'noch da'), at: 'r' },
    { id: 'setzen', kind: 'badge', n: 3, sel: '#klick-stufen tbody .btn-glattt-icon', at: 'l' },
  ]});
  await page.evaluate(() => { const a = window.A(); a.openStageModal(a.stageRows[3]); });
  await L.wait(page, 900);
  await page.evaluate(() => { [...document.querySelectorAll('.modal-glattt')].find((m) => m.offsetParent !== null && /Stufe setzen/.test(m.textContent)).id = 'klick-stufe-setzen'; });
  await L.shot(page, 's8-stufe-setzen', { clip: await L.clipOf(page, '#klick-stufe-setzen', 0), noScroll: true, marks: [] });
  await page.evaluate(() => { window.A().showStageModal = false; });
  await L.wait(page, 500);

  // ── r7 Minimalziele mit „Freunde werben“
  await page.evaluate(() => {
    const goals = { Bielefeld: [175, 26], Hannover: [165, 23], 'Osnabrück': [155, 21], Bremen: [105, 11], Braunschweig: [100, 11] };
    const a = window.A();
    a.targets = a.targets.filter((t) => Object.keys(goals).some((n) => t.branch_name.includes(n)));
    a.targets.forEach((t) => { const g = goals[Object.keys(goals).find((n) => t.branch_name.includes(n))]; Object.assign(t, { kpz_target: g[0], leadership_kpz_target: null, google_target: 10, referral_kpz_target: g[1], inherited_from: null }); });
    [...document.querySelectorAll('h3')].find((h) => h.textContent.startsWith('Minimalziele')).closest('.card-glattt').id = 'klick-ziele';
  });
  await L.wait(page, 600);
  await L.shot(page, 'r7-minimalziele', { clip: await cardClip(page, '#klick-ziele'), noScroll: true, marks: [
    { id: 'ziel', kind: 'badge', n: 1, sel: '#klick-ziele tbody input', at: 'l' },
  ]});

  // ── r12/r13 Regel-Assistent: Zielbündel und Stufen (wird verworfen)
  await page.evaluate(() => { const a = window.A(); a.openWizard(a.rules.find((r) => r.condition_type === 'all_goals')); a.form.valid_from = '2027-01-01'; a.wizardStep = 3; });
  await L.wait(page, 1200);
  const wizard = async () => { await page.evaluate(() => { [...document.querySelectorAll('.modal-glattt')].find((m) => m.offsetParent !== null && m.querySelector('.bonus-stage-config-goal')).id = 'klick-assistent'; }); return L.clipOf(page, '#klick-assistent', 0); };
  await L.shot(page, 'r12-stufen-ziele', { clip: await wizard(), noScroll: true, marks: [
    { id: 'ziele', kind: 'badge', n: 1, sel: '.bonus-stage-config-goal', at: 'tl' },
  ]});
  await page.evaluate(() => { window.A().wizardStep = 4; });
  await L.wait(page, 800);
  await L.shot(page, 'r13-stufen-praemie', { clip: await wizard(), noScroll: true, marks: [
    { id: 'betraege', kind: 'badge', n: 2, ...L.byText('.input-glattt-floating-label', 'Stufe 1'), at: 'r' },
    { id: 'joker', kind: 'badge', n: 3, ...L.byText('.input-glattt-floating-label, .dropdown-glattt-label', 'Joker je Kalenderjahr'), at: 'r' },
    { id: 'start', kind: 'badge', n: 4, ...L.byText('.input-glattt-floating-label, .dropdown-glattt-label', 'Start-Stufe'), at: 'r' },
  ]});
  console.log('Hinweis: nichts gespeichert — Assistent und Fenster verworfen.');
  await browser.close();
})();
