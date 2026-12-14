# 📊 Booking-Tracking

Erfassung von Browser-, Kampagnen- und Verhaltensdaten zu jeder Terminbuchung über das WordPress-Booking-Widget.

→ [API-Endpoints](REST-API-ENDPOINTS.md#post-apiv1booking-tracking) | [REST-API Übersicht](REST-API.md) | [WordPress-Buchungswidget](WORDPRESS-BUCHUNGSWIDGET.md)

!!! info "Buchungsstart seit Widget 0.11.x"
    Der „Buchungsstart" (Google-Ads-Conversion, Meta `InitiateCheckout`, Matomo `Buchung/Start`) wird seit Plugin 0.11.x durch den Klick auf eine **Standort-Kachel** bzw. den **Start-Hero** ausgelöst — nicht mehr durch einen separaten „Buchung starten"-Button. Semantik und Events sind identisch; Details im [Widget-Dokument](WORDPRESS-BUCHUNGSWIDGET.md).

---

## Für Endanwender

### Was wird erfasst?

Bei jeder Buchung eines Beratungsgesprächs über das Booking-Widget auf glattt.com werden automatisch folgende Daten erfasst:

| Kategorie | Daten |
|-----------|-------|
| **Buchung** | Termin-ID, Standort, Service, Kunde, Buchungszeitpunkt |
| **Gerät** | Browser, Betriebssystem, Gerätetyp (Desktop/Mobil/Tablet), Bildschirmgröße |
| **Herkunft** | Referrer, Landingpage, UTM-Parameter (Source, Medium, Campaign) |
| **Werbung** | Google Click ID (gclid), Facebook Click ID (fbclid) |
| **Verhalten** | Verweildauer im Buchungsprozess, Seitenaufrufe, Cookie-Consent-Status |

### Wozu dienen die Daten?

- **Kampagnen-Auswertung**: Welche Google Ads / Meta-Kampagnen generieren die meisten Buchungen?
- **Geräte-Analyse**: Buchen Kunden eher am Desktop oder Smartphone?
- **Conversion-Optimierung**: Wie lange dauert der Buchungsprozess? Wo brechen Nutzer ab?
- **Channel-Attribution**: Über welche Kanäle (organisch, bezahlt, direkt) kommen die Buchungen?

### Datenschutz

- IP-Adressen werden nur serverseitig erfasst (nicht vom Browser gesendet)
- Cookie-Consent-Status wird dokumentiert
- Daten werden nur für interne Analysen verwendet
- Keine Weitergabe an Dritte

---

## Für Entwickler

### Architektur

```
┌──────────────────┐     ┌───────────────────┐     ┌──────────────────┐
│  Browser (JS)    │────▶│  WordPress (PHP)  │────▶│  glatttHub API   │
│                  │     │                    │     │                  │
│ collectTracking- │     │ glattt_send_       │     │ POST /api/v1/    │
│ Data()           │     │ booking_tracking() │     │ booking-tracking │
└──────────────────┘     └───────────────────┘     └──────────────────┘
       Client                   Server                    Server
```

**Datenfluss:**

1. **Browser (jede Seite)**: `campaign-persist.js` erfasst beim ERSTEN Seitenaufruf die echte Herkunft (Einstiegsseite + externer Referrer + Kampagne) und speichert sie als **First-Touch** persistent in `localStorage` — unabhängig davon, ob UTM-Parameter vorhanden sind.
2. **Browser (Buchung)**: `collectTrackingData()` in `booking-frontend.js` sammelt Browser-Info, First-Touch-Herkunft, UTM-Parameter, Click-IDs (inkl. Cookie-Fallback) und Verweildauer
3. **WP AJAX**: Tracking-Daten werden mit dem Buchungs-Request an WordPress gesendet (`tracking_*` Prefix)
4. **WP PHP**: Nach erfolgreicher Phorest-Buchung ruft `glattt_send_booking_tracking()` die glatttHub-API auf (Server-zu-Server)
5. **glatttHub API**: `BookingTrackingController::store()` validiert und speichert die Daten **idempotent pro `appointment_id`** (`updateOrCreate`, keine Duplikate)

!!! info "Sicherheit"
    Der API-Token bleibt auf dem WordPress-Server — der Browser hat keinen Zugang zum Token. Die IP-Adresse wird serverseitig aus dem Request ermittelt.

!!! tip "Echte Herkunft statt letzter Seite"
    Das Feld `referrer` enthält nur die **zuletzt besuchte Seite** vor der Buchung — bei interner Navigation ist das immer eine glattt.com-Seite. Der **echte Ursprung** (Suchmaschine, Social-Netzwerk, Direktaufruf) steht im Feld `entry_referrer`, das beim allerersten Seitenaufruf der Session festgehalten wird. Die Kanal-Klassifizierung (`organicReferrerCategory()`) nutzt bevorzugt `entry_referrer`.

### Dateien

**glatttHub (Laravel)**

| Datei | Beschreibung |
|-------|--------------|
| `database/migrations/2026_03_30_120000_create_booking_trackings_table.php` | Migration mit ~25 Spalten |
| `app/Models/BookingTracking.php` | Eloquent-Model mit Scopes und Casts |
| `app/Http/Controllers/Api/V1/BookingTrackingController.php` | `store()` und `show()` Endpoints |
| `app/Http/Resources/Api/V1/BookingTrackingResource.php` | JSON-Resource |
| `routes/api.php` | POST + GET Routen |
| `tests/Unit/Models/BookingTrackingTest.php` | Unit-Tests für Model |
| `tests/Feature/Api/V1/BookingTrackingApiTest.php` | Feature-Tests für API |

**WPglatttBooking (WordPress)**

| Datei | Beschreibung |
|-------|--------------|
| `assets/js/campaign-persist.js` | First-Touch-Erfassung (Einstiegsseite, externer Referrer, Kampagne) auf allen Seiten |
| `assets/js/booking-frontend.js` | `collectTrackingData()` — Browser-Daten sammeln + Cookie-Fallback für Click-IDs |
| `includes/frontend-booking.php` | `glattt_send_booking_tracking()` — Server-zu-Server API-Call |
| `includes/admin-settings.php` | WP-Admin Einstellungen für API-URL und Token |

### Datenbank-Schema

```sql
CREATE TABLE booking_trackings (
    id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    appointment_id VARCHAR(255) NOT NULL,
    branch_id VARCHAR(255) NULL,
    service_id VARCHAR(255) NULL,
    client_id VARCHAR(255) NULL,
    ip_address VARCHAR(45) NULL,
    user_agent TEXT NULL,
    browser_name VARCHAR(100) NULL,
    browser_version VARCHAR(50) NULL,
    os_name VARCHAR(100) NULL,
    os_version VARCHAR(50) NULL,
    device_type VARCHAR(20) NULL,
    screen_width INT UNSIGNED NULL,
    screen_height INT UNSIGNED NULL,
    viewport_width INT UNSIGNED NULL,
    viewport_height INT UNSIGNED NULL,
    language VARCHAR(20) NULL,
    referrer TEXT NULL,               -- zuletzt besuchte Seite vor der Buchung
    entry_referrer TEXT NULL,         -- externer Referrer beim 1. Aufruf = echter Ursprung
    landing_page TEXT NULL,           -- erste Seite auf glattt.com (First-Touch)
    utm_source VARCHAR(255) NULL,
    utm_medium VARCHAR(255) NULL,
    utm_campaign VARCHAR(255) NULL,
    utm_content VARCHAR(255) NULL,
    utm_term VARCHAR(255) NULL,
    gclid VARCHAR(255) NULL,
    gbraid VARCHAR(255) NULL,         -- Google Ads iOS/App Click-ID
    wbraid VARCHAR(255) NULL,         -- Google Ads Web-to-App Click-ID
    fbclid VARCHAR(255) NULL,
    fbp VARCHAR(255) NULL,            -- Meta-Browser-Pixel-ID (_fbp-Cookie)
    coupon_code VARCHAR(255) NULL,
    booking_duration_seconds INT UNSIGNED NULL,
    page_view_count INT UNSIGNED NULL,
    cookie_consent VARCHAR(50) NULL,          -- nur Banner-Präsenz-Marker ("borlabs")
    consent_google_ads TINYINT(1) NULL,       -- Borlabs-Consent Service "google-ads" (null = unbekannt)
    consent_meta_pixel TINYINT(1) NULL,       -- Borlabs-Consent Service "meta-pixel" (null = unbekannt)
    consent_services VARCHAR(255) NULL,       -- alle eingewilligten Borlabs-Services (CSV, Audit)
    booked_at TIMESTAMP NULL,
    created_at TIMESTAMP NULL,
    updated_at TIMESTAMP NULL,
    UNIQUE idx_appointment_id (appointment_id),  -- idempotent pro Buchung, keine Duplikate
    INDEX idx_branch_id (branch_id),
    INDEX idx_utm_source (utm_source),
    INDEX idx_booked_at (booked_at)
);
```

!!! note "Migrationen"
    - `2026_03_30_120000_create_booking_trackings_table.php` — Basis-Tabelle
    - `2026_05_18_102432_add_coupon_code…` / `…_add_gbraid…` — Gutschein-Code + gbraid
    - `2026_07_15_120000_dedupe_and_unique_booking_trackings.php` — Duplikate bereinigt + **Unique-Index** auf `appointment_id`
    - `2026_07_15_120100_add_entry_origin_to_booking_trackings.php` — `entry_referrer` + `fbp`
    - `2026_08_15_140000_add_consent_and_wbraid_to_booking_trackings.php` — `wbraid` + echter Borlabs-Consent je Service (Vorbereitung Conversion-Upload an Google/Meta)

### Model-Scopes

| Scope | Beschreibung |
|-------|--------------|
| `forBranch($id)` | Filter nach Standort |
| `forAppointment($appointmentId)` | Filter nach Termin-ID |
| `bySource($source)` | Filter nach UTM Source |
| `byMedium($medium)` | Filter nach UTM Medium |
| `byCampaign($campaign)` | Filter nach Kampagne |
| `withGoogleAds()` | Nur Einträge mit gclid |
| `withMeta()` | Nur Einträge mit fbclid |
| `onDevice($type)` | Filter nach Gerätetyp |
| `between($from, $to)` | Zeitraum-Filter auf `booked_at` |

### API-Scopes

| Scope | Beschreibung |
|-------|--------------|
| `booking-tracking:write` | Tracking-Daten speichern (POST) |
| `booking-tracking:read` | Tracking-Daten lesen (GET) |

### WordPress-Einstellungen

Im WordPress-Admin unter *Einstellungen → glattt Booking*:

- **glatttHub API-URL**: Base-URL der glatttHub-Instanz (z.B. `https://hub.glattt.com`)
- **glatttHub API-Token**: API-Token mit `booking-tracking:write` Scope

### Erfasste Tracking-Daten im Detail

**Browser-Info** (clientseitig via `navigator`):

- `user_agent` — vollständiger UA-String
- `language` — Browsersprache
- `screen_width/height` — physische Bildschirmauflösung
- `viewport_width/height` — sichtbarer Bereich

**Herkunft** (First-Touch, persistent über `localStorage`):

- `landing_page` — erste Seite, mit der der Kunde je auf glattt.com kam
- `entry_referrer` — externer Referrer beim ersten Aufruf (echter Ursprung: Suchmaschine, Social, Direktaufruf). Wird **nie** überschrieben. Fällt bei fehlendem `localStorage` auf den Session-Einstieg (`sessionStorage`) zurück.
- `referrer` — zuletzt besuchte Seite unmittelbar vor der Buchung (Last-Touch, meist intern)

**UTM-Parameter** (First-Touch aus URL-Query-String, in `localStorage` persistiert):

- `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`
- `gclid` / `gbraid` / `wbraid` (Google Ads), `fbclid` (Meta/Facebook)

**Click-ID-Cookie-Fallback** (beim Buchen, falls Click-ID nicht in URL/localStorage):

- `_gcl_aw` → `gclid`, `_gcl_gb` → `wbraid`, `_fbc` → `fbclid`, `_fbp` → `fbp` (Meta-Browser-ID)
- Verhindert verpasste Ad-Buchungen, wenn die Click-ID nicht mehr in der URL steht

**Verhalten**:

- `booking_duration_seconds` — Verweildauer berechnet via `sessionStorage` Timestamp
- `booking_flow`, `check_zones`, `check_hair`, `check_skin`, `commitment_confirmed` — Kurz-Check vor dem Kalender (WPglatttBooking 0.40.0, 14.12.2026): Kennung des Ablaufs (`check-1`, `null` = Buchung vor 0.40.0), gewählte Körperzonen, Haar- und Hautfarbe, Pflicht-Häkchen „Dieser Platz ist für mich reserviert“. Dieselben Angaben stehen in der Phorest-Terminnotiz. Grundlage, um Erscheinen und Abschluss nach Ablauf und Antworten auszuwerten
- `page_view_count` — (noch nicht implementiert, Platzhalter)

**Cookie-Consent** (seit 08/2026 echter Status je Borlabs-Service):

- `consent_google_ads` / `consent_meta_pixel` — Einwilligung für die Borlabs-Services
  `google-ads` bzw. `meta-pixel` **zum Buchungszeitpunkt**. `null` = Banner nicht
  auswertbar (unbekannt), `false` = keine Einwilligung. Ausgelesen über die
  Borlabs-v3-API (`BorlabsCookie.Consents.hasConsent(...)`), Fallback: das
  `borlabs-cookie`-Cookie (JSON mit `consents` je Gruppe).
- `consent_services` — alle eingewilligten Borlabs-Service-IDs als CSV (Audit-Trail).
- First-Touch-Semantik: Der beim ersten Request gespeicherte Status wird durch
  spätere Requests **nicht** überschrieben (auch `false` nicht) — maßgeblich ist
  die Einwilligung zum Buchungszeitpunkt.
- Grundlage für den **serverseitigen Conversion-Upload** an Google (Data Manager
  API) und Meta (CAPI): Nur Buchungen mit Einwilligung für den jeweiligen Dienst
  dürfen übermittelt werden.
- `cookie_consent` (Alt-Feld) bleibt als reiner Banner-Präsenz-Marker (`borlabs`) bestehen.

## Buchungstrichter (seit 14.12.2026)

Der Hub sieht nicht nur fertige Buchungen, sondern jeden Buchungsversuch der Website — auch die abgebrochenen.

- **Tabelle** `booking_funnel_sessions`: eine Zeile je Versuch. `furthest_step` / `furthest_rank` = weiteste erreichte
  Stufe, `steps` = Stufe → Sekunden seit dem Start, `exit_step` / `exit_how` (`closed` = Fenster geschlossen, `left` =
  Seite verlassen), `source` (`meta` / `google` / `other`), `device`, `branch_id`, `landing_path`, `completed_at` und
  `appointment_id` bei fertiger Buchung. Stufen und Bezeichnungen: `BookingFunnelSession::STEPS`.
- **Endpunkt** `POST /api/v1/booking-funnel` (`BookingFunnelController`, Scope `booking-tracking:write`). Eigene Bremse
  `throttle:1200,1,booking-funnel` außerhalb von `api-v1`, damit die vielen Stufen-Meldungen das Limit des
  Buchungs-Trackings nicht aufbrauchen.
- **Quelle** WPglatttBooking ab 0.43.0: Browser → `admin-ajax.php?action=glattt_funnel` → Hub, ohne auf die Antwort zu
  warten.
- **Datenschutz:** zufällige Kennung je Seitenaufruf, die nur im Speicher der Seite lebt; kein Cookie, keine IP, kein
  Name. Deshalb unabhängig von der Cookie-Zustimmung. Erst die Stufe `gebucht` trägt die Termin-ID.
- **Fallstrick:** Die `exit`-Meldung beim Verlassen der Seite kommt nicht verlässlich an. Abbrüche immer als „Zeile ohne
  `completed_at`“ mit ihrer `furthest_step` auswerten, `exit_*` nur als Zusatz.
- Eine Statistik-Karte dazu gibt es noch nicht.


## Sperre der Online-Buchung nach No-Show (seit 14.12.2026)

Wer in den letzten 28 Tagen ein Beratungsgespräch verpasst hat, ohne abzusagen, kann den nächsten Termin nicht
online buchen. Die Website zeigt stattdessen Telefonnummer und WhatsApp des gewählten Instituts (Entscheidung Jan,
14.12.2026).

- **Endpunkt:** `GET /api/v1/booking-eligibility/{clientId}` (Phorest-Client-ID, Bearer-Token wie das
  Buchungs-Tracking, eigene Bremse `throttle:240,1,booking-eligibility`). Antwort `{"allowed": true|false}`.
- **Regel:** dieselbe wie die Liste „Termin verpasst“ — `StillConsideringService::missedConsultations()` mit
  Kunden-Filter, Zeitraum `BookingTrackingController::NO_SHOW_BLOCK_DAYS` (28 Tage). Abgesagte Termine zählen nicht.
- **Website:** WPglatttBooking ab 0.45.0 fragt nach dem Abgleich der Kundin (`glattt_online_gesperrt()`). Antwortet
  der Hub nicht, mit einem Fehler oder kennt die Kundin nicht, bleibt die Buchung erlaubt — die Sperre darf nie
  eine Buchung verhindern, nur weil der Hub nicht erreichbar ist.
- **Test:** `tests/Feature/BookingTrackingApiTest.php`.
