# Daten-Connector „glattt Daten“ (MCP für Claude)

!!! info "Stand 22.12.2026 — live auf Prod (`daten.hub.glattt.com`)"
    Gebaut auf Wunsch der Geschäftsführung: automatisierter Zugriff auf die Rohdaten der
    Statistiken — als eigener Connector der Claude-Organisation (Team-Plan, Owner Jan), mit
    freiem SQL auf eine pseudonymisierte Auswertungs-Schicht. Entscheidungen Jan, 22.12.2026.

## Für Endanwender (Kurzfassung)

Die GF stellt in Claude Fragen wie „Wie hat sich die Conversion von der Beratung zum Vertrag je
Institut seit Juni entwickelt?“. Claude liest dafür über den Connector die Auswertungs-Daten des
Hubs und rechnet per SQL. Kundinnen erscheinen nur als Pseudonym — ohne Namen, Kontaktdaten,
Bankdaten oder Notizen —, Claude kann nichts ändern, und jede Abfrage steht mit Namen im
Protokoll. Nutzen darf ihn nur, wer das Recht **„Daten-Connector nutzen“** hat (zunächst nur die
Geschäftsführung).

Verbinden: Claude → Einstellungen → Connectors → den Organisations-Connector „glattt Daten“
verbinden → Anmeldung im Hub, Bestätigung mit dem Passkey, „Zugriff erlauben“.

## Für Entwickler

### Aufbau

```text
Claude (Anthropic-Server) ──HTTPS──▶ daten.hub.glattt.com  (Load Balancer OHNE IAP, Cloud Armor: nur Anthropic)
   │                                   ├─ /.well-known/oauth-*   Metadaten (OAuthMetadataController)
   │                                   ├─ /oauth/register        dynamische Client-Registrierung (nur claude.ai/claude.com)
   │                                   ├─ /oauth/token           Passport, PKCE
   │                                   └─ /mcp                   laravel/mcp → GlatttDataServer
   │                                                                  └─ AnalyticsQueryService → Verbindung `analytics`
   │                                                                       (DB-Benutzer glattt_analytics, nur analytics_*-Views)
   └─ Browser der GF ──▶ hub.glattt.com/oauth/authorize  (IAP + Hub-Anmeldung + Passkey + Recht)
```

Der Connector-Host ist **kein zweiter Dienst**, sondern ein zweiter Backend-Service auf dem NEG
des Web-Dienstes — wie der App-Host (`GERAETEVERTRAUEN-PLAN.md`). Auf diesem Host antworten nur
die Pfade aus `data_connector.host_paths`, alles andere 404 (`RestrictDataConnectorHost`). Die
Freigabe-Seite liegt bewusst auf `hub.glattt.com` hinter IAP: Ohne Google-Konto der Domain,
Hub-Anmeldung und Passkey entsteht kein Code.

### Auswertungs-Schicht (`AnalyticsViews`)

Einzige Stelle, die festlegt, was der Connector sehen kann. 19 Views (`analytics_*`) mit
`SQL SECURITY DEFINER`: Termine, bevorstehende Beratungen, Termin-Verlauf, Online-Buchungen,
Beratungsergebnisse, Verträge, Raten, Widerrufe, Forderungen, Bewertungen, Trinkgeld,
Google-Bewertungen, Gutschein-Bestellungen und -Positionen, Kundinnen-Merkmale, Team,
Phorest-Staff, Leistungen, Institute.

- **Pseudonym:** `client_key = LEFT(SHA2(CONCAT(pepper, client_id)), 16)`; das Salz liegt in
  `analytics_pepper` (Migration erzeugt es zufällig, nie im Repo), lesbar weder für
  `glattt_analytics` noch für `claude_readonly`.
- **Weggelassen:** Namen (außer Vornamen von Mitarbeiterinnen, Entscheidung Jan), Kontaktdaten,
  Adressen (nur PLZ-Leitregion), Geburtsdatum (nur Altersgruppe), Bankdaten, Freitexte, Notizen,
  Vertragsnummern, IP/User-Agent — und die **Namensherkunft** (`name_origin`), weil sie ein
  Näherungswert für ethnische Herkunft ist (Art. 9 DSGVO).
