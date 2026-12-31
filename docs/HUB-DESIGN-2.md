# Neues Hub-Design („Design 2“)

Das neue Design des Web-Hubs (Desktop, Desktop-App, mobiler Browser — **nicht** die iOS-App).
Seit 15.12.2026 für alle Hub-Seiten gebaut; jede Nutzerin schaltet es selbst ein, bevor es für alle gilt. Nicht umgestellt sind das Admin-Backend (Filament) und der Wissens-Raum (glatttipedia).

## Für Endanwender

Der Hub hat inzwischen so viele Daten, dass die Karten-Optik Platz und Überblick kostet. Das
neue Design ersetzt Karten durch Abschnitte mit Überschrift und Linie, zeigt Kennzahlen als
durchgehende Zeile, stellt Liste und Inhalt nebeneinander und öffnet Formulare als Blatt von
rechts, damit die Seite dahinter sichtbar bleibt.

Eingeschaltet wird es unter **Profil → Darstellung → „Neues Design“**; dort lässt sich auch die
Dichte wählen (Kompakt oder Komfortabel). Wer den Schalter nicht anfasst, sieht den Hub wie
bisher. Zurückschalten geht jederzeit, an den Daten ändert sich nichts.

Die Klickanleitungen zeigen bis zur allgemeinen Einführung das bisherige Design.

## Für Entwickler

### Entscheidungen (Jan, 14.12.2026)

- **Abschnitte statt Karten:** keine Rahmen, keine Schatten; Abschnitt = fette Überschrift mit
  2-px-Linie. Kennzahlen als durchgehende Zeile mit Trennlinien.
- **Höchstens zwei Dinge neben der Seitenleiste** (Liste oder Navigator + Inhalt). Kontext
  (Erklärung, Steckbrief) ist zu und öffnet per Knopf; Zustand je Seite in `localStorage`.
- **Schwarz ist keine Flächenfarbe.** Petrol = Aktion, Gold = Marke und Auswahl, Dunkel nur als
  Text. Status immer mit Wort oder Symbol + Wort.
- **Dunkelmodus** bleibt gleichwertig und nutzt die bisherigen dunkelblauen Hub-Farben.
- **Der Inhalt nutzt die ganze Breite**, er beginnt 24 px unter der Oberkante.
- **Diagramm und Tabelle stehen zusammen**; Berichtsseiten haben die Ansichten „Übersicht“
  (alle Auswertungen als Raster) und „Einzeln“ (Navigator + eine Auswertung).
- **Reiterleisten sind ein Band** (getönt, aktiver Reiter als goldene Fläche, mit Anzahl).
- **Modale haben drei Formen** (siehe unten).
- **Jeder Baustein bringt seine Zustände mit:** Laden als Skeleton in der Form des Inhalts,
  sanftes Neuladen, Leer und Fehler mit Erklärung und nächstem Schritt.
- **Einführung Schritt für Schritt per Schalter je Nutzerin**, altes und neues Design laufen
  nebeneinander.

### Schalter und Wurzelklassen

`App\Support\HubDesign` ist die einzige Stelle, die entscheidet:

| Baustein | Bedeutung |
|---|---|
| `users.settings['design.v2']` | Schalter der Nutzerin (kein eigenes Feld, keine Migration) |
| `users.settings['design.density']` | `compact` (Standard) oder `comfort` |
| `HubDesign::ROUTES` | umgestellte Seiten als Routen-Muster → Name für die Liste im Profil |
| `HubDesign::enabled()` | Schalter an? |
| `HubDesign::active()` | Schalter an **und** aktuelle Route umgestellt **und** nicht iOS-App |
| `HubDesign::htmlClass()` | Klassen fürs `<html>` |

Das Layout `layouts/hub.blade.php` rendert die Klassen **serverseitig** ins `<html>` — bei
`wire:navigate` ersetzt Livewire alle `<html>`-Attribute durch die der neuen Seite, eine nur per
JavaScript gesetzte Klasse ginge verloren.

