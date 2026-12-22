# Tempo-Programm: Seitenwechsel ohne Ballast und Messpunkt

Seit dem 20.12.2026 arbeiten wir daran, dass sich der Hub im neuen Design, vor allem in der
Desktop-App, überall deutlich schneller anfühlt (Auftrag der Geschäftsführung). Diese Seite
beschreibt die Bausteine, die dafür gebaut sind, und wie man misst.

## Für Endanwender

Seitenwechsel im Hub laden nur noch den Inhalt der neuen Seite. Seitenleiste, Chat,
glatttBert und die übrigen Rahmen-Teile bleiben stehen, statt jedes Mal neu übertragen zu
werden. Ein offener glatttBert-Chat bleibt beim Seitenwechsel offen. Zu bedienen gibt es
nichts.

## Für Entwickler

### Ausgangslage

Gemessen am 20.12.2026 (lokal, Chromium, 58 Seiten im neuen Design; Zahlen und Methode im
Projektwissen `design-2-tempo-ausgangsmessung`):

- **Jede Seite brachte rund 580 KB Layout mit.** Auf der Vertragsseite waren nur 69 KB von
  651 KB Seiteninhalt.
- **Geladenes Theme:** Jede Seite nutzt nur 4–5 % davon.
- **Rechenzeit:** Die Stilberechnung kostete 430–3.000 ms je Aufruf, mehr als alle Skripte
  zusammen. Treiber sind 221 Selektoren der Form `body:has(.seite)`.

### Seitenwechsel ohne Layout-Ballast (`@persistShell`)

Bei `wire:navigate` behält Livewire alle `x-persist`-Elemente der alten Seite und verwirft
deren Inhalt aus der neuen Antwort. Der Server hat sie trotzdem jedes Mal gerendert und
übertragen.

| Baustein | Datei | Aufgabe |
|---|---|---|
| `@persistShell('schlüssel') … @endpersistShell` | `AppServiceProvider::boot()` | wie `@persist`, aber beim Seitenwechsel nur die leere Hülle |
| `NavigateShell::omit()` | `app/Support/NavigateShell.php` | entscheidet je Teil: Seitenwechsel **und** Schlüssel im Header gemeldet |
| `navigate-shell.js` | `public/js/` | hängt an Livewires Hook `navigate.request` den Header `X-Hub-Persisted` mit allen `x-persist`-Schlüsseln der aktuellen Seite (auch beim Vorladen) |
| `MarkNavigateShellResponse` | `app/Http/Middleware/` | `Vary: X-Hub-Persisted`, bei weggelassenem Inhalt `Cache-Control: no-store` |

**Erhaltene Teile im Hub-Layout:**

- `sidebar` / `sidebar-wissen`
- `bottom-nav`
- `nav-skeletons` (Lade-Platzhalter-Vorlagen)
- `push-permission`
- `bert` (glatttBert, Livewire-Komponente)
- `chat-dock`
- `chat-call`
- `quiet-hours`

Im Vollbild-Layout ist es nur `chat-dock`.

**Ergebnis (HTML je Seitenwechsel):**

| Seite | vorher | nachher |
|---|---|---|
| Verträge | 687 KB | 148 KB (−78 %) |
| Startseite | 734 KB | 195 KB (−73 %) |
| Verkaufsstatistik | 963 KB | 401 KB (−58 %) |

**Regeln:**

- Ein Teil kommt nur dann in `@persistShell`, wenn er **auf jeder Seite gleich** ist. Hängt er
  an der aktuellen Route (Rundgang, Seitentitel), bleibt er draußen.
- **Skripte innerhalb eines `@persistShell`-Teils laufen beim Seitenwechsel nicht mehr.** Sie
  dürfen nur Funktionen definieren. Was je Seite laufen muss, gehört in einen
  `livewire:navigated`-Listener.
- **Kein Header heißt: alles rendern.** Das gilt beim ersten Aufruf, beim Neuladen, beim
  Wechsel aus einem Layout ohne diesen Teil (Terminansicht → Hub) und für ältere Tabs. Der
  Umbau fällt also immer auf das alte Verhalten zurück.