- **Fallen gelöst:** `outcome` spiegelt `AdsAnalysisService::classifyAppointment()` (Storno über
  `activation_state`, nur PAID = erschienen; Verlegungen nicht aufgelöst), `kpz_sold` über
  `Contract::SOLD_ZONE_STATUSES` + `soldZonesSql()`, `counts_as_sale` für Anzahl/Umsatz,
  SoftDeletes gefiltert, Leistungen per `service_id` (nie per Name) gejoint.
- **Ändern:** `AnalyticsViews::VERSION` hochzählen + Migration mit `AnalyticsViews::sync()` und
  dem Kommentar `analytics-views-version: N`; danach `create-analytics-db-user.sh` erneut
  (neue View = neues GRANT). `AnalyticsViewsConventionTest` prüft Sperrliste, Pseudonym,
  Beschreibungen, Quelltabellen und Versionsmarke.

### Laser, Wartung, Inventar und Fotos (Version 2)

27 weitere Views: `analytics_laser_*` (Geräte, Räume, Aufsätze, Bauteile, Standortwechsel, Fehler,
Reparaturen, STK, Wartungsprotokolle, Fotos, Verbrauchsmaterial, Lebenslauf, Anschaffungen,
Behördenanzeigen) und `analytics_inventory_*` (Kategorien, Artikel, Einzelstücke, Plätze, Bestände,
Bewegungen, Inventuren, Bestellungen, Picklisten). Hier sind **Freitexte** und Hub-Konto-IDs enthalten
(Entscheidung Jan, 22.12.2026 — beschrieben werden Geräte, keine Kundinnen); Freitext-Spalten heißen
`remark` bzw. `*_details`. Die Wartungsprotokolle enthalten den **Altbestand** ab 2022
(`source = legacy`), den der Hub selbst ausblendet.

Fotos liefert das Werkzeug **`get_image`** (`source` = `laser_photo` mit `photo_id` aus
`analytics_laser_photos`, oder `inventory_item`/`inventory_location` mit der ID): JPEG mit höchstens
1.200 px über dieselben Dienste wie die Hub-Ansichten (`MaintenanceProtocolViewService::photoJpeg(…, 'connector')`,
`InventoryPhotoService`), nie das Original. Jeder Abruf zählt in die Taktgrenze und steht im Protokoll
(`sql` = `laser_photo#12`).

### Abfragen (`AnalyticsQueryService`)

Der eigentliche Schutz ist der DB-Benutzer. Zusätzlich: nur eine Anweisung, nur `SELECT`/`WITH`,
keine Sperren/Dateien/Variablen/`SLEEP`, Tabellen nur `analytics_*` oder CTE-Namen; Lese-
Transaktion, `max_execution_time` 20 s, höchstens 5.000 Zeilen bzw. 400 KB (danach wird die
Verbindung geschlossen statt weitergelesen — ungepufferte PDO-Verbindung), zwei gleichzeitige
Abfragen je Person, 60 Abfragen in 10 Minuten, 200.000 Zeilen am Tag. In Produktion/Staging
verweigert der Dienst die Arbeit, wenn `ANALYTICS_DB_USERNAME` fehlt oder dem Hub-Benutzer gleicht.
Bewusst **keine** Sitzungs-Zeitzone: Zeitstempel liegen als Ortszeit in der DB.

Jede Abfrage — auch abgelehnte — landet in `data_connector_query_logs`; Admin → Protokolle →
**Daten-Connector-Protokoll** (Recht `manage_security_blocks`). Für die Missbrauchs-Bremse gibt
es noch keine Regel, weil kein gemessener Normalwert vorliegt.

### Anmeldung

- Passport 13 (OAuth 2.1, PKCE, öffentliche Clients per Registrierung), `Passport::ignoreRoutes()`
  — es gibt nur die Routen aus `routes/data-connector.php`.