| Klasse | Wo | Wirkung |
|---|---|---|
| `design-v2-shell` | jede Hub-Seite einer Nutzerin mit Schalter | nur der Rahmen: Seitenleiste bündig, ruhiger Hintergrund — damit die Seitenleiste zwischen umgestellten und alten Seiten nicht springt |
| `design-v2` | umgestellte Seiten | alle Inhalts-Regeln |
| `design-v2-compact` / `-comfort` | umgestellte Seiten | Dichte (15 px bzw. 16 px Grundmaß) |

Die iOS-App (`NativeApp::platform() !== null`) bekommt keine der Klassen: Sie hat eigene native
Seiten, eingebettete Web-Blätter behalten ihr Aussehen.

**Desktop-App ab 1.3.0:** Zusätzlich trägt `<html>` die Klasse `desktop-bar-v2`, wenn die Nutzerin
das neue Design eingeschaltet hat **und** die App mindestens 1.3.0 ist
(`NativeApp::desktopBarV2()`). Dann zeichnet die App Tabs, Suche, Glocke und Avatar in ihrer
eigenen Zeile; die Seitenleiste blendet Suchknopf, Glocke und Nutzerkarte aus, Suche und
Mitteilungen öffnen als Fenster über dem Inhalt, und der Inhalt liegt als Blatt mit runder Ecke
neben der Seitenleiste. Styles nur unter `html.desktop-bar-v2` (Basis-Teil 2e). Im Browser und in
älteren Apps gibt es die Klasse nie. Details: [Desktop-App](DESKTOP-APP.md), Abschnitt „Neue Leiste
im neuen Design“.

Endpunkt: `PUT /hub/profile/design` (`ProfileController@updateDesign`, Felder `enabled`,
`density`). Der Stand steht als `design` in der Profil-Antwort (`GET /hub/profile/data`, dieselbe
Antwort wie in der App; die App ignoriert das Feld). Nach dem Umschalten lädt die Seite einmal
ganz neu.

### Styles

Alles steht seit 20.12.2026 in einer **eigenen Datei `public/css/theme_glattt_design2.css`** (vorher
Abschnitt „DESIGN 2“ am Ende von `theme_glattt.css`) und hängt an den Wurzelklassen — die
bestehenden Klassen sind unverändert. Die Datei lädt nur, wenn das neue Design auf der Seite greifen
kann (`HubDesign::stylesheetNeeded()`: Schalter der Nutzerin, Geräte- oder Kiosk-Cookie), und zwar
überall **direkt nach** `theme_glattt.css` über das Partial `partials.theme-design2` — so bleibt die
Kaskade wie vorher. Wer das neue Design nicht nutzt, lädt rund 590 KB CSS weniger.
`Design2StylesheetConventionTest` wacht: jede Regel der Datei hängt an `html.design-v2`,
`html.design-v2-shell` oder `html.desktop-bar-v2`, im Theme steht keine Design-2-Regel mehr, und jede
Einbindung des Themes zieht die Datei nach. Konventionstests lesen beide Dateien über
`Tests\Support\ThemeCss::all()`.

| Teil | Inhalt |
|---|---|
| 1 Variablen | `--v2-surface`, `--v2-tint`, `--v2-tint-strong`, `--v2-line`, `--v2-line-soft`, `--v2-action`, `--v2-select`, `--v2-space-*`; dazu überschriebene Theme-Variablen (`--card-glass-bg` transparent, `--gradient-primary` einfarbig …) |
| 1b Award-Grundlage | `--text-tertiary` (≥ 4,5 : 1), `--v2-status-<ok\|warn\|bad\|info\|neutral>-<text\|bg\|line>`, `--v2-danger`, `--v2-chart-1…6`, `--v2-ink` (Text auf Gold); Fokusring Petrol, „Zum Inhalt springen“, Animation `v2ContentIn`, Status-Badges getönt, Gefahr-Knöpfe als Umriss |
| 2 Rahmen | Hintergrund, Seitenleiste bündig, Inhaltsabstand |
| 3 Karten → Abschnitte | `.card-glattt` ohne Rahmen/Schatten/Polster, Kopf mit Linie |
| 4 Kennzahlen | `.stat-strip-glattt` als Zeile |
| 5 Knöpfe und Auswahl | Petrol-Knopf, Gold für Segmented Control und Schalter |
| 6 Tabellen | ruhige Zeilen, Kopf als Beschriftung |
| 7 Modale | drei Formen, siehe unten |
| 8 Nachträge | Modal-Kopf, Dunkelmodus, klebende Tabellenköpfe, Formular-Abschnitte, volle Breite, Luft oben |
| 9 Navigations-Skeletons | `.nav-v2-*` |
| 10/11 Gemeinsames aus Welle 2/3 | Tabellen ohne Zebra, Hinweise flach, Inhaltskante `--v2-page-pad`, Listen bis an die Ränder |
| 12 Gemeinsame Bausteine | Reiterband, Chips, Auswahl = Gold, Suchfeld, Seitentitel, Leerzustand, Kennzahlen, Stand, Status-Abzeichen (Award-Welle 20.12.2026) — siehe „Wiederverwendbare Bausteine“ |
| danach | je Seitengruppe ein Block zwischen `/* V2-SEITE: NAME — Anfang */` und `— Ende */` |

