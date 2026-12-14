# Ereigniskalender

Berichtsseite, auf der das Management festhält, **was wann geändert wurde** — Angebote,
Prozessänderungen, interne Strukturänderungen, Team-Challenges, Marketingänderungen und
Besonderheiten wie ein hoher Krankheitsstand. Die Ereignisse stehen als Marken über dem
Verlauf der Kennzahlen, damit sich später ablesen lässt, was sich kurz vor einem Sprung einer
Kennzahl geändert hat (Asana „Ereigniskalender“, Idee Maren, Bericht nach Vorlage von Maren
und Sascha; Entscheidungen Jan 14.12.2026).

**URL:** `/hub/reports/ereigniskalender` · **Rechte:** `view_report_event_calendar` (sehen),
`manage_timeline_events` (Ereignisse und Kategorien pflegen) — beide bei Einführung an alle
Rollen mit `view_report_office_meeting` vergeben, also admin und Büro.

!!! info "Bedienung"
    Die Klickanleitung „Berichte – Ereigniskalender“ entsteht mit der Abnahme der Seite
    (Stand in `.github/klickanleitungen-abdeckung.json`: geplant).

## Für Endanwender — was und warum

- **Ereignis eintragen:** Kategorie, Titel, Datum der Einführung, optional Datum der
  Abschaffung, Beschreibung, Ziel und konkrete Inhalte (z. B. Nachrichtentexte), dazu die
  Institute, für die es gilt (ohne Auswahl: alle).
- **Diagramm:** Startansicht ist der Beratungs-Trichter als Flächen (storniert, No-Show,
  erschienen, gewonnene Neukunden) mit den verkauften KPZ als Linie; darüber die Ereignisse
  in der Farbe ihrer Kategorie, rechts die letzten Tage einzeln. Über „Kennzahlen“ lassen sich
  weitere Linien dazulegen.
- **Liste:** alle Ereignisse mit Suche, neueste zuerst.

## Für Entwickler

### Etappen

| Etappe | Inhalt | Stand |
|---|---|---|
| 1 | Seite, Erfassung, Kategorien, Diagramm mit Trichter und frei wählbaren Linien, Tage-Panel, Export | gebaut 14.12.2026 |
| 2 | Schalter „Ereignisse zeigen“ in allen Zeitverlaufs-Karten; weitere Kennzahlen aus der KpiRegistry (alles mit Verlauf) | offen |
| 3 | Vorschläge zum Bestätigen (Bonus-Challenges, Aktionen und Rabatte, Kundennachrichten, Krankheitsstand); glatttBert kennt die Ereignisse | offen |
| 4 | Native Seite für iPhone und iPad (ansehen und eintragen), vorher drei Entwürfe | offen |

### Datenmodell

- `timeline_event_categories` — `name`, `slug`, `color` (Hex, ein Datum wie die
  Institutsfarben), `sort_order`, `is_active`. Startbestand sind sieben Kategorien. Eine
  Kategorie mit Ereignissen lässt sich nicht löschen, nur ausblenden.
- `timeline_events` — `timeline_event_category_id`, `title`, `starts_on`, `ends_on`
  (nullable), `description`, `goal`, `contents`, `branch_ids` (JSON, `null` = alle Institute),
  `source` (`manual`; bestätigte Vorschläge tragen ab Etappe 3 ihre Quelle), `source_ref`
  (eindeutig, für Vorschläge), `created_by`/`updated_by`, Soft-Delete.

Modelle `TimelineEvent`, `TimelineEventCategory`; Pflege und Lesen in `TimelineEventService`.
Sind alle Institute angehakt, wird `branch_ids` als `null` gespeichert — das Ereignis gilt
dann auch für später eröffnete Institute.

### Kennzahlen-Reihen

`EventCalendarSeriesService::series()` liefert **nur summierbare Bausteine je Tag**
(`COMPONENTS`) über 24 Monate bis gestern. Kennzahlen sind Rechenregeln darüber (`METRICS`):
eine Summe oder eine Quote aus zwei Summen. Diagramm, Tage-Panel, Tabelle und CSV-Export
rechnen damit aus denselben Zahlen; Quoten entstehen immer aus Summen
(`metricValue()` in PHP und gleichnamig in `public/js/statistics/ereignisse.js`).

| Baustein | Quelle |
|---|---|
| `booked`, `shown`, `no_show`, `won`, `bg_kpz`, `moved`, `storno` | `ConsultationReviewService::trend()` — dieselben Definitionen wie der Rückblick auf „Vergangene Beratungsgespräche“ (Termin-Tag, Abschluss nur am Beratungstag) |
| `ever` | `booked` + `storno` (storniert oder gelöscht). Verlegte zählen nicht: Sie stehen an ihrem neuen Tag wieder im Kalender |
| `sold_kpz`, `contracts`, `zones_sum`, `zones_count`, `revenue_cents` | Verträge nach Unterschriftsdatum; verkaufte KPZ über `Contract::soldZonesSql()` und `SOLD_ZONE_STATUSES`, Anzahl/Ø/Umsatz nur aktive und abgeschlossene — wie die Verkaufsstatistik |