- **Eigenes Modell `OAuthUser`** auf `users`: `User` trägt Sanctum (iOS-App), dessen
  `createToken()` mit Passport unverträglich ist. Rechte werden nie am `OAuthUser`, sondern
  bei **jeder** MCP-Anfrage am echten Hub-Konto geprüft (`EnsureDataConnectorAccess`: Recht
  `use_data_connector`, nicht archiviert, Scope `mcp:use`).
- Freigabe `passport.authorizations.authorize` steht in der `SensitiveActionRegistry` (Passkey,
  jedes Mal). Zugriffstoken 1 h, Refresh-Token 30 Tage. Trennen in Claude oder Recht entziehen
  beendet den Zugriff.
- Rückruf-Domains nur `claude.ai`/`claude.com` (`config/mcp.php`, nie `*`).

### Einrichtung (einmalig je Umgebung, Jan)

1. Deploy (Migrationen legen Passport-Tabellen, Salz, Protokoll, Recht und Views an).
2. `bash scripts/rotation/create-analytics-db-user.sh` (Staging: `DB=glattthub_staging RUN_SERVICE=glattthub-web-staging`) — legt `glattt_analytics` an, prüft sieben Fälle, setzt Env + Secret am Web-Dienst.
3. `bash scripts/data-connector/setup-cloud.sh` (Staging: `ENV=staging`) — Passport-Schlüssel als Secrets, Env, Cloud-Armor-Regel (Anthropic-Ausgangsadressen `160.79.104.0/21`, `153.61.208.0/20`, Stand 22.12.2026), Backend-Service ohne IAP; gibt die Schritte für DNS (All-Inkl, 34.49.25.78), Zertifikat und URL-Map aus.
4. Recht „Daten-Connector nutzen“ im Admin den GF-Konten geben.
5. Claude → Organisations-Einstellungen → Connectors → eigenen Connector `https://daten.hub.glattt.com/mcp` hinzufügen.

### Fallstricke

- Anthropic nennt seine Ausgangsadressen ausdrücklich **nicht** als alleinige Zugriffskontrolle —
  Cloud Armor ist die äußere Schicht, OAuth + Recht die eigentliche.
- Neue Tabellen erscheinen nie von selbst im Connector; neue Views brauchen den Skript-Lauf.
- `claude_readonly` sperrt `analytics_pepper`, `oauth_auth_codes`, `oauth_clients` (Skript erneut laufen lassen).

### Relevante Dateien

`app/Services/DataConnector/*`, `app/Mcp/*`, `app/Models/OAuthUser.php`,
`app/Http/Middleware/{EnsureDataConnectorAccess,EnsureCanAuthorizeDataConnector,RestrictDataConnectorHost}.php`,
`app/Http/Controllers/DataConnector/OAuthMetadataController.php`, `routes/data-connector.php`,
`config/data_connector.php`, `resources/views/oauth/authorize.blade.php`,
`scripts/rotation/create-analytics-db-user.sh`, `scripts/data-connector/setup-cloud.sh`,
Tests `DataConnectorTest`, `AnalyticsViewsConventionTest`.

### Fallstricke laravel/mcp 0.4

- `schema()`/`outputSchema()` ohne Typangabe überschreiben (`ConnectorTool`): Das Paket typisiert auf den
  JsonSchema-Contract, Laravel 12.33 übergibt die `JsonSchemaTypeFactory` → TypeError bei `tools/list`.
- Kein Bild-Inhalt im Paket → `App\Mcp\ImageContent`; mehrere Inhalte nur über `Response::make([...])`,
  ein zurückgegebenes Array wird als SSE-Stream behandelt.

## Changelog

- 22.12.2026 — erste Fassung (19 Views, SQL-Werkzeug, OAuth, Protokoll), live auf Prod.
- 22.12.2026 — Version 2: Laser, Wartung (inkl. Altbestand), Inventar, Werkzeug `get_image`.