Regeln für neue Styles: nur unter `html.design-v2 …` (Rahmen: `html.design-v2-shell …`), nur
`--v2-*`-Variablen statt fester Farben, Dunkelmodus über `html.design-v2-shell.dark` (Variablen)
— nie Braun- oder Schwarztöne als Fläche.

### Markup

Anderes Markup nur hinter `@if(\App\Support\HubDesign::active()) … @else … @endif`; zusätzliche
Partials tragen das Suffix `-v2`. In JavaScript:
`document.documentElement.classList.contains('design-v2')`. Das alte Design darf sich durch
keinen Umbau ändern.

Wiederverwendbare Bausteine (für jede Aufgabe genau einer — Seitenblöcke setzen nur Lage, nie Optik; Jan, 20.12.2026: „keine redundanten Klassen“):

| Baustein | Datei | Zweck |
|---|---|---|
| `<x-stats-views storage-key="…">` | `components/stats-views.blade.php`, `public/js/statistics/stats-views.js` | Rahmen um die `<x-statistic>`-Zeilen einer Berichtsseite: „Übersicht \| Einzeln“, Navigator, ↑/↓; im alten Design gibt er nur seinen Slot aus |
| `statsTogether` | `components/chart-table.blade.php` | Tabelle unter dem Diagramm gleichzeitig sichtbar (in „Einzeln“) |
| `tileCompact()` | `public/js/statistics/glattt-stats.js` | blendet in der Kachel-Ansicht Legende und Zoom-Regler aus |
| Kennzahlen-Zeile | `components/kpi-dashboard` (nur CSS) | KPI-Dashboard als durchgehende Zeile, Personalisierung unverändert |
| Reiterband, Zeile mit dem Wichtigsten, Liste neben der Akte | `hub/clients/detail.blade.php`, `partials/keyline-v2`, `partials/switcher-v2` | Muster für Detailseiten |
| Spalte „Für dich“, Bingo-Band | `hub/start/_aside-v2`, `_bingo-band-v2`; Zuordnung `StartPageConfig::columnFor()` | Startseite |
| Kopfbild der Startseite | `hub/start/_home-head-v2`, `_home-main-v2`, `_home-aside-v2`, `hub/start/home/*`; `startHomeState()` in `start.js` | Startseite wie in der App (Foto, Ziele, Zahlen-Leiste, Fassung je Rolle) — Rahmen und Zahlen aus `AppHomeService`; Details in `START-PAGE.md` |
| Inhaltskante | `--v2-page-pad` (Teil 11), Seiten ohne Rahmenpolster: `--kd-pad: var(--v2-page-pad)` + `--v2-main-pad: 0px` | eine Kante für alle Seiten (vorher 248 und 255 px) |
| Reiterband | `.tab-band-glattt` › `.tab-band-glattt-tab` › `.tab-band-glattt-count`, `-note`, `-group` (Teil 12b) | z. B. `<div class="tab-band-glattt" role="tablist"><button class="tab-band-glattt-tab active" role="tab">Offen <span class="tab-band-glattt-count">12</span></button></div>`; aktiv = Gold, Schrift des ersten Reiters auf der Inhaltskante, Band auf Seitenebene bis an die Ränder; Aliase `.contract-v2-tabs`, `.tabs-glattt-sidebar` der Akten |
| Filter-Chips | `.chips-glattt` › `.chip-glattt` (`.is-active`, `aria-pressed`) › `.chip-glattt-count` (Teil 12c) | Statusfilter der Verträge, Gutscheine, Bereiche der Berichte; Aliase `.cp-chip`, `.coach-chip`, `.pe-chip`, `.chat-filter`, `.support-quick-filter` |
| Auswahl = Gold | eine Selektor-Liste (Teil 12d) | Reiter, Chips, Segmented Control, Pillen, Kalendertage, Seitenzahlen; neue Auswahl-Elemente kommen in die Liste |
| Suchfeld | `.search-glattt` (Teil 12e) | ruhiges Feld, im Seitenkopf 16–22 rem, Platzhalter mit „…“ statt abgeschnitten |
| Seitentitel | `h1.site-title`, `.site-second-line`, `.stats-page-header-h1` (Teil 12f) | eine Größe (1,5 rem, 900) und Oberkante auf jeder Seite inkl. Startseite |
| Leerzustand | `<x-empty-state-v2 icon title text>` + Knopf als Slot, `components/empty-state-v2.blade.php` (Teil 12g) | `<x-empty-state-v2 icon="inbox" title="Dieser Topf ist leer" text="…"><button class="btn-glattt-secondary btn-glattt-sm">Suche leeren</button></x-empty-state-v2>`; `.empty-state-glattt`, `.empty-state`, `<x-card-state>` sehen gleich aus |
| Kennzahlen | `.stat-strip-glattt` (Teil 12h), Akten: `.client-v2-keyline-glattt` | Beschriftung über dem Wert, Symbol freiwillig in `--text-secondary`, Farbe nur am Trend |
| Stand / Datenquelle | `.stat-stand-glattt` (Teil 12i) | „Stand 17:50“ + Aktualisieren; Statusabzeichen im Kopf der Berichtsseiten („Aktuell“, „Sync …“) erscheinen in derselben ruhigen Form, Fehler bleiben rot |
| Status-Abzeichen | `.badge-glattt-<success\|warning\|danger\|info\|neutral>`, Kopf-Chip `.client-v2-chip-glattt` (Teil 12j) | klein, getönt, feine Linie, Töne `--v2-status-*`; Seiten setzen keine eigene Größe oder Farbe |
| Modal-Kopf | Teil 7 | Kopf ohne Fläche, Titel dunkel, Schließen-Knopf ohne Rahmen (vorher dreifach definiert) |
| Dichte Tabelle | Teil 6 | eine Zeilendichte für alle Listen (vorher in sieben Seitenblöcken kopiert) |

