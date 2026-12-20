/* Grundlagen 7 — Die Desktop-App im neuen Design: Leiste mit Suche, Glocke und Avatar (ab App 1.3.0)
 *
 * Startet die Desktop-App selbst (Electron aus dem Hub-Repo, eigener Datenordner, lokaler Hub)
 * und fotografiert wie flow7-desktop-app.cjs zwei Dokumente getrennt: die Leiste (Fensterinhalt,
 * hier 44 px) und die Seite im aktiven Tab. Beide werden mit sharp zu einem Bild zusammengesetzt;
 * die macOS-Fensterknöpfe zeichnet der Lauf selbst.
 *
 *   KLICK_HUB_ROOT=/Applications/MAMP/htdocs/glattthub \
 *   KLICK_HUB_URL=http://127.0.0.1:8123 KLICK_PIN=1234 \
 *   node scripts/flow7b-desktop-leiste.cjs [n1-leiste n2-suche n3-mitteilungen]
 *
 * Voraussetzung: Das angemeldete Konto hat im Profil das neue Design eingeschaltet — sonst zeigt
 * die App die bisherige Leiste und der Lauf bricht ab. Der Lauf schreibt nichts: Namen, Nummern
 * und Mitteilungen werden nur im DOM durch Beispiele ersetzt.
 */
const fs = require('fs');
const path = require('path');
const os = require('os');
const sharp = require('sharp');
const { _electron } = require('playwright');

