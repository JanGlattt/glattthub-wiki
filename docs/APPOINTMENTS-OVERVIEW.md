# Terminübersicht (Appointments Overview)

Die Terminübersicht unter `/hub/appointments` zeigt alle Termine eines Tages als Karten-Liste
oder Tageskalender und ist die zentrale Anlaufstelle für die tägliche Terminplanung: Von hier
aus wird ein Termin geöffnet und in der Terminansicht bearbeitet. Über der Liste stehen drei
Kennzahlen-Karten zu den Beratungen des Tages. Diese Seite beschreibt **Fachregeln (KPI-Definitionen,
No-Show-Logik), Endpunkte, Rendering, Design-System und Fallstricke**; die Bedienung Schritt für
Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Terminansicht 1 – Beratungstermin starten"
    [hilfe.hub.glattt.com/terminansicht/1/](https://hilfe.hub.glattt.com/terminansicht/1/) — Termin im
    Tagesplan finden (Datum, Liste/Kalender, Beratungs-Filter), Termin öffnen und beginnen.

    Angrenzend: [Grundlagen 2 – Standort, Suche & Mitteilungen](https://hilfe.hub.glattt.com/grundlagen/2/)
    (Standortfilter der Seitenleiste), [Terminansicht 9 – Termin buchen](https://hilfe.hub.glattt.com/terminansicht/9/),
    Serien-Übersicht [Terminansicht](https://hilfe.hub.glattt.com/terminansicht/).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Funktionsumfang](#funktionsumfang)
    - [KPI-Karten (Beratungen des Tages)](#kpi-karten-beratungen-des-tages)
    - [No-Show-Logik](#no-show-logik)
    - [Ansichten](#ansichten)
    - [Beratungs-Filter](#beratungs-filter)
    - [Datum-Navigation](#datum-navigation)
    - [Design-System: apt-card](#design-system-apt-card)
    - [Responsive Verhalten](#responsive-verhalten)
    - [Dateistruktur](#dateistruktur)
    - [Technische Details](#technische-details)
    - [Entwickler-Guide](#entwickler-guide)
    - [Troubleshooting](#troubleshooting)
- [Changelog](#changelog)

---

## Für Anwender — Überblick

> **iOS/iPadOS-App (seit 22.09.2026):** In der App ist der Tab „Termine" nativ — dieselben
> Kennzahlen, Karten und der Tageskalender, gespeist aus `GET /api/app/appointments` (ein Aufruf
> statt sieben, Zustand/No-Show-Regel serverseitig aus `WidgetDayService`). Details: `IOS-APP.md`,
> Abschnitt „Native Terminseite".

**Was die Seite leistet.** Die Terminübersicht zeigt die Termine des gewählten Tages — wahlweise
als Zeitachse mit den Spalten aus Phorest (Standard bei genau einem Standort) oder als Liste, die sich
heute in Vorbei, Jetzt und Als Nächstes teilt (alle Standorte). Der Standortfilter der
Seitenleiste gilt für Liste, Kalender und Kennzahlen gleichermaßen. Jede Karte zeigt Uhrzeit,
Kundin (Link ins Profil), Institut und Mitarbeiterin, Kontakt-Symbole, die aufklappbare
Behandlungsliste und bei Beratungen die Terminnotiz; ein Klick auf „Termin öffnen" (oder auf
einen Block im Kalender) führt in die Terminansicht.

**Was die Farben und Kennzahlen bedeuten:**

- Die **linke Kante** einer Karte trägt den Terminstatus: grün bestätigt, blau eingecheckt, gelb
  ausstehend, grau abgeschlossen, rot storniert oder nicht erschienen.
- Ein **goldenes „Beratung"-Badge** kennzeichnet Beratungsgespräche; nach einem Abschluss steht
  die Zahl der verkauften Körperzonen dabei („Beratung · 4 Zonen"). Der goldene
  „Beratung"-Knopf filtert die Ansicht auf diese Termine.
- **No-Show** ist mehr als der Phorest-Status: Auch ein überfälliger, nie eingecheckter Termin
  und ein Termin auf einer „Absage"-Spalte zählen als nicht erschienen — seitenweit, auch in den
  Kennzahlen.
- Die **drei Kennzahlen-Karten** oben (Beratungen mit stattgefunden/im Gange/geplant, verkaufte
  Körperzonen, No-Shows mit Quote) beziehen sich immer auf den angezeigten Tag und den
  gewählten Standort.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Tag wählen, Liste oder Kalender, Beratungen filtern, Termin öffnen und beginnen | Terminansicht 1 |
| Standort in der Seitenleiste wählen | Grundlagen 2 |
| Termin buchen oder verlegen | Terminansicht 9 |
| Kennzahlen-Karten und Farben lesen | noch ohne eigene Anleitung — Serien-Übersicht [Terminansicht](https://hilfe.hub.glattt.com/terminansicht/) |

---

**Termin buchen (seit 07.10.2026):** Oben rechts öffnet **„Termin buchen"** ein Blatt von rechts —
Bestandskunde oder Neukunde, Institut (bei „Alle Standorte"), Beratung oder Behandlung aus dem Paket.
Technik: `TERMIN-BUCHUNG-IDEAL-SLOT.md`, Abschnitt „Termin buchen aus der Terminübersicht";
Bedienung: [Terminansicht 9](https://hilfe.hub.glattt.com/terminansicht/9/).

## Für Entwickler

### Funktionsumfang

| Feature | Beschreibung |
|---------|--------------|
| **KPI-Karten** | Drei Kennzahlen-Karten zu den Beratungen des gewählten Tages (Anzahl mit Aufschlüsselung, verkaufte Körperzonen, No-Shows mit Quote) |
| **Datum-Navigation** | Flatpickr-Kalender mit Tag/Woche vor/zurück Buttons |
| **"Heute"-Button** | Schneller Rücksprung zum heutigen Tag (nur sichtbar, wenn ein anderer Tag gewählt ist) |
| **Filialfilter** | Termine nach Filiale filtern (Sidebar) — gilt auch für die KPI-Karten |
| **Beratungs-Filter** | Button um nur Beratungsgespräche anzuzeigen |
| **Ansichts-Wechsel** | Umschalter Liste/Zeitachse, je Gerät gemerkt |
| **Zeitachse** | Räume und Personen wie in Phorest, Tipp auf freie Zeit bucht (bei genau einem Standort) |
| **Status-Indikator** | Farbcodierte linke Kante zeigt Terminstatus |
| **No-Show-Erkennung** | Erweiterte Logik inkl. überfälliger Termine und "Absage"-Pseudo-Mitarbeitern |
| **Beratungs-Badge** | Goldenes Badge kennzeichnet Beratungsgespräche; bei Abschluss inkl. Anzahl der verkauften Körperzonen (z.B. "Beratung · 4 Zonen") |
| **"Jetzt"-Linie** | Rote Linie zeigt aktuelle Uhrzeit im Kalender |
| **Kontaktdaten** | E-Mail und Telefon direkt in Karten-Header (E-Mail-Icon öffnet das Mailprogramm, Telefon-Icon startet auf Mobilgeräten den Anruf) |
| **Ausklappbare Services** | Behandlungsliste bei Bedarf einblenden |
| **Terminnotiz bei Beratungen** | Beim Ausklappen einer Beratungs-Karte wird unter den Services die Phorest-Terminnotiz angezeigt (Lazy-Load beim ersten Ausklappen) |
| **Kundenname → Profil** | Name in der Karte verlinkt ins Kundenprofil (Recht `view_client_detail`, seit 08.09.2026) |
| **Responsive Layout** | Terminkarten und Header brechen auf schmalen Bildschirmen kontrolliert um |

**URL:** `/hub/appointments`

### KPI-Karten (Beratungen des Tages)

> Seit 28.12.2026 eine schmale Zeile mit Beratungen, Körperzonen und No-Shows; ein Tipp klappt die Unterzeilen aus der Tabelle auf.

Über der Terminliste stehen die wichtigsten Beratungs-Kennzahlen des **ausgewählten Tages** (Standard: heute). Sie reagieren auf den Filialfilter der Sidebar und aktualisieren sich bei jedem Tages- oder Filialwechsel.

| Karte | Wert | Unterzeile |
|-------|------|------------|
| **Beratungen** | Anzahl aller Beratungsgespräche des Tages | Aufschlüsselung: **X** stattgefunden · **X** im Gange · **X** geplant |
| **Verkaufte Körperzonen** | Summe der in Beratungen verkauften Körperzonen | aus **X** Abschlüssen |
| **No-Shows** | Anzahl nicht erschienener Beratungskunden | Quote: **X %** (No-Shows ÷ alle Beratungen des Tages) |

#### Definitionen

| Begriff | Bedeutung |
|---------|-----------|
| **Beratung** | Termin mit mindestens einem Service aus `consultation_services` (`is_consultation = true`); stornierte Termine zählen nicht |
| **stattgefunden** | Status `COMPLETED` oder `PAID` (entspricht dem "Erledigt"-Badge) |
| **im Gange** | Status `CHECKED_IN` |
| **geplant** | `BOOKED`/`CONFIRMED`, sofern nicht als No-Show umklassifiziert |
| **No-Show** | Siehe Abschnitt **No-Show-Logik** weiter unten |
| **Verkaufte Körperzonen** | Summe `body_zone_count` aus der `contracts`-Tabelle: Verträge mit `signed_at` am Stichtag, Status `active`/`completed`, nicht gelöscht — gleiche Zähllogik wie der Staff-Performance-Report. (Die Beratungsprotokolle wären die naheliegende Quelle, werden in der Praxis aber nicht gepflegt — Abschlüsse landen direkt als Vertrag.) |

Die drei Werte der Aufschlüsselung plus die No-Shows ergeben zusammen immer die Gesamtzahl. An vergangenen Tagen stehen "im Gange" und "geplant" auf 0.

#### Ladeverhalten (Skeleton)

- Beim Laden (initial, Tages- oder Filialwechsel) zeigen die Karten Shimmer-Platzhalter (`skeleton-glattt`) für Wert und Unterzeile; Label und Icon bleiben stehen.
- Das Blade-Template rendert dieselben Skeleton-Karten statisch, damit vor dem ersten JS-Lauf nichts springt.
- Die Werte erscheinen erst, wenn **auch die Mitarbeiterdaten** (`staffDataLoaded`, für die "Absage"-No-Show-Regel) **und die Vertragsdaten** (`contractStats`, für die Körperzonen-Karte) geladen sind — sonst würden die Zahlen nachträglich aufspringen.

#### Technik

- Beratungs-/No-Show-Zahlen client-seitig in `getConsultationKpis()` (`public/js/appointments.js`) aus den bereits geladenen Termindaten; die Körperzonen-Karte lädt parallel `GET /phorest/daily-contract-stats?date=…&branch_id=…` (`PhorestController::dailyContractStats`, aggregiert aus `contracts`).
- Die Termin-Endpoints reichern jeden Termin zusätzlich server-seitig mit den Beratungsprotokoll-Feldern an (`hasConsultationRecord`, `consultationOutcome`, `consultationBodyZonesCount`) — diese werden aktuell nur an anderen Stellen genutzt, nicht für die KPI-Karten.
- Rendering über `renderKpis()` / `renderKpiCard()` mit den bestehenden `.kpi-card`-Klassen aus `theme_glattt.css`; die Unterzeile nutzt die wiederverwendbare Klasse `.kpi-card-breakdown` (größere Schrift, Zahlen fett in Primärtextfarbe via `<b>`).
- Kartendefinitionen (Label, Icon, Farbe) zentral in `kpiCardDefs()`, damit Skeleton- und Normalzustand aus derselben Quelle rendern.
- Grid: `#appointments-kpis`, 3-spaltig, unter 900px einspaltig.

### No-Show-Logik

Der effektive Terminstatus wird zentral in `getState(apt)` (`appointments.js`) bestimmt und gilt **überall auf dieser Seite**: Badge, farbige Statuslinie links an der Karte, Kalenderansicht und KPI-Karten. Ein Termin gilt als **No-Show**, wenn eine der Regeln zutrifft:

1. **Expliziter Status** `NO_SHOW` aus Phorest.
2. **Überfällig:** Status `BOOKED`/`CONFIRMED`, aber die Endzeit liegt in der Vergangenheit (vergangener Tag, oder heute mehr als 30 Minuten vorbei).
3. **"Absage"-Pseudo-Mitarbeiter:** Der zugeordnete Mitarbeitername enthält "Absage" (Groß-/Kleinschreibung egal), z.B. `BS. Absage weniger als 24 st/ Nicht gekommen`. Diese Regel überschreibt auch `COMPLETED`/`PAID` — solche Termine zählen also **nicht** als stattgefunden.

**Ausnahme:** Stornierte Termine (`CANCELLED`) bleiben storniert und werden nicht umklassifiziert.

> **Hinweis:** Die Mitarbeiternamen kommen per Batch-API nach dem ersten Rendern der Liste. Ein Absage-Termin kann daher kurz sein ursprüngliches Badge zeigen und springt dann auf "No Show" um (gleiche Progressive-Loading-Mechanik wie bei den Kundennamen).

### Ansichten

#### Listenansicht (Standard)

Die Standard-Ansicht zeigt Termine als Karten untereinander. Verfügbar bei allen Filialen oder "Alle Filialen".

**Kundenname → Kundenprofil (seit 08.09.2026):** Der Name in der Terminkarte ist ein Link ins
Kundenprofil (`/hub/clients/{clientId}`), erkennbar am kleinen „Öffnen"-Symbol dahinter; der
Wechsel läuft per SPA-Navigation. Der Link erscheint nur mit dem Recht `view_client_detail` —
ohne Recht bleibt der Name reiner Text. Technik: `appointments.blade.php` gibt das Recht als
`data-can-view-client` am Listen-Container mit, `appointments.js` (`renderCard()`, `openClient()`)
rendert den Link, Styles `.apt-card__client-link` in `theme_glattt.css`.
Test: `tests/Feature/AppointmentsClientLinkTest.php`.

**Termin öffnen:** „Termin öffnen" rechts in der Karte und ein Klick auf einen Termin-Block im
Kalender navigieren einheitlich auf die eigenständige **Split-View-Terminansicht**
(`/hub/appointment/{branchId}/{appointmentId}`, per `Livewire.navigate()` in `openAppointment()`) —
kein Overlay/iframe-Modal mehr; der Zurück-Button der Detailseite führt zur Terminübersicht zurück
(Details: [APPOINTMENT-VIEW.md](APPOINTMENT-VIEW.md)).

#### Heute: Vorbei, Jetzt, Als Nächstes (seit 28.12.2026)

Am heutigen Tag teilt sich die Liste in **Vorbei** (zugeklappt, Zähler am Kopf), **Jetzt** und **Als Nächstes**. An anderen
Tagen steht die Liste durchgehend. Die Zeilen sind kompakt; auf dem iPhone passt damit etwa das Doppelte auf einen Bildschirm.

#### Zeitachse (Standard bei genau einem Standort, seit 28.12.2026)

Ist genau ein Standort gewählt, öffnet die Seite als Zeitachse, weil die Teams diese Sicht aus Phorest kennen
(Entscheidung Jan, 28.12.2026). Der Umschalter Liste/Zeitachse bleibt; die Wahl merkt sich das Gerät. Bei „Alle Standorte“ gibt es nur
die Liste.

- **Spalten wie in Phorest:** Raum-Spalten stehen immer da, auch leer; Personen erscheinen nur mit Terminen. Wer Schicht hat, steht als
  Marke über der Achse. Feste Reihenfolge (Jan, 29.12.2026): Absagen, Beratungen, Räume nach Nummer, dann Mitarbeiterinnen. Phorest
  liefert keine.
- **Tipp auf einen Termin** öffnet ihn; Anrufen, WhatsApp, Verlegen und Absagen stehen im Menü des Blocks.
- **Tipp auf freie Zeit** öffnet „Termin buchen“ mit Raum und Uhrzeit. Reicht die Lücke ab dort nicht für die Dauer, nimmt
  `fitStart` die späteste passende Startzeit derselben Lücke (JS und Swift gleich halten).
- **Kein Ziehen:** Verlegt wird über das Buchungsblatt.
- Rote „Jetzt“-Linie am heutigen Tag.

**Technik:** `GET /phorest/day-columns` (`PhorestController::dayColumns`) liefert Spalten, Schichten und Öffnungszeit aus
`App\Services\Appointments\DayColumnsService`; die App bekommt dieselben Daten im Feld `schedule` von `GET /api/app/appointments`.
Gezeichnet wird im Web nur in `public/js/appointments-timeline.js`. Tests: `DayColumnsTest`, `AppAppointmentsTest`.

### Beratungs-Filter

Der goldene "Beratung"-Button links von der Datumsauswahl filtert auf Beratungsgespräche:

- **Inaktiv:** Alle Termine werden angezeigt
- **Aktiv (gold):** Nur Termine mit Beratungs-Services
- Funktioniert in beiden Ansichten (Liste und Kalender)

### Datum-Navigation

Die Datumsauswahl verwendet **Flatpickr** mit deutscher Lokalisierung und bietet schnelle Navigation:

```
┌────────────────────────────────────────────────────────────┐
│  [««]  [‹]  │  Mo, 23. Feb 2026  │  [›]  [»»]              │
│   -7    -1          Datum           +1    +7               │
└────────────────────────────────────────────────────────────┘
```

| Button | Aktion |
|--------|--------|
| `««` | 1 Woche zurück |
| `‹` | 1 Tag zurück |
| Datumsfeld | Klick öffnet den Kalender-Popup (Anzeigeformat "Mo, 23. Feb 2026") |
| `›` | 1 Tag vor |
| `»»` | 1 Woche vor |
| `Heute` | Zurück zum heutigen Tag (nur sichtbar bei anderem Tag) |

#### Schneller Tageswechsel (seit 07.10.2026)

Jeder Ladevorgang (`loadAppointments()`) bekommt eine laufende Nummer (`_loadSeq`) und bricht den
vorherigen per `AbortController` ab; Antworten mit veralteter Nummer werden verworfen — auch in
`loadContractStats()` und `loadAdditionalData()` (Kundennamen, Mitarbeiterinnen, Erinnerungsstatus).
Vorher stand am Anfang `if (this.isLoading) return;`: Ein Wechsel während des Ladens wurde still
verworfen, Datum und Liste liefen auseinander. Weil der Abruf ein eigenes Signal trägt, greift
`nav-abort.js` nicht mehr — beim `livewire:navigate` bricht die Seite ihn selbst ab.

#### "Heute"-Button

Rechts neben den Pfeilen erscheint ein **"Heute"**-Button (`#date-today`, Klasse `.date-nav__today`) — aber nur, wenn ein anderer Tag als heute ausgewählt ist. Ein Klick springt zurück zu heute (`goToToday()`), aktualisiert den Datepicker und lädt Termine + KPIs neu. Die Sichtbarkeit steuert `updateTodayButton()`, zentral aufgerufen in `loadAppointments()`, sodass jeder Navigationsweg (Pfeile, Wochensprung, Datepicker) abgedeckt ist.

#### Flatpickr Konfiguration

```javascript
flatpickr(dateInput, {
    dateFormat: 'Y-m-d',           // Internes Format
    altInput: true,
    altFormat: 'D, d. M Y',        // Anzeige: "Mo, 23. Feb 2026"
    defaultDate: this.selectedDate,
    disableMobile: true,            // Native Picker deaktiviert
    locale: 'de'                    // Deutsche Lokalisierung
});
```

#### Styling

Der Kalender-Popup wird mit glattt-Theme-Variablen gestylt:
- Hintergrund: `--card-bg-glattt`
- Ausgewähltes Datum: `--glattt-gold`
- Heute: Gold-Umrandung
- Dark Mode kompatibel

### Design-System: apt-card

Die Terminkarten verwenden das **apt-card** Design-System mit CSS-Variablen aus `theme_glattt.css`.

#### Aufbau einer Karte

```
┌──────────────────────────────────────────────────────────┐
│▌ 14:30 · Max Mustermann                    📧 📞  ⓘ    │ ← Header mit Status-Rand
│▌ Filiale XY · Mitarbeiter Name          [Beratung ★]    │ ← Meta-Info + Badge
├──────────────────────────────────────────────────────────┤
│▌ ▼ 3 Behandlungen anzeigen                              │ ← Details Toggle
│▌   • Laserhaarentfernung Oberlippe                      │
│▌   • Laserhaarentfernung Kinn                           │
│▌   • Laserhaarentfernung Wangen                         │
└──────────────────────────────────────────────────────────┘
```

#### Status-Farben

Die linke Kante der Karte (und der Termin-Block im Kalender) zeigt den Terminstatus:

| Status | Farbe | CSS-Klasse | Bedeutung |
|--------|-------|------------|-----------|
| **Confirmed** | 🟢 Grün | `--color-success` | Bestätigter Termin |
| **Pending** | 🟡 Gelb | `--color-warning` | Ausstehend |
| **Checked-in** | 🔵 Blau | `--color-primary` | Eingecheckt |
| **Completed** | ⚫ Grau | `--color-muted` | Abgeschlossen |
| **Cancelled** | 🔴 Rot | `--color-danger` | Storniert |
| **No Show** | 🔴 Rot | `--color-danger` | Nicht erschienen |

#### Beratungs-Badge

Termine mit **Beratungsgesprächen** werden mit einem goldenen Badge hervorgehoben:

```css
.apt-card__consultation-badge {
    background: linear-gradient(135deg, var(--glattt-gold), #d4a853);
    color: white;
    padding: 0.125rem 0.5rem;
    border-radius: 9999px;
    font-size: 0.75rem;
}
```

**Aktivierung:** Wenn eine der gebuchten Leistungen in der `consultation_services`-Tabelle als Beratungsleistung markiert ist (`is_consultation = true`).

**Zonen-Angabe:** Hat der Kunde am selben Tag in derselben Filiale einen Vertrag abgeschlossen (`contracts`, Status `active`/`completed`), zeigt das Badge zusätzlich die verkauften Körperzonen, z.B. "Beratung · 4 Zonen". Zuordnung über die `byClient`-Daten des `daily-contract-stats`-Endpoints (`getContractZones()` in `appointments.js`).

**Varianten (Abschluss gewinnt immer, sonst effektiver Status):**

| Variante | Zustand | Optik |
|----------|---------|-------|
| Standard | **Abschluss** (verkaufte Zonen, egal welcher Status) sowie Im Gange und Storniert | Gold gefüllt, weiße Schrift |
| `--completed` | Stattgefunden (`COMPLETED`/`PAID`) ohne Abschluss | Ausgegraut (wie das "Erledigt"-Pill) |
| `--upcoming` | Steht noch aus (`BOOKED`/`CONFIRMED`) | Invertiert: heller Hintergrund, goldene Schrift, goldener Rahmen |
| `--noshow` | No-Show (inkl. Überfällig- und Absage-Regel) | Rot (wie das "No Show"-Pill) |

### Responsive Verhalten

#### Terminkarten (apt-card)

Die Terminkarten haben vier Layout-Stufen (Breakpoints in `theme_glattt.css`):

| Breite | Layout |
|--------|--------|
| **> 1440px** | Einzeilig: Zeit · Kunde · Mitarbeiter/Filiale nebeneinander · Badge · Aktionen |
| **1141–1440px** | Mitarbeiter und Filiale **gestapelt** (Spalte, max. 13rem, lange Namen brechen um), damit der Kundenname nicht abgeschnitten wird |
| **641–1140px** | Zweizeilig: Mitarbeiter/Filiale in eigener Zeile **linksbündig unter dem Kundennamen**; Zeit-Pille, Status-Badge und Aktionen **vertikal zentriert** über die volle Kartenhöhe |
| **≤ 640px** | Mobile: alles gestapelt, Button volle Breite |

Zusätzlich darf die **Kundenzeile umbrechen** (`flex-wrap` auf `.apt-card__client-row`): Bei Platzmangel rutschen ID-Chip und Beratungs-Badge unter den Namen, statt ihn auf wenige Zeichen zusammenzudrücken.

#### Seiten-Header

Der Header (Titel + Beratung-Button + Datumsauswahl) nutzt die Wrapper-Klasse `.appointments-page` als **CSS-Container** (`container-type: inline-size`), gescoped in `theme_glattt.css`:

- **Breit:** Alles in einer Zeile rechts vom Titel.
- **Zu schmal für eine Zeile:** Die Actions bleiben rechts neben dem Titel und brechen **intern** um — Beratung-Button oben, Datumsauswahl geschlossen darunter (der äußere Umbruch ist per `flex-wrap: nowrap` unterbunden).
- **Sehr schmal (< 660px Inhaltsbreite, Container-Query):** Titel oben, darunter linksbündig gestapelt Button / Datumsauswahl / View-Toggle.

Die Container-Query reagiert auf die tatsächliche Inhaltsbreite neben der Sidebar — Media-Queries können den Sidebar-Zustand (ausgeklappt/eingeklappt/Overlay) nicht kennen. Browser-Support: Chrome 105+, Safari 16+, Firefox 110+; ältere Browser verlieren nur den Mobile-Sonderfall.

Global wurde `.page-header-glattt-actions` (alle Hub-Seiten) auf `flex-wrap: wrap` umgestellt und `flex-shrink: 0` entfernt: Bei Platzmangel brechen die Actions als ganze Blöcke um, statt rechts abgeschnitten zu werden.

### Dateistruktur

```
public/
├── css/
│   └── theme_glattt.css       # apt-card Styles, KPI-Karten, Header-/Responsive-Regeln
└── js/
    └── appointments.js         # Vanilla-JS-Klasse AppointmentsPage (window.aptPage)

resources/views/hub/
└── appointments.blade.php     # Blade-Template (Header, KPI-Skeletons, Container)

app/Http/Controllers/
└── PhorestController.php      # API-Endpoints für Termine (inkl. Beratungsprotokoll-Anreicherung)
```

### Technische Details

#### API-Endpoints

| Endpoint | Beschreibung |
|----------|--------------|
| `GET /phorest/branch/{branchId}/appointment` | Termine für Datum + Filiale |
| `GET /phorest/appointment/all` | Termine für Datum über alle Filialen |
| `POST /phorest/clients/batch` | Kundendaten (50er-Batches, parallel) |
| `POST /phorest/staff/batch` | Mitarbeiterdaten (50er-Batches, parallel) |
| `GET /phorest/consultation-services` | Liste der Beratungs-Service-IDs |
| `GET /phorest/daily-contract-stats` | Abschlüsse + verkaufte Körperzonen eines Tages aus `contracts` (Parameter: `date`, optional `branch_id`); zusätzlich `byClient`-Liste pro Kunde/Filiale für die Zonen-Angabe im Beratungs-Badge |
| `GET /phorest/appointment/{branchId}/{appointmentId}/details` | Einzeltermin mit `includeNotes=true` — wird von der Terminnotiz-Anzeige beim ersten Ausklappen einer Beratungs-Karte gerufen |

Beide Termin-Endpoints reichern die Antwort server-seitig mit Beratungsprotokoll-Daten an (`ConsultationRecord`, nur `is_completed = true`): `hasConsultationRecord`, `consultationOutcome`, `consultationOutcomeLabel`, `consultationBodyZonesCount` sowie Follow-Up-Termindaten. Die KPI-Karten konsumieren diese Felder direkt.

#### Batch-Fetching (Performance-Optimierung)

Da Phorest limitiert, werden Kunden und Mitarbeiter in **50er-Batches parallel** geladen:

```javascript
// appointments.js
async loadClientsBatch(clientIds) {
    const BATCH_SIZE = 50;
    const batches = [];
    
    for (let i = 0; i < clientIds.length; i += BATCH_SIZE) {
        batches.push(clientIds.slice(i, i + BATCH_SIZE));
    }
    
    // Parallel ausführen
    const results = await Promise.all(
        batches.map(batch => 
            fetch(`/phorest/clients/batch?clientIds=${batch.join(',')}`)
        )
    );
    
    // Ergebnisse zusammenführen
    // ...
}
```

#### Terminnotiz bei Beratungen (Lazy-Load)

Beratungs-Karten zeigen im ausgeklappten Bereich unter den Services die **Phorest-Terminnotiz**.

**Verhalten:** Karte einer Beratung ausklappen (Pfeil rechts) → unter „Services:" erscheint „Terminnotiz:" mit dem Notiztext des Termins (z.B. Körperzonen-Wunsch, WhatsApp-Absprachen). Gibt es keine Notiz, steht dort „Keine Terminnotiz hinterlegt". Bei Nicht-Beratungsterminen erscheint der Block nicht.

**Umsetzung:**

- Die Phorest-**Listen-API liefert trotz `includeNotes=true` keine Notizfelder** (empirisch geprüft 08/2026: 10 Tage, >500 Termine, 0 Notizen — der Detail-Endpoint liefert für dieselben Termine durchgehend Notizen). Deshalb werden Notizen **beim ersten Ausklappen** je Karte über `GET /phorest/appointment/{branchId}/{appointmentId}/details` nachgeladen (`ensureAppointmentNotes()` in `appointments.js`).
- `PhorestApiService::deduplicateAppointments()` sammelt dafür `allAppointmentIds` (alle gemergten Phorest-Zeilen einer Karte) sowie `allNotes` (falls die Listen-API die Felder `notes`/`note`/`serviceNote` doch einmal liefert, entfällt der Nachlade-Request). Abgesichert durch `tests/Unit/AppointmentNotesDedupTest.php`.
- Ergebnis wird am Termin-Objekt gecacht (`_notesLoaded`); beim Patchen des DOM wird geprüft, dass `renderedAppointments[index]` noch derselbe Termin ist (Tages-/Filterwechsel während des Fetches).
- Styling: `.apt-card__notes`, `.apt-card__note`, `.apt-card__note--none` in `theme_glattt.css` (mehrzeilige Notizen via `white-space: pre-line`).

#### Beratungs-Service Erkennung

Beim Laden der Seite werden alle Beratungs-Service-IDs aus der DB geladen:

```javascript
async loadConsultationServices() {
    const response = await fetch('/phorest/consultation-services');
    const data = await response.json();
    this.consultationServiceIds = data;
}
```

In `renderCard()` wird geprüft, ob einer der gebuchten Services eine Beratung ist:

```javascript
const isConsultation = appointment.services?.some(
    service => this.consultationServiceIds.includes(service.serviceId)
);
```

### Entwickler-Guide

#### Neue Status-Farbe hinzufügen

1. **CSS-Variable definieren** (falls nicht vorhanden) in `theme_glattt.css`:
   ```css
   :root {
       --color-new-status: #abc123;
   }
   ```

2. **apt-card Variante erstellen**:
   ```css
   .apt-card--new-status {
       --apt-status-color: var(--color-new-status);
   }
   ```

3. **JavaScript-Mapping erweitern** in `appointments.js`:
   ```javascript
   const statusClasses = {
       // ...
       'new_status': 'apt-card--new-status',
   };
   ```

#### Beratungs-Services verwalten

Beratungs-Services werden in der Datenbank (`consultation_services`) verwaltet:

```sql
SELECT * FROM consultation_services WHERE is_consultation = 1 AND is_active = 1;
```

**Neuen Beratungs-Service hinzufügen:**
1. Service-ID aus Phorest ermitteln
2. In der DB eintragen (Filament Admin oder direkt SQL)

#### CSS-Klassen Übersicht

| Klasse | Beschreibung |
|--------|--------------|
| `.apt-card` | Basis-Karte |
| `.apt-card--{status}` | Status-Variante (confirmed, cancelled, etc.) |
| `.apt-card__header` | Kartenheader mit Uhrzeit, Name, Icons |
| `.apt-card__meta` | Filiale, Mitarbeiter |
| `.apt-card__contact-icon` | E-Mail/Telefon Icons |
| `.apt-card__consultation-badge` | Goldenes Beratungs-Badge |
| `.apt-card__client-link` | Kundenname als Profil-Link |
| `.apt-card__details` | Ausklappbarer Bereich |
| `.apt-card__toggle` | Details ein-/ausklappen |
| `.apt-card__services` | Behandlungsliste |

**View-Toggle & Filter:**

| Klasse | Beschreibung |
|--------|--------------|
| `.view-toggle` | Container für Ansicht-Wechsel |
| `.view-toggle__btn` | Einzelner Toggle-Button |
| `.view-toggle__btn--active` | Aktiver Toggle-Button |
| `.filter-toggle` | Beratungs-Filter Button |
| `.filter-toggle--active` | Aktiver Filter-Zustand |

**KPI-Karten & Header:**

| Klasse / ID | Beschreibung |
|--------|--------------|
| `#appointments-kpis` | Grid-Container der drei KPI-Karten (3-spaltig, < 900px einspaltig) |
| `.kpi-card` | KPI-Karte (geteiltes Karten-Design aus `theme_glattt.css`, auch von den Report-Seiten genutzt) |
| `.kpi-card-breakdown` | Auffälligere Unterzeile mit hervorgehobenen Zahlen (`<b>`) |
| `.skeleton-glattt` | Shimmer-Platzhalter beim Laden |
| `.appointments-page` | Seiten-Wrapper, CSS-Container für Header-Container-Query |
| `.date-nav__today` | "Heute"-Button in der Datums-Navigation |

**Kalender-Ansicht (Day Schedule):**

| Klasse | Beschreibung |
|--------|--------------|
| `.day-schedule` | Hauptcontainer für Tageskalender |
| `.day-schedule__header` | Kopfzeile mit Mitarbeiter-Namen |
| `.day-schedule__staff-header` | Einzelne Mitarbeiter-Spalte im Header |
| `.day-schedule__staff-header--highlight` | Hervorgehobene Spalte |
| `.day-schedule__body` | Scrollbarer Körper mit Zeitachse |
| `.day-schedule__time-gutter` | Zeitachse links (08:00 - 20:00) |
| `.day-schedule__time-slot` | Einzelne Zeitmarkierung |
| `.day-schedule__staff-column` | Spalte für Termin-Events |
| `.day-schedule__event` | Einzelner Termin-Block |
| `.day-schedule__event--{status}` | Status-Variante (confirmed, cancelled, etc.) |
| `.day-schedule__event--consultation` | Beratungstermin (Gold) |
| `.day-schedule__now-line` | Rote "Jetzt"-Linie für aktuellen Zeitpunkt |
| `.day-schedule__empty` | Platzhalter wenn keine Termine |

### Troubleshooting

#### Kunden/Mitarbeiter werden nicht angezeigt

**Mögliche Ursachen:**
- API-Rate-Limit erreicht
- Ungültige IDs in der Antwort

**Lösung:** 
- Seite neu laden
- Browser-Konsole auf Fehler prüfen

#### Beratungs-Badge erscheint nicht

**Mögliche Ursachen:**
- Service ist nicht als Beratung markiert in DB
- Service-ID stimmt nicht mit Phorest überein

**Lösung:**
```sql
-- Prüfen ob Service existiert
SELECT * FROM consultation_services 
WHERE phorest_service_id = 'xyz'
AND is_consultation = 1
AND is_active = 1;
```

#### Termine laden langsam

**Mögliche Ursachen:**
- Viele Termine mit vielen verschiedenen Kunden
- Phorest API langsam

**Hinweis:** Das Batch-Fetching optimiert bereits die Ladezeit. Bei sehr vielen Terminen (>100) kann es einige Sekunden dauern.

#### Kalender-Ansicht zeigt keine Spalten

**Mögliche Ursachen:**
- Keine Filiale ausgewählt (View-Toggle nicht sichtbar)
- Keine Termine für das gewählte Datum
- `GET /phorest/day-columns` liefert keine Spalten (Raum in Phorest ohne „BI.01“-Muster angelegt)

**Lösung:**
- Wähle eine spezifische Filiale (nicht "Alle Filialen")
- Prüfe ob Termine für den Tag existieren
- Antwort von `/phorest/day-columns` im Netzwerk-Reiter prüfen

#### "Jetzt"-Linie nicht sichtbar

**Ursache:** Die rote Linie erscheint nur, wenn:
- Das ausgewählte Datum **heute** ist
- Die aktuelle Uhrzeit innerhalb der Achse liegt (Öffnungszeit, erweitert um Termine außerhalb)

---

## Changelog

### Dezember 2026

- **29.12.2026 (TestFlight 441):** Spalten der Zeitachse in fester Reihenfolge, im Hub und in der App.
- ✨ **Neu (28.12.2026, TestFlight 415):** Zeitachse mit den Phorest-Spalten als Standard bei genau einem Standort, Buchen per Tipp auf freie Zeit;
  Liste heute mit Vorbei/Jetzt/Als Nächstes; Kennzahlen als schmale Zeile
- 🐛 **Fix:** Im Tageskalender von „Termin buchen“ stand die gewählte Zeit golden in jeder Raum-Spalte (`x-show` neben `:style` als Zeichenkette)

### September 2026

- ✨ **Neu:** Kundenname in der Terminkarte verlinkt ins Kundenprofil (Recht `view_client_detail`)
- 📚 **Doku:** Endanwender-Abschnitte ins Nutzerhandbuch (Terminansicht 1) ausgelagert; diese Seite ist seit 19.09.2026 rein technische Dokumentation

### Juli 2026

- ✨ **Neu:** Beratungs-Badge zeigt bei Abschluss die Anzahl der verkauften Körperzonen ("Beratung · 4 Zonen"), zugeordnet über Kunde + Filiale + Tag
- ✨ **Neu:** Beratungs-Badge-Varianten: Abschluss immer gold, stattgefunden ohne Abschluss ausgegraut, noch ausstehend invertiert (goldene Schrift + Rahmen), No-Show rot
- 🐛 **Fix:** "Verkaufte Körperzonen" zählt jetzt aus der `contracts`-Tabelle (neuer Endpoint `daily-contract-stats`) statt aus den Beratungsprotokollen — die werden in der Praxis nicht gepflegt, wodurch die Karte immer 0 zeigte
- ✨ **Neu:** Drei KPI-Karten über der Terminliste (Beratungen mit Aufschlüsselung stattgefunden/im Gange/geplant, verkaufte Körperzonen, No-Shows mit Quote) — folgen Tag und Filialfilter, ohne zusätzliche API-Aufrufe
- ✨ **Neu:** Skeleton-Loading für die KPI-Karten (wartet auf Mitarbeiterdaten, um Wertesprünge zu vermeiden)
- ✨ **Neu:** "Heute"-Button in der Datums-Navigation (nur sichtbar bei anderem Tag)
- ✨ **Neu:** No-Show-Regel für "Absage"-Pseudo-Mitarbeiter — seitenweit (Badges, Statuslinien, Kalender, KPIs); storniert bleibt storniert
- ✨ **Neu:** CSS-Klasse `.kpi-card-breakdown` für auffälligere KPI-Unterzeilen mit hervorgehobenen Zahlen
- 🎨 **Responsive:** Terminkarten mit neuer Zwischenstufe (1141–1440px: Mitarbeiter/Filiale gestapelt); zweizeiliges Layout ab 1140px mit Meta linksbündig unter dem Namen und vertikal zentrierten Badges/Buttons; Kundenzeile bricht um statt Namen abzuschneiden
- 🎨 **Responsive:** Header-Actions brechen blockweise um (Beratung-Button | Datumsauswahl), Container-Query für schmale Inhaltsbreiten (`.appointments-page`)
- 🐛 **Fix:** `getState()` nimmt jetzt das ganze Termin-Objekt (Signaturänderung für die Absage-Regel)

### Februar 2026

- ✨ **Neu:** Tageskalender-Ansicht mit Mitarbeiter-Spalten
- ✨ **Neu:** View-Toggle (Liste/Kalender) bei ausgewählter Filiale
- ✨ **Neu:** Beratungs-Filter Button zum Filtern auf Beratungsgespräche
- ✨ **Neu:** "Jetzt"-Linie im Kalender bei heutigem Datum
- ✨ **Neu:** Flatpickr Datum-Navigation mit Tag/Woche vor/zurück Buttons
- ✨ **Neu:** Beratungs-Badge für Consultation Services
- ✨ **Neu:** apt-card Design-System mit Status-Farben
- ✨ **Neu:** Kontaktdaten (E-Mail, Telefon) im Header
- ✨ **Neu:** Ausklappbare Behandlungsliste
- 🗑️ **Entfernt:** "Aktualisieren"-Button (nicht mehr benötigt)
- 🐛 **Fix:** Staff Batch Endpoint URL (fehlender `/branch/` Segment)
- 🐛 **Fix:** Client Batch Limit von 50 durch Parallel-Batches aufgehoben
- 🐛 **Fix:** No Show Status verwendet jetzt danger-Farbe (rot statt orange)
- 🐛 **Fix:** Collapsed Services mit display:none statt grid-template-rows

---

## Verwandte Dokumentation

- [APPOINTMENT-VIEW.md](APPOINTMENT-VIEW.md) - Fullscreen-Einzelterminansicht
- [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) - CSS-Variablen und Farben
- [PHOREST-API.md](PHOREST-API.md) - Phorest API Integration
- [FLATPICKR.md](FLATPICKR.md) - Flatpickr Konfiguration

## Absagen, Stornieren, Umbuchen aus der Übersicht (seit 02.11.2026)

Die **Uhrzeit-Pille** jeder Terminkarte ist bei gebuchten und bestätigten Terminen ein Knopf
(Hover hebt sie an, kleiner Pfeil): Ein Klick öffnet ein kleines Menü mit **No Show** (kurzfristig
abgesagt oder nicht gekommen → Absage-Spalte; Jan 02.11.2026: so heißt das Ganze, nicht „Absagen"), **Stornieren** (Termin aus dem
Kalender, unter 24 Stunden nur mit Begründung) und **Umbuchen** (Fenster „Termin verlegen" wie in
der Kundenakte). Dieselben drei Knöpfe stehen oben in der **aufgeklappten Karte**. Ein ✕ in der
Zeile gab es nur kurz am 02.11.2026 — Jan: „zu unruhig". Laufende Termine („Im Gange"), beendete,
stornierte und No-Shows haben weder Menü noch Knöpfe; der Server sperrt eingecheckte Zeilen
zusätzlich (Jan 02.11.2026). Bei **No-Shows** ist die Uhrzeit-Pille leicht rot; die App färbt nur die Uhrzeit-Schrift rot (Jan: der rote Hintergrund passt nur zur blauen Pille des Webs).

Technik: `appointments.js` `canManage()`, `openAppointmentMenu()` (fest positioniertes Menü im
`body`, nach Platz oben oder unten, schließt bei Klick daneben, Escape, Scrollen),
`manageAppointment()` → Absage-Dialog `<x-appointment-cancel-dialog />` mit Vorwahl (`mode`,
kompakt als `modal-glattt-sm`) bzw. `Livewire.dispatch('open-reschedule-modal')` an das auf der
Seite eingebundene `reschedule-slot-modal`; nach `appointment-cancelled`/`appointment-rescheduled`
lädt die Liste neu. `data-can-book` am Listen-Container. Regeln und Endpunkte:
`APPOINTMENT-VIEW.md`, Abschnitt „Termin absagen".

## Sprachnachrichten vor der Probebehandlung (seit 15.11.2026)

Vor jeder Probebehandlung schickt die Leitung eine persönliche Sprachnachricht mit Wegvideo aus WhatsApp (Ablauf
„Kontakt vor BGs“, siehe [Kundennachrichten](KUNDENNACHRICHTEN.md)). Der Hub verschickt sie nicht, er führt nur die
Tagesliste und den Haken.

- **Abzeichen** „Sprachnachricht offen“ / „Sprachnachricht gesendet“ an jeder Beratung (`renderVoiceBadge()` in
  `appointments.js`). Ein Knopf ist es nur, solange `needsVoiceMessage()` gilt: gebucht, ab heute, nicht abgesagt,
  nicht in der Absage-Spalte. Sonst steht dort der Stand zum Nachlesen — „Sprachnachricht gesendet“ oder rot
  „Keine Sprachnachricht“.
- **Haken** über das Menü an der Uhrzeit oder die Liste „Sprachnachrichten“ im Seitenkopf (Knopf erscheint nur an
  Tagen mit Probebehandlungen). Die Liste zeigt je Kundin das Gerüst zum freien Sprechen mit Vorname, Uhrzeit und
  dem Vornamen der angemeldeten Person, nach dem Abhaken dazu, wann und von wem abgehakt wurde.
- **Nachvollziehen (seit 08.12.2026):** Liste und Zähler führen **jede** Probebehandlung des Tages
  (`voiceTracked()`), auch beendete, nicht erschienene und die vergangener Tage. Am Knopf steht „N offen“, solange
  sich noch etwas abhaken lässt, sonst der Stand „3 von 6 gesendet“ und nur bei vollem Stand „alle gesendet“.
  Vergangene Tage sind nur lesbar: Der Endpunkt lehnt Setzen und Zurücknehmen für ein Datum vor heute mit 422 ab.
  Vorher zählte die Liste nur abhakbare Termine — an vergangenen Tagen war sie leer und der Knopf meldete
  „alle gesendet“ (er sollte verschwinden, `display: inline-flex` hob das `hidden`-Attribut auf); auf Prod waren
  vom 17.11. bis 08.12.2026 tatsächlich 171 von 374 Probebehandlungen abgehakt.
- **Daten:** `appointment_voice_messages` (`appointment_id` eindeutig, `sent_at`, `sent_by_user_id`). Endpunkt
  `POST /phorest/appointment-voice-message` (`can:view_appointments`, Standort-Bindung, nur heute und später), Stand
  als `voice_sent_at` und `voice_sent_by` (Name) in `GET /phorest/appointment-reminder-status`; der Tages-Endpunkt
  der App liefert nur `voice_sent_at`.
- **App:** Zeile mit Knopf „Abhaken“ / „Zurücknehmen“ in der nativen Terminübersicht
  (`AppointmentCard.voiceLine`), die Liste mit dem Gerüst-Text gibt es dort nicht. Den Stand vergangener Tage
  zeigt die App noch nicht (nur Web).