### Award-Niveau: zentrale Bausteine (seit 20.12.2026)

Nach dem Audit über 71 Seiten (Schnitt 1,6 von 3) hat Jan verlangt: „Jede Seite muss award-reif
sein.“ Was dafür zentral gebaut ist und von keiner Seite nachgebaut wird:

| Baustein | Datei | Wirkung |
|---|---|---|
| Statusfarben, gedämpfter Text, Palette | Teil 1b | Alle Paare ≥ 4,5 : 1, hell und dunkel; Info in Petrol, nie Blau |
| Fokus und Tastatur | Teil 1b, `sidebar.blade.php`, `public/js/modal-a11y.js` | Petrol-Ring, „Zum Inhalt springen“, geschlossene Panels nicht fokussierbar, ⌘K = Suche, ⌘J = glatttBert (⇧⌘F bleibt), Reiterbänder mit ←/→/Pos1/Ende |
| Modale und Info-Panels als Dialog | `public/js/modal-a11y.js` | `role=dialog`, Fokus hinein und zurück, Tab bleibt drin, Esc über den Schließen-Knopf; Modale ohne Größenklasse = Seitenblatt, mobil Blatt von unten |
| Diagramm-Theme | `public/js/echarts-glattt.js` (`glatttV2Decorate`) | Deutsche Zahlen, Tooltip/Achsen in Hub-Farben, Palette Petrol/Gold; explizite Angaben der Seite gewinnen, Institutsfarben bleiben |
| Seitenweiche | `<html data-route="…">` | `html.design-v2[data-route^="hub.contracts"] …` statt `body:has(.seite)` — der `:has` kostete bis zu 3 s Stilberechnung je Aufruf |
| Anzeige-Helfer | `public/js/display-glattt.js` (`GlatttDisplay`) | Phorest-Rohnamen lesbar („Abo.LS-39 — ACHSELN“ → „Achseln · Abo“), Telefonnummern gruppiert, Emojis aus Meldungstiteln |
| „Noch keine Werte“ | `window.kpiComparisonWithoutBasis` (`kpi-dashboard.js`) | −100 % bzw. ±1.000 % ohne tragfähige Basis neutral statt rot — eine Regel für alle Kennzahlen |
| Diagramm und Tabelle zusammen | `.stats-table-glattt` + `statsTogether` | Ein Weg in allen 82 Statistik-Partials (`StatsTableTogetherConventionTest`) |
| Leerzustand | `<x-empty-state-v2>` | Symbol, Titel, ein Satz, nächster Schritt |

