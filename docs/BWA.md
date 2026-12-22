# BWA — Auswertungen des Steuerbüros

Berichtsseite für die **Geschäftsführung**: Die DATEV-Auswertungen des Steuerbüros
(BWA, Betriebsabrechnungsbogen, Kostennachweis …) werden jede Nacht aus dem geteilten
Drive-Ordner gelesen, nach Inhalt erkannt und als Zahlen gespeichert. Die Seite zeigt das
Ergebnis der Firma und der Institute, Plan/Ist und die Kosten bis zur einzelnen Buchung —
statt eines Stapels PDFs (Entscheidungen Jan, 22.12.2026).

**URL:** `/hub/reports/bwa` · **Recht:** `view_bwa` (bei Einführung an die Rollen admin und
Super-Admin vergeben) · **App:** Berichte › BWA (nativ)

!!! nutzerhandbuch "Bedienung: Berichte 18 – BWA"
    Monat wählen, Was auffällt, Institute im Vergleich, Plan/Ist, Kosten aufschlüsseln und
    suchen: [hilfe.hub.glattt.com/berichte/18/](https://hilfe.hub.glattt.com/berichte/18/)

!!! warning "Vertraulich"
    Die BWA enthält Gehälter und Buchungstexte mit Namen. Echte Zahlen gehören in **keinen**
    Screenshot, keine Anleitung, keinen Test und nicht in die Wissensdatenbank von glatttBert.
    Anleitung und Snapshot-Tests arbeiten ausschließlich mit erfundenen Werten.

## Für Endanwender — was und warum

- **Monat:** Ohne Auswahl der neueste Monat, den das Steuerbüro geliefert hat (etwa zwei
  Wochen nach Monatsende). Alle Karten folgen dem gewählten Monat.
- **Kennzahlen:** Gesamtleistung, EBITDA, Betriebsergebnis, Marge, Personalquote der
  Institute — jeweils gegen denselben Monat im Vorjahr; dazu Jahr bisher und Hochrechnung.
- **Was auffällt:** größte Sprünge der Kostenquoten zum Vorjahr, Institute unter Plan,
  nachträgliche Korrekturen des Steuerbüros. Ein Klick führt in die Kosten dahinter.
- **Institute im Vergleich:** Ergebnis und Kostenquoten (Personal, Raum, Werbung, Laser) je
  Kostenstelle, **direkt** oder **nach Umlage** von Operations, Office und Geschäftsführung.
- **Ergebnis im Verlauf, Plan/Ist, Kosten aufschlüsseln, Kosten suchen, Stand und
  Korrekturen** mit den Original-PDFs.

## Für Entwickler

### Datenfluss

```
Drive-Ordner (geteilte Ablage „3. Office“)
  └─ BwaDriveSource (domainweite Delegation, nur drive.readonly)
       └─ BwaImporter ── pdftotext -layout ── BwaReportParser (Typ am Inhalt)
            ├─ bwa_documents   (eine Zeile je Datei, sha256, Fassung je Lieferung)
            ├─ bwa_values      (Werte je Familie × Kostenstelle × Monat × Position)
            ├─ bwa_bookings    (Einzelbuchungen aus dem Kostennachweis)
            └─ bwa_account_balances (Summen- und Saldenliste)
       └─ BwaCurrentResolver  (is_current / is_current_plan je Monat)
  └─ BwaStatisticsService (Cache-Gruppe `bwa`) ── BwaReportController ── Web + App
```

- **Nächtlich:** Cloud Scheduler → `POST /api/cron/sync-bwa` → `SyncBwaDocumentsJob` auf dem
  **Worker** (nur dort ist das Drive-Konto konfiguriert). Von Hand: `php artisan bwa:import`
  (Drive) oder `--path=<Ordner>` (lokale Kopie), `--force`, `--limit`, `--refresh-current`.
- **Drive-Zugriff:** Die geteilte Ablage lässt keine Konten außerhalb der Domain zu, ein
  Dienstkonto gilt immer als extern. Deshalb liest das eigene Dienstkonto `bwa-drive-reader`
  per **domainweiter Delegation** (nur `drive.readonly`) im Namen eines Domain-Kontos
  (`bwa.drive_subject`, Rückfall `WISSEN_DRIVE_USER`). Das Token entsteht über IAM `signJwt`
  des Laufzeit-Kontos — kein Schlüssel. Konfiguration: `config/bwa.php`, `.env.example`.

### Erkennen und Fassungen

- **Typ am Inhalt, nie am Dateinamen** — die Ablage kennt rund 200 Schreibweisen, Tippfehler
  und doppelte Endungen. Erkannt werden Betriebsabrechnungsbogen (BAB), Chefübersicht,
  Zeitreihe, Kostennachweis, Glattt-BWA (Form 4), Glattt-BWA EBITDA (Form 3), DATEV-BWA
  (Form 1) und die Summen- und Saldenliste.
- **Spalten** über die rechte Kante der Kopf-Beschriftung in Zeichen (BAB ±4 Zeichen,
  Chefübersicht/Zeitreihe bis 10 nach rechts) — Zahlen stehen nicht bündig unter dem Kopf.
- **Positionen über die Bezeichnung, nie über die Zeilennummer** (`BwaPositionCatalog`): 17
  DATEV-Zeilennummern wechseln die Bedeutung (1300 = EBITDA bis 08/2024, danach
  Betriebsergebnis). Zwei Epochen: bis 08/2024 grob (~20–26 Zeilen), ab 09/2024 fein (~65–71).
- **Kostenstellen über die Nummer**, nie über den Namen (die Chefübersicht kürzt). Vor 09/2024
  hießen 6/7/8 anders: 6→20 Operations, 7→21 Office, 8→23 Geschäftsführer.
- **Fassungen:** Das Steuerbüro liefert einen Monat oft mehrfach mit anderen Zahlen. Jede
  Lieferung ist eine Fassung; `is_current` wählt je Familie, Kostenstelle und Monat nach
  Lieferdatum, Quelle (BAB vor Chefübersicht vor Zeitreihe), BAB-Version. Planwerte gibt es nur
  im BAB → eigenes Kennzeichen `is_current_plan`.
- **Firmenwerte:** Glattt-BWA ab 09/2024, davor DATEV-BWA; EBITDA aus Form 3 ab 12/2024, davor
  gerechnet (Betriebsergebnis + Abschreibungen) und als geschätzt gekennzeichnet.
- **Kostenrechnung ≠ Finanzbuchhaltung:** Σ der Kostenstellen weicht seit 2025 um einen kleinen
  festen Betrag von der Glattt-BWA ab (Kosten ohne Kostenstelle). Die Seite zeigt ihn als „nicht
  verteilt“ — nur aus **derselben Lieferung** gerechnet, sonst mischen sich Stände.

### Datenmodell

| Tabelle | Inhalt |
|---|---|
| `bwa_cost_centers` | Nummer, Name, Art (`institute`/`overhead`/`separate`), Rolle in der Umlage (`source`/`target`/`none`), `branch_id` |
| `bwa_documents` | Datei (Drive-ID, sha256, Speicherort), erkannter Typ, Monat, Lieferdatum, BAB-Version, Status |
| `bwa_values` | Familie, Kostenstelle, Monat (Text `Y-m-d`, **ohne** Date-Cast), Position, Ist/Plan/kumuliert in Cent, `is_current`, `is_current_plan` |
| `bwa_bookings` | Konto, Gegenkonto, Beleg, Datum, Text, Betrag in Cent, Anteil bei verteilten Rechnungen |
| `bwa_account_balances` | Salden der Summen- und Saldenliste |
| `bwa_plans` | eigene Planwerte je Kostenstelle × Position × Monat (Tabelle steht, Oberfläche folgt) |

### Seite, Statistiken, Export

- **Sieben Registry-Statistiken** `bwa.{highlights,matrix,timeline,plan,costs,bookings,corrections}`
  (Kategorie `bwa`, Recht `view_bwa`) — auf der Seite und im Eigenen Dashboard. Monat als
  `extra_filters: ['month']`; im Dashboard gilt der neueste Monat. „Was auffällt“ springt per
  Fenster-Ereignis `bwa:drill` in „Kosten aufschlüsseln“.
- **Kennzahlen:** `KpiRegistry`-Quelle `bwa` (Vergleich = Vorjahresmonat über
  `previousYearFilters`), Endpunkt `hub.reports.bwa.kpis`.
- **Endpunkte** (`BwaReportController`, Gruppe `can:view_bwa`): `uebersicht`, `verlauf`,
  `institute` (`allocation=direct|allocated`, `scope=month|ytd`), `plan`, `kosten`
  (`cost_center`, `group`, `position`), `buchungen` (`q`, `kind=costs|revenue|all`, `limit`
  25 ohne / 200 mit Suchbegriff), `korrekturen`, `dokumente`, `dokumente/{id}` (Original-PDF).
- **Umlage:** Pool aus 20/21/23, verteilt nach Anteil an der Gesamtleistung auf Institute mit
  Umsatz; 22 und 24 bleiben getrennt.
- **CSV-Export:** Quellen `bwa-timeline`, `bwa-cost-centers`, `bwa-plan-actual` (Seite `bwa`).
- **Berichtsmail:** im Katalog, aber für externe Empfänger gesperrt (`external_blocked`).
- **Cache:** `StatisticsCache`, Gruppe `bwa`; der Import ruft `flushCache()` (touch).
  Gemessen ungecacht: 3–240 ms, 2–15 Abfragen je Endpunkt.

### App

Nativ im allgemeinen Berichts-Rahmen (`ReportPageView`), Karten in
`ios/glatttHub/Reports/BwaReportCards.swift`. Der Monat kommt als Rahmenfeld `page_filters`
von `/api/app/reports/page` (allgemein, bisher nur BWA) — Details im Wiki
[iOS-App](IOS-APP.md#native-bwa-berichtsseite-seit-22122026).

### Fallstricke

- Ordnername in Drive endet mit einem **Leerzeichen**.
- `pdftotext` trennt in der Kostenrechnung „W ährung“, „W erbekosten“ — beim Parsen normalisiert.
- Kostennachweis: nur `RW PRO`-Zeilen zählen; „Zeile NNNN gesamt“ und `ZRECH` sind Summen.
- Die Kostensuche trennt Kosten und Erlöse (`kind`) — der Kostennachweis enthält auch die
  Lastschrift-Erlöse, gemischt ergibt die Summe keinen Sinn.
- Der Sidebar-Standortfilter wirkt auf die BWA noch nicht (Kostenstellen ↔ `branch_id` offen).

### Tests

`BwaReportParserTest` (Unit), `BwaImportTest`, `BwaDriveSourceTest`, `BwaReportEndpointsTest`
(Feature, synthetische PDFs aus `tests/Support/BwaFixtures.php`); App: `BwaReportSnapshotTests`.

### Changelog

- **22.12.2026** — Datenteil (Import, Fassungen, Endpunkte, Export, Cron), Web-Seite (Konzept B
  mit Kostensuche, altes und neues Design), native Seite, Klickanleitung Berichte 18.