const HUB_ROOT = process.env.KLICK_HUB_ROOT || '/Applications/MAMP/htdocs/glattthub';
const HUB_URL = (process.env.KLICK_HUB_URL || 'http://127.0.0.1:8123').replace(/\/$/, '');
const PIN = process.env.KLICK_PIN || '';
const USER_DATA = process.env.KLICK_ELECTRON_USERDATA || path.join(os.tmpdir(), 'klick-desktop-leiste');
const W = 1440, STRIP = 44, H = 900;
const ROOT = path.join(__dirname, '..');
const META_FILE = path.join(ROOT, 'meta.json');
const META = fs.existsSync(META_FILE) ? JSON.parse(fs.readFileSync(META_FILE, 'utf8')) : {};
const NAMES = ['Anna Musterfrau', 'Lena Beispiel', 'Marie Schneider', 'Sophie Fischer', 'Laura Weber', 'Julia Becker', 'Sarah Wagner', 'Lisa Hoffmann', 'Nina Schulz', 'Emma Koch', 'Mia Richter', 'Hanna Klein'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const FULL = { x: 0, y: 0, w: W, h: H };

/** Leiste + Seite zu einem Bild (Gerätepixel werden aus der Leiste abgelesen). */
async function compose(stripPng, pagePng, file, crop = FULL) {
  const dpr = (await sharp(stripPng).metadata()).width / W;
  const lights = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * dpr}" height="${STRIP * dpr}">
    <circle cx="${22 * dpr}" cy="${22 * dpr}" r="${6 * dpr}" fill="#ff5f57"/>
    <circle cx="${42 * dpr}" cy="${22 * dpr}" r="${6 * dpr}" fill="#febc2e"/>
    <circle cx="${62 * dpr}" cy="${22 * dpr}" r="${6 * dpr}" fill="#28c840"/></svg>`;
  const px = (n) => Math.round(n * dpr);
  const strip = await sharp(stripPng).resize(px(W), px(STRIP), { fit: 'fill' }).composite([{ input: Buffer.from(lights), top: 0, left: 0 }]).png().toBuffer();
  const page = await sharp(pagePng).resize(px(W), px(H - STRIP), { fit: 'fill' }).png().toBuffer();
  const full = await sharp({ create: { width: px(W), height: px(H), channels: 4, background: '#f6f5f1' } })
    .composite([{ input: strip, top: 0, left: 0 }, { input: page, top: px(STRIP), left: 0 }]).png().toBuffer();
  await sharp(full).extract({ left: px(crop.x), top: px(crop.y), width: px(crop.w), height: px(crop.h) }).png().toFile(file);
}

function mark(m, rect, yOffset, crop = FULL) {
  if (!rect) { console.log('MARK FEHLT:', m.id); return null; }
  return { ...m, pct: { x: (rect.x - crop.x) / crop.w * 100, y: (rect.y + yOffset - crop.y) / crop.h * 100, w: rect.w / crop.w * 100, h: rect.h / crop.h * 100 } };
}

/** Marke unter die Leiste hängen: Die Knöpfe sind zu klein, ein Punkt darauf würde sie verdecken. */
const below = (r, h = 62) => (r ? { ...r, y: 0, h } : null);

function saveMeta(name, marks, crop = FULL) {
  META[name] = { box: { x: 0, y: 0, width: crop.w, height: crop.h }, marks: marks.filter(Boolean), ratio: crop.h / crop.w };
  fs.writeFileSync(META_FILE, JSON.stringify(META, null, 1));
  console.log('shot', name);
}

const rect = (page, sel, index = 0) => page.evaluate(([s, i]) => {
  const el = [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length)[i];
  if (!el) return null;
  const b = el.getBoundingClientRect();
  return { x: b.x, y: b.y, w: b.width, h: b.height };
}, [sel, index]);

/** Kundendaten, Konto und Mitteilungen nur im DOM durch Beispiele ersetzen. */
const MASK = (names) => {
  document.querySelectorAll('tbody tr').forEach((tr, i) => {
    const name = names[i % names.length];
    const number = 'MD' + String(i + 1).padStart(6, '0');
    const initials = name.split(' ').map((p) => p[0]).join('');
    const walker = document.createTreeWalker(tr, NodeFilter.SHOW_TEXT);
    const cells = [...tr.children];
    let node, named = false;
    while ((node = walker.nextNode())) {
      const t = node.nodeValue;
      if (!t || !t.trim()) continue;
      const cell = cells.indexOf(node.parentElement.closest('td'));
      if (cell === 0) node.nodeValue = number;
      else if (cell === 1 && /Geb/.test(t)) node.nodeValue = 'Geb: 12.05.1990';
      else if (cell === 1 && t.trim().length <= 2) node.nodeValue = initials;
      else if (cell === 1 && !named) { node.nodeValue = name; named = true; }
      else if (cell === 1) node.nodeValue = '';
      else if (/@/.test(t)) node.nodeValue = name.toLowerCase().replace(' ', '.') + '@beispiel.de';
      else if (cell === 2 && /\d[\d\s/+-]{6,}/.test(t)) node.nodeValue = '0170 000 00 ' + String(10 + i);
    }
    ['data-ctx-label', 'data-ctx-number', 'data-href', 'title'].forEach((a) => tr.removeAttribute(a));
    tr.querySelectorAll('img').forEach((img) => { img.style.visibility = 'hidden'; });
  });
  // Konto: Die App liest Name und Kürzel für den Avatar aus diesem Meta-Tag
  const user = document.querySelector('meta[name="glattthub-desktop-user"]');
  if (user) user.content = JSON.stringify({ name: 'Anna Musterfrau', initials: 'AM', photo: null, profile: '/hub/profile' });
  return document.querySelectorAll('tbody tr').length;
};

const MASK_NOTICES = () => {
  const examples = [
    ['Neuer Vertrag unterschrieben', 'Anna Musterfrau hat ein glatttPaket mit 4 Körperzonen abgeschlossen.', 'vor 12 Minuten'],
    ['Beratungsgespräch gebucht', 'Morgen, 10:15 Uhr — online gebucht über die Website.', 'vor 1 Stunde'],
    ['Wartung fällig', 'Raum 2: Die wöchentliche Laser-Wartung steht heute an.', 'vor 3 Stunden'],
    ['Gutschein verkauft', 'Ein Geschenkgutschein über 100 € wurde online gekauft.', 'gestern'],
    ['Neue Bewertung', '5 Sterne nach der 3. Sitzung — „Sehr freundlich und gründlich.“', 'gestern'],
  ];
  const items = [...document.querySelectorAll('.desk-notif-glattt .notification-item')];
  items.forEach((item, i) => {
    if (i >= examples.length) { item.remove(); return; }
    const [title, message, time] = examples[i];
    item.classList.remove('notification-urgent');
    item.querySelectorAll('.notification-urgent-flag').forEach((e) => e.remove());
    const set = (sel, text) => { const el = item.querySelector(sel); if (el) el.textContent = text; };
    set('.notification-title', title); set('.notification-message', message); set('.notification-time', time);
  });
  const count = document.querySelector('.desk-notif-count-glattt');
  if (count) count.textContent = Math.min(items.length, examples.length) + ' neu';
  return items.length;
};

(async () => {
  const only = process.argv.slice(2);
  const will = (n) => !only.length || only.includes(n);
  fs.mkdirSync(path.join(ROOT, 'shots'), { recursive: true });

  const app = await _electron.launch({
    executablePath: path.join(HUB_ROOT, 'node_modules/electron/dist/Electron.app/Contents/MacOS/Electron'),
    cwd: HUB_ROOT, args: ['electron/main.cjs'], timeout: 40000,
    env: { ...process.env, GLATTTHUB_URL: HUB_URL, GLATTTHUB_USER_DATA: USER_DATA, ELECTRON_RUN_AS_NODE: undefined },
  });
  const find = (f) => app.windows().find((p) => { try { return f(p.url()); } catch { return false; } });
  try {
    await sleep(8000);
    await app.evaluate(({ BrowserWindow }, [w, h]) => {
      const win = BrowserWindow.getAllWindows().find((x) => x.isVisible()) || BrowserWindow.getAllWindows()[0];
      win.setContentSize(w, h);
    }, [W, H]);
    await sleep(800);

    const login = find((u) => u.startsWith(HUB_URL) && u.includes('/login'));
    if (login) {
      if (!PIN) throw new Error('Nicht angemeldet — KLICK_PIN setzen');
      await login.evaluate((x) => { const i = document.querySelector('input[name="pin"]'); i.value = x; i.dispatchEvent(new Event('input', { bubbles: true })); i.form.requestSubmit(); }, PIN);
      await sleep(6000);
    }
    const strip = find((u) => u.includes('tabbar.html'));
    const page = find((u) => u.startsWith(HUB_URL) && !u.includes('/login'));
    if (!strip || !page) throw new Error('Leiste oder Hub-Seite nicht gefunden: ' + app.windows().map((p) => p.url()).join(', '));

    await page.goto(HUB_URL + '/hub/clients', { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 40; i++) { await sleep(500); if (await page.evaluate(() => document.querySelectorAll('tbody tr').length > 3).catch(() => false)) break; }
    await sleep(1500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.trim() === 'Später'); if (b) b.click(); document.querySelectorAll('.bert-tooltip, [class*="bert-tooltip"]').forEach((e) => e.remove()); }).catch(() => {});
    if (!(await strip.evaluate(() => document.documentElement.classList.contains('chrome-v2')))) {
      throw new Error('Die App zeigt die bisherige Leiste — neues Design im Profil des Kontos einschalten');
    }
    const mask = async () => { const n = await page.evaluate(MASK, NAMES); await page.evaluate(() => { document.title = 'glatttHub - Kunden'; }); await sleep(1600); return n; };
    console.log('maskiert:', await mask(), 'Zeilen');

    // ── n1 Die Leiste im neuen Design
    if (will('n1-leiste')) {
      const CROP = { x: 0, y: 0, w: W, h: 360 };
      await compose(await strip.screenshot({ clip: { x: 0, y: 0, width: W, height: STRIP } }), await page.screenshot(), path.join(ROOT, 'shots/n1-leiste.png'), CROP);
      saveMeta('n1-leiste', [
        mark({ id: 'nav', kind: 'badge', n: 1, at: 'b' }, below(await rect(strip, '.nav')), 0, CROP),
        mark({ id: 'tab', kind: 'badge', n: 2, at: 'b' }, below(await rect(strip, '.tab.is-active')), 0, CROP),
        mark({ id: 'suche', kind: 'badge', n: 3, at: 'b' }, below(await rect(strip, '.chrome-search')), 0, CROP),
        mark({ id: 'glocke', kind: 'badge', n: 4, at: 'b' }, below(await rect(strip, '.chrome-btn')), 0, CROP),
        mark({ id: 'avatar', kind: 'badge', n: 5, at: 'b' }, below(await rect(strip, '.chrome-avatar'), 124), 0, CROP), // tiefer: Glocke und Avatar liegen dicht beieinander
      ], CROP);
    }

    // ── n2 Die Suche als Fenster über dem Inhalt
    if (will('n2-suche')) {
      await strip.evaluate(() => document.querySelector('.chrome-search').click());
      await sleep(900);
      await page.evaluate((q) => { const i = document.querySelector('[data-palette-input]'); i.value = q; i.dispatchEvent(new Event('input', { bubbles: true })); }, process.env.KLICK_SUCHE || 'verkauf');
      await sleep(3500);
      // Nur Seiten und Wissen zeigen — Treffer aus Kunden, Verträgen und Firmenunterlagen bleiben draußen
      await page.evaluate(() => document.querySelectorAll('.desk-palette-glattt .global-search-group').forEach((g) => {
        if (!/Seiten|Wissen/i.test(g.querySelector('.global-search-group-label')?.textContent || '')) g.remove();
      }));
      const CROP = { x: 0, y: 0, w: W, h: 700 };
      const marks = [
        mark({ id: 'feld', kind: 'badge', n: 1, at: 'l' }, await rect(page, '.desk-palette-input-glattt'), STRIP, CROP),
        mark({ id: 'gruppe', kind: 'badge', n: 2, at: 'r' }, await rect(page, '.desk-palette-glattt .global-search-group-label'), STRIP, CROP),
        mark({ id: 'treffer', kind: 'badge', n: 3, at: 'l' }, await rect(page, '.desk-palette-glattt .global-search-item', 2), STRIP, CROP),
        mark({ id: 'tasten', kind: 'badge', n: 4, at: 'l' }, await rect(page, '.desk-palette-foot-glattt'), STRIP, CROP),
      ];
      await compose(await strip.screenshot({ clip: { x: 0, y: 0, width: W, height: STRIP } }), await page.screenshot(), path.join(ROOT, 'shots/n2-suche.png'), CROP);
      saveMeta('n2-suche', marks, CROP);
      await page.evaluate(() => { const i = document.querySelector('[data-palette-input]'); i.value = ''; i.dispatchEvent(new Event('input', { bubbles: true })); });
      await page.keyboard.press('Escape');
      await sleep(500);
    }

    // ── n3 Mitteilungen unter der Glocke
    if (will('n3-mitteilungen')) {
      await strip.evaluate(() => document.querySelector('.chrome-btn').click());
      for (let i = 0; i < 20; i++) { await sleep(400); if (await page.evaluate(() => document.querySelectorAll('.desk-notif-glattt .notification-item').length > 0)) break; }
      console.log('Mitteilungen ersetzt:', await page.evaluate(MASK_NOTICES));
      await sleep(500);
      const CROP = { x: 400, y: 0, w: 1040, h: 620 };
      const marks = [
        mark({ id: 'glocke', kind: 'badge', n: 1, at: 'l' }, await rect(strip, '.chrome-btn'), 0, CROP),
        mark({ id: 'zeile', kind: 'badge', n: 2, at: 'l' }, await rect(page, '.desk-notif-glattt .notification-item'), STRIP, CROP),
        mark({ id: 'gelesen', kind: 'badge', n: 3, at: 'l' }, await rect(page, '.desk-notif-glattt .notifications-mark-all-btn'), STRIP, CROP),
        mark({ id: 'alle', kind: 'badge', n: 4, at: 'r' }, await rect(page, '.desk-notif-glattt .notifications-view-all'), STRIP, CROP),
      ];
      await compose(await strip.screenshot({ clip: { x: 0, y: 0, width: W, height: STRIP } }), await page.screenshot(), path.join(ROOT, 'shots/n3-mitteilungen.png'), CROP);
      saveMeta('n3-mitteilungen', marks, CROP);
    }
  } finally {
    await app.close().catch(() => {});
  }
})().catch((e) => { console.error(e); process.exit(1); });