Gemeinsame Bausteine für Reiterband, Chips, Suchfeld, Seitentitel, Kennzahlen, Stand und
Status-Abzeichen stehen in Teil 12 und in `.github/agents/design-system.md`, Abschnitt „Neues Design:
Bausteine“.

### Ladezustände (seit 20./21.12.2026)

Jan: „großer Fan von Skeleton-Loadern“ — Laden als Platzhalter in der Form des Inhalts, sanftes
Neuladen, Leer und Fehler mit Erklärung und nächstem Schritt. Ein Weg für alles:

| Baustein | Wofür |
|---|---|
| `.skeleton-glattt` (Teil 12k) | Ein Stil für jeden Platzhalter: Schriftfarbe zu 8 %, passt hell und dunkel; erscheint erst nach 120 ms (kein Aufblitzen bei Antworten aus dem Cache); kein Glanz bei „Bewegung reduzieren“ |
| `<x-skeleton-list-v2>` (Teil 12l) | Listen-Platzhalter als echte `.table-glattt` (Kopf 33 px, Zeile 40/54 px) — auch die Form von `<x-stat-skeleton type="table">` |
| `<x-skeleton-block-v2 shape="detail\|fields\|photos\|text\|cards">` (Teil 12m) | Platzhalter in Modalen, Reitern und Drilldowns statt Ladekreis |
| `public/js/nav-skeleton.js` (`V2_ROUTES`) | Platzhalter beim Seitenwechsel aus Teilen je Seite (`'head key6 band rows2'`); neue Seite = eine Zeile |
| `<x-load-error-v2>` | Fehler beim Laden mit Erklärung und „Erneut laden“ — nie ein Leerzustand |
| `window.hubErrorText()` (`public/js/v2-states.js`) | Deutsche Meldung statt Laravels „Server Error“ (nur im neuen Design) |
| `aria-busy` an Knöpfen (`v2-states.js`) | Ein Klick, der einen schreibenden Aufruf auslöst, sperrt den Knopf bis zur Antwort (kein Doppelspeichern); Ausnahme per `data-busy="off"` |

Sanftes Neuladen dimmt erst nach 150 ms (`refreshable-glattt` + `is-refreshing`). Fallstricke und
Messrezept: Projektwissen `ladezustaende-design2`.

### Modale: drei Formen

Die Form entsteht allein über CSS aus der vorhandenen Größenklasse — kein Markup ändert sich:

| Klasse | Form ab 1024 px | Wofür |
|---|---|---|
| `modal-glattt-sm` | Dialog mittig | Bestätigung oder höchstens drei Felder |
| `modal-glattt-md`, `-lg` | Seitenblatt von rechts (30 rem bzw. 40 rem) | Standard: ein Objekt oder eine Zeile ansehen/bearbeiten, ein Schritt, bis etwa acht Felder |
| `modal-glattt-xl`, `-full` | Arbeitsblatt mittig (bis 62,5 rem) | Tabelle bearbeiten, mehrere Schritte, mehr als acht Felder |

