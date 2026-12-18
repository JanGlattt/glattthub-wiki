# Conversion-Upload (Google Ads & Meta)

!!! info "Technische Wartungsseite"
    Die Seite wird im Alltag von niemandem bedient; im Nutzerhandbuch ist sie deshalb als `geplant` geführt und bekommt erst mit dem Conversion-API-Projekt eine Anleitung. Siehe [Klickanleitungen](KLICKANLEITUNGEN.md).

Serverseitige Übermittlung der Verkaufsstrecke an die Werbeplattformen, damit
deren Algorithmen auf **tatsächliche Vertragsabschlüsse und deren Wert**
optimieren statt auf bloße Buchungsmenge.

## Für Endanwender

### Was wird übermittelt?

Drei Ereignisse entlang der Verkaufsstrecke — ausschließlich für Kunden, die
beim Buchen über das Cookie-Banner in den jeweiligen Dienst eingewilligt haben.
Bei **Google** genügt seit 20.08.2026 die Einwilligung (Klick-ID optional —
Google matcht sonst über die gehashten Kundendaten, „Enhanced Conversions for
Leads"); bei **Meta** muss zusätzlich eine Klick-/Browser-Kennung (fbclid/fbp)
vorhanden sein:

| Ereignis | Wert | Google-Aktion | Meta-Event |
|---|---|---|---|
| BG gebucht | ohne (Lead: `META_CAPI_LEAD_VALUE`) | „BG gebucht" | Schedule **und** Lead |
| BG wahrgenommen (kein No-Show) | ohne | „BG wahrgenommen" | AppointmentAttended |
| Vertrag abgeschlossen | **Bruttovertragswert** | „Vertrag abgeschlossen" | Purchase |

Die Online-Buchung meldet das Pixel der Website zusätzlich im Browser als
„Lead“. Damit Meta sie nicht doppelt zählt, schickt der Hub seit 18.12.2026
denselben „Lead“ mit derselben Ereignis-ID auch vom Server — Meta legt beide
zusammen (Deduplizierung). „Schedule“ bleibt daneben unverändert bestehen;
**Lead und Schedule in Berichten also nie addieren**, beide stehen für
dieselbe Buchung.

Widerrufe/Stornierungen werden bewusst **nicht** zurückgemeldet. Kontaktdaten
(E-Mail, Telefon, Name, PLZ, Ort) gehen ausschließlich SHA-256-gehasht raus;
Klick-Kennungen (gclid/fbc/fbp) unverändert, wie von den Plattformen verlangt.

### Protokoll-Seite

**Hub → Berichte → Conversion-Upload** (`/hub/reports/conversion-uploads`,
Recht `view_report_ads_analysis`, über die globale Suche auffindbar):
Zusammenfassung (gesendet/wartend/fehlgeschlagen, übermittelter Vertragswert)
plus Protokoll-Tabelle mit Filter-Pills. Fehlgeschlagene Zeilen haben einen
„Erneut versuchen"-Button; automatisch wird ohnehin bis zu 5-mal wiederholt.
Zeilen mit dem Hinweis „Wartet auf Kundendaten" sind kein Fehler: Die Kundin
hat noch keine Kontaktdaten in der Kundenstatistik, der Hub versucht es
stündlich erneut (bis zu 60 Tage).

### Zeitfenster (wichtig!)

- **Google:** importiert nichts später als **63 Tage nach dem Anzeigenklick**
- **Meta:** akzeptiert nur Ereignisse der letzten **7 Tage**

Deshalb läuft die Pipeline **alle 15 Minuten** — Sammelversand wäre Datenverlust.
Zeilen außerhalb des Fensters werden als fehlgeschlagen markiert (Grund im Protokoll).

### Kontrolle nach dem Start

- **Meta:** Events Manager → Übersicht — Events mit Integration „Conversions API"
  und Event-Match-Quality-Bewertung (Ziel: > 6/10)
- **Google:** Ziele → Conversions → Diagnose der drei Upload-Aktionen

## Für Entwickler

### Ablauf

```
booking_trackings (Consent-Gate)                contracts (signed_at, Wert)
        │                                              │
        ▼                                              ▼
conversions:detect (alle 15 Min) ──► conversion_uploads (pending, 1 Zeile je Plattform+Ereignis)
                                            │
                                            ▼
                        conversions:send (Minute 5/20/35/50)
                            ├─► GoogleConversionSender → Data Manager API events:ingest
                            └─► MetaConversionSender   → Graph API /{pixel}/events
```

- **Consent-Gate im Detector** (`ConversionEventDetector`): Zeilen entstehen nur
  bei `consent_google_ads`/`consent_meta_pixel === true`; Meta zusätzlich nur
  mit Klick-/Browser-ID (fbclid/fbp), Google auch ohne Klick-ID — der Sender
  schickt dann ein Event nur mit gehashten Kundendaten (Googles Empfehlung;
  behebt den Kontohinweis „Importing limited user-provided data"). Fehlen
  Klick-ID UND Kundendaten, **wartet** die Zeile (seit 13.10.2026:
  `retry_after` = +1 h, Status bleibt pending, `attempts` zählt nicht hoch)
  und wird mit dem nächsten Lauf erneut versucht, bis das 60-Tage-Fenster
  abläuft. Hintergrund: Kontaktdaten kommen aus `client_statistics`; der
  Sync nimmt aber nur Kundinnen mit erstem Besuch auf (firstVisit-Cutoff),
  eine Neubuchung steht dort also erst **nach** dem Beratungstermin. Der
  Sender lief 7 Minuten nach der Buchung und markierte endgültig als
  fehlgeschlagen (45 % aller Google-Buchungs-Events im September 2026).
  Deshalb holt `ConversionUserData` die Kontaktdaten seit 13.10.2026
  **direkt aus Phorest** (`getClient`, Treffer 50 Minuten gecacht), wenn
  die Statistik-Zeile fehlt; die Wartepause bleibt als Netz für Phorest-
  Ausfälle.
  Die Migration `2026_10_13_200000` hat die so gescheiterten Zeilen der
  letzten 60 Tage zurück auf pending gesetzt. Alt-Daten ohne
  Consent-Erfassung (vor 15.08.2026) werden nie übermittelt.
- **„BG wahrgenommen"** kommt per Polling aus `stats_historic_appointments`
  (state COMPLETED/PAID) — es gibt kein Event beim Statuswechsel.
- **Vertrag → Klick** wird über die Phorest-Client-ID aufgelöst (jüngstes
  Consent-Tracking des Kunden; bei Google gewinnt ein Tracking **mit**
  Klick-ID gegen ein neueres ohne).
- **Deduplizierung:** Unique (platform, event_id); event_id = `bg-<appointment>`,
  `bgw-<appointment>`, `vertrag-<contract>` — bei Google zugleich transactionId,
  bei Meta event_id.
- **Pixel ↔ Server bei Meta (seit 18.12.2026):** Meta führt nur Ereignisse mit
  **gleichem Namen und gleicher ID** zusammen. Das Pixel (WPglatttBooking ab
  0.45.2) sendet `Lead` mit `eventID: 'bg-<Termin-ID>'` — die Buchungsantwort
  des Plugins liefert die Termin-ID mit. `MetaConversionSender::buildLeadEvent()`
  legt je Buchungszeile ein zweites Event `Lead` mit derselben `event_id` in
  dieselbe Charge, als `action_source: website` (Pflicht dafür:
  `client_user_agent` aus `booking_trackings.user_agent`, `event_source_url` =
  `landing_page` ohne Abfrage-Teil, sonst `https://glattt.com/`). Ohne
  User-Agent geht nur `Schedule`. Die IP aus `booking_trackings` wird **nicht**
  gesendet — sie ist die des WordPress-Servers bzw. des Load Balancers, nicht
  die der Kundin. Status und Versuche gelten für beide Events der Zeile
  gemeinsam. Der Wert kommt aus `META_CAPI_LEAD_VALUE` und muss zur
  WordPress-Einstellung „Lead-Wert (€)“ passen. „Schedule“ trägt dieselbe ID,
  wird wegen des anderen Namens aber nicht mit dem Lead verrechnet.
- **Retry:** Fehlgeschlagene Chargen (API-Fehler) bleiben bis 5 Versuche
  pending; danach failed (im UI manuell reaktivierbar). Der Scope
  `ConversionUpload::pending()` lässt Zeilen mit `retry_after` in der
  Zukunft aus — so blockieren wartende Zeilen nicht das 500er-Limit je Lauf.

### Google: Data Manager API (nicht Google Ads API!)

`UploadClickConversion` ist seit 15.06.2026 für Neuanbindungen gesperrt.
Der Upload läuft über `POST datamanager.googleapis.com/v1/events:ingest`:
**reines OAuth** (Scope `https://www.googleapis.com/auth/datamanager`,
KEIN developer-token), MCC-Kontext als `loginAccount` im Body, je
Conversion-Action eine Destination (`productDestinationId`), `encoding: HEX`,
Gmail-Regel bei E-Mail-Hashes (Punkte/+Suffix nur bei gmail.com entfernen —
Meta bekommt die unveränderte Adresse). Conversion-Actions (Konto 867-636-5531,
per API angelegt): BG gebucht 7722111532 · BG wahrgenommen 7722111535 ·
Vertrag abgeschlossen 7722111538 (PURCHASE, primär; BG-Stufen sekundär).

### Testbetrieb

- `php artisan conversions:send --validate` — Google validateOnly, keine
  Statusänderungen, nichts wird geschrieben
- `META_CAPI_TEST_EVENT_CODE=<code>` (Env) — Meta-Events laufen ins
  Test-Events-Werkzeug statt in die Statistiken. Achtung: Der Feed dort zeigt
  Server-/Offline-Events unzuverlässig an — maßgeblich ist die API-Antwort
  (`events_received`) bzw. die Übersicht nach ~30 Min.

### Dateien

| Baustein | Pfad |
|---|---|
| Erkennung | `app/Services/Conversions/ConversionEventDetector.php` |
| Google-Sender | `app/Services/Conversions/GoogleConversionSender.php` |
| Meta-Sender | `app/Services/Conversions/MetaConversionSender.php` |
| Kundendaten/Hashing | `app/Services/Conversions/ConversionUserData.php` |
| Protokoll-Model | `app/Models/ConversionUpload.php` |
| Protokoll-UI | `ConversionUploadController` + `resources/views/hub/conversion-uploads.blade.php` |
| Commands | `conversions:detect`, `conversions:send`, `conversions:google-auth` |
| Cron | `/api/cron/process-conversions` (Cloud Scheduler alle 15 Min) |
| Config | `config/google-ads.php` (datamanager_*, conversion_actions), `config/meta-ads.php` (capi) |

### Env-Variablen

- `GOOGLE_ADS_REFRESH_TOKEN` — muss den datamanager-Scope tragen
  (einmalig via `conversions:google-auth` erneuert, 15.08.2026 erledigt)
- `GOOGLE_DATAMANAGER_ENABLED=true` — Freischalter des Google-Versands
- `META_CAPI_ACCESS_TOKEN` — Zugriffsschlüssel aus dem Events Manager
- `META_CAPI_PIXEL_ID` (Default 664519646083765), `META_CAPI_TEST_EVENT_CODE`
- `META_CAPI_LEAD_VALUE` (Default 950, Stand WordPress 18.12.2026) — Wert des Server-Leads, gleich der
  WordPress-Einstellung „Lead-Wert (€)“ im Buchungs-Plugin

Staging hat bewusst **keine** Sende-Credentials — dort füllt sich nur das
Protokoll, gesendet wird ausschließlich von Prod.

Siehe auch: `BOOKING-TRACKING.md` (Consent-Erfassung), `ADS-ANALYSE.md`,
`DATENSCHUTZ` -Abschnitt „Serverseitiges Conversion-Tracking" auf glattt.com.