- Der Service Worker legt HTML nie im Cache ab. Die abgespeckte Antwort trägt trotzdem
  `no-store`, damit sie nie als ganze Seite ausgeliefert wird.
- Nebeneffekt: Die Push-Abfrage startet nicht mehr bei jedem Wechsel. Ihr abgebrochener
  VAPID-Abruf war die häufigste Konsolenmeldung.

Tests: `tests/Feature/NavigateShellTest.php`.

### Messpunkt für Ladezeiten

`public/js/web-vitals.js` misst jeden Seitenaufruf (`load`) und jeden Seitenwechsel
(`navigate`) und schickt die Werte gebündelt an `POST /hub/metrics/vitals`
(`WebVitalsController`, Bremse `throttle:60,1,web-vitals`). Gesendet wird, wenn der Tab in den
Hintergrund geht, und nach zehn Messungen.

| Feld | Bedeutung |
|---|---|
| `ttfb_ms`, `fcp_ms`, `lcp_ms` | nur beim Aufruf |
| `nav_ms` | Klick bis `livewire:navigated` |
| `settled_ms` | bis kein Element mit `skeleton` in der Klasse und kein `.is-refreshing` mehr im Bild ist (höchstens 15 s) |
| `cls`, `inp_ms`, `long_task_ms` | Layout-Sprünge, langsamste Eingabe, Summe der Zeit über 50 ms je langer Aufgabe |
| `transfer_kb`, `dom_nodes` | übertragene Menge (aus dem Cache = 0), Zahl der Elemente |
| `design`, `density`, `platform`, `app_version`, `viewport` | bestimmt der **Server** (Einstellung der Nutzerin, User-Agent), Breite auf 100 px gerundet |

**Datenschutz:**

- Tabelle `web_vital_samples` **ohne Nutzerin, ohne IP, ohne Sitzung**; die Zeit ist auf die
  Minute gekürzt.
- Nur bekannte Routennamen werden angenommen.
- Ausreißer über 120 s werden verworfen.
- Messungen älter als 90 Tage löscht der Endpunkt selbst, ohne Zeitplan: bei jeder 200. Anfrage.
- Tabs, die im Hintergrund geladen haben, zählen nicht.

**Schalter:**

- `WEB_VITALS_ENABLED` (Standard `true`): ohne den Schalter trägt `<html>` kein `data-vitals`,
  und der Browser misst nicht.
- `WEB_VITALS_SAMPLE_RATE` (Standard `1.0`).
- Konfiguration in `config/web_vitals.php`.

**Auswertung:**

```bash
php artisan vitals:report --days=7                       # Median / p75 je Seite
php artisan vitals:report --kind=navigate --platform=desktop --design=v2
```

Auf Prod über den Nur-Lese-Zugang (`claude_readonly`) oder `prod-artisan.sh`.

Tests: `tests/Feature/WebVitalsTest.php`.

### Stilberechnung: Seitenweichen über `data-route`

Jede Seite trägt ihren Routennamen am `<html>` (`data-route`, serverseitig, überlebt `wire:navigate`).
Seitenweichen im neuen Design heißen `html.design-v2[data-route^="hub.…"]` statt `body:has(.seite)`.
Von 221 `body:has()`-Weichen sind die des neuen Designs alle umgestellt; übrig sind allgemeine
Rahmen-Weichen des alten Designs. Stilberechnung je Aufruf (warm, lokal):

| Seite | vorher | nachher |
|---|---|---|
| Startseite | 437 ms | 107 ms |
| Verträge | 729 ms | 178 ms |
| Verkaufsstatistik | 3.041 ms | 936 ms vor der Umstellung der Berichte-Blöcke |

### Theme aufgeteilt

Das neue Design steht in `public/css/theme_glattt_design2.css` (588 KB) und lädt nur, wenn es greifen
kann — wer das neue Design nicht nutzt, lädt 1,7 statt 2,3 MB CSS. Details:
[Neues Hub-Design](HUB-DESIGN-2.md), Abschnitt „Styles“.

### Desktop-App: Hintergrund-Tabs gedrosselt