Für alle: kein Symbol-Kopf, Titel dunkel, Fußzeile getönt und fest, nie Blatt über Blatt (nur
Dialog über Blatt). Wer ein neues Modal baut, wählt die Größenklasse nach dieser Tabelle; mehr als
drei Schritte oder „zwischendurch woanders nachsehen“ ist eine eigene Seite. Unter 1024 px gelten
die bisherigen mobilen Modal-Regeln.

### Anmeldeseite und Institutsseite (kein angemeldetes Konto)

| Seite | Wann neues Design | Technik |
|---|---|---|
| Anmeldeseite (`auth/login`) | wenn auf dem Gerät zuletzt ein Konto mit eingeschaltetem Schalter angemeldet war | Middleware `RememberHubDesign` (Gruppe `web`) setzt bzw. löscht das Server-Cookie `glattthub-design` passend zum Schalter; `HubDesign::deviceWantsNewDesign()` liest es. Von JavaScript gesetzte Cookies verwirft `EncryptCookies`, deshalb serverseitig. |
| Institutsseite der iPads (`/shared/institut/{token}`) | je Gerät: Aufruf mit `?design=2` schaltet ein, `?design=1` aus; Standard ist das bisherige Design | Cookie `glattthub-kiosk-design`, `HubDesign::kioskWantsNewDesign()`; die Seite trägt dann `design-v2-shell design-v2 design-v2-comfort kiosk-v2` |

Die iOS-App bekommt das Design der Anmeldeseite nie. Weitere Auth-Seiten (Einladung,
Zugang einrichten, Passkey) und der Kiosk-Wissensraum sind nicht umgestellt.

### Berichtsseiten

Jede Berichtsseite stellt ihre `<x-statistic>`-Zeilen in `<x-stats-views storage-key="…">`.
Seiten mit ein bis zwei Auswertungen nutzen stattdessen einen Stapel (`report-stack-v2-glattt`
bzw. `stats-stack-v2-glattt` mit `x-data="{ statsTogether: true }"`), „Der glattt-Kunde“ gliedert
den Navigator über `[data-stats-group]`-Überschriften (`public/js/statistics/stats-views-groups.js`).
Statistik-Partials mit handgebauter Tabelle zeigen sie im Rahmen per CSS unter dem Diagramm; wo
die Tabelle an `x-if` hängt, ist die Bedingung um `statsTogether` ergänzt. Kalender und Heatmaps
zeigen in „Übersicht“ ein ruhiges Ersatzbild bzw. ihren Kennzahlen-Streifen.

### Lade-Platzhalter beim Seitenwechsel

`public/js/nav-skeleton.js` wählt im neuen Design (Klasse `design-v2-shell`) Vorlagen aus
`layouts/partials/nav-skeletons-v2.blade.php`: eigens zugeordnete Seiten über `V2_ROUTES`
(`v2-start`, `v2-list`, `v2-detail`, `v2-stats`), alle anderen über `V2_BY_TYPE` aus ihrem
bisherigen Seitentyp. Die Vorlagen liegen nur für Konten mit eingeschaltetem Schalter im DOM;
fehlt eine, greift der bisherige Platzhalter.

### Eine weitere Seite umstellen

1. Routen-Muster in `HubDesign::ROUTES` eintragen.
2. Seite unter `html.design-v2` gestalten: eigener Block im Theme, Markup-Abweichungen hinter
   `HubDesign::active()`.
3. Prüfen: hell, dunkel, 1280 × 720, 390 px; ohne Schalter muss die Server-Ausgabe der Seite
   unverändert sein.
4. Tests: `HubDesignSwitchTest`, die Konventions-Tests der Seite.

### Tests

