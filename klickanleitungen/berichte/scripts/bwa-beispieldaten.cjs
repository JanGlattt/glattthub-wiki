/* Erfundene Beispieldaten für die Klickanleitung „Berichte 18 — BWA“ (22.12.2026).

   Die BWA enthält Gehälter und Buchungstexte mit Namen — echte Zahlen gehören NIE in ein Bild.
   Der Aufnahmelauf fängt deshalb jeden Aufruf von /hub/reports/bwa/<endpunkt> im Browser ab und
   antwortet mit diesen Werten; der Hub liefert nur den Rahmen der Seite. Alle Beträge in Cent,
   Quoten als Anteil — dieselbe Form wie BwaStatisticsService. Nichts hier stammt aus einer BWA. */

const MONTH = '2026-10-01';
const INSTITUTES = [
  // Nummer, Name, Gesamtleistung (€), Betriebsergebnis (€), Personal, Raum, Werbung, Laser, Plan-Status
  [1, 'Bielefeld', 112000, 28500, 0.31, 0.11, 0.09, 0.05, 'im Plan'],
  [2, 'Hannover', 98000, 21000, 0.33, 0.13, 0.10, 0.05, 'knapp unter Plan'],
  [3, 'Osnabrück', 76000, 14000, 0.34, 0.12, 0.11, 0.06, 'im Plan'],
  [4, 'Bremen', 69000, 6000, 0.35, 0.14, 0.142, 0.05, 'unter Plan'],
  [5, 'Braunschweig', 57000, 6000, 0.30, 0.13, 0.12, 0.05, 'unter Plan'],
  [6, 'Magdeburg', 0, -4200, null, null, null, null, null],
];
const OVERHEAD = [
  [20, 'Operations Overhead', -9800, 'overhead', 'source'],
  [21, 'Office', -23500, 'overhead', 'source'],
  [22, 'Business Development', -3100, 'separate', 'none'],
  [23, 'Geschäftsführer', -18000, 'overhead', 'source'],
  [24, 'NisV Schule', 1200, 'separate', 'none'],
];
const AVG = { personal: 0.32, raum: 0.12, werbung: 0.10, laser: 0.05 };
const c = (euro) => Math.round(euro * 100);

function overview() {
  return {
    month: MONTH,
    kpis: {
      gesamtleistung: { month: c(412000), prev_year: c(387000), ytd: c(3956200), ytd_prev_year: c(3687400) },
      ebitda: { month: c(58000), prev_year: c(59900), ytd: c(531000), ytd_prev_year: c(498000) },
      betriebsergebnis: { month: c(41000), prev_year: c(43100), ytd: c(372000), ytd_prev_year: c(351000) },
      margin: { month: 0.0995, prev_year: 0.1114 },
      forecast: { gesamtleistung: c(4880000), betriebsergebnis: c(455000), method: 'run_rate' },
      personnel_ratio: { month: 0.325, scope: 'institutes' },
    },
    stand: { latest: '2026-11-14', deliveries: 2, complete: true },
    highlights: [
      { type: 'quote', severity: 'warning', cost_center: 4, group: 'werbung', text: 'Bremen: Werbung 14,2 % der Gesamtleistung (+3,1 Pp. zum Vorjahr)' },
      { type: 'quote', severity: 'success', cost_center: 1, group: 'personal', text: 'Bielefeld: Personal 31,0 % der Gesamtleistung (−2,4 Pp. zum Vorjahr)' },
      { type: 'plan', severity: 'danger', cost_center: 5, group: null, text: 'Braunschweig unter Plan: Betriebsergebnis 6.000 € statt 11.000 €' },
      { type: 'correction', severity: 'info', cost_center: null, group: null, text: 'September 2026 nachträglich korrigiert: Betriebsergebnis +2.300 €' },
    ],
  };
}