`electron/tabs.cjs` → `applyThrottling()`: ungedrosselt nur der sichtbare Tab (im Nebeneinander beide)
und der erste Tab als Hüter der Echtzeit-Verbindung (Chat, Glocke, Badge). Wirkt ab dem nächsten Build.

### Erste Auswertung und Berichtsseiten: nur die gezeigte Auswertung lädt

Erste Auswertung des Messpunkts am 22.12.2026 (623 Aufrufe seit 20.12.2026, Median / p75): Seitenwechsel
im neuen Design 183 / 418 ms bis zur neuen Seite, CLS 0 / 0,04, INP 100 / 128 ms. Ausreißer war
„Zukünftige Beratungsgespräche“ im neuen Design: 3,8–5 s bis fertig, 2,5–5,2 s lange Aufgaben, INP bis
1,7 s — im alten Design 1,7–2,5 s.

Ursache: Der Rahmen `<x-stats-views>` hält in „Einzeln“ die nicht gezeigten Auswertungen unsichtbar in
voller Breite (damit kein Diagramm mit Breite 0 zeichnet). Dadurch luden und zeichneten **alle**
Auswertungen der Seite sofort mit. Seitdem:

- `glattt-stats.js` **parkt** eine Karte, solange sie im Rahmen in „Einzeln“ steht und nicht
  `is-active` ist: `syncFilters()` merkt sich das Laden nur (`_statPending`), der Takt für stilles
  Nachladen setzt aus. `statWake(prefetch)` holt es nach.
- `stats-views.js` → `statsViewWake()` weckt bei jedem Wechsel die gezeigte Karte (in der Übersicht alle)
  und holt im Leerlauf (1,5 s + `requestIdleCallback`) die **nächste** Auswertung des Navigators vor —
  ↓ wechselt dann ohne Platzhalter.
- Gilt für jede Berichtsseite mit `<x-stats-views>`; altes Design, Übersicht und Eigenes Dashboard sind
  nie geparkt.

Lokal gemessen (Zukünftige Beratungsgespräche): lange Aufgaben 2,6–5,7 s → 0,4–1,0 s, DOM 12.666 → 6.398
Knoten, Abrufe 36 → 16, bis Netz-Ruhe 7,2 s → 2,5 s.

Zwei weitere Abrufquellen beim selben Lauf:

- `hub.js` → `loadStats()` fragte bei **jedem vollen Seitenaufruf** und alle 5 Minuten bis zu neun
  Phorest-Endpunkte ab (Kunden, alle Termine des Tages, Personal je Institut) für die Felder
  `total-clients`/`active-staff`/`appointments-today`, die es in keinem Template mehr gibt. Läuft jetzt
  nur, wenn eines der Felder existiert.
- Die Kalender-Karten der Beratungs-Reports holten `/phorest/branches` je Karte; `consultationBranchLoader`
  teilt sich jetzt einen Abruf (eine Minute gültig).

### Nächste Schritte

1. Messpunkt nach einer Woche erneut auswerten (`vitals:report --platform=desktop --design=v2`); offen:
   Serverzeit beim ersten Aufruf (~0,8–1,3 s), Startseite 2,0–2,4 s bis fertig, erster Aufruf nach
   Deploys 0,9–1,2 MB.
2. Seitenblöcke des neuen Designs je Seitengruppe nur auf ihren Seiten laden (lohnt erst, wenn die
   Messung zeigt, dass Parsen noch zählt).
3. Skripte ohne `data-navigate-once` im Layout prüfen (laufen bei jedem Wechsel neu).

## Changelog

- **22.12.2026:** Erste Auswertung des Messpunkts; Berichtsseiten im neuen Design laden nur die gezeigte Auswertung (+ nächste im Leerlauf), toter Phorest-Abruf in `hub.js` stillgelegt, Institutsliste der Kalender-Karten geteilt.
- **20.12.2026 (abends):** Seitenweichen über `data-route`, Theme aufgeteilt, Hintergrund-Tabs der Desktop-App gedrosselt.
- **20.12.2026:** `@persistShell` für die Rahmen-Teile, Messpunkt `web_vital_samples` mit
  `vitals:report`.