- `tests/Feature/HubDesignSwitchTest.php` — Schalter, Wurzelklassen, Dichte, iOS-App ausgenommen.
- `tests/Feature/StartPageDesignV2Test.php`, `tests/Feature/ReportsDesignV2Test.php` — neues und
  altes Markup der Seiten.
- `tests/Unit/Design2StylesheetConventionTest.php` — eigene Datei, Wurzelklassen, Einbindung direkt nach dem Theme.
- `tests/Unit/StatsTableTogetherConventionTest.php` — Diagramm und Tabelle zusammen über einen Weg.
- `tests/Feature/NavigateShellTest.php` — Seitenwechsel ohne Layout-Ballast.
- `tests/Feature/TeamDesignV2KeyboardTest.php` — Pfeiltasten an Reiterbändern nur im neuen Design.
- `tests/Feature/BertGreetingSeenTest.php` — glatttBert-Begrüßung einmal je Konto.

### Fallstricke

- **Höchstbreite:** Der Inhaltsbereich hatte 1800 px Höchstbreite; mit eingeklappter Seitenleiste
  entstand auf breiten Bildschirmen rechts eine Lücke. Im neuen Design gibt es keine Höchstbreite.
- **Modal-Kopf:** Ohne farbigen Kopf müssen Titel und Schließen-Knopf dunkel gesetzt werden
  (Teil 8) — sonst weiß auf weiß.
- **Diagramme nie mit `display: none` verstecken:** Der Rahmen `stats-views` hält nicht gezeigte
  Auswertungen unsichtbar in voller Breite, damit ECharts nie mit Breite 0 rendert.
- **Seitenleiste ist `@persist`:** Ihr Aussehen hängt an `design-v2-shell`, deshalb trägt jede
  Hub-Seite der Nutzerin diese Klasse, auch nicht umgestellte.

## Offene Punkte (Stand 20.12.2026)

- Abnahme durch Jan auf Staging; echtes iPad und Safari ungeprüft (gemessen in Chromium = Desktop-App).
- Klickanleitungen zeigen das bisherige Design, bis das neue für alle gilt.
- Chat: In der Dichte „Kompakt“ ist das Grundmaß 15 px, die Blasen sind dadurch etwa 6 % kleiner.
- Kundenakte, Reiter Service: liest weiter aus Zendesk (Datenquelle, kein Designthema).

## Changelog

- **21.12.2026:** Ladezustände: ein Platzhalter-Stil, Listen- und Block-Platzhalter, Seitenwechsel-
  Platzhalter je Seite, Fehler mit „Erneut laden“ auf allen Seiten, deutsche Fehlermeldungen, Knöpfe
  ohne Doppelauslösung.
- **20.12.2026:** Award-Welle nach dem Audit über 71 Seiten: zentrale Grundlage (Teil 1b,
  `modal-a11y.js`, Diagramm-Theme, `data-route`), gemeinsame Bausteine (Teil 12), alle Seitengruppen
  auf Note 3 in den zwölf Prüfpunkten nachgezogen (Kontrast ≥ 4,5 : 1, Layout-Sprünge < 0,05,
  Tastatur, Dunkelmodus, mobil), glatttBert als Seitenblatt, großes Suchfenster auch im Browser.
  Design 2 in eigene Datei `theme_glattt_design2.css` ausgelagert.
- **20.12.2026:** Desktop-App 1.3.0 mit neuer Leiste (`desktop-bar-v2`): Suche als Fenster über
  dem Blatt, Mitteilungen unter der Glocke, Inhalt als Blatt mit runder Ecke.
- **15.12.2026:** Wellen 2–5: Verkauf, Finanzen, Team, Betrieb, System, Chat-Rahmen,
  Terminansicht, alle Berichtsseiten, Eigenes Dashboard, Anmeldeseite, Institutsseite.
  `HubDesign::currentRouteName()` (Livewire-Aktualisierungen), Basis-Teile 10 und 11,
  Lade-Platzhalter für alle Seitentypen.
- **14.12.2026:** Fundament (Schalter, Wurzelklassen, Basis-Styles, drei Modal-Formen) und Pilot:
  Startseite, Termine, Kundenliste, Kundenakte, Berichte, Verkaufsstatistik, Profil.