function kpis() {
  const k = (id, label, value, format, unit, change, featured = true, decimals = 0, invert = false) => ({
    id, label, icon: 'banknotes', iconColor: 'primary', value, format, unit, decimals, invertTrend: invert, featured,
    comparisons: [{ label: 'vs. Vorperiode', value: change, trend: change >= 0 ? 'up' : 'down', hint: '' }],
  });
  return [
    k('gesamtleistung', 'Gesamtleistung', 412000, 'currency', '€', 6.5),
    k('ebitda', 'EBITDA', 58000, 'currency', '€', -3.2),
    k('betriebsergebnis', 'Betriebsergebnis', 41000, 'currency', '€', -4.9),
    k('margin', 'Marge', 10.0, 'percent', '%', -1.2, true, 1),
    k('personnel_ratio', 'Personalquote Institute', 32.5, 'percent', '%', 0.8, true, 1, true),
    k('ytd_gesamtleistung', 'Gesamtleistung seit Januar', 3956200, 'currency', '€', 7.3, false),
    k('ytd_betriebsergebnis', 'Betriebsergebnis seit Januar', 372000, 'currency', '€', 6.0, false),
    k('forecast_gesamtleistung', 'Hochrechnung Gesamtleistung', 4880000, 'currency', '€', 8.4, false),
  ];
}

function timeline() {
  const base = [338, 352, 371, 365, 389, 402, 395, 410, 398, 421, 406, 412];
  const months = [];
  for (const year of [2025, 2026]) {
    for (let m = 1; m <= 12; m++) {
      if (year === 2026 && m > 10) break;
      const f = year === 2026 ? 1.0 : 0.94;
      const gl = base[m - 1] * 1000 * f * (year === 2026 && m === 10 ? 412 / 406 : 1);
      const be = gl * (year === 2026 ? 0.095 : 0.088) - (m === 2 ? 9000 : 0);
      const prevGl = year === 2026 ? base[m - 1] * 1000 * 0.94 : null;
      months.push({
        month: `${year}-${String(m).padStart(2, '0')}-01`,
        gesamtleistung: c(gl), ebitda: c(be * 1.42), betriebsergebnis: c(be),
        prev_gesamtleistung: prevGl === null ? null : c(prevGl),
        prev_ebitda: prevGl === null ? null : c(prevGl * 0.088 * 1.42),
        prev_betriebsergebnis: prevGl === null ? null : c(prevGl * 0.088 - (m === 2 ? 9000 : 0)),
        source: 'company4', ebitda_estimated: false,
      });
    }
  }
  const sum = (y, key) => months.filter((r) => r.month.startsWith(y)).reduce((s, r) => s + r[key], 0);
  return {
    months,
    years: ['2025', '2026'].map((y) => ({
      year: Number(y), gesamtleistung: sum(y, 'gesamtleistung'), ebitda: sum(y, 'ebitda'), betriebsergebnis: sum(y, 'betriebsergebnis'),
      forecast: y === '2026' ? { gesamtleistung: c(4880000), betriebsergebnis: c(455000), method: 'run_rate' } : null,
    })),
  };
}

