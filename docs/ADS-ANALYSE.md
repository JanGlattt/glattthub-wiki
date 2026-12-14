# Ads-Analyse

Analyse der Werbekampagnen-Performance: Google Ads & Meta Ads — Buchungen, Conversions, Kosten und
Vergleich mit organischen Kunden. Diese Seite beschreibt **Fachregeln, Kennzahl-Definitionen,
Architektur, Endpunkte, die Anbindung beider Werbeplattformen und den Betrieb**; die Bedienung
Schritt für Schritt steht im Nutzerhandbuch.

**Zugang:** Hub → Berichte → Ads-Analyse ·
**URL:** `/hub/reports/ads-analysis` ·
**Berechtigung:** `view_report_ads_analysis`

!!! nutzerhandbuch "Bedienung: Berichte 14 – Ads-Analyse"
    [hilfe.hub.glattt.com/berichte/14/](https://hilfe.hub.glattt.com/berichte/14/) — Bericht öffnen,
    Kosten und Klicks, Buchungen und Verträge, Grenzen der Zuordnung.

    Rahmen aller Berichtsseiten (Zeitraum und Standort, Kennzahlen-Zeile, Diagramm oder Tabelle,
    Export): [Berichte 0 – So funktionieren die Berichte](https://hilfe.hub.glattt.com/berichte/0/).
    Angrenzend: [Berichte 15 – Besucher & Buchungs-Funnel](https://hilfe.hub.glattt.com/berichte/15/),
    [Berichte 11 – Office-Teammeeting](https://hilfe.hub.glattt.com/berichte/11/),
    [Berichte 1 – Verkaufsstatistik](https://hilfe.hub.glattt.com/berichte/1/).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Fachregeln: Ads-Erkennung und Termin-Status](#fachregeln-ads-erkennung-und-termin-status)
    - [Kennzahlen der KPI-Zeile](#kennzahlen-der-kpi-zeile)
    - [Die Analyse-Karten im Einzelnen](#die-analyse-karten-im-einzelnen)
    - [Plattform-Leads & modellierte Kennzahlen](#plattform-leads-modellierte-kennzahlen-kampagnen-ubersicht)
    - [Zuordnungslücke Plattform ↔ Tracking](#zuordnungslucke-plattform-tracking-karte-082026)
    - [Meta-Conversion-Zählung (Deduplizierung)](#meta-conversion-zahlung-deduplizierung)
    - [Google Ads Kampagnen-Matching](#google-ads-kampagnen-matching)
    - [Architektur](#architektur)
    - [Relevante Dateien](#relevante-dateien)
    - [Routes](#routes)
    - [Datengrundlage](#datengrundlage)
    - [Datenbank-Schema: `ad_campaign_notes`](#datenbank-schema-ad_campaign_notes)
    - [Caching](#caching)
    - [Permission](#permission)
- [Anbindung der Werbeplattformen](#anbindung-der-werbeplattformen)
- [Betrieb & Deployment](#betrieb-deployment)
- [Chronik der Änderungen](#chronik-der-anderungen-neueste-zuerst)

---

## Für Anwender — Überblick

**Was der Bericht beantwortet.** Die Ads-Analyse wertet aus, welche Werbekampagnen (Google Ads,
Meta/Facebook Ads) tatsächlich zu Buchungen und Vertragsabschlüssen führen: Wie viele Buchungen
kommen über Werbeanzeigen, welche Kampagnen bringen die meisten Verträge, sind Ads-Kundinnen genauso
wertvoll wie organische (KPZ, Vertragswert), über welche Quellen kommen die Buchungen herein, wie
entwickeln sich Buchungen und Werbekosten monatlich, und was kostet eine Buchung bzw. ein Abschluss
durch Werbung.

**Was „über Ads gekommen" heißt.** Eine Buchung zählt als Ads-Buchung, wenn sie eine Klick-Kennung
der Plattform trägt (`gclid` → Google, `fbclid` → Meta) oder ein bezahltes `utm_medium`
(`cpc`, `paid`, `ppc`); alles andere gilt als organisch. Die Verbindung zum Vertrag läuft über die
Kunden-ID. Das ist eine **beweisbare Untergrenze**: Wer über eine Anzeige kam, aber später direkt,
auf einem anderen Gerät oder ohne Cookies gebucht hat, fehlt darin.

**Die zwei Zahlenwelten.** Meta und Google melden systematisch **mehr** Leads, als der Hub Buchungen
nachweisen kann — wegen View-Through-Attribution, geräteübergreifendem Matching, modellierten
Conversions und weil beide Plattformen dieselbe Buchung für sich beanspruchen können. Der Bericht
stellt beide Welten bewusst nebeneinander (Karte „Zuordnungslücke") und schlägt die Differenz
**nicht** der jeweils anderen Plattform zu. Die Rechenregeln stehen unter
[Zuordnungslücke](#zuordnungslucke-plattform-tracking-karte-082026) und
[Plattform-Leads](#plattform-leads-modellierte-kennzahlen-kampagnen-ubersicht).

**Ein Vorbehalt gilt überall:** Die Werbekosten liegen nur kontoweit vor und werden nicht je Standort
aufgeteilt. Bei gesetztem Standortfilter stehen gefilterte Buchungen ungefilterten Gesamtkosten
gegenüber — CPL, CPB und CPV je Standort sind dadurch systematisch überhöht, und die Zuordnungslücke
wirkt größer als sie ist. Für Kostenvergleiche „Alle Standorte" wählen; die Info-Panels der
Kosten-Karten weisen darauf hin.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Bericht öffnen, Kosten und Klicks, Buchungen und Verträge, Buchungsergebnis nach Herkunft, Grenzen der Zuordnung | Berichte 14 |
| Zeitraum und Standort, Kennzahlen-Zeile, Diagramm/Tabelle, Export | Berichte 0 |
| Besucherströme und Buchungs-Trichter vor der Buchung | Berichte 15 |
| Ads-Zahlen im wöchentlichen Office-Meeting (CPL, ROAS) | Berichte 11 |

---

## Für Entwickler

### Fachregeln: Ads-Erkennung und Termin-Status

Eine Buchung gilt als **Ads-Buchung**, wenn mindestens eines zutrifft: `gclid` vorhanden
(→ Google Ads), `fbclid` vorhanden (→ Meta Ads) oder `utm_medium` in `cpc`, `paid`, `ppc`. Alles
andere ist **organisch**. Die Verknüpfung zu Verträgen erfolgt über die **Client-ID**: Schließt eine
Kundin, die über eine Anzeige gebucht hat, später einen Vertrag ab, wird dieser der Kampagne
zugeordnet. Gekapselt im Model `BookingTracking`:

```php
scopeWithGoogleAds($q) → whereNotNull('gclid')
scopeWithMeta($q)      → whereNotNull('fbclid')
scopeWithAds($q)       → gclid OR fbclid OR utm_medium IN ('cpc','paid','ppc')
scopeOrganic($q)       → NOT (gclid OR fbclid OR utm_medium IN ('cpc','paid','ppc'))
```

Zusätzlich `isAd()` / `isOrganic()` je Datensatz — dieselbe Klassifikation nutzen Herkunfts-Analyse,
Quellen-Karten und die Tages-Auswertung.

**Termin-Status — eine Stelle für die ganze Seite (seit 11.11.2026).** Jede Online-Buchung bekommt
über `AdsAnalysisService::resolveBookingOutcomes()` genau ein Ergebnis. KPI-Kacheln, Kampagnen,
Coupon-Codes, Monatsentwicklung, Ads vs. Organisch und die Karte „Buchungsergebnis nach Herkunft"
rufen alle diese Methode — es gibt keine zweite Einordnung mehr. Die Prüfung läuft in dieser
Reihenfolge (`classifyAppointment()`):

| Ergebnis | Bedingung | Beschreibung |
|--------|-----------|-------------|
| **Gelöscht** (`deleted`) | `deleted = 1` und kein Nachfolgetermin | In Phorest gelöscht |
| **Storniert** (`cancelled`) | `activation_state = 'CANCELED'` (oder `state = 'CANCELLED'`) und kein Nachfolgetermin | In Phorest abgesagt und nicht wiedergekommen |
| **Wahrgenommen** (`completed`) | `state IN ('COMPLETED', 'PAID')` | Termin wurde durchgeführt |
| **Noch offen** (`upcoming`) | `appointment_date >= heute` | Noch nicht auswertbar |
| **No-Show** (`no_show`) | `state IN ('BOOKED','CONFIRMED','CHECKED_IN','NO_SHOW')` und Termin vorbei | Nie beendet — enthält die Phorest-Spalte „Absage weniger als 24 st / Nicht gekommen" |
| **Ohne Status** (`unknown`) | nichts davon, oder kein Termin auffindbar | erscheint nur, wenn > 0 |

!!! warning "Fallstrick: Phorest storniert nicht über `state`"
    Ein abgesagter Termin behält `state = 'BOOKED'`; die Absage steht in
    `activation_state = 'CANCELED'`. Bis 11.11.2026 prüfte die Seite nur `state = 'CANCELLED'` (kommt
    in den Daten nicht vor) und wertete `deleted` gar nicht aus — stornierte und gelöschte Termine
    zählten deshalb als **No-Show**. Prod-Zählung für Buchungen ab 01.06.2026: von 918 vermeintlichen
    No-Shows waren 350 Stornos und 38 Löschungen, echte No-Shows 532.

**Datenquellen der Einordnung**, in dieser Reihenfolge:

1. `stats_historic_appointments` über `appointment_id` (roh per `DB::table`, weil der `date`-Cast des
   Models Stringvergleiche bricht).
2. **Gelöscht oder storniert + Nachfolger = verlegt** (`successorOutcomes()`): Wird eine Beratung in
   Phorest verlegt, entsteht oft ein neuer Termin mit neuer ID und der alte wird gelöscht; oder die
   Kundin sagt ab und kommt an einem neuen Termin doch. Die Buchung bekommt dann das Ergebnis des
   Nachfolgers — frühester nicht gelöschter, nicht stornierter Beratungstermin derselben Kundin im
   selben Institut ab dem Buchungstag, der nicht selbst eine Online-Buchung ist (die zählt in ihrer
   eigenen Zeile). Auf Prod traf das 9 von 38 gelöschten und 99 von 350 stornierten Terminen.
3. `upcoming_consultations` für Termine, die der Spiegel noch nicht kennt (fast immer zukünftige).
4. Erst danach die Phorest-API (höchstens 50 Termine je Aufruf, gecacht).

**Formeln — alle Quoten rechnen auf fällige Termine:**

```
fällig (due)     = wahrgenommen + No-Show + storniert + gelöscht      (ohne „noch offen")
Conversion Rate  = Verträge ÷ wahrgenommene Termine × 100
No-Show-Rate     = No-Shows ÷ fällige Termine × 100
Wahrnehmungsquote = wahrgenommen ÷ fällige Termine × 100
```

Zukünftige Termine stehen nie im Nenner — sonst sähe ein laufender Monat besser aus, als er ist. Bis
11.11.2026 rechnete die No-Show-Rate auf „wahrgenommen + No-Show"; mit Storno und Löschung im Nenner
ergeben wahrgenommen, No-Show, storniert und gelöscht zusammen 100 %. Die Kachel „No-Show-Rate (Ads)"
nennt im Untertitel „X von Y fälligen Terminen".

### Kennzahlen der KPI-Zeile

Oben auf der Seite stehen die Kennzahlen in zwei bzw. drei Gruppen; jede Kennzahl zeigt
Vergleichswerte zur Vorperiode (gleich langer Zeitraum davor).

**Buchungs- & Vertrags-KPIs:**

| KPI | Beschreibung |
|-----|-------------|
| **Ads-Buchungen** | Gesamtanzahl der Buchungen über Werbeanzeigen |
| **Stattgefunden** | Ads-Termine, die tatsächlich stattgefunden haben (COMPLETED/PAID) |
| **No-Show-Rate (Ads)** | Anteil der nicht wahrgenommenen Ads-Termine (invertiert: niedrig = gut) |
| **Conversion Rate** | Verträge ÷ stattgefundene Termine (nur abgeschlossene Termine als Basis!) |
| **Ads-Verträge** | Vertragsabschlüsse von Ads-Kunden |
| **Ø KPZ pro Vertrag** | Durchschnittliche Körperzonenzahl pro Ads-Vertrag |
| **Ø Vertragswert** | Durchschnittlicher monatlicher Vertragswert bei Ads-Kunden |
| **Ads-Anteil** | Anteil der Ads-Buchungen an allen Buchungen |
| **Zukünftige Termine** | Ads-Termine in der Zukunft — noch nicht auswertbar |

**Meta Ads Kosten-KPIs** (nur wenn Meta-Daten vorhanden):

| KPI | Beschreibung |
|-----|-------------|
| **Meta Gesamtausgaben** | Gesamte Werbeausgaben über Meta Ads API (€) |
| **Kosten / Buchung (Meta)** | Meta-Ausgaben ÷ Meta-Buchungen |
| **Kosten / Vertrag (Meta)** | Meta-Ausgaben ÷ Verträge von Meta-Kunden |
| **ROAS (Meta)** | Return on Ad Spend: Vertragswert ÷ Meta-Ausgaben |

**Google Ads Kosten-KPIs** (nur wenn Google-Daten vorhanden):

| KPI | Beschreibung |
|-----|-------------|
| **Google Gesamtausgaben** | Gesamte Werbeausgaben über Google Ads API (€) |
| **Kosten / Buchung (Google)** | Google-Ausgaben ÷ Google-Buchungen (gclid-Buchungen) |
| **Kosten / Vertrag (Google)** | Google-Ausgaben ÷ Verträge von Google-Kunden |
| **ROAS (Google)** | Vertragswert ÷ Google-Ausgaben |


### Die Analyse-Karten im Einzelnen

**Hinweis in den Info-Panels (seit 11.11.2026):** Alle Karten mit Plattform- oder Herkunftszahlen
(Kampagnen, Quellen je Monat, Buchungsergebnis, Buchungen pro Tag, Kosten pro Lead, Herkunfts-Analyse,
Zuordnungslücke) tragen denselben Absatz „Meta-Anstoß landet oft bei Google": Viele Kundinnen sehen
zuerst eine Meta-Anzeige, googeln danach nach glattt und klicken die Google-Anzeige — gezählt wird der
letzte Klick. Der Wortlaut steht einmal in `resources/views/components/ads-cross-platform-note.blade.php`
(`<x-ads-cross-platform-note />`), nie je Karte kopieren.

Seit 07/2026 folgt die Seite dem verbindlichen **Statistik-Bauplan**: Acht der zehn Analyse-Karten
sind zweiseitig — das **Diagramm ist die Standard-Ansicht**, die vollständige Tabelle liegt als
Lasche hinter dem Karten-Register am rechten Kartenrand (bei den Suchbegriffen ist die Wortwolke die
Diagramm-Seite). Geladen wird mit Skeleton-Platzhaltern in Endhöhe; Fehler erscheinen je Karte mit
„Erneut laden". „Ads vs. Organisch" bleibt bewusst eine Kachel-Gegenüberstellung ohne Register.

**CSV-Export** über den Export-Knopf im Seitenkopf — Quellen: Monats-Trend, Kampagnen-Übersicht,
Buchungsquellen pro Monat, Buchungen pro Tag, Zuordnungslücke, Herkunfts-Analyse, Suchbegriffe,
Coupon-Codes und Ads vs. Organisch (Filter: Zeitraum + Institut).

**Reihenfolge auf der Seite:** Kennzahlen-Zeile → Kampagnen-Übersicht → Monatliche Entwicklung →
Buchungen pro Quelle & Monat → [Zuordnungslücke Plattform ↔ Tracking](#zuordnungslucke-plattform-tracking-karte-082026)
→ Buchungen pro Tag → Kostenverlauf & Kosten pro Lead → Herkunfts-Analyse → Suchbegriffe →
Coupon-Codes → Ads vs. Organisch.

#### Filter der Seite

| Filter | Beschreibung |
|--------|-------------|
| **Plattform** | Alle / Google Ads / Meta Ads (seitenspezifisch, wirkt auf alle Sektionen) |
| **Zeitraum** | Frei wählbar als Datumsbereich (Von–Bis in einem Feld) |
| **Schnellfilter** | Dieser Monat, Letzte 3 Monate, Dieses Jahr |
| **Standort** | über den globalen Standort-Filter der Seitenleiste |

Der Filter-Bereich ist über den Filter-Knopf im Seitenkopf ein- und ausklappbar, aktive Filter
erscheinen als Badge daneben. Alle Filter wirken gleichzeitig auf alle Sektionen — **außer** auf die
kontoweiten Plattform-Zahlen (Kosten, gemeldete Leads), die keine Institute kennen.

#### Kampagnen-Übersicht

Sortierbare Tabelle aller erkannten Werbekampagnen:

| Spalte | Beschreibung |
|--------|-------------|
| **Kampagne** | UTM-Campaign-Name (oder gclid/fbclid-Zuordnung) |
| **Plattform** | Google Ads, Meta Ads oder Sonstige |
| **Buchungen** | Anzahl Buchungen über diese Kampagne |
| **Stattgef.** | Termine, die tatsächlich stattgefunden haben |
| **No-Show** | Vergangene Termine ohne Erscheinen (nur wenn > 0) |
| **Zukünftig** | Termine in der Zukunft, noch nicht bewertbar (nur wenn > 0) |
| **Verträge** | Abgeschlossene Verträge von Kunden dieser Kampagne |
| **KPZ** | Gesamte Körperzonen aus den Verträgen |
| **Conversion** | Verträge ÷ stattgefundene Termine |
| **Impressions** | Anzeigen-Einblendungen (Meta/Google Ads API) |
| **Clicks** | Klicks auf die Anzeige (Meta/Google Ads API) |
| **Kosten** | Gesamte Werbeausgaben für diese Kampagne (€) |
| **CPC** | Cost per Click — Ø Kosten pro Klick |
| **CTR** | Click-Through-Rate — Clicks ÷ Impressions × 100 |
| **CPB** | Cost per Booking — Werbekosten ÷ Buchungen |
| **CPV** | Cost per Vertrag — Werbekosten ÷ abgeschlossene Verträge |
| **Aktionen** | Notiz bearbeiten, Detail-Ansicht |

Klick auf eine Kampagne öffnet die Detail-Ansicht mit Anzeigengruppen und Suchbegriffen.

#### Monatliche Entwicklung

Zeigt die Ads-Performance über die Zeit als Tabelle oder Balken-/Liniendiagramm (umschaltbar):

- **Ads-Buchungen** und **Verträge (Ads)** als Balken (linke Y-Achse)
- **Meta-Ausgaben (€)** als goldene Linie (rechte Y-Achse, nur wenn Daten vorhanden)
- **Google-Ausgaben (€)** als blaue Linie (rechte Y-Achse, nur wenn Daten vorhanden)

Tabellenspalten: Monat, Buchungen, Stattgefunden, No-Show, Zukünftig, Gesamt-Buchungen, Ads-Anteil, Verträge, KPZ, Meta-Kosten, Meta-Impressions, Meta-Clicks, Google-Kosten, Google-Impressions, Google-Clicks.

#### Buchungen pro Quelle & Monat (seit 07/2026)

Gestapeltes Balkendiagramm (ECharts): pro Monat die Anzahl Buchungen je Herkunftsquelle
(Meta, Google, Instagram, organische Suche, eigene Website, …). Jede Quelle ist in
**Anzeige** (bezahlt) und **organisch** getrennt — dieselbe Klassifikation wie die
Herkunfts-Analyse (Einstieg/entry_referrer).

- **Umschalter** oben rechts: *Alle / Nur Anzeigen / Nur Organisch* (wirkt sofort, ohne Neuladen)
- **Legende** klickbar: einzelne Quellen ein-/ausblenden (Auswahl bleibt beim Filterwechsel erhalten)
- Organische Buchungen ohne erfassten Einstieg (vor Einführung des Trackings) werden ausgeblendet

#### Buchungstrichter der Website (seit 14.12.2026)

Statistik `ads.booking-funnel`: Wie weit die Buchungsversuche auf glattt.com kommen und an welcher Frage
oder Stelle sie abbrechen. Bis dahin sah der Hub nur fertige Buchungen; Abbrüche standen nur in Matomo
und nur mit Cookie-Zustimmung (Bericht „Besucher & Buchungs-Funnel"). Anlass: Kurz-Check vor dem
Kalender seit WPglatttBooking 0.40.0 — die Karte zeigt, was die vier Fragen kosten.

- **Datenquelle:** `booking_funnel_sessions` (Model `BookingFunnelSession`), je Buchungsversuch eine
  Zeile, geschrieben über `POST /api/v1/booking-funnel` (Plugin ab 0.43.0, siehe `BOOKING-TRACKING.md`).
  Anonym: zufällige Kennung je Seitenaufruf, kein Cookie, keine IP. Ein Versuch ist ein Seitenaufruf,
  keine Person — „Gebucht" kann deshalb leicht von den Online-Buchungen aus `booking_trackings` abweichen.
- **Rechnung:** Je Stufe aus `BookingFunnelSession::STEPS` (Start, Frage 1–4, Kalender, Uhrzeit, Formular,
  Abschicken, Gebucht) zählen die Versuche mit `furthest_rank >= Rang` — eine Abfrage gruppiert nach
  `furthest_rank`, kumuliert wird in PHP. Dazu Anteil vom Start, Anteil und Verlust zur Vorstufe und
  die Stufe mit dem größten Verlust. Wer eine Stufe überspringt (Begleitlink direkt ins Formular),
  zählt in den übersprungenen Stufen mit; der Trichter fällt dadurch nie unter eine spätere Stufe.
- **Fallstrick `exit_step`/`exit_how`:** Die Ausstiegs-Meldung beim Verlassen der Seite kommt nicht
  verlässlich an. Abbrüche deshalb **immer** über die weiteste Stufe auswerten (Zeile ohne
  `completed_at`), nie über die `exit_*`-Spalten — die Karte liest sie nicht.
- **Filter:** Zeitraum des Rahmens über `started_at` (`>= von`, `< bis + 1 Tag`), Standort über
  `BranchVisibility` (Versuche ohne `branch_id` zählen nur bei „Alle Standorte"). Schalter der Karte:
  Herkunft (Alle | Meta | Google | Sonstige; „Sonstige" = alles außer Meta und Google, auch ohne
  Herkunft) und Gerät (Alle Geräte | Handy | Rechner) als Karten-Parameter `source`/`device`.
  **Plattform und Kampagne der Seite wirken nicht** — der Trichter kennt keine Kampagnen, die Karte
  deklariert deshalb keine `extra_filters`.
- **Darstellung:** waagerechte Balken je Stufe — kräftig die erreichten Versuche, hell der Verlust zur
  Vorstufe, rechts Wert und Anteil vom Start; Kennzahlen-Zeile mit Buchungsversuchen, Gebucht,
  Abgebrochen und größtem Verlust. Tabelle: Stufe, Buchungsversuche, Anteil vom Start, Verlust zur
  Vorstufe (Zahl und Prozent). Ohne Daten: „Noch keine Buchungsversuche im Zeitraum".
- **Cache:** `StatisticsCache` (Gruppe `ads`) über `AdsAnalysisService::remember()`; der Schlüssel
  enthält nur Standort, Zeitraum, Herkunft und Gerät. Neue Versuche leeren den Cache nicht (zu viele
  Meldungen) — die Karte folgt dem normalen Nachrechnen der Gruppe.

Endpunkt `GET /hub/reports/ads-analysis/booking-funnel` → `getBookingFunnel()` liefert `steps[]`
(`key`, `label`, `count`, `share_of_start`, `share_of_previous`, `lost`, `lost_rate`), `totals`
(`attempts`, `booked`, `aborted`, `completion_rate`, `biggest_drop`) sowie die wirksamen `source`/`device`.
Partial `resources/views/statistics/ads/booking-funnel.blade.php`, JS-Komponente `ads.booking-funnel` in
`public/js/statistics/ads.js`, CSV-Quelle `ads-booking-funnel` (Langformat Herkunft × Gerät × Stufe),
Test `tests/Feature/AdsBookingFunnelTest.php`. In der App: `AdsBookingFunnelCard`
(`MarketingOfficeReportCards.swift`, Baustein F) — Balken je Stufe mit Wert und Anteil vom Start,
dieselben Schalter, Verluste in der Tabelle; Snapshot `testRenderAdsBookingFunnel`.

#### Buchungsergebnis nach Herkunft (seit 11.11.2026)

Statistik `ads.booking-outcomes`: Was aus den Online-Buchungen geworden ist, je Klickherkunft
(Herkunft = Einstieg, dieselbe Klassifikation wie „Buchungen pro Quelle & Monat"). Anders als dort
bleibt **„Unbekannt" sichtbar**, damit die Zeilensumme alle Buchungen ergibt.

- **Ergebnis** (Standard): gestapelte waagerechte Balken je Herkunft — wahrgenommen, No-Show,
  storniert, gelöscht, noch offen. Schalter **Anzahl | Anteil**; „Anteil" legt alle Herkünfte auf
  100 %. Das Diagramm zeigt die zehn stärksten Herkünfte, die Tabelle alle.
- **Verlauf**: No-Show-Quote je Herkunft und Buchungsmonat als Linien. Monate mit weniger als
  `AdsAnalysisService::OUTCOME_TREND_MIN_DUE` (30) fälligen Terminen einer Herkunft fehlen im
  Diagramm; die Tabelle zeigt sie mit der Zahl der fälligen Termine in Klammern.
- Kennzahlen-Zeile über dem Diagramm: Buchungen, Wahrgenommen, No-Show, Storniert, Gelöscht.
- Tabellenspalten: Herkunft, Buchungen, Wahrgenommen, No-Show, Storniert, Gelöscht, Noch offen,
  Wahrnehmungsquote, No-Show-Quote (beide auf fällige Termine).

Kein Service-Filter: Online buchbar sind nur „Nur gratis Beratungsgespräch" (98,6 % der Buchungen)
und „Beratung & Behandlung" — beide enthalten ein Beratungsgespräch.

Endpunkt `GET /hub/reports/ads-analysis/booking-outcomes` → `getBookingOutcomesBySource()` liefert
`sources[]` (je Herkunft die Zählung, `due`, `show_rate`, `no_show_rate` und `monthly[Monat]`),
`totals`, `months` und `min_due`. Partial `resources/views/statistics/ads/booking-outcomes.blade.php`,
JS-Komponente `ads.booking-outcomes` in `public/js/statistics/ads.js`, CSV-Quellen
`ads-booking-outcomes` und `ads-booking-outcomes-monthly`, Test
`tests/Feature/AdsBookingOutcomesTest.php`. In der App: `AdsBookingOutcomesCard`
(`MarketingOfficeReportCards.swift`) mit Anzahl | Anteil | Verlauf.

**Abgesagt und doch gekommen:** Eine stornierte Buchung, nach der die Kundin an einem neuen Termin doch
zur Beratung kam, zählt wie ein verlegter Termin mit dem Ergebnis des späteren Termins (Entscheidung
Jan, 11.11.2026; Prod: 99 von 350 Stornos hatten einen späteren Beratungstermin, 80 davon
wahrgenommen). „Storniert" heißt hier also: abgesagt und nicht wiedergekommen.

#### Buchungen pro Tag (seit 07/2026, Quellen-Ansicht seit 08/2026)

Balken-/Liniendiagramm (ECharts) auf Tagesebene mit **zwei Ansichten**
(Umschalter im Kartenkopf):

**Gesamt** (Standard):

- **Balken:** Anzahl Online-Buchungen pro Tag (Tage ohne Buchung = 0, lückenlose Reihe)
- **Goldene Linie:** gleitender 7-Tage-Durchschnitt — Mittelwert aus dem Tag und den sechs Vortagen. Glättet Wochentags-Schwankungen (z. B. schwache Sonntage) und macht den Trend sichtbar
- Die Linie startet erst am **siebten Tag** der Reihe (vorher gibt es kein volles Fenster)

**Nach Quelle** („Anzahl Leads pro Tag mit Herkunftsquelle"):

- **Gestapelte Balken:** dieselben Tages-Buchungen je Herkunftsquelle (Meta,
  Google, organische Suche, eigene Website …) — Klassifikation identisch zur
  Karte „Buchungen pro Quelle & Monat" (bezahlt über `utm_source`/Klick-ID,
  organisch über den Einstiegs-Referrer; organisch ohne erfassten Einstieg
  fehlt in den Balken, zählt aber in der Gesamt-Ansicht)
- Zweiter Umschalter **Alle / Nur Anzeigen / Nur Organisch** (clientseitig,
  wirkt auf Chart und Tabelle)
- **Gestrichelte Linien:** von den Plattformen selbst gemeldete Leads je Tag —
  **Meta gemeldet (Klick)** (Klick-Leads; View-Through bleibt außen vor, weil
  ohne Klick-ID nie zuordenbar) und **Google gemeldet** (Conversions). Liegen
  die Linien über den Balken, konnte das Tracking einen Teil der gemeldeten
  Leads keiner Buchung zuordnen — Tagesvariante der „Zuordnungslücke".
  **Achtung:** kontoweit, Standort-/Kampagnen-Filter wirken auf die Linien nicht;
  der Plattform-Filter blendet die jeweils andere Linie aus

Gemeinsam: **Zoom-Regler** unter dem Diagramm, klickbare Legende, Tabelle
(Jahr → Quartal → Monat → Tag) mit Quellen- und Plattform-Spalten; Buchungen
reagieren auf alle Filter (Standort, Zeitraum, Plattform, Kampagne).

#### Kostenverlauf & Kosten pro Lead (seit 07/2026)

Kombichart (ECharts) mit zwei Y-Achsen:

- **Balken (linke Achse):** Werbekosten pro Monat, gestapelt nach Plattform (Meta blau, Google grün)
- **Linie (rechte Achse, gold):** Kosten pro Lead = Gesamtkosten ÷ Ads-Buchungen des Monats
- **Gestrichelte Linien (rechte Achse):** Kosten pro Lead je Plattform — Meta (blau, Ausgaben ÷ fbclid-Buchungen) und Google (grün, Ausgaben ÷ gclid/gbraid-Buchungen)
- **ROAS (dritte Achse, seit 10.09.2026):** Gesamtvertragswert **aller** im Monat abgeschlossenen Verträge ÷ Gesamtkosten des Monats (bewusst nicht nur die Verträge der Ads-Leads — Entscheidung Jan); auch als Tabellen-Spalten „Verträge (alle)"/„Vertragswert (alle)", im CSV-Export und als KPI „ROAS (alle Verträge)" (kombiniert Meta + Google). Die plattformbezogenen KPIs „ROAS"/„Google ROAS" rechnen weiterhin mit den Verträgen der Ads-Kunden

So sieht man die Abhängigkeit zwischen Budget und Lead-Preis. In Monaten ohne
Ads-Buchungen wird keine Linie gezeichnet. Achtung: Die Kosten kommen aus den
Meta-/Google-APIs und sind **nicht nach Standort filterbar** — bei aktivem
Standort-Filter beziehen sich die Kosten weiterhin auf alle Standorte.

#### Herkunfts-Analyse (Vergleich in einer Karte)

Seit 07/2026 in **einer** Karte „Herkunfts-Analyse": ein **gruppiertes horizontales Balkendiagramm** (kein Donut) plus eine **kombinierte Tabelle**. Pro Quelle stehen zwei Balken/Spalten nebeneinander — **Letzte Seite** vs. **Einstieg** —, dazu je Zeile die **Art** (**Anzeige** = bezahlter Klick / **Organisch**).

**Anzeige vs. Organisch**: Eine Buchung gilt als *Anzeige*, wenn sie eine Ad-Klick-ID (`gclid`, `gbraid`, `fbclid`) oder ein bezahltes `utm_medium` (`cpc`, `paid`, `ppc`) trägt — sonst als *organisch*. Zentral im Model `BookingTracking` gekapselt (`isAd()` / `isOrganic()`, Scopes `scopeWithAds()` / `scopeOrganic()`).

**Letzte Seite (`getSourceBreakdown()` → `referrer`)**: von welcher Seite die Nutzer *unmittelbar vor dem Buchungsabschluss* kamen. Bei interner Navigation meist eine `glattt.com`-Seite (`own_website`) — **nicht die ursprüngliche Herkunft**.

**Einstieg (`getEntrySourceBreakdown()` → `entry_referrer`)**: die **echte Herkunft** — die Quelle, über die der Kunde *zum ersten Mal* auf glattt.com kam. Bezahlter Traffic wird über `utm_source`/Klick-ID klassifiziert, organischer über die Kategorie des Einstiegs-Referrers; organisch ohne erfassten Einstieg (`unknown`) wird **ausgeblendet**.

**Wichtig — der Vergleich:** Bezahlter Traffic ist in beiden Sichten **identisch** (Herkunft = Ad-Klick, unabhängig von der letzten Seite). Der Unterschied steckt komplett im organischen Traffic. Die Serien-Farben (Blau `--color-info` = Letzte Seite, Gold `--glattt-gold` = Einstieg) sind CVD-validiert; die Tabelle liefert die exakten Werte + Anteile je Sicht.

Beide nutzen dieselbe Kategorisierung (`BookingTracking::referrerCategoryFor($url)`), nur mit unterschiedlichem Referrer-Feld:

| Quelle | Anzeigename | Bedeutung |
|--------|-------------|-----------|
| `google` / `meta` / `ig` / `fb` … | Google / Meta / Instagram / Facebook | bezahlter Traffic bzw. der über `utm_source` gesetzte Kanal |
| `own_website` | Eigene Website | Referrer war eine `glattt.com`-Seite *(nur bei „Letzte Seite")* |
| `organic_search` | Organische Suche | Referrer = Suchmaschine ohne Ad-Klick (Google, Bing, Ecosia …) |
| `organic_social` | Social (organisch) | Referrer = soziales Netzwerk ohne Ad-Klick (Instagram, Facebook, TikTok …) |
| `referral` | Referral (extern) | Verweis von einer sonstigen externen Website |
| `direct` | Direkt | kein Referrer |

> **Beispiel (Prod-Buchung 1441):** `entry_referrer = google.com`, `referrer = glattt.com/preise/`. „Letzte Seite" zählt das als **Eigene Website**, „Herkunft (Einstieg)" korrekt als **Organische Suche**. Genau dieser Unterschied ist der Grund für die zwei Diagramme.

> **Wichtig — „Unbekannt" wird ausgeblendet:** Für **bezahlten** Traffic ist die Herkunft immer bekannt (Ad-Klick via `gclid`/`fbclid`/UTM) — unabhängig vom Einstiegs-Referrer. Nur **organische** Buchungen brauchen `entry_referrer`. Organische Buchungen **ohne** erfassten Einstieg (Buchung vor 07/2026, gelöschter `localStorage`, Gerätewechsel) werden intern als `unknown` klassifiziert und in `getEntrySourceBreakdown()` **herausgefiltert** — das Diagramm zeigt nur Buchungen mit bekannter Herkunft. Der Anteil bekannter organischer Herkunft wächst mit der Zeit. Keine lückenlose Cross-Device-Attribution.

Technisch: Beide Methoden gruppieren über `groupBySource()` nach **(Quelle × Art)** — dieselbe Quelle kann getrennt als Anzeige und organisch erscheinen. Jede Zeile enthält `source`, `is_organic`, `bookings` und einen eindeutigen `key`. Endpunkte: `…/sources` bzw. `…/entry-sources`.

#### Suchbegriffe (utm_term)

Eigene Karte „Suchbegriffe" mit Umschalter (Segmented Control) zwischen **Wortwolke** und **Tabelle**. Datenbasis ist das Feld `utm_term` der Buchungs-Trackings — bei Google-Ads-Buchungen i.d.R. das Keyword/der Suchbegriff, über den die Anzeige gefunden wurde (z.B. „haarentfernung", „intimbereich lasern", „dauerhafte haarentfernung hannover").

- `getSearchTermBreakdown()` fasst `utm_term` **kleingeschrieben** zusammen und zählt je Begriff. **Rein numerische Werte** (`ctype_digit`) werden verworfen — das sind versehentlich als `utm_term` durchgereichte Kampagnen-/Adset-IDs, keine Suchbegriffe.
- **Wortwolke** (Frontend, **wordcloud2.js** auf Canvas, per jsDelivr-CDN wie Chart.js): Spiral-Layout mit Rotation; Schriftgröße = Häufigkeit (Wurzel-Skalierung, `weightFactor`), Farbe nach Rang aus Theme-Variablen, `devicePixelRatio`-scharf, Re-Render bei Resize/Ansichtswechsel. Zeigt die **Top 25** Begriffe (`drawOutOfBound:false`, `shrinkToFit:true`).
- **Tabelle**: alle Begriffe mit Buchungen + Anteil, absteigend sortiert.
- Nur Buchungen **mit** `utm_term` erscheinen — überwiegend bezahlte Suchkampagnen; organische Buchungen ohne UTM sind nicht enthalten. Endpunkt: `…/search-terms`.

#### Ads vs. Organisch

Side-by-Side-Vergleich von Ads-Kundinnen und organischen Kundinnen — bewusst eine
Kachel-Gegenüberstellung **ohne** Karten-Register:

| Metrik | Ads | Organisch |
|--------|-----|-----------|
| Buchungen | X | Y |
| Stattgefunden | X | Y |
| No-Shows | X | Y |
| No-Show-Rate | X % | Y % |
| Zukünftig | X | Y |
| Verträge | X | Y |
| Conversion | X % | Y % |
| Ø KPZ | X | Y |
| Ø Vertragswert | €X | €Y |
| Geräte-Split | Desktop/Mobile/Tablet | Desktop/Mobile/Tablet |

Zusätzlich wird die **Differenz** ausgewiesen (Conversion-Diff., No-Show-Raten-Diff., KPZ-Diff.,
Vertragswert-Diff., Ads-Anteil). Die Conversion-Rate basiert auf **stattgefundenen Terminen** (nicht
auf allen Buchungen); der Hinweis „Basis: stattgefundene Termine" steht unter dem Wert.

Bei vorhandenen Plattform-Daten erscheint in der Ads-Karte zusätzlich ein Block je Plattform
(„Meta Ads Performance", „Google Ads Performance") mit Kosten, Impressions, Clicks,
Kosten / Buchung, Kosten / Vertrag sowie den modellierten Varianten („Leads lt. Plattform",
„Kosten / Buchung (mod.)", „Kosten / Vertrag (mod.)", siehe
[Plattform-Leads](#plattform-leads-modellierte-kennzahlen-kampagnen-ubersicht)).

#### Kampagnen-Notizen

Zu jeder Kampagne können strukturierte Notizen hinterlegt werden:

- Plattform, Kampagnen-ID und -name, Zielgruppe, Verantwortlicher
- Landing-Page URL, Start-/Enddatum, Monatsbudget (€)
- Freitext-Notizen


#### Vorschau-Kachel der Berichte-Übersicht

Auf der Reports-Übersichtsseite (`/hub/reports`) zeigt die Ads-Analyse-Karte 4 Vorschau-KPIs:

- **Conversion Rate** — Buchung → Vertrag (%)
- **No-Show-Rate** — Ads-Termine mit No-Show (%)
- **Kosten / Buchung** — Kombinierte Ads-Ausgaben ÷ Buchungen (€)
- **Kosten / Vertrag** — Kombinierte Ads-Ausgaben ÷ Verträge (€)

Die Kachel reagiert auf den globalen Standort-Filter.


### Plattform-Leads & modellierte Kennzahlen (Kampagnen-Übersicht)

Die Kampagnen-Übersicht zeigt neben den im Hub nachweisbaren Buchungen auch die
**von den Plattformen selbst gemeldeten Leads** („Lt. Plattform"):

- **Meta:** Leads mit Aufschlüsselung **Klick** (7 Tage nach Klick) vs. **View**
  (View-Through: 1 Tag nach bloßem Ansehen, nie geklickt). Abfrage über
  `action_attribution_windows = ['7d_click', '1d_view']` in
  `MetaAdsService::getCampaignInsights()`, extrahiert via `extractLeadSplit()`.
- **Google:** gemeldete Conversions (klickbasiert, von Google modelliert).
- **Erfassungsquote** (Tooltip): Hub-Buchungen ÷ Plattform-Klick-Leads — wie viel
  Prozent der Klick-Leads per Klick-ID nachweisbar sind.

**Modellierte Kennzahlen** (`CPB mod.` / `CPV mod.`) rechnen die Kosten auf eine
modellierte Buchungszahl um, statt nur auf die im Hub nachweisbaren Buchungen:

```
modellierte Buchungen (Meta)   = Klick-Leads + view_through_weight × View-Leads
modellierte Buchungen (Google) = gemeldete Conversions
modellierte Verträge           = modellierte Buchungen × (Verträge ÷ Buchungen)
CPB mod. = Spend ÷ modellierte Buchungen
CPV mod. = Spend ÷ modellierte Verträge
```

Das View-Through-Gewicht ist konfigurierbar: `META_ADS_VIEW_THROUGH_WEIGHT`
(Default `0.3`, siehe `config/meta-ads.php`). Berechnung in
`AdsAnalysisService::buildPlatformLeadMetrics()` (Kampagnen-Übersicht) bzw.
direkt in `getAdsVsOrganic()` — die Sektion **Ads vs. Organisch** zeigt dieselben
Kennzahlen aggregiert je Plattform-Block („Leads lt. Plattform",
„Kosten / Buchung (mod.)", „Kosten / Vertrag (mod.)").

Interpretation: Die Hub-Spalten („Buchungen", CPB, CPV) sind die **beweisbare
Untergrenze**, die Plattform-Spalten die **modellierte Obergrenze**. Da beide
Plattformen sich dieselbe Buchung zuschreiben können, darf die Summe der
Plattform-Leads nicht mit den Gesamt-Buchungen gleichgesetzt werden.

### Zuordnungslücke Plattform ↔ Tracking (Karte, 08/2026)

Eigene Statistik `ads.attribution-gap`: Je Monat und Plattform stehen die
**gemeldeten Klick-Leads** den **Buchungen gegenüber, die das eigene Tracking
dieser Plattform zuordnen kann**. Die Differenz heißt bewusst
**„nicht zuordenbar"** und wird **nicht** der anderen Plattform zugeschlagen.

Anlass war die Beobachtung, dass Meta für einen Monat 158 Leads meldete, während
das eigene Tracking 29 Meta-Buchungen bei 258 Google-Buchungen sah — daraus die
naheliegende These, ein Teil der „Google"-Buchungen stamme real aus Instagram.
Plausibel, aber aus diesen Daten nicht belegbar: Ein Klick-Nachweis fehlt bei
Direkteinstieg, Cross-Device, abgelehnten Cookies und abgeschnittenen
utm-Parametern gleichermaßen, und beide Plattformen modellieren zusätzlich.
Belastbar wäre die These erst über eine gemeinsame Kennung über mehrere
Sitzungen hinweg (Ansatzpunkt: `booking_trackings.matomo_visitor_id`).

Rechenregeln:

- Verglichen wird gegen die **Klick-Leads**, nicht gegen alle Leads — nur die
  können überhaupt eine Klick-ID hinterlassen. View-Through-Leads (nur Meta)
  werden getrennt ausgewiesen (Kachel „+ N nur nach Ansicht", gepunktete Linie
  im Chart) und zählen nicht in die Lücke.
- Google liefert keine View-Through-Zahl → dort ist `platform_leads_view` immer 0.
- Die Lücke wird **bei null abgeschnitten**: Sieht der Hub mehr Buchungen als die
  Plattform Leads meldet, ist das keine negative Lücke.
- Plattform-Zuordnung der Buchung über `AcquisitionChannelResolver::channelForTracking()`
  (kennt auch `ig`/`fb` und die numerischen Meta-Kampagnen-IDs als `utm_source`).

**Einschränkung Standortfilter:** Meta- und Google-Zahlen sind kontoweit und
kennen keine Institute. Bei gesetztem Standortfilter schrumpft nur die
Tracking-Seite, die Lücke wirkt größer als sie ist — für den Vergleich „Alle
Institute" wählen. Steht so auch im Info-Panel.

Technisch: `AdsAnalysisService::getAttributionGap()` + `attributionSeries()`,
Endpoint `GET /hub/reports/ads-analysis/attribution-gap`, Partial
`resources/views/statistics/ads/attribution-gap.blade.php`, JS-Komponente
`ads.attribution-gap` in `public/js/statistics/ads.js`, CSV-Quelle
`ads-attribution-gap`. Für den Monatsverlauf holt
`MetaAdsService::getDailyInsights()` seit 11.08.2026 denselben Klick-/View-Split
wie die Kampagnen-Insights (`action_attribution_windows`); der Cache-Key trägt
deshalb `daily-v2`, der Karten-Cache `s2` — Format-Änderungen bumpen den
Versions-Zähler von `flushCache()` nicht, sonst servierte der Cache nach dem
Deploy bis zu einer Stunde die alte Struktur. Tests:
`tests/Feature/AdsAttributionGapTest.php`.

### Meta-Conversion-Zählung (Deduplizierung)

Meta meldet im `actions`-Array **dieselbe Conversion unter mehreren Action-Types
gleichzeitig** — ein Website-Lead erscheint z.B. als `lead` (Aggregat),
`onsite_web_lead` **und** `offsite_conversion.fb_pixel_lead`, alle mit demselben Wert.
Ein naives Aufsummieren würde jede Conversion doppelt oder dreifach zählen
(so geschehen bis Juli 2026: 244 statt 122 gemeldete Meta-Conversions).

`MetaAdsService::extractConversions()` zählt daher pro Event-Familie genau einmal:

| Familie | Bevorzugt (Aggregat) | Fallback (disjunkte Untertypen, summiert) |
|---------|----------------------|-------------------------------------------|
| Lead | `lead` | `offsite_conversion.fb_pixel_lead` + `onsite_conversion.lead_grouped` |
| Purchase | `purchase` | `offsite_conversion.fb_pixel_purchase` |
| Registrierung | `complete_registration` | — |

Die Untertypen sind untereinander disjunkt (Website-Pixel-Lead ≠ natives
Lead-Formular) und werden nur summiert, wenn das Aggregat fehlt.

!!! warning "Plattform-Zahlen ≠ Hub-Zahlen"
    Auch nach der Deduplizierung melden Google Ads & Meta systematisch **mehr**
    Leads/Conversions als der Hub Ads-Buchungen zählt. Gründe: View-Through-Attribution
    (Meta: „1 Tag nach Ansehen" — die Person hat nie geklickt), Cross-Device-Matching
    über E-Mail/Telefon (Advanced Matching), modellierte Conversions (Google, erkennbar
    an Nachkommastellen) und gegenseitige Doppel-Beanspruchung derselben Buchung durch
    beide Plattformen. Die Hub-Zahl (Klick-ID nachweisbar) ist die konservative
    Untergrenze, die Plattform-Zahlen sind die modellierte Obergrenze.

### Google Ads Kampagnen-Matching

Da Google Ads keine UTM-Parameter direkt liefert, erfolgt das Matching über einen normalisierten Schlüssel:

```php
GoogleAdsService::normalizeNameToUtmCampaign($campaignName)
// "glattt Performance Max OS" → "GoogleAds_PMax_OS"
```

Der normalisierte Schlüssel wird als `utm_key` gespeichert und gegen `booking_trackings.utm_campaign` gematcht.

### Architektur

```
AdsAnalysisController (app/Http/Controllers/)
├── index()              → Blade-View rendern
├── preview()            → JSON: 4 Vorschau-KPIs für Reports-Übersicht
├── kpis()               → JSON: Alle KPI-Metriken (14+ Kennzahlen)
├── campaigns()          → JSON: Kampagnen-Übersicht
├── monthly()            → JSON: Monatliche Entwicklung
├── sources()            → JSON: Quellen-Aufschlüsselung
├── adsVsOrganic()       → JSON: Ads vs. Organisch Vergleich
├── campaignDetail()     → JSON: Kampagnen-Detail (Drill-down)
├── saveCampaignNote()   → POST: Notiz speichern
├── getCampaignNotes()   → JSON: Notizen laden
└── refresh()            → POST: Cache invalidieren

AdsAnalysisService (app/Services/)
├── getPreview()                 → 4 KPIs für Reports-Übersicht (nutzt getKpis())
├── getKpis()                    → KPI-Berechnung (Meta + Google Ads) + Vergleichswerte
├── getCampaignOverview()        → Kampagnen-Tabelle (Meta + Google Matching)
├── getMonthlyTrend()            → Monatsdaten (Meta + Google)
├── getSourceBreakdown()         → Quellen-Donut-Daten
├── getAdsVsOrganic()            → Vergleichsanalyse
├── getCampaignDetail()          → Drill-down einer Kampagne
├── getCampaignNotes()           → Notizen laden
└── flushCache()                 → Cache-Version erhöhen

MetaAdsService (app/Services/)
├── getCampaignInsights()        → Kampagnen-Daten via Graph API
├── getDailyInsights()           → Tagesgenaue Daten für Monats-Aggregation
└── isConfigured()               → Prüft ob API-Keys gesetzt sind

GoogleAdsService (app/Services/)
├── getCampaignInsights()        → Kampagnen-Daten via Google Ads API v24
├── getDailyInsights()           → Tagesgenaue Daten
├── normalizeNameToUtmCampaign() → Kampagnenname → UTM-Key (für Matching)
└── isConfigured()               → Prüft ob API-Keys gesetzt sind
```

### Relevante Dateien

| Datei | Zweck |
|-------|-------|
| `app/Http/Controllers/AdsAnalysisController.php` | Controller |
| `app/Services/AdsAnalysisService.php` | Queries, Caching, Berechnungen |
| `app/Services/MetaAdsService.php` | Meta Ads Graph API (SDK) |
| `app/Services/GoogleAdsService.php` | Google Ads API v24 (OAuth2) |
| `config/google-ads.php` | Google Ads API Konfiguration |
| `config/meta-ads.php` | Meta Ads API Konfiguration |
| `app/Models/AdCampaignNote.php` | Kampagnen-Notizen |
| `app/Models/BookingTracking.php` | Basis-Model mit Ads-Scopes |
| `resources/views/hub/reports/ads-analysis.blade.php` | Haupt-View |
| `resources/views/hub/reports/ads-analysis/partials/header.blade.php` | Kopf + Filter (kollabierbar) |
| `resources/views/hub/reports/ads-analysis/partials/campaign-overview.blade.php` | Kampagnen-Tabelle |
| `resources/views/hub/reports/ads-analysis/partials/monthly-trend.blade.php` | Monatschart + Tabelle |
| `resources/views/hub/reports/ads-analysis/partials/monthly-source-breakdown.blade.php` | Buchungen pro Quelle & Monat (ECharts, gestapelt) |
| `resources/views/hub/reports/ads-analysis/partials/daily-bookings.blade.php` | Buchungen pro Tag mit gleitendem 7-Tage-Durchschnitt (ECharts) |
| `resources/views/hub/reports/ads-analysis/partials/cost-per-lead.blade.php` | Kostenverlauf & Kosten pro Lead (ECharts, Dual-Achse) |
| `resources/views/hub/reports/ads-analysis/partials/source-comparison.blade.php` | Herkunfts-Analyse (Letzte Seite vs. Einstieg) |
| `resources/views/hub/reports/ads-analysis/partials/coupon-code-overview.blade.php` | Coupon-Code-Auswertung |
| `resources/views/hub/reports/ads-analysis/partials/search-terms.blade.php` | Suchbegriffe (Wortwolke + Tabelle) |
| `resources/views/hub/reports/ads-analysis/partials/ads-vs-organic.blade.php` | Vergleich (Kacheln, ohne Register) |
| `resources/views/hub/reports/ads-analysis/partials/campaign-notes-modal.blade.php` | Notizen-Modal |
| `public/js/ads-analysis.js` | Alpine.js App + ECharts (alle Charts) + wordcloud2 |
| `tests/Feature/AdsAnalysisPageTest.php` | Seiten-Skelett (Bauplan) + Export-Quellen |
| `resources/views/hub/reports.blade.php` | Reports-Übersicht (Vorschau-Kachel) |
| `database/migrations/2026_06_26_100000_create_ad_campaign_notes_table.php` | Migration |
| `database/sql/ads-analysis-production.sql` | Produktiv-SQL (Berechtigungen) |
| `tests/Unit/MetaAdsServiceTest.php` | Unit-Tests Meta |
| `tests/Feature/AdsAnalysisMetaTest.php` | Feature-Tests Meta |
| `tests/Feature/AdsMonthlySourceBreakdownTest.php` | Feature-Tests Quellen-Monate & Kosten pro Lead |
| `tests/Feature/AdsBookingFunnelTest.php` | Feature-Tests Buchungstrichter der Website (Stufen, Zeitraum, Standort, Herkunft/Gerät, leerer Zustand, CSV) |
| `tests/Feature/AdsBookingOutcomesTest.php` | Feature-Tests Buchungsergebnis nach Herkunft + gemeinsame Termin-Einordnung (Storno, gelöscht/verlegt, fällige Termine) |
| `tests/Feature/AdsDailyBookingsTest.php` | Feature-Tests Buchungen pro Tag (Gesamt, Quellen, Plattform-Leads, CSV) |

### Routes

```
GET  /hub/reports/ads-analysis                        → index
GET  /hub/reports/ads-analysis/preview                → preview  ← Reports-Übersicht
GET  /hub/reports/ads-analysis/kpis                   → kpis
GET  /hub/reports/ads-analysis/campaigns              → campaigns
GET  /hub/reports/ads-analysis/monthly                → monthly        (inkl. total_spend_cents & cost_per_lead_cents)
GET  /hub/reports/ads-analysis/monthly-sources        → monthlySources (Buchungen pro Quelle × Monat, Anzeige/organisch)
GET  /hub/reports/ads-analysis/booking-funnel         → bookingFunnel  (Buchungsversuche der Website je Stufe; Kartenschalter source, device)
GET  /hub/reports/ads-analysis/booking-outcomes       → bookingOutcomes (Ergebnis je Klickherkunft: wahrgenommen, No-Show, storniert, gelöscht, offen + Monatsverlauf)
GET  /hub/reports/ads-analysis/attribution-gap        → attributionGap (gemeldete Leads vs. eigenes Tracking je Monat/Plattform)
GET  /hub/reports/ads-analysis/daily-bookings         → dailyBookings  (Buchungen pro Tag: Gesamtreihe + 7-Tage-Schnitt, Quellen-Serien je Tag, plattform-gemeldete Leads)
GET  /hub/reports/ads-analysis/sources                → sources        (Letzte Seite vor Buchung / referrer)
GET  /hub/reports/ads-analysis/entry-sources          → entrySources   (Herkunft / entry_referrer)
GET  /hub/reports/ads-analysis/search-terms           → searchTerms    (Suchbegriffe / utm_term)
GET  /hub/reports/ads-analysis/ads-vs-organic         → adsVsOrganic
GET  /hub/reports/ads-analysis/campaign/{campaign}    → campaignDetail
POST /hub/reports/ads-analysis/campaign-notes         → saveCampaignNote
GET  /hub/reports/ads-analysis/campaign-notes         → getCampaignNotes
POST /hub/reports/ads-analysis/refresh                → refresh
```

Alle Routes: Middleware-Gruppe `can:view_report_ads_analysis`.

### Datengrundlage

- **Buchungsdaten:** `booking_trackings` — UTM-Parameter, gclid, fbclid, Device-Infos
- **Vertragsdaten:** `contracts` — Verknüpfung über `client_id`
- **Termin-Status:** `stats_historic_appointments` — Verknüpfung über `appointment_id`; Termine, die dort noch fehlen, aus `upcoming_consultations`
- **Notizen:** `ad_campaign_notes` — strukturierte Kampagnen-Infos
- **KPZ:** `contracts.body_zone_count`
- **Vertragswert:** `contracts.monthly_amount_cents` (in Cents)

### Datenbank-Schema: `ad_campaign_notes`

```sql
CREATE TABLE ad_campaign_notes (
    id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    platform        VARCHAR(20) NOT NULL,          -- google, meta, other
    campaign_identifier VARCHAR(255) NOT NULL,      -- utm_campaign oder API-ID
    campaign_name   VARCHAR(255) NOT NULL,
    target_audience VARCHAR(255) NULL,
    responsible     VARCHAR(255) NULL,
    landing_page_url VARCHAR(255) NULL,
    start_date      DATE NULL,
    end_date        DATE NULL,
    budget_monthly_cents INT UNSIGNED NULL,
    notes           TEXT NULL,
    user_id         BIGINT UNSIGNED NULL,           -- FK → users
    created_at      TIMESTAMP NULL,
    updated_at      TIMESTAMP NULL,
    INDEX (platform, campaign_identifier)
);
```

### Caching

- **TTL:** 3600 Sekunden (1 Stunde)
- **Prefix:** `ads-analysis:v{N}:{methode}:{filter_hash}`
- **Invalidierung:** Refresh-Button → `flushCache()` erhöht Version N

### Permission

`view_report_ads_analysis` — Beschreibung: `Bericht: Ads-Analyse`

---

## Anbindung der Werbeplattformen

Beide Plattformen werden **live** abgefragt und gecacht — es gibt keine eigenen Kosten-Tabellen
in der Datenbank. Fällt eine Anbindung aus oder fehlen ihre Zugangsdaten, bleiben die
betreffenden Spalten leer, die Seite funktioniert weiter (Graceful Degradation).

### Meta Ads API (Phase 2, implementiert)

Die Meta Ads API ist vollständig integriert. Kampagnen-Performance-Daten (Impressions, Clicks, Kosten, CTR, CPC) werden live über die Meta Graph API abgerufen und mit den internen Buchungs- und Vertragsdaten kombiniert.

#### Architektur

| Komponente | Status |
|-----------|--------|
| `config/meta-ads.php` | ✅ Konfiguration mit App ID, Secret, Token, Account ID |
| `app/Services/MetaAdsService.php` | ✅ SDK-Integration (facebook/php-business-sdk v25) |
| AdsAnalysisService-Integration | ✅ Kampagnen-Matching über campaign_id ↔ utm_campaign |
| Frontend (Blade + JS) | ✅ Alle Views um Meta-Spalten erweitert |
| Tests | ✅ 17 Unit-Tests + 7 Feature-Tests |

#### .env Einträge (Meta Ads)

```env
META_ADS_APP_ID=         # Facebook App ID (developers.facebook.com)
META_ADS_APP_SECRET=     # App-Geheimnis (Hex-String)
META_ADS_ACCESS_TOKEN=   # Long-lived Access Token (beginnt mit EAA...)
META_ADS_ACCOUNT_ID=     # Ad Account ID (nur Ziffern, ohne act_ Prefix)
```

#### MetaAdsService

**Datei:** `app/Services/MetaAdsService.php`

| Methode | Beschreibung |
|---------|-------------|
| `isConfigured()` | Prüft ob alle 4 Credentials gesetzt sind |
| `getCampaignInsights(from, to)` | Campaign-Level Insights (gecacht, 1h TTL) |
| `getAdSetInsights(campaignId, from, to)` | Ad-Set-Level für Drill-Down |
| `getDailyInsights(from, to)` | Tagesgranulare Daten für Monatsaggregation |
| `getTotalSpend(from, to)` | Gesamtausgaben in Cents |
| `flushCache()` | Cache invalidieren (Versions-basiert) |

**Caching:** Versionierte Keys `meta-ads:v{N}:{method}:{dateRange}`, 1h TTL. Refresh-Button erhöht Version.

**Matching-Logik:** Meta API `campaign_id` ↔ `booking_trackings.utm_campaign` (Meta setzt die Campaign-ID als UTM-Parameter, nicht den Namen).

**Kampagnennamen:** In der Tabelle wird der Meta-Kampagnenname angezeigt (statt der numerischen ID), mit Fallback auf den utm_campaign-Wert.

**Geldbeträge:** Meta API liefert Euro als String ("12.34") → `euroToCents()` konvertiert zu Integer (1234).

#### Berechnete Kennzahlen

| Kennzahl | Formel | Ort |
|----------|--------|-----|
| **CPB** (Cost per Booking) | Meta-Spend ÷ Buchungen der Kampagne | Kampagnen-Tabelle |
| **CPV** (Cost per Vertrag) | Meta-Spend ÷ Verträge der Kampagne | Kampagnen-Tabelle |
| **Kosten / Buchung** | Meta-Gesamt-Spend ÷ alle Meta-Buchungen | Ads vs. Organisch |
| **Kosten / Vertrag** | Meta-Gesamt-Spend ÷ alle Meta-Verträge | Ads vs. Organisch |
| **ROAS** | (Verträge × Ø Vertragswert) ÷ Meta-Spend | KPI-Dashboard |

#### Tests

| Datei | Tests | Beschreibung |
|-------|-------|--------------|
| `tests/Unit/MetaAdsServiceTest.php` | 17 | Konstanten, euroToCents, extractConversions, normalizeCampaignRow, normalizeAdSetRow, unconfigured fallbacks |
| `tests/Feature/AdsAnalysisMetaTest.php` | 7+1 | API-Endpoints mit gemocktem MetaAdsService, Kampagnen-Matching, CPB-Berechnung, Permission-Check |

### Google Ads API (Phase 3, implementiert)

Folgt dem gleichen Pattern wie Meta Ads. Vollständig implementiert, aktiv sobald der Refresh Token in `.env` gesetzt ist.

#### Implementierte Komponenten

| Komponente | Datei | Beschreibung |
|-----------|-------|-------------|
| Composer-Paket | `composer.json` | `googleads/google-ads-php` v33.3 (API V24) |
| Config | `config/google-ads.php` | Credentials, Timeout, API-Version |
| Service | `app/Services/GoogleAdsService.php` | GAQL-Queries, Cache, Normalisierung |
| Integration | `app/Services/AdsAnalysisService.php` | Google-Daten in KPIs, Trends, Kampagnen |
| Controller | `app/Http/Controllers/AdsAnalysisController.php` | GoogleAdsService injiziert |
| Frontend JS | `public/js/ads-analysis.js` | Google-Ausgaben-Linie im Monatschart |
| Blade | `partials/monthly-trend.blade.php` | Google Kosten, Impressions, Clicks |
| Blade | `partials/ads-vs-organic.blade.php` | Google Ads Performance Block |
| Tests | `tests/Unit/GoogleAdsServiceTest.php` | 14 Tests für Service-Methoden |
| Tests | `tests/Feature/AdsAnalysisGoogleTest.php` | Feature-Tests aller Endpoints |

#### .env Einträge

```env
# Google Ads
GOOGLE_ADS_DEVELOPER_TOKEN=         # Developer Token aus Google Ads API Center
GOOGLE_ADS_CLIENT_ID=               # OAuth2 Client-ID aus Google Cloud Console
GOOGLE_ADS_CLIENT_SECRET=           # OAuth2 Client-Secret
GOOGLE_ADS_REFRESH_TOKEN=           # Muss via OAuth-Flow generiert werden (s.u.)
GOOGLE_ADS_CUSTOMER_ID=             # Google Ads Customer-ID (ohne Bindestriche)
GOOGLE_ADS_LOGIN_CUSTOMER_ID=       # MCC Manager-Konto-ID (falls vorhanden)
```

#### GoogleAdsService — Methoden

| Methode | Beschreibung |
|---------|-------------|
| `isConfigured()` | Prüft ob alle 5 Pflicht-Credentials gesetzt sind |
| `getCampaignInsights(from, to)` | Kampagnen-Metriken via GAQL (ENABLED/PAUSED, impressions > 0) |
| `getAdGroupInsights(campaignId, from, to)` | Ad-Group-Metriken für eine Kampagne |
| `getDailyInsights(from, to)` | Tägliche Metriken aggregiert per Datum |
| `getTotalSpend(from, to)` | Gesamtausgaben als Cents-Integer |
| `flushCache()` | Statisch, invalidiert Cache via Versions-Inkrement |

#### GAQL-Queries

```sql
-- Kampagnen-Level (Campaign Insights)
SELECT
  campaign.id, campaign.name,
  metrics.impressions, metrics.clicks, metrics.cost_micros,
  metrics.ctr, metrics.average_cpc, metrics.conversions
FROM campaign
WHERE segments.date BETWEEN '{from}' AND '{to}'
  AND campaign.status IN ('ENABLED', 'PAUSED')
  AND metrics.impressions > 0
```

Kosten in Micros (millionstel Euro) → `round(micros / 10000)` = Cents.  
CTR: Google liefert 0–1 (z.B. 0.035 = 3,5 %) → `* 100` für Prozent-Darstellung.

#### Kampagnen-Matching

Gleiche Logik wie Meta: `booking_tracking.utm_campaign = campaign.id` (numerische ID als String).

```php
$googleLookup = $this->getGoogleAdsCampaignLookup($filters);
// $googleLookup['123456789'] → ['spend_cents' => 150000, 'impressions' => ...]

$row['google_spend_cents'] = $googleLookup[$campaignId]['spend_cents'] ?? 0;
```

#### Refresh Token generieren

Der Refresh Token muss einmalig über einen OAuth2-Flow erzeugt werden:

```bash
cd /Applications/MAMP/htdocs/glattthub
php vendor/googleads/google-ads-php/examples/Authentication/GenerateUserCredentials.php
# → Browser öffnet sich für Google-Login
# → Token in .env eintragen: GOOGLE_ADS_REFRESH_TOKEN=...
php artisan config:cache
```

#### Graceful Degradation

Wenn `GOOGLE_ADS_REFRESH_TOKEN` leer ist:
- `isConfigured()` gibt `false` zurück
- Alle Methoden geben leere Arrays / 0 zurück
- Kein Fehler wird geworfen — Google-Spalten zeigen `–`

#### Credentials einrichten (bei Erstsetup)

1. **Google Cloud Console** (console.cloud.google.com):
   - Google Ads API aktivieren
   - OAuth 2.0 Client-ID erstellen (Typ: Web Application)
   - → `GOOGLE_ADS_CLIENT_ID` + `GOOGLE_ADS_CLIENT_SECRET`

2. **Google Ads API Center** (ads.google.com → Tools → API Center):
   - Developer Token beantragen (Basic Access reicht)
   - → `GOOGLE_ADS_DEVELOPER_TOKEN`

3. **Customer-ID** aus Google Ads (oben rechts, Format: XXX-XXX-XXXX):
   - Ohne Bindestriche → `GOOGLE_ADS_CUSTOMER_ID`

4. Refresh Token via CLI generieren (s.o.)

#### Implementierungs-Schritte

- [x] `composer require googleads/google-ads-php`
- [x] `config/google-ads.php` erstellen
- [x] `GoogleAdsService.php` erstellen (GAQL-Queries für Campaign + Daily Level)
- [x] In `AdsAnalysisService` integrieren (gleiche Matching-Logik wie Meta)
- [x] Frontend: Google-Kampagnen mit Kosten-Spalten und Trend-Linie
- [x] Tests schreiben

---

## Betrieb & Deployment

### Erforderliche Umgebungsvariablen

Bei einem neuen Deployment oder nach einem API-Key-Wechsel müssen folgende Variablen am Cloud Run Service gesetzt werden:

**Meta Ads API:**
```
META_ADS_APP_ID
META_ADS_APP_SECRET
META_ADS_ACCESS_TOKEN    ← Long-Lived Token (60 Tage), muss manuell verlängert werden!
META_ADS_ACCOUNT_ID
```

**Google Ads API:**
```
GOOGLE_ADS_DEVELOPER_TOKEN
GOOGLE_ADS_CUSTOMER_ID
GOOGLE_ADS_CLIENT_ID
GOOGLE_ADS_CLIENT_SECRET
GOOGLE_ADS_REFRESH_TOKEN    ← Kein Ablauf, nur bei Widerruf neu generieren
GOOGLE_ADS_LOGIN_CUSTOMER_ID
```

### Vars in Cloud Run setzen

```bash
gcloud run services update glattthub-web \
  --region europe-west3 \
  --project glattthub \
  --update-env-vars \
    "META_ADS_APP_ID=...,\
     META_ADS_APP_SECRET=...,\
     META_ADS_ACCESS_TOKEN=...,\
     META_ADS_ACCOUNT_ID=...,\
     GOOGLE_ADS_DEVELOPER_TOKEN=...,\
     GOOGLE_ADS_CUSTOMER_ID=...,\
     GOOGLE_ADS_CLIENT_ID=...,\
     GOOGLE_ADS_CLIENT_SECRET=...,\
     GOOGLE_ADS_REFRESH_TOKEN=...,\
     GOOGLE_ADS_LOGIN_CUSTOMER_ID=..."
```

Alternativ: Google Cloud Console → Cloud Run → `glattthub-web` → Bearbeiten → Variablen & Secrets.

!!! warning "Meta Access Token Ablauf"
    Der Meta Ads Access Token läuft nach **60 Tagen** ab. Vor Ablauf muss er über die Meta App-Verwaltung oder `scripts/refresh-meta-token.php` verlängert und der neue Token in Cloud Run gesetzt werden.

!!! tip "Google Ads Refresh Token"
    Der Google Ads Refresh Token läuft **nicht ab**, solange er nicht widerrufen wird. Er muss einmalig per `scripts/generate-google-ads-token.php` generiert werden. Bei einem Widerruf (z.B. Passwortänderung des Google-Kontos) muss der Prozess wiederholt werden.

### Datenbankmigrationen

Die Migration für die `ad_campaign_notes`-Tabelle muss in der Produktiv-DB ausgeführt werden. Das SQL-Skript dafür liegt unter:

```
database/sql/ads-analysis-production.sql
```

Inhalt: `CREATE TABLE ad_campaign_notes ...` mit allen Feldern. Lokal testen, dann in der Google Cloud Console → Cloud SQL → Query-Editor ausführen.


**Zugang:** Hub → Berichte → Ads-Analyse  
**URL:** `/hub/reports/ads-analysis`  
**Berechtigung:** `view_report_ads_analysis`

### Produktiv-Deployment (Erstinstallation der Phasen)

#### Phase 1 (aktuell)

SQL-Datei: `database/sql/ads-analysis-production.sql`

```sql
-- 1. Tabelle erstellen
CREATE TABLE ad_campaign_notes (...);

-- 2. Permission erstellen
INSERT INTO permissions (name, guard_name, ...) VALUES ('view_report_ads_analysis', 'web', ...);

-- 3. Permission den Rollen zuweisen
INSERT IGNORE INTO role_has_permissions (permission_id, role_id) SELECT ...;
```

#### Phase 2 (Meta Ads API)

Keine DB-Migration nötig (Live-Fetch + Cache, keine eigene Tabelle).

```bash
# Bereits installiert:
composer require facebook/php-business-sdk

# .env-Werte auf dem Server eintragen:
META_ADS_APP_ID=...
META_ADS_APP_SECRET=...
META_ADS_ACCESS_TOKEN=...
META_ADS_ACCOUNT_ID=...

# Config-Cache aktualisieren:
php artisan config:cache
```

#### Phase 3 (Google Ads API)

```bash
composer require googleads/google-ads-php
# .env-Werte + Config + Service erstellen (siehe oben)
```

---

## Chronik der Änderungen (neueste zuerst)

### 14.12.2026 — Buchungstrichter der Website

- Neue Karte `ads.booking-funnel` (Web, Eigenes Dashboard, App) mit CSV-Quelle `ads-booking-funnel`:
  Buchungsversuche je Stufe der Online-Buchung aus `booking_funnel_sessions`, Schalter Herkunft und Gerät.

### 11.11.2026 — Buchungsergebnis nach Herkunft, No-Show-Zählung korrigiert

- Neue Karte `ads.booking-outcomes` (Web, Eigenes Dashboard, App) mit zwei CSV-Quellen.
- Termin-Einordnung an **einer** Stelle (`resolveBookingOutcomes()`): Storno über
  `activation_state = 'CANCELED'`, gelöschte Termine mit Nachfolger-Suche, noch nicht gespiegelte
  Termine aus `upcoming_consultations`. Vorher zählten stornierte und gelöschte Termine als No-Show.
- Alle Quoten der Seite rechnen auf fällige Termine; betroffen sind KPI-Kachel, Kampagnen,
  Coupon-Codes, Monatsentwicklung, Ads vs. Organisch und die Kampagnen-Detailansicht.

Die größeren Umbauten dieser Seite mit Anlass und Wirkung. Neue Erkenntnisse werden **nicht** hier,
sondern oben an der thematisch passenden Stelle eingearbeitet; die Chronik wächst nur um den Anlass.
Bedienung: Nutzerhandbuch, [Berichte 14](https://hilfe.hub.glattt.com/berichte/14/).

### 10.09.2026 — ROAS im Kostenverlauf

Dritte Achse im Kostenverlauf: Gesamtvertragswert **aller** im Monat abgeschlossenen Verträge ÷
Gesamtkosten des Monats — bewusst nicht nur die Verträge der Ads-Leads (Entscheidung Jan). Details
unter [Kostenverlauf & Kosten pro Lead](#kostenverlauf-kosten-pro-lead-seit-072026).

### 11.08.2026 — Klick-/View-Split auch im Monatsverlauf

`MetaAdsService::getDailyInsights()` holt denselben Klick-/View-Split wie die Kampagnen-Insights;
Cache-Keys `daily-v2` bzw. `s2`, weil Format-Änderungen den Versions-Zähler von `flushCache()` nicht
bumpen. Siehe [Zuordnungslücke](#zuordnungslucke-plattform-tracking-karte-082026).

### 08/2026 — Karte „Zuordnungslücke Plattform ↔ Tracking"

Anlass: Meta meldete für einen Monat 158 Leads, während das eigene Tracking 29 Meta-Buchungen bei
258 Google-Buchungen sah. Die Karte stellt beide Zahlenwelten gegenüber, ohne die Differenz einer
Plattform zuzuschlagen. Rechenregeln und Einschränkungen oben.

### 07/2026 — Meta-Conversion-Deduplizierung

Bis Juli 2026 wurden Meta-Conversions doppelt bis dreifach gezählt (244 statt 122), weil Meta
dieselbe Conversion unter mehreren Action-Types meldet. Behoben in
`MetaAdsService::extractConversions()` — siehe
[Meta-Conversion-Zählung](#meta-conversion-zahlung-deduplizierung).

### Bauplan-Umbau (07/2026)

- Alle Karten nutzen `<x-chart-view-toggle>` (Karten-Register, eigener
  View-State je Karte), `chart-frame-glattt` + `chart-canvas-glattt-{md,lg}`,
  `<x-stat-skeleton>` und `<x-card-state>` (Fehler je Sektion über
  `sectionError` mit „Erneut laden" — vorher fielen 9 von 10 Endpoints still aus).
- Die ECharts-Renderer folgen dem Pflicht-Muster aus `echarts-glattt.js`:
  `acquireChart()`, `...chartAnimation(isUpdate)`, stabile Serien-`id`s,
  `setOption(…, { notMerge: true })`, `forceRepaint(chart, isUpdate)` —
  Filter-Wechsel (Plattform, Quellen-Typ, Zeitraum) blenden animiert über.
- Neu: `renderCampaignsChart()` (Top-15-Kampagnen, Farbe nach Plattform) und
  `renderCouponChart()` (Buchungen & Verträge je Code); die Tages-Tabelle von
  „Buchungen pro Tag" läuft über `chart-table.js` (Jahr → Quartal → Monat → Tag).
- Ein `dataVersion`-Zähler steckt in allen `x-for`-Keys (Stale-Scope-Schutz).
- Entfernt: totes Partial `filter-bar.blade.php`, totes Kampagnen-Detail
  (`openCampaignDetail` lud Daten, die nie gerendert wurden), doppelte
  `appFontFamily`/`forceRepaint`-Definitionen.
- CSV-Export: 5 neue Quellen in `ReportExportService::SOURCES`
  (`ads-daily-bookings`, `ads-source-comparison`, `ads-search-terms`,
  `ads-coupon-codes`, `ads-vs-organic`) — alle delegieren an den
  `AdsAnalysisService`, Zahlen exakt wie im UI.


### Frühere Fassungen dieser Seite

Die Seite trug bis 19.09.2026 zwei vollständige Paare „Für Endanwender / Für Entwickler" — eine
ältere Fassung aus der Zeit vor dem Bauplan-Umbau (Chart.js statt ECharts, Donut-Quellenanalyse,
`filter-bar.blade.php`) und die aktuelle. Beim Umbau auf technische Dokumentation wurden beide
zusammengeführt; alles, was in der älteren Fassung noch zusätzlich stand (Service-Methode
`getAppointmentStatusBreakdown()`, KPZ-/Vertragswert-Quellen, Geräte-Split in „Ads vs. Organisch",
das Schema von `ad_campaign_notes`), steht jetzt oben im Entwickler-Teil.
