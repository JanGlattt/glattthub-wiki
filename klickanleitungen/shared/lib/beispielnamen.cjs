/* Tauscht Personenangaben in den JSON-Antworten des Hubs gegen Beispiele, BEVOR die Seite sie zeichnet.
   Für Übersichten mit vielen Kundinnen (Terminliste, Zeitachse, Kundenliste), wo mask.json nicht reicht.
   Uhrzeiten, Leistungen und Räume bleiben echt, Notizen entfallen.

   Der Kontext braucht `serviceWorkers: 'block'` (L.launch({ ohneWorker: true })): Anfragen aus dem
   Service Worker laufen sonst am Austausch vorbei und die Seite zeigt echte Namen.

   Aufruf:  await require('../../shared/lib/beispielnamen.cjs')(page);   vor dem ersten goto            */
const V = 'Anna Lena Mia Carla Jule Nora Ida Lara Pia Svea Marie Clara Emma Greta Hanna Jana Kira Lotte Maja Romy Tilda Vera Wiebke Zoe'.split(' ');
const N = 'Sommer Winter Berger Falk Lindner Brandt Keller Vogt Seidel Hartwig Lorenz Busch Heller Ritter Engel Kern Pohl Reimer Stark Thiele'.split(' ');
const TEAM = 'Sarah Mira Lena Aylin Jasmin Nele Paula Rieke Alina Bianca Dana Esra Fenja Julia Katrin Luisa'.split(' ');
module.exports = async (page) => {
  const seen = new Map();
  // Eigener Zähler fürs Team: zusammen mit den Kundinnen gezählt, hießen zwei Kolleginnen gleich
  const team = new Map();
  const teamName = (id) => { if (!team.has(id)) team.set(id, team.size); return TEAM[team.get(id) % TEAM.length]; };
  const nr = (id) => { if (!seen.has(id)) seen.set(id, seen.size); return seen.get(id); };
  const first = (id) => V[nr('c' + id) % V.length];
  const last = (id) => N[(nr('c' + id) * 7 + 3) % N.length];
  const room = (s) => /^(raum\b|(BI|H|OS|HB|BS|MD)[ .]?\d|beratung|absage|gratis)/i.test(String(s || '').trim());
  const walk = (o) => {
    if (Array.isArray(o)) { o.forEach(walk); return; }
    if (!o || typeof o !== 'object') return;
    const id = o.clientId || o.client_id;
    if (id) {
      if ('firstName' in o) o.firstName = first(id);
      if ('lastName' in o) o.lastName = last(id);
      if ('clientName' in o) o.clientName = `${first(id)} ${last(id)}`;
      if ('birthDate' in o) o.birthDate = `${1980 + nr('c' + id) % 25}-0${1 + nr('c' + id) % 9}-1${nr('c' + id) % 9}`;
      if ('externalId' in o) o.externalId = String(o.externalId || 'BI').replace(/\d+/, String(100 + nr('c' + id)).padStart(6, '0'));
      if ('photoUrl' in o) o.photoUrl = null;
    }
    for (const k of Object.keys(o)) {
      if (/email$/i.test(k) && o[k]) o[k] = 'kundin@beispiel.de';
      else if (/(mobile|phone)$/i.test(k) && o[k]) o[k] = '0151 23456789';
      else if (/^(all)?notes?$/i.test(k)) o[k] = Array.isArray(o[k]) ? [] : null;
    }
    const staff = o.staffId || o.staff_id;
    if (staff) for (const k of ['staffName', 'name']) if (typeof o[k] === 'string' && !room(o[k])) o[k] = teamName(staff);
    if (staff && o.initials) o.initials = String(o.name).slice(0, 2).toUpperCase();
    Object.values(o).forEach(walk);
  };
  await page.route(/\/(phorest|hub\/clients\/search)/, async (route) => {
    const res = await route.fetch().catch(() => null);
    if (!res) return route.abort();
    if (!/json/.test(res.headers()['content-type'] || '')) return route.fulfill({ response: res });
    const json = await res.json(); walk(json);
    return route.fulfill({ response: res, json });
  });
};