function matrix(q) {
  const allocated = q.get('allocation') === 'allocated';
  const ytd = q.get('scope') === 'ytd';
  const factor = ytd ? 9.6 : 1;
  const totalGl = INSTITUTES.reduce((s, i) => s + i[2], 0);
  const pool = -(9800 + 23500 + 18000);
  const rows = INSTITUTES.map(([nr, name, gl, be, pers, raum, werb, laser, status]) => {
    const share = gl / totalGl;
    const alloc = allocated ? -pool * share : 0;
    const quote = (r, d) => (r === null ? { ratio: null, prev_ratio: null, change_pp: null } : { ratio: r, prev_ratio: r - d / 100, change_pp: d });
    const finalBe = be - alloc;
    return {
      cost_center: nr, name, kind: 'institute', allocation_role: 'target',
      gesamtleistung: c(gl * factor), prev_gesamtleistung: c(gl * factor * 0.94),
      betriebsergebnis: c(finalBe * factor), direct_betriebsergebnis: c(be * factor),
      allocation: allocated ? c(-alloc * factor) : null, allocation_share: allocated ? share : null,
      prev_betriebsergebnis: c(be * factor * 1.05), margin: gl ? finalBe / gl : null,
      quotes: { personal: quote(pers, nr === 1 ? -2.4 : 0.6), raum: quote(raum, 0.2), werbung: quote(werb, nr === 4 ? 3.1 : 0.4), laser: quote(laser, -0.1) },
      plan: status ? { gesamtleistung: c(gl * factor * 1.02), betriebsergebnis: c((be + 2000) * factor), status } : { gesamtleistung: null, betriebsergebnis: null, status: null },
    };
  });
  for (const [nr, name, be, kind, role] of OVERHEAD) {
    if (allocated && role === 'source') continue;
    rows.push({
      cost_center: nr, name, kind, allocation_role: role, gesamtleistung: c((nr === 24 ? 6800 : 0) * factor), prev_gesamtleistung: 0,
      betriebsergebnis: c(be * factor), direct_betriebsergebnis: c(be * factor), allocation: null, allocation_share: null,
      prev_betriebsergebnis: c(be * factor * 0.97), margin: null,
      quotes: { personal: { ratio: null, prev_ratio: null, change_pp: null }, raum: { ratio: null, prev_ratio: null, change_pp: null }, werbung: { ratio: null, prev_ratio: null, change_pp: null }, laser: { ratio: null, prev_ratio: null, change_pp: null } },
      plan: { gesamtleistung: null, betriebsergebnis: null, status: null },
    });
  }
  return { from: ytd ? '2026-01-01' : MONTH, to: MONTH, allocation: allocated ? 'allocated' : 'direct', rows, institute_average: AVG, unallocated: c(320) };
}

function plan(q) {
  const ytd = q.get('scope') === 'ytd';
  const f = ytd ? 9.6 : 1;
  const status = (a, p, cost) => {
    const r = a / p;
    const d = cost ? r - 1 : 1 - r;
    return d <= 0.02 ? 'im Plan' : d <= 0.08 ? (cost ? 'knapp über Plan' : 'knapp unter Plan') : (cost ? 'über Plan' : 'unter Plan');
  };
  const pos = (position, label, group, actual, planned, cost) => ({
    position, label, group, actual: c(actual * f), plan: c(planned * f), difference: c((actual - planned) * f),
    ratio: actual / planned, status: status(actual, planned, cost), is_cost: cost, source: 'datev',
  });
  const rows = INSTITUTES.filter((i) => i[2] > 0).map(([nr, name, gl, be, pers, , werb]) => ({
    cost_center: nr, name,
    positions: [
      pos('gesamtleistung', 'Gesamtleistung', 'leistung', gl, [110000, 101000, 75000, 77000, 62000][nr - 1], false),
      pos('personal', 'Personalkosten', 'personal', gl * pers, [33000, 32000, 26000, 23500, 17500][nr - 1], true),
      pos('werbung', 'Werbekosten', 'werbung', gl * werb, [10000, 9500, 8000, 8000, 6500][nr - 1], true),
      pos('betriebsergebnis', 'Betriebsergebnis', 'ergebnis', be, [27000, 23000, 13500, 11000, 11000][nr - 1], false),
    ],
  }));
  return { from: ytd ? '2026-01-01' : MONTH, to: MONTH, rows, positions_without_plan: 41 };
}