Die **Hochrechnung** des laufenden Monats liefert der Service nur als Verkaufstage
(`days_passed`, `days_total`, Montag bis Samstag ohne Feiertage); die Karte rechnet Summen
linear hoch, Quoten bleiben unverändert. Dargestellt nach dem Prognose-Muster (hohler Punkt,
gestrichelte Linie ab dem Vormonat), Zahlen im Tooltip.

Cache: Gruppe `event-calendar` im `StatisticsCache`, Rezept `series`. Der Schlüssel trägt das
Tagesdatum, weil die Reihe bis gestern reicht.

### Ereignisse sind nicht im Statistik-Cache

Ereignisse und Kategorien sind Einzeldatensätze und kommen live über
`GET /hub/reports/ereigniskalender/ereignisse` — ein gerade eingetragenes Ereignis muss sofort
im Diagramm stehen. Im Browser hält `window.GlatttTimelineEvents` (im Bundle
`statistics/ereignisse.js`) die Antwort je Standort; `invalidate()` nach jeder Änderung meldet
per Fenster-Ereignis `timeline-events:changed` an alle Karten und die Liste. Dieses Objekt ist
die Stelle, an der Etappe 2 andockt.

### Seite und Karte

- Statistik `ereignisse.timeline` (Registry, Kategorie „Ereigniskalender“,
  `filters: ['branch']` + `fixed_range`), Partial `statistics/ereignisse/timeline.blade.php`.
- Die **Fenster gehören zur Karte** (Ereignis ansehen/eintragen, Kennzahlen wählen, Kategorien),
  damit sie auch als Dashboard-Kachel funktionieren. Die Ereignisliste der Seite ist eine
  Live-Liste ohne Register (siehe `STATISTIK-INVENTAR.md`) und öffnet die Fenster über das
  Fenster-Ereignis `timeline-event:open`.
- Marken: `custom`-Serie auf der Kanten-Achse der Monate. Die Zeilen werden aus der sichtbaren
  Breite verteilt (`layoutEvents()`, höchstens sechs Zeilen; was nicht passt, wird ein Punkt an
  der Oberkante) und bei jedem Zoom neu gerechnet; `grid.top` wächst mit der Zeilenzahl.
- Achsen: Stückzahlen links, je weitere Einheit (%, Ø, €) eine eigene Achse rechts.
- Ansicht (Trichter, Linien, ausgeblendete Kategorien, Zoom) merkt sich der Browser unter
  `ereignisse-timeline-view`.

### Endpunkte

| Methode | Pfad | Recht |
|---|---|---|
| GET | `/hub/reports/ereigniskalender` | `view_report_event_calendar` |
| GET | `…/reihen` (`branch_id`) | `view_report_event_calendar` |
| GET | `…/ereignisse` (`branch_id`) — Kategorien, Ereignisse, Institute, `can_manage` | `view_report_event_calendar` |
| POST/PUT/DELETE | `…/ereignisse[/{id}]` | `manage_timeline_events` |
| POST/PUT/DELETE | `…/kategorien[/{id}]` | `manage_timeline_events` |

CSV-Export (`page` = `event-calendar`): `event-calendar-monthly` (alle Kennzahlen je Monat),
`event-calendar-events` (Ereignisliste; der Zeitraum greift auf das Datum der Einführung).
Report-Mails: `external_blocked`, weil interne Strukturänderungen und Besonderheiten
genannt werden.

### Fallstricke

- **Zwei KPZ-Zahlen:** „Verkaufte KPZ“ zählt alle Verträge des Monats, „KPZ pro BG“ nur die am
  Beratungstag. Nicht gegeneinander abgleichen.
- **Standort:** Ein Ereignis nur für ausgeblendete Institute erscheint bei „Alle Standorte“
  nicht (`TimelineEvent::appliesToBranch()`).
- **App:** Bis zur nativen Seite (Etappe 4) zeigt die App die Web-Karte; die Statistik trägt
  deshalb noch kein Registry-Feld `native`.

### Dateien

`app/Http/Controllers/EventCalendarController.php`, `app/Services/EventCalendarSeriesService.php`,
`app/Services/TimelineEventService.php`, `app/Models/TimelineEvent.php`,
`app/Models/TimelineEventCategory.php`, `resources/views/hub/reports/event-calendar*`,
`resources/views/statistics/ereignisse/*`, `public/js/statistics/ereignisse.js`,
`public/js/event-calendar.js`, Theme-Abschnitt „EREIGNISKALENDER“,
`tests/Feature/EventCalendar/EventCalendarPageTest.php`.
