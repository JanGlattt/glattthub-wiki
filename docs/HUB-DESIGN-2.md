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

Alles steht am Ende von `public/css/theme_glattt.css` im Abschnitt **„DESIGN 2“** und hängt an
den Wurzelklassen — die bestehenden Klassen sind unverändert.

| Teil | Inhalt |
|---|---|
| 1 Variablen | `--v2-surface`, `--v2-tint`, `--v2-tint-strong`, `--v2-line`, `--v2-line-soft`, `--v2-action`, `--v2-select`, `--v2-space-*`; dazu überschriebene Theme-Variablen (`--card-glass-bg` transparent, `--gradient-primary` einfarbig …) |
| 2 Rahmen | Hintergrund, Seitenleiste bündig, Inhaltsabstand |
| 3 Karten → Abschnitte | `.card-glattt` ohne Rahmen/Schatten/Polster, Kopf mit Linie |
| 4 Kennzahlen | `.stat-strip-glattt` als Zeile |
| 5 Knöpfe und Auswahl | Petrol-Knopf, Gold für Segmented Control und Schalter |
| 6 Tabellen | ruhige Zeilen, Kopf als Beschriftung |
| 7 Modale | drei Formen, siehe unten |
| 8 Nachträge | Modal-Kopf, Dunkelmodus, klebende Tabellenköpfe, Formular-Abschnitte, volle Breite, Luft oben |
| 9 Navigations-Skeletons | `.nav-v2-*` |
| danach | je Seitengruppe ein Block zwischen `/* V2-SEITE: NAME — Anfang */` und `— Ende */` |

Regeln für neue Styles: nur unter `html.design-v2 …` (Rahmen: `html.design-v2-shell …`), nur
`--v2-*`-Variablen statt fester Farben, Dunkelmodus über `html.design-v2-shell.dark` (Variablen)
— nie Braun- oder Schwarztöne als Fläche.

### Markup

Anderes Markup nur hinter `@if(\App\Support\HubDesign::active()) … @else … @endif`; zusätzliche
Partials tragen das Suffix `-v2`. In JavaScript:
`document.documentElement.classList.contains('design-v2')`. Das alte Design darf sich durch
keinen Umbau ändern.

Wiederverwendbare Bausteine:

| Baustein | Datei | Zweck |
|---|---|---|
| `<x-stats-views storage-key="…">` | `components/stats-views.blade.php`, `public/js/statistics/stats-views.js` | Rahmen um die `<x-statistic>`-Zeilen einer Berichtsseite: „Übersicht \| Einzeln“, Navigator, ↑/↓; im alten Design gibt er nur seinen Slot aus |
| `statsTogether` | `components/chart-table.blade.php` | Tabelle unter dem Diagramm gleichzeitig sichtbar (in „Einzeln“) |
| `tileCompact()` | `public/js/statistics/glattt-stats.js` | blendet in der Kachel-Ansicht Legende und Zoom-Regler aus |
| Kennzahlen-Zeile | `components/kpi-dashboard` (nur CSS) | KPI-Dashboard als durchgehende Zeile, Personalisierung unverändert |
| Reiterband, Zeile mit dem Wichtigsten, Liste neben der Akte | `hub/clients/detail.blade.php`, `partials/keyline-v2`, `partials/switcher-v2` | Muster für Detailseiten |
| Spalte „Für dich“, Bingo-Band | `hub/start/_aside-v2`, `_bingo-band-v2`; Zuordnung `StartPageConfig::columnFor()` | Startseite |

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

### Fallstricke

- **Höchstbreite:** Der Inhaltsbereich hatte 1800 px Höchstbreite; mit eingeklappter Seitenleiste
  entstand auf breiten Bildschirmen rechts eine Lücke. Im neuen Design gibt es keine Höchstbreite.
- **Modal-Kopf:** Ohne farbigen Kopf müssen Titel und Schließen-Knopf dunkel gesetzt werden
  (Teil 8) — sonst weiß auf weiß.
- **Diagramme nie mit `display: none` verstecken:** Der Rahmen `stats-views` hält nicht gezeigte
  Auswertungen unsichtbar in voller Breite, damit ECharts nie mit Breite 0 rendert.
- **Seitenleiste ist `@persist`:** Ihr Aussehen hängt an `design-v2-shell`, deshalb trägt jede
  Hub-Seite der Nutzerin diese Klasse, auch nicht umgestellte.

## Offene Punkte (Stand 15.12.2026)

- Abnahme durch Jan; Dichte „Komfortabel“, Safari, Desktop-App und echtes iPad sind ungeprüft.
- Klickanleitungen zeigen das bisherige Design, bis das neue für alle gilt.
- Doppelte Bausteine zusammenführen: Zeile mit dem Wichtigsten, Chips und Reiter-Zähler liegen
  im Block KUNDEN und werden von anderen Blöcken mitbenutzt; zwei Stapel-Klassen für
  Berichtsseiten; die Regel „eigene Tabelle unter dem Diagramm“ steht in drei Blöcken.
- Chat: In der Dichte „Kompakt“ ist das Grundmaß 15 px, die Blasen sind dadurch etwa 6 % kleiner.

## Changelog

- **20.12.2026:** Desktop-App 1.3.0 mit neuer Leiste (`desktop-bar-v2`): Suche als Fenster über
  dem Blatt, Mitteilungen unter der Glocke, Inhalt als Blatt mit runder Ecke.
- **15.12.2026:** Wellen 2–5: Verkauf, Finanzen, Team, Betrieb, System, Chat-Rahmen,
  Terminansicht, alle Berichtsseiten, Eigenes Dashboard, Anmeldeseite, Institutsseite.
  `HubDesign::currentRouteName()` (Livewire-Aktualisierungen), Basis-Teile 10 und 11,
  Lade-Platzhalter für alle Seitentypen.
- **14.12.2026:** Fundament (Schalter, Wurzelklassen, Basis-Styles, drei Modal-Formen) und Pilot:
  Startseite, Termine, Kundenliste, Kundenakte, Berichte, Verkaufsstatistik, Profil.