const GROUPS = [
  ['personal', 'Personal', 134000, 128000], ['raum', 'Raum', 51000, 49000], ['werbung', 'Werbung', 43000, 36000],
  ['laser', 'Laser', 20000, 21000], ['edv', 'EDV', 9000, 7000], ['buero', 'Büro & Kommunikation', 6400, 6100],
  ['beratung', 'Beratung & Buchführung', 5200, 5000], ['abschreibung', 'Abschreibungen', 17000, 16500], ['sonstige', 'Sonstige Kosten', 3900, 4400],
];
const POSITIONS = {
  werbung: [['werbung_google', 'Google Ads', 21500, 16000], ['werbung_meta', 'Meta Ads', 12800, 11500], ['werbung_druck', 'Druck & Flyer', 4200, 4900], ['werbung_sonstige', 'Sonstige Werbung', 4500, 3600]],
  personal: [['personal_loehne', 'Löhne und Gehälter', 109000, 104500], ['personal_sozial', 'Soziale Abgaben', 22500, 21500], ['personal_sonstige', 'Sonstige Personalkosten', 2500, 2000]],
};
const CENTERS = [...INSTITUTES.map((i) => ({ number: i[0], name: i[1], kind: 'institute' })), ...OVERHEAD.map((o) => ({ number: o[0], name: o[1], kind: o[3] }))];

function booking(id, date, text, account, amount, center, label, group, share = null) {
  return {
    id, month: date.slice(0, 7) + '-01', date, text, account, contra_account: '70001', voucher: 'R-' + (1000 + id), amount: c(amount),
    share_percent: share, base_amount: share ? c(amount * 100 / share) : null, position: 'werbung_google', position_label: label, group,
    cost_center: center[0], cost_center_name: center[1], document_id: 1,
  };
}

const BOOKINGS = [
  booking(1, '2026-10-02', 'Beispiel Suchmaschine Anzeigen Oktober', '6600', 9800, INSTITUTES[0], 'Google Ads', 'werbung'),
  booking(2, '2026-10-02', 'Beispiel Suchmaschine Anzeigen Oktober', '6600', 6200, INSTITUTES[3], 'Google Ads', 'werbung'),
  booking(3, '2026-10-05', 'Beispiel Werbeagentur Kampagne Herbst', '6600', 4200, INSTITUTES[1], 'Google Ads', 'werbung', 40),
  booking(4, '2026-10-12', 'Beispiel Suchmaschine Nachbelastung', '6600', 1300, INSTITUTES[2], 'Google Ads', 'werbung'),
];

function costs(q) {
  const ytd = q.get('scope') === 'ytd';
  const f = ytd ? 9.6 : 1;
  const group = q.get('group') || null;
  const position = q.get('position') || null;
  const base = { from: ytd ? '2026-01-01' : MONTH, to: MONTH, gesamtleistung: c(412000 * f), centers: CENTERS, group };
  if (!group) {
    return { ...base, level: 'groups', items: GROUPS.map(([key, label, a, p]) => ({ key, label, amount: c(a * f), prev_amount: c(p * f), ratio: a / 412000 })) };
  }
  const items = (POSITIONS[group] || [[group + '_alle', GROUPS.find((g) => g[0] === group)?.[1] || group, 10000, 9000]])
    .map(([key, label, a, p]) => ({ key, label, amount: c(a * f), prev_amount: c(p * f), ratio: a / 412000 }));
  if (!position) return { ...base, level: 'positions', items };
  // Eine Kostenstelle gewählt (z. B. Bremen aus „Was auffällt“): nur ihre Buchungen, Summe = Oktober-Wert
  const one = /^\d+$/.test(q.get('cost_center') || '');
  const amounts = one ? [4800, 5100, 5400, 5600, 5900, 6200] : [16800, 17900, 18400, 19100, 20300, 21500];
  const prev = one ? [3900, 4100, 4300, 4400, 4500, 4600] : [14000, 14600, 15200, 15500, 15800, 16000];
  const bremen = INSTITUTES[3];
  return {
    ...base, level: 'bookings', items, position,
    months: ['2026-05', '2026-06', '2026-07', '2026-08', '2026-09', '2026-10'].map((m, i) => ({ month: m + '-01', amount: c(amounts[i]), prev_amount: c(prev[i]) })),
    bookings: one ? [
      booking(21, '2026-10-02', 'Beispiel Suchmaschine Anzeigen Oktober', '6600', 3900, bremen, 'Google Ads', 'werbung'),
      booking(22, '2026-10-05', 'Beispiel Werbeagentur Kampagne Herbst', '6600', 1000, bremen, 'Google Ads', 'werbung', 40),
      booking(23, '2026-10-12', 'Beispiel Suchmaschine Nachbelastung', '6600', 1300, bremen, 'Google Ads', 'werbung'),
    ] : BOOKINGS,
  };
}

