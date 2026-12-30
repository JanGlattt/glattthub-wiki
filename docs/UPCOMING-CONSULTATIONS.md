# Zukünftige Beratungsgespräche

Berichtsseite `/hub/reports/upcoming-consultations` — Übersicht über die geplanten Beratungsgespräche
für heute und die nächsten 3/7/14/28 Tage inkl. Auslastung, historischen Vergleichen, freien Slots
und Buchungsvorlauf. Diese Seite beschreibt **Karten, Kennzahl-Definitionen, Datenquellen, Dateien
und Fallstricke**; die Bedienung Schritt für Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Berichte 2 – Zukünftige Beratungsgespräche"
    [hilfe.hub.glattt.com/berichte/2/](https://hilfe.hub.glattt.com/berichte/2/) — Bericht öffnen,
    die Termine lesen, Stornos im Blick, was man daraus macht.

    Rahmen aller Berichtsseiten (Zeitraum und Standort, Kennzahlen-Zeile, Diagramm oder Tabelle,
    Export): [Berichte 0 – So funktionieren die Berichte](https://hilfe.hub.glattt.com/berichte/0/).
    Angrenzend: [Berichte 3 – Vergangene Beratungsgespräche](https://hilfe.hub.glattt.com/berichte/3/),
    [Berichte 4 – Stornierte und gelöschte Termine](https://hilfe.hub.glattt.com/berichte/4/),
    [Terminansicht 9 – Termin buchen](https://hilfe.hub.glattt.com/terminansicht/9/).

---

## Für Anwender — Überblick

**Was der Bericht beantwortet.** Wie voll sind die kommenden Tage? Die Seite zeigt den aktuellen
Buchungsstand je Institut für heute und die nächsten 3, 7, 14 und 28 Tage sowie bis Monatsende,
daneben den Kalender der nächsten Wochen mit freien Slots und Auslastungs-Ampel, die Entwicklung der
Vorausbuchungen seit Juni 2023, einen frei wählbaren historischen Vergleichsstichtag, die freien
Slots der nächsten drei Wochen (mit Prime-Time-Fokus), den typischen Buchungsvorlauf und die
Uhrzeiten, zu denen überhaupt gebucht wird.

**Der wichtigste Vergleich ist wochentagsgenau.** Hinter „Heute" und „3 Tage" steht jeweils direkt
der Durchschnitt derselben Wochentage der letzten zwölf Wochen. Liegt der Ist-Wert deutlich
darunter, fehlen Buchungen gegenüber den Vorwochen — ein flacher Kalenderschnitt wäre hier irreführend,
weil Montag und Samstag sich stark unterscheiden. Die Rechenregel steht unten unter
[Zeitfenster „Heute" und „3 Tage"](#zeitfenster-heute-und-3-tage-06082026).

**Zwei Dinge zur Datenlage.** Die Vorschau auf freie Slots kommt **live** aus Phorest, nicht aus dem
nächtlichen Archiv; Sonntage und regionale Feiertage sind als geschlossen markiert. Und die
Buchungseingangsmatrix (wann gebucht wird) beruht auf dem Online-Buchungs-Tracking — sie ist erst ab
**April 2026** belastbar und kennt keine telefonisch oder vor Ort angelegten Termine.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Bericht öffnen, Termine lesen, Stornos, Schlüsse ziehen | Berichte 2 |
| Zeitraum und Standort, Kennzahlen-Zeile, Diagramm/Tabelle, Export | Berichte 0 |
| Beratungen rückblickend auswerten | Berichte 3 |
| Abgesagte Beratungstermine im Detail | Berichte 4 |
| Einen Termin buchen | Terminansicht 9 |

---

## Für Entwickler

### Kennzahlen-Zeile

Personalisierbar über `components/kpi-dashboard` (Drag & Drop, storageKey `upcoming-consultations-kpis`,
Auswahl im Browser gespeichert): Heute, Nächste 3/7/14/28 Tage, Bis Monatsende, Ø Auslastung
(28 Tage) und Freie Slots (28 Tage).

Die Kacheln der App, der Widgets und der Bildschirme kommen aus `upcomingConsultationsKpi()`. Der Endpunkt
fragt Phorest nicht selbst, sondern leitet seine Werte aus dem Cache-Eintrag von `upcomingConsultationsData()`
ab. Abgesagte Termine zählen nirgends mit. `avg_3_days` ist die **Summe** des 3-Tage-Fensters im
Zwölf-Wochen-Schnitt, kein Tageswert.

### Karten der Seite

Alle Analyse-Karten sind zweiseitig: **Diagramm als Standard-Ansicht, Tabelle als Lasche** hinter dem Register am rechten Kartenrand (mobil: Segmented Control oben rechts).

| Karte | Diagramm | Tabelle |
|---|---|---|
| **Aktueller Buchungsstand** | Balken je Institut × Zeitfenster (Heute/3/7/14/28 Tage/Monatsende), Kennzahlen-Zeile darüber | Standort-Tabelle mit denselben Zeitfenstern; hinter „Heute" und „3 Tage" steht jeweils direkt die Vergleichsspalte **Ø Heute** bzw. **Ø 3 Tage** |
| **Kalenderübersicht** | Kalender der nächsten 28 Tage (Termine, freie Slots, Auslastungs-Ampel; Ansicht „pro Standort" mit Mini-Balken; „+2 Wochen laden" seit 09.11.2026 als eigene Zeile unter dem Raster — in der letzten Wochenzeile landete die Kachel bei vollen Wochen in der KW-Spalte; seit 15.11.2026 unter jedem Wochentag der **Ø gebuchter Beratungen** — groß 6 Monate, klein 1/3/12 Monate) — bewusste Ausnahme ohne Register: Der Kalender ist bereits die tabellarische Darstellung | — |
| **Freie Slots — nächste 3 Wochen** | Gestapelte Balken der freien Slots je Institut pro Tag + Linien „Davon Prime Time" (gestrichelt) und „Gebuchte BGs"; Kennzahlen-Zeile (Freie Slots, Prime Time, Gebuchte BGs, Engpass-Tage); Karten-Switch „Alle Slots / Nur Prime Time" fokussiert alle Werte auf die Prime-Time-Slots | Heatmap-Matrix Tag × Institut (Muster No-show-Matrix): freie Slots groß mit stufenlosem Rot→Grün-Hintergrund (verankert an den Schwellen: 0 = sattes Rot, um 6 neutral, ab 12 sattes Grün), darunter klein Prime-Anteil und gebuchte BGs; Σ-Spalte mit eigener Skala; Sonntage/regionale Feiertage als „–" (geschlossen) |
| **Entwicklung geplanter Beratungsgespräche** | Stichtags-Zeitreihe seit Juni 2023 (Zeitfenster 1/3/7/28 Tage, gleitender Ø, Gesamt/Standorte) | Stichtage gruppiert Jahr → Quartal → Monat; Gruppenzeilen zeigen den letzten Stichtag der Periode (Bestandsgröße, keine Summe) |
| **Historischer Buchungsvergleich** | Balken „Stand <Vergleichsdatum>" vs. „Aktuell" je Zeitfenster; Vergleichsdatum frei wählbar (flatpickr) | Standort-Aufschlüsselung mit Trend-Badges (aktuell mehr/weniger gebucht) |
| **Buchungsstand-Verlauf** | Linien 7/14/28 Tage über die Monats-Stichtage seit Juni 2023 | Heatmap-Tabelle mit aufklappbaren Wochen/Tagen (Lazy Loading) |
| **Freie Slots Analyse** | Heatmap Wochentag × Uhrzeit oder Wochentags-Balken (interner Umschalter), Gesamt/Standorte, Zeitraum-Filter | Freie Slots je Wochentag × Uhrzeit mit Summenspalte |
| **Buchungsvorlauf-Analyse** | Heatmap Wochentag × Uhrzeit oder Verteilungs-Histogramm, Durchschnitt/Median, Buchungstyp-Filter | Vorlauf (Tage) je Wochentag × Uhrzeit |
| **Buchungseingänge** (seit 03.11.2026, vorher auf „Vergangene Beratungsgespräche“) | Kalender der Tage, an denen Beratungen **gebucht** wurden (Buchungszeitpunkt, nicht Termin), Wochensummen je Institut, Tages-Modal mit Herkunft und Vertrag; rollendes 4-Wochen-Fenster, „+ 4 Wochen weiter zurück“ — bewusste Ausnahme ohne Register, Details [BUCHUNGSEINGANGS-KALENDER.md](BUCHUNGSEINGANGS-KALENDER.md) | — |
| **Buchungseingangsmatrix** | Heatmap Wochentag × 3-Stunden-Block über den **Buchungszeitpunkt** (nicht die Terminzeit) mit Σ-Zeilen/-Spalten; darunter Timeline (Buchungen pro Tag) mit Zoom-Regler zur freien Zeitraum-Wahl (Standard: letzte 6 Monate); Kennzahlen-Zeile rechnet mit | Dieselbe Matrix als Zahlen-Tabelle mit Summenzeile |

In der Standort-Tabelle der Karte „Aktueller Buchungsstand" (und in der Kachel auf der Berichte-Übersicht) folgt auf „Heute" und „3 Tage" **direkt** der zugehörige Vergleichswert **Ø Heute** bzw. **Ø 3 Tage**: der Durchschnitt der gebuchten Beratungen am **gleichen Wochentag** der letzten zwölf Wochen. Liegt der Ist-Wert deutlich darunter, fehlen für den laufenden Tag Buchungen gegenüber den Vorwochen. Der Wochentags-Bezug ist wichtig, weil Montag und Samstag sich stark unterscheiden. Die Ø-Spalten sind blass und kursiv gesetzt (Theme-Klasse `.table-glattt-col-reference`), damit die Ist-Werte die Tabelle führen; der Spaltenkopf trägt die Erklärung als Tooltip.

Jede Karte hat ein Info-Panel (ℹ️) mit Erklärung, Spaltenbeschreibung, Auffälligkeiten und Datenquelle. Der globale Standortfilter in der Sidebar wirkt auf alle Karten; bei einem einzelnen Institut zeigt die Seite die Instituts-Variante (Kennzahlen + Kalender statt Standort-Vergleich).

### CSV-Export

Über das Export-Modal im Seitenkopf (alle Quellen respektieren den Standortfilter):

- Geplante Beratungsgespräche pro Tag & Institut
- Buchungsstand je Institut (Heute, 3/7/14/28 Tage, Monatsende & Ø-Vergleich)
- Ø gebuchte Beratungen je Wochentag (letzter Monat, 3, 6 & 12 Monate) — `upcoming-consultations-weekday-averages`, seit 15.11.2026
- Entwicklung geplanter Beratungsgespräche (Stichtags-Zeitreihe)
- Buchungsstand-Verlauf pro Monat (7/14/28 Tage)
- Freie Beratungsslots je Institut, Wochentag & Uhrzeit
- Freie Slots Vorschau (nächste 3 Wochen, Ampel & Prime Time)
- Buchungsvorlauf-Verteilung
- Buchungseingänge pro Tag & Institut (`consultation-booking-days`, seit 03.11.2026 hier)
- Buchungseingangsmatrix (Buchungszeitpunkt je Wochentag & 3-Stunden-Block)

Der frühere CSV-Direktlink an der Verlaufs-Karte wurde entfernt — er ignorierte den Standortfilter (der Endpoint `historic-booking-timeline/export` akzeptiert jetzt zusätzlich `branch_id`).

### Dateien

| Rolle | Datei |
|---|---|
| Seite | `resources/views/hub/reports/upcoming-consultations.blade.php` |
| Partials | `resources/views/hub/reports/partials/consultation-{all-stats, branch-stats, booking-outlook, historic-comparison, booking-timeline, free-slots, booking-lead-time, day-modal}.blade.php` |
| Alpine-Apps | `public/js/consultation-stats.js` (Hauptseite: Buchungsstand, Kalender, Historik, Verlauf, KPIs), `booking-outlook.js`, `free-slots-analysis.js`, `booking-lead-time.js` |
| Controller | `ReportController@upcomingConsultations` + JSON-Endpoints (`upcomingConsultationsData`, `historicBookingComparison`, `historicBookingTimelineFast/Weeks/Days`, `bookingOutlookTimeseries`, `freeSlotsAnalysis`, `bookingLeadTimeAnalysis`) |
| Exporte | `ReportExportService` (Quellen s.o., Resolver DB-basiert bzw. Delegation an `ConsultationBookingOutlookService`) |
| Tests | `tests/Feature/UpcomingConsultationsPageTest.php`, `ReportExportTest`, `ConsultationBookingOutlookTest` |

### Bauplan-Umbau (30.07.2026)

- **KPI-Zeile ergänzt** (`components/kpi-dashboard`, storageKey `upcoming-consultations-kpis`) — clientseitig in `consultationStatsApp.buildDashboardKpis()` aus den geladenen Stats + Tages-Auslastungen gebaut (kein neuer Endpoint; der bestehende `upcoming-consultations-kpi`-Endpoint versorgt weiterhin Startseite/Berichte-Übersicht).
- **Karten-Register** für 6 Karten (`buchungsstandView`/`outlookView`/`historicView`/`timelineView`/`slotsView`/`leadView`); drei neue ECharts-Renderer (Buchungsstand-Balken je Institut, Historik-Vergleichsbalken, Verlaufs-Linien) und Tabellen-Laschen für alle Karten. Booking-Outlook nutzt `chart-table.js` (Jahr → Quartal → Monat, `agg: 'last'` — Bestandsgröße!).
- **Alle ECharts-Renderer** auf das Pflicht-Muster migriert: `acquireChart()` statt dispose/init, `...chartAnimation(isUpdate)`, stabile Serien-`id`s (`branch-<id>`, `outlook-total/-ma`, `historic`/`current`, `days7/14/28`, `slots-total`/`slots-branch-<id>`, `leadtime-dist`), `setOption(…, { notMerge: true })`, globales `forceRepaint`, `bindChartEvent`.
- **Skeletons statt Spinner** überall (`<x-stat-skeleton>`), **Fehler je Karte** mit `<x-card-state type="error" retry>` (der Verlaufs-Loader verschluckte Fehler vorher komplett), Leerzustände via `<x-card-state type="empty">`; Freie-Slots- und Vorlauf-Karten stehen jetzt dauerhaft im DOM (vorher `x-if`-Gates → Layout-Sprünge).
- **`dataVersion`** in allen `x-for`-Keys, Vergleichsdatum auf flatpickr umgestellt, Ausnahme-Kommentare an den Kalender-Karten.
- **Kritischer Alpine-Fix:** Die drei Karten-Apps nutzten `this._seq` als *undeklarierte* Property — innerhalb der gemeinsamen Seiten-Wurzel teilt Alpines Scope-Kette solche Properties zwischen Geschwister-Komponenten. Die Race-Guards verwarfen sich dadurch gegenseitig die Antworten (Karten hingen dauerhaft in „Lädt…"). Fix: `_seq: 0` in jedem App-Datenobjekt deklariert. **Merkregel: Interne Zähler in Alpine-Komponenten immer im Datenobjekt deklarieren.**
- **Migration `create_free_consulting_slots_table`** (idempotent): Die Tabelle existierte in Prod/Staging nur als Alt-Bestand ohne Migration und fehlte daher lokal/in Test-SQLite.

### Zeitfenster „Heute" und „3 Tage" (06.08.2026)

Die Karte „Aktueller Buchungsstand" zeigte „Heute" nur im Stat-Strip und ein 3-Tage-Fenster gar nicht — je Institut fehlten beide, im Standortfilter-Modus auch „Heute". Ursache war ein Sonderweg: Die Heute-Zahl wurde clientseitig aus `total_stats.daily_breakdown` gefischt, statt ein reguläres Zeitfenster zu sein.

- **`ReportController::$periods`** kennt jetzt `today` (heute, ganztägig) und `3_days` (heute + zwei Folgetage) — beide laufen damit durch `calculatePeriodStats()` und liegen für Gesamt **wie je Institut** vor, auch bei gesetztem Standortfilter. Reihenfolge: `today, 3_days, 7_days, 14_days, 28_days, month_end`.
- **`buildUpcomingConsultationsKpi()`** (eigener Zählpfad der Berichte-Übersicht) zählt `days_3` mit; neue Kennzahl `termine.upcoming_3d` in `KpiRegistry` + `KpiValueService`.
- **`termine.js` (`termine.booking-status`)**: `branchPeriodKeys()` filtert nichts mehr heraus — Stat-Strip, Tabelle und Diagramm zeigen dieselben sechs Fenster. „Bis Monatsende" wird nach seiner Länge (`days_remaining`) einsortiert, damit die Reihe aufsteigend bleibt (vorher feste Positionen, die mit dem neuen 3-Tage-Fenster nicht mehr aufgingen). `todayCount()` liest das Fenster `today` und fällt nur noch ersatzweise auf den `daily_breakdown` zurück.
- **Export** `upcoming-consultations-branches` und die Übersichts-Kachel führen dieselben Spalten.
- **Tagesaufschlüsselung je Institut (seit 29.09.2026, TestFlight-Befund 181):** Im Modus „Alle
  Institute" trägt jedes `branches_breakdown[].stats` ein eigenes `daily_breakdown` (wie der
  15-Minuten-Cache aus `CacheConsultationStats` es schon lieferte, der Live-Pfad aber nicht) — die
  App zeigt damit im Tagesdetail der Kalenderübersicht die Beratungen je Institut; das Web zählt sie
  weiter aus `appointments[date]`.
- **Vergleichsspalten Ø Heute / Ø 3 Tage:** `ReportController::consultationWeekdayAverages(?string $branchId)` mittelt die **gebuchten** Beratungen (`StatsHistoricAppointment` mit `active()`) am **gleichen Wochentag** der letzten zwölf Wochen (Konstante `ReportController::WEEKDAY_AVERAGE_WEEKS`) — für „Heute" die zwölf vorangegangenen gleichen Wochentage, für „3 Tage" dieselben Wochentags-Fenster. Bewusst kein flacher Kalenderschnitt: Sonn- und Feiertage würden ihn systematisch drücken. Bewusst „gebucht" statt „stattgefunden" (also inkl. No-Shows), weil die Ist-Werte daneben ebenfalls gebuchte Termine sind. Die Rechnung liegt in `App\Services\ConsultationWeekdayAverageService` (`forBranch()`, Konstante `WEEKS = 12`) und versorgt **alle drei** Verbraucher: `upcomingConsultationsData` → `branches_breakdown[].stats.avg_today/avg_3_days` + `total_stats`, `upcomingConsultationsKpi` → `by_branch[].avg_today/avg_3_days` + Gesamt, sowie die Export-Quelle `upcoming-consultations-branches`. Bewusst ein eigener Service statt einer Kopie je Verbraucher — genau die Doppelpflege hatte bei den Zeitfenstern schon zu abweichenden Zahlen geführt. Institute ohne Historie fallen auf `0` zurück. Die Spaltenreihenfolge entsteht clientseitig (`tableColumnKeys()` in `termine.js` bzw. `getTableColumnKeys()` in `reports.blade.php`) durch Verschränken: jeder Ø-Wert direkt hinter seinem Ist-Wert. Nur in den **Tabellen** und im CSV-Export — das Diagramm bleibt bei den Zeitfenstern, Ist-Werte und Mittelwerte gehören nicht in dieselbe Balkengruppe. Im CSV schneidet der gemeinsame Formatter (`ExportController`) bei glatten Werten die Nachkommastelle ab (`2.0` → `2`, `2.1` → `2,1`) — der Wert stimmt, nur die Darstellung weicht von der Tabelle ab.
- **Achtung `x-data`:** Der KPI-Block der Berichte-Übersicht (`resources/views/hub/reports.blade.php`) steht in einem `x-data="…"`-Attribut. Ein **gerades** Anführungszeichen in einem Kommentar dort beendet das Attribut — der restliche JS-Code landet als sichtbarer Text auf der Seite. In diesem Block keine Anführungszeichen in Kommentaren verwenden.

### Wochentags-Schnitt in der Kalenderübersicht (15.11.2026)

Damit sich ein Kalendertag einschätzen lässt („14 gebuchte Beratungen am Montag — viel oder wenig?“),
steht in der Kopfzeile der Kalenderübersicht unter jedem Wochentag (Mo–Sa) der Durchschnitt der
**gebuchten** Beratungen an diesem Wochentag: groß die letzten **6 Monate**, klein darunter
**1M · 3M · 12M**, alle vier im Tooltip ausgeschrieben. Entscheidungen Jan, 15.11.2026:

- **Rollierend bis gestern** (nicht abgeschlossene Kalendermonate): `1m` = gestern minus 1 Monat + 1 Tag
  bis gestern, entsprechend 3/6/12 Monate (`subMonthsNoOverflow`, sonst läuft der Monatsletzte über).
- **Gebucht** wie im Kalender und bei Ø Heute: `StatsHistoricAppointment::active()` — Stornos und
  gelöschte Termine fallen raus, No-Shows zählen mit.
- **Feiertage zählen nicht als Wochentag:** ohne Standortfilter nur bundesweite
  (`is_all_branches`), mit Standort die dort geltenden (`HolidayService::getHolidaysForDateRange`).
  Sonntage haben keinen Wert.
- **Neues Institut:** Der Zeitraum beginnt frühestens am ersten Tag mit einer Beratung im Fenster —
  sonst würde z. B. der 12-Monats-Schnitt eines gerade eröffneten Instituts mit Monaten ohne Betrieb
  verdünnt.

Technik: `ConsultationWeekdayAverageService::weekdayPeriodAverages(?string $branchId)` (Konstante
`PERIODS`), eine gruppierte Abfrage über 12 Monate mit `>=`/`<` statt `whereDate`. Ausgeliefert unter
`data.weekday_averages` von `upcomingConsultationsData` (also mit dessen Cache, Gruppe
`booking-live`) — bewusst **unter `data`**, weil die App von Berichts-Endpunkten nur diesen Teil liest.
Form: `{periods: [{key, months}], by_weekday: {1..6: {1m, 3m, 6m, 12m}}}`, Werte `null`, wenn es
im Zeitraum keinen solchen Wochentag gab. Web: `weekdayHeads` + `weekdayAvg()` in `termine.js`, Klassen
`.calendar-weekday-avg*` im Theme (bis 640 px nur der große Wert, bis 480 px Kurzname darüber).
App: `ReportCalendarGrid(weekdayNotes:)` zeigt groß den 6-Monats-Wert, auf dem iPad zusätzlich die
kleine Zeile; ein angetippter Tag listet im Detail alle vier Werte seines Wochentags. CSV-Quelle
`upcoming-consultations-weekday-averages` nutzt dieselbe Methode.

### Freie Slots — nächste 3 Wochen (07.08.2026)

Neue Statistik-Karte `termine.free-slots-outlook` (Wunschliste „glatttHub Berichte", Punkt 5): freie Beratungsslots pro Tag und Institut für die nächsten 3 Wochen, als Ampel-Matrix mit Prime-Time-Anteil und den gebuchten BGs als Vergleich („viele Buchungen erklären wenige Slots").

- **Datenbasis vorausschauend, nicht `free_consulting_slots`:** Die DB-Tabelle ist ein rückblickendes Archiv (Snapshot je Tag um 03:00) und taugt nicht für eine Vorschau. Stattdessen live `PhorestApiService::getAvailabilityParallel()` (Online-Verfügbarkeit des Services „Nur gratis Beratungsgespräch") + `getAppointmentsParallel()` für die gebuchten BGs — Aufbau in **`App\Services\FreeSlotsOutlookService`** (`build()`), 15 Minuten gecacht (`outlook()`), gemeinsame Basis für Karte **und** CSV-Export (identische Zahlen).
- **Konfiguration in `config/consultations.php`:** Prime Time (`prime_time.weekday_start_hour` = 16, `saturday_all_day` = true → „Mo–Fr ab 16 Uhr, Sa ganztägig"), Ampel-Schwellen (`thresholds.red_below` = 3, `yellow_below` = 6), Horizont (`outlook_days` = 21), Cache-TTL. Dort liegt jetzt auch die vorher im Controller hartcodierte `availability_service_id` — `upcomingConsultationsData` nutzt dieselbe Config.
- **Geschlossene Tage:** Sonntage immer, regionale Feiertage je Institut über `HolidayService` + `config/holidays.php` (`branch_id_map` → Bundesland). Geschlossene Zellen zeigen „–" statt einer roten Ampel; Feiertage tragen ihren Namen als Badge in der Tag-Spalte.
- **Dateien:** `FreeSlotsOutlookService`, `ReportController::freeSlotsOutlook()` (Route `phorest.reports.free-slots-outlook`, Gate `view_report_upcoming_consultations`), Partial `resources/views/statistics/termine/free-slots-outlook.blade.php`, JS in `public/js/statistics/termine.js` (`termine.free-slots-outlook`), Export-Quelle `free-slots-outlook-daily` in `ReportExportService`. Tests: `tests/Feature/FreeSlotsOutlookTest.php`.
- **Matrix im No-show-Stil + Prime-Time-Switch (07.08.2026):** Die Tabellen-Lasche nutzt die Zellen-Bausteine der No-show-Matrix (`noshow-matrix-glattt-cell/-rate/-counts`, `table-layout: fixed`, Instituts-Punkte im Kopf, Σ-Spalte) mit stufenlosem Rot→Grün-Hintergrund (`cellHeatStyle()`, verankert an den Config-Schwellen: 0 frei = Vollrot, `yellow_below` = neutral, ab dem Doppelten Vollgrün; Σ-Spalte skaliert mit der Zahl der offenen Institute). Der Segmented-Control-Switch „Alle Slots / Nur Prime Time" (`slotScope`, rein clientseitig) schaltet Stat-Strip, Diagramm und Matrix auf die Prime-Time-Werte um — dafür zählt der Service je Zelle zusätzlich `booked_prime` (gebuchte BGs im Prime-Time-Fenster, aus `appointmentDate` + `startTime`). Der Prime-Fokus hat eine **eigene, engere Farbskala** (`thresholds_prime` in der Config: 0 = sattes Rot, 2 = neutral, ab 4 sattes Grün; Engpass = Tag ohne freien Prime-Slot). Der Response-Cache-Key ist versioniert (`free_slots_outlook_v2_…`), damit ein Deploy mit geänderter Antwortstruktur keine veraltete Struktur aus dem Cache serviert. Färbe-Klassifizierung clientseitig, Schwellen kommen vom Server mit; nur der Info-Panel-Fließtext nennt die Standardwerte.

### Buchungseingangsmatrix (16.08.2026)

Neue Statistik-Karte `termine.booking-intake-matrix` (Asana „Neue Statistik - Buchungseingangsmatrix"): WANN Beratungstermine gebucht werden — Heatmap Wochentag (Zeilen) × 3-Stunden-Block (Spalten, 0–24 Uhr) über den **Buchungszeitpunkt**, für Erreichbarkeit, Kampagnen-Timing und Personalplanung.

- **Datenbasis `booking_trackings.booked_at`** (Entscheidung Jan, 16.08.2026): Das Buchungs-Tracking läuft seit 30.03.2026, **belastbar ab April 2026** (`BookingIntakeMatrixService::DATA_FROM = '2026-04-01'`) — frühere Zeiträume werden serverseitig abgeschnitten, das Info-Panel benennt die Grenze. Erfasst sind nur Online-Buchungen über das Widget; telefonisch/vor Ort angelegte Termine fehlen. Beratungs-Services über `consultation_services` (`is_active` + `is_consultation`), per `whereIn` statt Join (unterschiedliche Spalten-Kollationen der beiden Tabellen!).
- **Endpoint liefert Tageswerte, Matrix entsteht clientseitig:** `ReportController::bookingIntakeMatrix()` (Route `phorest.reports.booking-intake-matrix`, Gate `view_report_upcoming_consultations`) gibt je Kalendertag die 8 Block-Zähler zurück (lückenlose Tagesachse, 15 Min. Cache mit Zeitraum+Branch im Key). Die Karte aggregiert das Timeline-Fenster (ECharts-dataZoom unter der Matrix, Standard letzte 6 Monate) ohne Server-Roundtrip zur 7×8-Matrix; Kennzahlen-Zeile (Stat-Strip) rechnet aus demselben Fenster.
- **KPI-Quelle `booking-intake`** (KpiRegistry, shape `list`, `BookingIntakeMatrixService::getKpis()`): `total` (mit Vorperioden-Vergleich, nur wenn die Vorperiode vollständig in der belastbaren Historie liegt), `per_day`, `peak_slot`, `peak_weekday` — im Dashboard-Wizard wählbar, deklariert im Feld `kpis` der Statistik.
- **Dateien:** `App\Services\BookingIntakeMatrixService` (Aggregation, KPIs, `getWeekdayMatrix()` für den Export), Partial `resources/views/statistics/termine/booking-intake-matrix.blade.php`, JS `termine.booking-intake-matrix` in `public/js/statistics/termine.js`, Export-Quelle `booking-intake-matrix` in `ReportExportService` (Zeile je Wochentag×Block, exakt die UI-Zahlen). Tests: `tests/Feature/BookingIntakeMatrixTest.php`, `tests/Unit/BookingIntakeBlockTest.php`.
- **Gotchas:** viewKey (dataVersion **+ Timeline-Fenster**) steckt in allen `:key` der Heatmap-`x-for` (stale Item-Scopes); die Timeline nutzt die neue Theme-Klasse `.chart-canvas-glattt-xs` (160 px) — Höhen nie inline setzen.

### Fachliche Hinweise

- `getCurrentComparisonData()` liefert im Einzel-Standort-Modus jetzt die Zahlen aus `branch_stats` (vorher `null` → keine „aktuell"-Vergleiche im Branch-Modus).
- Buchungsstand-Zahlen sind **Bestandsgrößen** — in Tabellen-Gruppenzeilen niemals summieren (chart-table `agg: 'last'`).
- **Keine Doppelzählung des laufenden Tages (Fix 08/2026):** `ConsultationBookingOutlookService` und die Live-addierenden Timeline-Endpoints (`historicBookingTimeline`, `…TimelineExport`) zählen aus `stats_historic_appointments` nur noch Termine **vor heute** — seit dem 15-Minuten-Sync enthält die Tabelle auch den laufenden Tag, dessen Termine zusätzlich über die Live-Phorest-Abfrage kamen und dadurch doppelt zählten (alle 1/3/7/28-Tage-Werte des heutigen Stichtags waren um die heutige Terminzahl zu hoch). Ab heute sind die Live-Daten führend. Die Lazy-Varianten (`historicBookingTimelineFast/Weeks/Days`) addieren keine Live-Daten und bleiben unverändert.