function bookings(q) {
  const revenue = q.get('kind') === 'revenue';
  const rows = revenue
    ? [booking(11, '2026-10-01', 'Beispiel Lastschrifteinzug Raten', '8400', -38200, INSTITUTES[0], 'Erlöse', 'leistung'),
       booking(12, '2026-10-01', 'Beispiel Lastschrifteinzug Raten', '8400', -33100, INSTITUTES[1], 'Erlöse', 'leistung')]
    : [...BOOKINGS, booking(5, '2026-09-30', 'Beispiel Druckerei Flyer Herbst', '6600', 950, INSTITUTES[4], 'Druck & Flyer', 'werbung')];
  const query = (q.get('q') || '').toLowerCase();
  const hits = query ? rows.filter((r) => r.text.toLowerCase().includes(query) || r.account.includes(query)) : rows;
  const sum = hits.reduce((s, r) => s + r.amount, 0);
  const byCenter = {};
  for (const r of hits) { const b = byCenter[r.cost_center] ||= { cost_center: r.cost_center, name: r.cost_center_name, count: 0, sum: 0 }; b.count++; b.sum += r.amount; }
  return {
    from: q.get('date_from') || '2026-01-01', to: MONTH, kind: revenue ? 'revenue' : 'costs', total: query ? hits.length : 312, sum: query ? sum : c(43000),
    by_center: Object.values(byCenter), by_month: [], rows: hits, limited: false,
  };
}

function corrections() {
  return { items: [
    { month: '2026-09-01', from_stand: '2026-10-15', to_stand: '2026-11-14', old: c(39000), new: c(41300), difference: c(2300) },
    { month: '2026-08-01', from_stand: '2026-09-12', to_stand: '2026-10-15', old: c(36000), new: c(35400), difference: c(-600) },
    { month: '2026-06-01', from_stand: '2026-07-14', to_stand: '2026-09-12', old: c(33800), new: c(34900), difference: c(1100) },
  ] };
}

function documents() {
  const d = (id, type, label, pages) => ({ id, type, label, form: null, stand: '2026-11-14', file_name: 'Beispiel.pdf', pages });
  return { items: [d(1, 'bab', 'Betriebsabrechnungsbogen', 14), d(2, 'company4', 'Glattt-BWA', 3), d(3, 'chef', 'Chefübersicht', 6), d(4, 'kostennachweis', 'Kostennachweis', 22)] };
}

const ENDPOINTS = { kpis, uebersicht: overview, verlauf: timeline, institute: matrix, plan, kosten: costs, buchungen: bookings, korrekturen: corrections, dokumente: documents };

/** Alle BWA-Endpunkte im Browser abfangen — ein unbekannter Endpunkt bekommt 404, nie echte Daten. */
async function install(page) {
  await page.route(/\/hub\/reports\/bwa\/[a-z]+(\?.*)?$/, (route) => {
    const url = new URL(route.request().url());
    const name = url.pathname.split('/').pop();
    const fn = ENDPOINTS[name];
    if (!fn) return route.fulfill({ status: 404, contentType: 'application/json', body: '{"message":"Nur Beispieldaten"}' });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ data: fn(url.searchParams) }) });
  });
}

module.exports = { install };
