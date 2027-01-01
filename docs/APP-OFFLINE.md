# App offline (ab 1.9.1)

!!! info "Stand 01.01.2027: Hub-Teil auf Prod, App 1.9.1 (168) bei TestFlight"
    Der Test am echten Gerät steht aus (Unterschrift mit Apple Pencil, Termin ohne WLAN).

## Für Endanwender

Fällt im Institut mitten am Tag das WLAN oder der Hub aus, soll die App weiterarbeiten: Termin
beginnen, Einstellungszettel und Qualitätskontrolle erfassen, Formulare ausfüllen und unterschreiben,
Termin beenden. Die Eingaben liegen so lange auf dem iPad und werden übertragen, sobald die Verbindung
zurück ist — auch wenn die Kollegin, die sie erfasst hat, dann schon abgemeldet ist. Was der Hub nicht
annehmen kann (etwa ein Vertrag mit inzwischen geändertem Preis), landet bei Büro und Leitung auf der
Seite „Offline-Eingänge“.

Was ohne Netz nicht geht: freie Zeiten suchen, buchen, verlegen, absagen, Zusatz-Service, „Direkt
behandeln“, Gutscheine, Umschlag-Aktion. Die begleitete Beratung läuft ohne Netz **ohne Fernseher**: Die Folien
stehen dann auf dem iPad, die Beratung wird später übertragen (siehe `BEGLEITETE-BERATUNG.md`, „Ohne Fernseher“).

!!! nutzerhandbuch "Bedienung: App 32 – Ohne Netz arbeiten"
    <https://hilfe.hub.glattt.com/app/32/>

!!! nutzerhandbuch "Bedienung: App 33 – Offline-Eingänge in der App"
    <https://hilfe.hub.glattt.com/app/33/>

## Für Entwickler

### Entscheidungen

Getroffen von Jan am 31.12.2026, vollständig im Projektwissen
`offline-app-1-9-1-entscheidungen`: Ausfall mitten am Tag (kein ganzer Tag ohne Netz), PIN wird ohne
Netz auf dem Gerät geprüft, Vertrag offline unterschreiben und später anlegen, „Termin beenden“
nachreichen, Formulare in der App nativ (immer), das Gerät überträgt im Namen der Erfasserin,
Vorladen für heute und morgen.

### Grundidee: dieselben Wege, später

Es gibt **keine zweite Fassung** der Schreib- und Lese-Wege. Die App reiht ohne Netz genau die Anfrage
ein, die sie live geschickt hätte (Methode, Pfad, Body), und der Hub spielt sie später durch
**denselben Controller** nach. Validierung, Rechte und Fachlogik existieren damit einmal. Beim Lesen
genauso: Die App lädt vorab die Antworten der Endpunkte, die ihre Seiten ohnehin abrufen.

| Baustein | Datei | Aufgabe |
|---|---|---|
| Katalog der Eingaben | `app/Services/Offline/OfflineActionCatalog.php` | Welche Schreibwege nachreichbar sind (Methode + URI-Muster, Bezeichnung, Reihenfolge-Schlüssel) |
| Lese-Katalog | `app/Services/Offline/OfflineReadCatalog.php` | Welche GET-Wege die App vorab laden darf |
| Nachspielen | `app/Services/Offline/OfflineReplayDispatcher.php` | Führt eine gespeicherte Anfrage als eine bestimmte Person aus |
| Eingangsbuch | `app/Services/Offline/OfflineSubmissionService.php`, Modell `OfflineSubmission`, Tabelle `offline_submissions` | Annehmen, genau einmal ausführen, Stand festhalten |
| Erfassungsnachweis | `app/Services/Offline/OfflineCaptureGrant.php` | Belegt Person + Gerät + Zeitfenster |
| Erfassungszeit | `app/Support/CapturedTime.php` | „Jetzt“ der Erfassung statt der Übertragung |
| Live-Schutz | `app/Http/Middleware/IdempotentClientWrite.php` | Dieselbe Kennung live zweimal → gespeicherte Antwort |
| Endpunkte | `app/Http/Controllers/App/AppOfflineController.php`, `routes/app.php` | siehe unten |

### Endpunkte

| Endpunkt | Anmeldung | Zweck |
|---|---|---|
| `GET /api/app/offline/grant` | Sitzung + Gerät | Erfassungsnachweis für diese Person auf diesem Gerät, Serverzeit, Katalog der Eingaben |
| `POST /api/app/offline/prefetch` | Sitzung | Bis zu 40 Lese-Wege in einer Anfrage, je Weg `status` + `body`; nach 20 s kommt der Rest als `pending` zurück |
| `POST /api/app/offline/submissions` | **nur Gerät** (`X-Hub-Device`) | Eine nachgereichte Eingabe: `client_uuid`, `method`, `path`, `payload`, `captured_at`, `grant`, optional `files[<feld>]` (dann `payload` als JSON-Text) |
| `POST /api/app/offline/status` | nur Gerät | Stand früherer Eingaben dieses Geräts (`client_uuids[]`); stößt nebenbei offene erneut an |

Die Antwort auf `submissions` bedeutet bei `success: true`: **Der Hub hat die Eingabe sicher.** Das
Gerät darf sie aus der Warteschlange nehmen. Ob sie fachlich durchging, steht in `submission.status`.

### Wer darf im Namen von wem übertragen?

Nachgereicht wird ohne Sitzung — sonst lägen Eingaben auf einem geteilten iPad, bis dieselbe Kollegin
sich wieder anmeldet. Zwei Nachweise ersetzen die Sitzung:

1. **Gerätegeheimnis** (`X-Hub-Device`, Gerätevertrauen): Die Anfrage kommt von einem freigeschalteten,
   nicht entzogenen Gerät.
2. **Erfassungsnachweis**: Bei jeder Online-Anmeldung holt die App einen signierten Nachweis
   (`v1.<user>.<gerät>.<von>.<bis>.<hmac>`, gültig 7 Tage) und hängt ihn an jede Eingabe. Der Hub
   prüft Signatur, Gerät und dass `captured_at` im Fenster liegt (10 Minuten Toleranz für Geräteuhren).

Ein Gerät kann damit nur für Personen übertragen, die dort wirklich angemeldet waren, und nur für den
Zeitraum danach. Die Rechte der Person werden beim Nachspielen **zum Zeitpunkt der Übertragung**
geprüft; ein inzwischen archiviertes Konto oder ein entzogenes Recht führt zur Ablehnung mit Grund.

### Was beim Nachspielen läuft und was nicht

Der Dispatcher löst die Route auf, setzt die Person als angemeldet und führt den Controller aus.
Von den Middlewares der Route laufen nur die, die über den Zugriff entscheiden
(`OfflineReplayDispatcher::ACCESS_MIDDLEWARE`): `can:`-Rechte, `check.hub`, `check.admin`,
Missbrauchs-Sperren, Standort-Bindung. Session, CSRF, Anfragebremse, PIN-Bestätigung und die
Gerätebindung der Sitzung entfallen — sie hängen an einer Browser-Sitzung.

!!! danger "Eine Route ohne eigene Zugriffsprüfung gehört nicht in einen Katalog"
    Beim Nachspielen gibt es kein `auth` als Rückfallebene. `OfflineActionCatalogTest` bricht, wenn
    ein Katalog-Eintrag auf eine Route ohne `can:` bzw. `check.hub` zeigt oder die Route nicht mehr
    existiert.

### Stände einer Eingabe

| Stand | Bedeutung | Wer handelt |
|---|---|---|
| `received` | angekommen, noch nicht ausgeführt | Hub |
| `waiting` | eine frühere Eingabe zum selben Termin ist noch offen oder abgelehnt | Hub, sobald die frühere erledigt ist |
| `applied` | ausgeführt | — |
| `attention` | ausgeführt, aber mit Hinweis (Formular gespeichert, Vertrag nicht angelegt: `contract_error`) | Büro/Leitung |
| `rejected` | fachlich abgelehnt (4xx) oder nach 8 technischen Versuchen | Büro/Leitung |
| `failed` | technisch gescheitert (5xx, 423, 429) | Hub versucht erneut (`RetryOfflineSubmissionJob`, 1/2/4 … 60 Minuten) |
| `discarded` | verworfen | — |

**Reihenfolge:** Eingaben mit gleichem `sequence_key` (`appointment:<id>` bzw. `client:<id>`) laufen
in Erfassungsreihenfolge. Eine abgelehnte hält die späteren auf — sonst stünde auf der Seite eine
Ablehnung und darunter fünf Folgefehler. Wird sie verworfen oder gelingt sie beim erneuten Versuch,
laufen die wartenden nach.

**Verweise:** Braucht eine Eingabe eine ID, die erst eine frühere erzeugt (Foto zum gerade
gespeicherten Einstellungszettel), schreibt die App `@ref(<client_uuid>:<pfad.in.der.antwort>)` in Pfad
oder Body. Aufgelöst wird beim Ausführen aus der gespeicherten Antwort der früheren Eingabe.

### Schutz gegen doppeltes Senden — auch live

Die App schickt jede Eingabe mit `X-Client-Uuid`, live wie nachgereicht. `IdempotentClientWrite`
(an `web` und `api` angehängt) hält den Erfolg im selben Eingangsbuch fest (`channel = live`) und
antwortet auf eine Wiederholung mit der gespeicherten Antwort (`X-Client-Uuid-Replayed: 1`). Eine
abgelehnte Live-Eingabe (422) hinterlässt keinen Eintrag: Die Mitarbeiterin korrigiert und sendet
dieselbe Kennung erneut. Browser und ältere App-Builds senden keine Kennung und merken nichts.

Mit `X-Captured-At` darf die App live die Erfassungszeit mitgeben (höchstens 4 Stunden zurück) — für
Eingaben, die sie nach einem kurzen Aussetzer selbst noch über die Sitzung nachsendet.

### Erfassungszeit

`CapturedTime::now()` liefert während einer nachgereichten Eingabe den Moment am Gerät, sonst die
aktuelle Zeit. Umgestellt sind die Stellen, an denen der Moment fachlich oder rechtlich zählt:

| Stelle | Datei |
|---|---|
| Sitzungsstart und -ende (`created_at`) | `AppointmentSessionLog` (creating-Hook) |
| `submitted_at` der Einreichung (+ `received_at`) | `FormController::submit` |
| `accepted_at` von Einwilligungen und Rechtsdokumenten, **gültige Fassung am Erfassungstag** | `FormField::buildLegalDocumentSnapshot`, `buildConsentSnapshot` |
| Datumsregeln „heute oder später“ | `FormController::validateDateConstraints` |
| Datum in der Vertragsnummer, `signed_at`, `mandate_signed_at` | `ContractCreationService` |
| Zeitstempel der Terminnotiz | `PhorestController::appendAppointmentNote` |
| genutzte Minuten der Extrazeit-Prüfung | `ExtraTimeDecisionService::review` |

Bewusst **nicht** umgestellt: `start_date` und `first_payment_date` des Vertrags (erster des
Folgemonats ab Übertragung) — eine Lastschrift lässt sich nicht rückwirkend anlegen.

Die App schickt die Erfassungszeit in **UTC**. Der Hub rechnet sie in Ortszeit um, bevor er etwas speichert
(`CapturedTime::during`, `AppOfflineController::store`, `IdempotentClientWrite`) — Eloquent formatiert nur und
rechnet nicht um, 16:53 Uhr stand sonst als 15:53 in der Datenbank.

!!! warning "Nie `Carbon::setTestNow()` dafür"
    Das verstellte auch Protokolle, Caches und Fristen des Hubs für die Dauer der Anfrage.

### Vorladen

Die App baut die Pfade selbst — so, wie ihre Seiten sie live abrufen — und holt sie über
`/api/app/offline/prefetch` für die Termine von heute und morgen. Der Hub kennt kein eigenes
„Tagespaket“: Jede Antwort ist die des echten Endpunkts, mit den Rechten und der Standort-Bindung der
angemeldeten Person. Die Tagesliste selbst kommt weiter über `GET /api/app/appointments` (Gerätetoken).

Fast jeder Lese-Weg der Terminansicht fragt Phorest live. Wie oft die App auffrischt, ist deshalb eine
Lastfrage und wird mit der App-Seite gemessen und festgelegt.

### In der App

Alles unter `ios/glatttHub/Offline/`:

| Baustein | Datei | Aufgabe |
|---|---|---|
| Gerätespeicher | `OfflineVault.swift` | Verschlüsselter Ordner `Application Support/offline-vault` (`completeFileProtection`, nicht im Backup). **Überlebt das Abmelden** — anders als `OfflineStore`. |
| Katalog und Nachweise | `OfflineCatalog.swift` | Antwort von `/offline/grant`: nachreichbare Wege (Muster mit `{platzhalter}`) und der Erfassungsnachweis je Person |
| Netzstatus | `NetworkMonitor.swift` | `NWPathMonitor` plus „Hub antwortet nicht“; `isOnline`, `offlineSince`, `onReconnect` |
| Warteschlange | `OfflineOutbox.swift` | Einträge mit Methode, Pfad, Body, Dateien, Erfasserin, Nachweis; sendet in Erfassungsreihenfolge, stoppt beim ersten Verbindungsfehler |
| Koordinator | `OfflineCoordinator.swift` | `write(...)`: live mit Kennung, sonst einreihen; `flush()`, `resume()`, `refreshGrant()` |
| Leiste | `OfflineBar.swift` | Entwurf 1 „Leiste oben“: hängt über `OfflineBarInset` an **jeder** `.hubPage(…)`, Liste als Blatt bzw. Popover |
| Lese-Speicher | `OfflineReadCache.swift` | Antworten der echten Endpunkte je Person (`cache/u<id>/`), Schlüssel = Pfad + sortierte Abfrage, 36 Stunden gültig, überlebt das Abmelden |
| Vorlade-Plan | `OfflinePrefetcher.swift` | Welche Lese-Wege je Termin, je Standort und je Formular vorab geholt werden |
| PIN ohne Netz | `OfflinePin.swift` | Prüfwert der PIN (PBKDF2) im Schlüsselbund, entsteht bei der Online-Anmeldung; gilt nur mit gültigem Erfassungsnachweis; fünf Fehlversuche sperren fünf Minuten |
| Übertragung | `HubSession` (Erweiterung am Dateiende) | `liveWrite` (Sitzung + `X-Client-Uuid`), `send` (ohne Sitzung, nur Gerätegeheimnis) |

**Regeln**

- Eine Seite schreibt über `container.offline.write(method, path, body:, subject:)` und wertet
  `WriteOutcome` aus: `.done` (live), `.queued` (liegt sicher in der Warteschlange — die Seite zeigt
  „wird übertragen“ und macht weiter), `.failed` (der Hub hat abgelehnt, Meldung zeigen),
  `.unavailable` (dieser Weg braucht Netz).
- Eingereiht wird nur, was im Katalog steht **und** wofür die angemeldete Person einen gültigen
  Nachweis hat. Den holt `refreshGrant()` nach jeder geladenen Navigation.
- Die Warteschlange gehört dem **Gerät**. `AppContainer.logout()` fasst sie nicht an; gesendet wird
  bei Rückkehr der Verbindung, beim Wechsel in den Vordergrund und alle 20 Sekunden, solange etwas
  wartet — auch ohne Anmeldung.
- 401/419/502/503/504 auf einen Live-Aufruf gelten als „nachreichen“, jede andere Antwort ist fachlich
  und geht an die Seite zurück.
- Vom Hub **abgelehnt** (`rejected`, `attention`) heißt: Der Hub hat die Eingabe, sie ist aus der
  Schlange, die Erfasserin sieht den Grund in der Liste. **Nicht angenommen** (403/422 am Eingang)
  heißt: Sie bleibt auf dem Gerät liegen und wird nicht erneut gesendet.

Tests: `ios/glatttHubTests/OfflineOutboxTests.swift`.

**Start und Anmeldung ohne Netz**

- `enterOfflineShell()` lädt die gesicherte Navigation selbst und setzt `isReady`. Bis 1.9.0 wartete sie auf
  `loadNavigation`, die erst bei `isReady` lädt — der Start ohne Netz endete immer auf dem Fehlerbild.
- Ist niemand angemeldet und kann sich hier jemand ohne Netz anmelden (`canLoginOffline`), erscheint die
  PIN-Seite statt des Fehlerbilds. Die Anmeldung setzt `offlineSession`; es gibt dann **keine Web-Sitzung**,
  `checkSession()` lässt das stehen. Kommt das Netz zurück, meldet `reconnectShell()` still am Hub an und lädt
  die Hülle.
- Das Menü der Person liegt dafür zusätzlich im Gerätespeicher (`navigation-u<id>`), weil `OfflineStore` beim
  Abmelden geleert wird.
- Prüfschalter `-glatttOffline` gilt auch für Hülle und Anmeldung. Prüfstände:
  `LaunchFlashUITests.testOfflineFallback` und `testOfflinePinLogin` (Schema „glatttHub UI“).

**Vorladen und Lesen ohne Netz**

- Auslöser: Die Terminseite hat die Tagesliste von **heute** geladen → `startPrefetch(today:branch:)`.
  Der Vorlader holt die Liste von morgen selbst, sichert beide im Gerätespeicher und arbeitet die Termine
  der Reihe nach ab (was als Nächstes ansteht zuerst), ein Sammelabruf je Termin.
- Takt: höchstens alle 15 Minuten ein Lauf; ein Stand von heute wird nach 30 Minuten aufgefrischt, einer
  von morgen nach 4 Stunden, Formulare und Zusatz-Services nach 2 Stunden. Lokal gemessen: etwa
  4 Sekunden je Termin am Hub, weil fast jeder Weg Phorest live fragt. Die Last in Prod ist nicht gemessen.
- Seiten lesen über `container.offline.json("GET", pfad, query:)` — gleiche Signatur wie `session.json`.
  Mit Netz live (und gesichert), ohne Netz aus dem Gerätespeicher; ein HTTP-Fehler (403, 404) wird nie
  durch einen alten Stand überdeckt. Umgestellt: Terminansicht, Einstellungszettel, Gesichtskarte,
  Qualitätskontrolle, Extrazeit.
- Der Plan (`OfflinePrefetchPlan`) muss zu den Aufrufen der Seiten passen: Was dort fehlt, ist ohne Netz
  leer. `OfflineReadCacheTests` hält die Schlüssel beider Seiten zusammen.
- **Kundenakte der Tageskundinnen:** Nach den Terminen holt der Vorlader je Kundin von heute und morgen
  (jede einmal) die Lese-Wege ihrer Registerkarten — `OfflinePrefetchPlan.clientRequests`: Stammdaten,
  Abos, Termine, Extrazeit, Verträge, Forderungen, Altverträge, Bewertungs-Abwahl; Formulare und
  Behandlungen stehen schon bei den Terminen. Die Übersicht (`GET /api/app/clients/{id}`) läuft über den
  Geräte-Zugang und liegt als Seiten-Stand. Aufgefrischt wird nach 4 Stunden. Die Registerkarten lesen über
  `container.offline.json`, sichern also auch jede Kundin, die man mit Netz geöffnet hat. Nachrichten,
  Anfragen und Kundenportal brauchen Netz; geschrieben wird in der Akte weiter nur live.
- **Seiten-Stände** (`OfflineCoordinator.keep` / `kept`, Dateien `keep-u<Person>-…` im `OfflineVault`):
  Startseite je Standort, Kundenübersicht und erste Seite der Kundenliste. Der ältere `OfflineStore` wird
  beim Abmelden geleert; greift bei einem Ausfall die Auto-Abmeldung, kommen diese Seiten nach der
  Anmeldung mit PIN aus dem Gerätespeicher (36 Stunden, je Person). Die Startseite lädt ohne Netz nicht
  erst in die Zeitlimits, wenn ein Stand steht.
- Nicht vorgeladen: Kassenstand der Kundin und die Prüfung „begleitete Beratung möglich?“ — ohne Netz
  zeigt die Terminansicht dort nichts an.
- Prüfstand: `LaunchFlashUITests.testOfflineAppointmentFromPrefetch`.

**Schreiben in der Terminansicht**

- An den Schreibstellen steht `container.offline.send(method, pfad, body:, subject:)` statt `session.json`.
  Live liefert es die Antwort des Hubs; ohne Netz `["success": true, "_queued": "<Kennung>"]` — die Seite macht
  weiter wie nach einem Erfolg, hat aber keine Server-Daten. Eine Ablehnung kommt wie gewohnt als `HubError.http`.
- Umgestellt: Termin beginnen, Check-in, Nicht kassiert, Notiz, Einstellungszettel (auch „zusammen behandelt“),
  Gesichtskarte, Qualitätskontrolle, Extrazeit, Termin beenden.
- **Fotos** gehen über `offline.upload(...)`. Wartet der Zettel bzw. Befund selbst noch, steht im Pfad ein Verweis
  (`OfflineCoordinator.ref(kennung, "data.0.id")` bzw. `"data.id"`); das Feld `appointment_id` sorgt am Hub für die
  Reihenfolge je Termin. Ein Pfad mit Verweis geht nie live raus, immer über die Warteschlange.
- **Gesicherten Stand nachziehen** (`patchCached`): Nach einer eingereihten Eingabe ändert die Seite auch den
  gesicherten Lese-Stand (Sitzung läuft, Sitzung beendet, Werte des Zettels, Befunde). Sonst zeigte die Seite beim
  erneuten Öffnen ohne Netz den Stand von vor dem Ausfall, obwohl die Eingabe in der Warteschlange liegt.
- **Beenden ohne Netz** sendet `settings_confirmed: true`: Die Rückfrage „Zettel fehlt“ kann der Hub ohne Netz
  nicht stellen. Pflicht-Gesichtskarte und Beratungsergebnis prüft er weiter beim Nachspielen — fehlt eins, landet
  das Beenden als abgelehnt auf der Seite „Offline-Eingänge“.
- **Marken:** Die Terminansicht zeigt „N Eingaben werden übertragen“, der Einstellungszettel Pfeile statt Haken
  an Zonen, deren Werte nur auf dem Gerät liegen.
- Weiter nur mit Netz: Übergabe an „Direkt behandeln“, Buchen, Verlegen, Absagen, Zusatz-Service, Fotos löschen.

!!! danger "Im Prüfstand nie an echten Terminen schreiben"
    Der lokale Hub hängt an der echten Phorest-API. Für die Strecke Warteschlange → Hub gibt es den Schalter
    `-glatttProbeOutbox` (Befund zu einem erfundenen Termin, `LaunchFlashUITests.testOutboxReachesTheHub`).

**Native Formulare** (`ios/glatttHub/Forms/Fill/`)

Die App füllt Formulare nativ aus, online wie offline (Jan, 31.12.2026); der Editor bleibt Web. Die Dateien bilden
die Web-Engine (`public/js/components/form-fill.js`) nach — derselbe Endpunkt `POST api/forms/{id}/submit` nimmt
beide an.

| Datei | Inhalt |
|---|---|
| `FormDefinition.swift` | Formular und Felder aus `GET api/forms/{id}` (tolerant gelesen), Schritte aus Überschriften, `layout` |
| `FormValue.swift` | Wertformen und Sichtbarkeit (`show_conditions`) |
| `FormText.swift` | Platzhalter `{{…}}`, Vorbelegung (`prefill_key`), Mini-Markdown |
| `FormRules.swift` | Pflicht, E-Mail, Datum (`date_constraints`), IBAN/BIC, Ja/Nein, Mitunterzeichner, Körperzonen |
| `FormSubmitRequest.swift` | Absende-Format, Unterschrift als SVG-Data-URL, Rabattrechnung fester Pakete |
| `FormFillModel.swift` | Laden, Zustand, Prüfen, Absenden über `offline.write` |
| `FormPriceState.swift`, `FormPriceField.swift` | Preisfeld: Preisliste, Paket, Rabatt, Gutscheine, Freunde werben, Summe |
| `FormFieldViews.swift`, `FormFillView.swift` | Feldarten, Unterschriftsfläche, „Eine Seite“ und „Schritt für Schritt“ |

- **Darstellung je Formular:** `forms.settings.app_layout` = `page` (Standard) oder `steps`, einstellbar im Editor
  (Reiter Zuordnung). Jede Überschrift beginnt einen Schritt; unter zwei Schritten gilt immer „Eine Seite“.
- **Nativ oder Web:** `FormFillModel.isNative(form)` — alle Feldarten bekannt und nativ gebaut. Sonst öffnet die
  Terminansicht die Web-Fassung (`EmbeddedFormView`). Stand 31.12.2026 trifft das nur noch **Upselling** aus der
  Terminansicht; es braucht damit weiter Netz.
- **Preisfeld** (`FormPriceState`, `FormPriceField`): Preise aus der Preistabelle
  `GET hub/contracts/price-table?branch_id=` — das Ergebnis von „calculate-price“ für alle Zonenzahlen in einem
  Abruf, je Standort vorgeladen. Feste Pakete rechnet die App (`FormPriceMath`, Spiegel von `PriceDiscount`),
  flexible nur der Hub (`flex-quote`; ohne Netz gilt das Standardangebot). Derselbe JSON-Wert steht in **jedem**
  Preisfeld, auch im versteckten — der Hub liest für Aktionsrabatt und Upselling das erste. Die Zahlungsart folgt
  aus dem sichtbaren Feld (`total_only` = Einmalzahlung). Aktionsrabatt aus `api/forms/promo-suggestion`
  (vorgeladen) ist vorgewählt. Gutscheine und „Freunde werben“ gehen nur mit Netz.
- **Neue Feldart im Web** = Fall in `FormFieldDef.Kind`, `FormRules`, `FormFieldViews` und Eintrag in
  `FormFillModel.nativeKinds`. Bis dahin fällt das Formular in der App auf die Web-Fassung zurück.
- **Absenden:** Body verschachtelt (`{"fields": {"<field_name>": "…"}, "client_id": …}`), ohne Dateien als JSON, mit
  Dateien multipart. Listen und Ja/Nein als JSON-Text, versteckte Felder gehen mit, Überschriften nicht.
- **Ohne Netz:** Formular und Kontext kommen aus dem Vorlade-Stand, die Einreichung samt Unterschrift liegt in der
  Warteschlange; die Terminansicht führt das Formular als erledigt.
- **Absende-Reihenfolge wie im Web:** Rechtsdokumente im Dialog-Modus (eins nach dem anderen, Haken erst nach dem
  Scrollen bis zum Ende) → Prüfung → Rückfrage „Kundendaten geändert“ (nur in diesem Formular oder in Phorest
  übernehmen, `PUT phorest/client/{id}`, ohne Netz eingereiht) → senden. Danach Entwurf löschen und geänderte
  Einwilligungen an Phorest zurückgeben.
- **Adresssuche** über `api/forms/address-search` (ab drei Zeichen, 300 ms), füllt die Zielfelder; ohne Netz bleibt
  es ein Textfeld mit Hinweis.
- **Entwurf:** „Entwurf speichern“ in der Fußleiste, Laden beim Öffnen; ohne Unterschrift und Dateien. Ohne Netz
  eingereiht, der gesicherte Stand wird sofort nachgezogen (`storeCached`).
- **Körperzonen:** Körpergrafik (`BodyZoneCatalog`, dieselben Bilder und Klickflächen wie im Einstellungszettel)
  über der Liste nach Körperregion.
- **Abweichungen vom Web (noch offen):** Upselling und die Umschlag-Aktion im Formularkopf sind nicht nativ.
  Dialog-Dokumente zählen in der Fußleiste nicht als fehlend. Beim Umschalten der Zahlungsart zieht der
  Preiswert mit (im Web bleibt er stehen).

Tests: `FormFillLogicTests` (Regeln gegen die Web-Engine), `FormFillSnapshotTests` (beide Darstellungen, iPhone und iPad).

#### Papierzettel nachtragen, Kasse, Laser-Wartung, Wissen (seit 01.01.2027)

- **Papierzettel nachtragen** (`TreatmentBackfillModel`): Sitzungsliste und Verlauf lesen über
  `offline.json` (vorgeladen mit den Terminen: `hub/treatment-settings/client/{id}/sessions`), „Sichern“
  geht über `offline.write` (`treatment.backfill`). Ohne Netz stellt die App die Rückfrage „schon
  erfasst?“ selbst aus den bekannten Zonen der Sitzung und vermerkt den Nachtrag im gesicherten Stand
  (`patchCached`), damit die Sitzung beim erneuten Öffnen nicht wieder als offen dasteht. Löschen und
  Korrigieren bleiben live.
- **Kasse** (`CashModel`): Der Monat liegt als Seiten-Stand auf dem Gerät (`keep`), der heutige Tag
  wird beim Öffnen der Seite über `offline.json` bereitgelegt (`hub/kasse/tag`). Bewegungen
  (`cash.movement`, auch mit Belegfoto) und der Abschluss (`cash.close`) werden ohne Netz eingereiht;
  Standort und Tag stehen im Body, der Hub rechnet wie live. Im Kassenbuch steht die Uhrzeit des
  Geräts (`CapturedTime` in `CashClosingService`). Eine eingereihte Bewegung erscheint sofort im
  Kassenbuch des Tages, lässt sich aber erst nach der Übertragung zurücknehmen. Lehnt der Hub den
  Abschluss ab (Tag schon abgeschlossen, Differenz ohne Erklärung), steht er bei den Offline-Eingängen.
- **Laser-Wartung** (`LaserMaintenanceModel`): Räume als Seiten-Stand, der Assistent je Gerät des
  Standorts wird beim Öffnen der Laser-Seite bereitgelegt (`hub/laser/api/maintenance/{laserId}`,
  höchstens alle vier Stunden). Ohne Netz zählt das Gerät den Countdown selbst; Start und Ende
  (`laser.maintenance.countdown`, `…countdown.done`), Fotos (`…photo`) und der Abschluss
  (`…complete`) werden in Erfassungsreihenfolge je Laser eingereiht. Der Hub rechnet den Countdown beim
  Nachspielen mit den Zeiten des Geräts (`CapturedTime` in `MaintenanceWizardService`), das Protokoll
  trägt den Tag der Wartung. **Die Prüfung der Schritte entfällt ohne Netz** — geprüft wird die ganze
  Wartung beim Übertragen. Lehnt der Hub ab (Rückfrage zu einem Zählerstand, fehlende Angabe), bleibt
  die Wartung mit allen Angaben und Fotos als Entwurf am Hub offen und steht bei den Offline-Eingängen. So entschieden von Jan am 01.01.2027 (statt die Wartung ohne Netz zu sperren).
  Felder und Schritt liegen solange am Gerät (`LaserMaintenanceLocal`); kommt das Netz mitten in der
  Wartung zurück, sendet die App erst die Warteschlange und schreibt die Felder dann in den Entwurf.
  Teile tauschen, Verwerfen und die Fehlermeldung brauchen weiter Netz.
- **Wissen** (`WissenModel`): Baum und Seiten lesen über `offline.json`; das Vorladen holt einmal am
  Tag den Baum und jede Seite daraus (in Stapeln zu 30, nach den Terminen und Kundenakten). Ohne Netz
  sucht die Suche nur in den Seitentiteln, Bilder und Videos der Seiten fehlen, „Gelesen“ und
  Rückmeldungen brauchen Netz.

**Wissen: nur Geändertes holen.** Der Baum nennt je Seite `updated` (jüngeres aus `updated_at` und
`published_at`). Beim Vorladen bestätigt die App unveränderte Kopien nur (`OfflineReadCache.renew`, der Inhalt
behält sein Abrufdatum in `content_at`) und holt, was neu oder geändert ist — spätestens nach sieben Tagen jede
Seite, weil eingebundene Inhalte (Klickanleitungen, Personen) sich ohne die Seite ändern. Gemessen am 01.01.2027
lokal: 316 Seiten kosten den Hub sonst rund 44 Sekunden und 2.600 Abfragen je Gerät und Tag.

**Kasse: zwei Schlüssel für den Monatsstand.** Ohne gewählten Standort sucht sich der Hub einen aus; der Stand
liegt deshalb unter dem Schlüssel des Standorts **und** unter dem der Anfrage (`cash-auto-…`). Sonst fände ein
Start ohne Netz ihn nicht (Befund aus `LaunchFlashUITests.testOfflineCashMovement`, 01.01.2027).

### Fallstricke

- **Neuer Schreibweg der App** = Eintrag im `OfflineActionCatalog`, sonst lässt er sich nicht
  einreihen. Wege, die Phorest live brauchen oder nicht wiederholbar sind (buchen, verlegen, absagen),
  gehören nicht hinein.
- **Dateien** liegen bis zur Ausführung unter `offline-submissions/<uuid>/` im Standard-Speicher und
  werden für das Nachspielen lokal bereitgestellt. Nach der Übertragung oder dem Verwerfen löscht der
  Hub sie; bei abgelehnten Eingaben bleiben sie für den erneuten Versuch liegen.
- **Queue in Tests** läuft synchron: Eine technisch gescheiterte Eingabe durchläuft dort sofort alle
  Versuche und endet als `rejected`.
- **`response_body`** wird ab 60.000 Zeichen gekürzt abgelegt; Verweise (`@ref`) auf Felder großer
  Antworten funktionieren dann nur für `id`.

### Upselling im nativen Formular

Das Upselling-Blatt (`UpsellingSheet.swift`) braucht weiter Netz — Grundlagen und Angebot rechnet nur der Hub
(`hub/upselling/context`, `/quote`). Die Unterlagen danach füllt die App seit 1.9.1 nativ aus; fällt das Netz
dazwischen aus, wird die Einreichung wie jede andere eingereiht.

- **Auswahl:** `FormUpselling` (in `FormSubmitRequest.swift`) liest dasselbe JSON wie `?upselling=` im Web
  (`UpsellingModel.signPayload`): Weg, ersetzter Vertrag, Zonen, Paket, Laufzeit, Rabatt.
- **Vorbelegung** wie `upsellApplyPrefill`/`upsellApplyPrice` in `form-fill.js`: `FormFillModel.applyUpselling`
  setzt die Zonen und die Antworten, die das passende Preisfeld sichtbar machen (Laufzeit bis 1 = Einmalzahlung);
  `FormPriceState.applyUpselling` wählt nach jedem Laden der Preise Paket und Rabatt — notfalls in einer anderen
  Preisliste. Zonen und Paket kommen nie aus einem alten Entwurf. Ein Rabatt, der nicht wählbar ist, wird nicht
  gesetzt. Mit geht `upselling[mode]` und bei „Ersetzen“ `upselling[contract_id]`; der Hub rechnet nach.
- **Terminansicht:** `AppointmentDetailModel.startForm` gibt die Auswahl nur dem Behandlungsvertrag mit.
- **Kundenprofil (ohne Termin):** `GET hub/upselling/unterlagen` antwortet der App mit JSON
  (`forms[{id,name,is_contract,is_sepa}]`, `selection`) statt weiterzuleiten. `UpsellingSigningModel` führt durch
  die Schritte, das SEPA-Mandat entfällt nach einem Vertrag mit Einmalzahlung (`nextIndex`). Kann die App eines
  der Formulare nicht, läuft die ganze Schrittfolge wie bisher eingebettet im Web.
- **Lücke:** Zwischen den Schritten gibt es im Kundenprofil-Weg kein „PDF ansehen“ / „per E-Mail senden“ wie im
  Ergebnis-Blatt der Terminansicht.

### Umschlag-Aktion im nativen Formular

Formulare mit dem Schalter `settings.promo_envelope.enabled` (die Kundeninformation) zeigen oben die drei
Umschläge — `ios/glatttHub/Forms/Fill/FormEnvelope.swift`, Nachbau von `public/js/components/promo-envelope.js`
über dieselben Endpunkte (`GET api/forms/promo-envelope`, `POST …/draw`). Ob die Kundin ziehen darf, entscheidet
allein `PromoEnvelopeService::status()`; hat sie schon einen Code, steht er als kurze Zeile da.

- Der Stand lädt im Hintergrund, das Formular wartet nicht darauf (die Kampagne kommt von der Website).
- **Ohne Netz gibt es keinen Umschlag** — Stand und Ziehung brauchen Hub und Website; die Karte bleibt weg und
  erscheint beim nächsten Öffnen mit Netz. Eingereiht wird die Ziehung bewusst nicht: Die Kundin soll ihren
  Gewinn sehen.
- Nur die Absage des Hubs (422) trägt einen Text für die Kundin; bei 401, 5xx oder ohne Antwort steht die
  eigene Meldung da, nie „Unauthenticated.“.
- In „Schritt für Schritt“ steht die Karte nur auf dem ersten Schritt; im Upselling-Vertrag nie.

### Ausfüllen ohne Termin (Formulare unter „Mehr“)

„Ausfüllen“ in der Formular-Akte öffnet `FormStandaloneFillView` (`ios/glatttHub/Forms/FormStandaloneFill.swift`)
statt der Web-Seite `/hub/forms/fill/{id}`:

- **Zeile über dem Formular:** Institut (Vorgabe: der in der App gewählte Standort) und „Kundin zuordnen“
  (Suche über `hub/clients/search`, wie im Web). Mit Zuordnung lädt das Formular neu und füllt ihre Daten vor —
  schon Eingetragenes geht dabei wie im Web verloren; ein Institutswechsel behält die Eingaben und lädt nur die
  Preise neu (`FormFillModel.changeBranch`).
- **Nach dem Absenden:** Ergebnis-Seite mit „PDF ansehen“ (wenn das Formular PDFs erlaubt) und „Fertig“; ohne
  Netz steht dort, dass die Einreichung übertragen wird, sobald wieder Netz da ist.
- **Rückfall:** Kann die App eine Feldart nicht, öffnet dieselbe Zuordnung die Web-Fassung (`webPath`).
- **Weiter Web:** der Editor und die Ansicht einer einzelnen Einreichung. „Per E-Mail senden“ fehlt auf der
  Ergebnis-Seite.

### Seite „Offline-Eingänge“ (Betrieb → Offline-Eingänge)

Arbeitsliste für alles, was der Hub beim Nachspielen nicht annehmen konnte (Entwurf 1 „Arbeitsliste und
Akte“, Jan 31.12.2026). Web in beiden Designs und nativ unter „Mehr“.

| Baustein | Datei |
|---|---|
| Seite, Daten, Schritte | `app/Http/Controllers/Hub/OfflineSubmissionsController.php` (`/hub/offline-submissions`, `/data?stack=`, `/{id}`, `/{id}/retry`, `/{id}/discard`) |
| Aufbereitung | `app/Services/Offline/OfflineInboxPresenter.php` — Zeile, Akte, Formularfelder mit ihrer Bezeichnung, Unterschriften getrennt |
| Web | `resources/views/hub/offline-submissions/index.blade.php`, `public/js/offline-submissions.js` |
| App | `ios/glatttHub/OfflineInbox/OfflineInboxModel.swift`, `OfflineInboxView.swift` (`NativeMorePage.offlineInbox`) |
| Recht | `manage_offline_submissions` (Migration `2026_12_31_110000_add_offline_submissions_permission`) |
| Mitteilung | Anlass `offline_submissions.needs_decision`, ausgelöst in `OfflineSubmissionService::classify()` bei „abgelehnt“ und „übertragen mit Hinweis“ |

- **Drei Stapel:** *Abgelehnt* (`rejected`, `attention`), *Wartet* (`received`, `waiting`, `failed`),
  *Übertragen* (`applied`, `discarded` der letzten 14 Tage). Gezeigt werden nur nachgereichte Eingaben
  (`channel = deferred`), nie die Live-Einträge des Doppel-Schutzes.
- **Schritte in der Akte:** „Erneut versuchen“ spielt die Eingabe noch einmal nach; „Von Hand erledigt“ und
  „Verwerfen“ schließen sie ohne Ausführung (`resolution` `manual` / `discarded`) und geben die wartenden
  Eingaben desselben Termins frei; „Hinweis gesehen“ (`acknowledged`) quittiert eine übertragene Eingabe mit
  Hinweis, etwa einen Vertrag, den der Hub nach der Einreichung nicht anlegen konnte.
- **Standort-Bindung:** Wer an Institute gebunden ist (`allowed_branch_ids`), sieht und bearbeitet nur deren
  Eingänge; fremde Akten antworten mit 404.
- **Fallstricke:** Die Dialog-Methode im Web heißt `openDetail()`, nie `open()` (fehlt die Komponente, wäre
  das `window.open`). Die App zeichnet die Unterschrift aus dem SVG der Einreichung selbst nach
  (`OfflineSignatureImage.parse`), weil UIKit kein SVG rastert; fremde Formate zeigen „Unterschrift liegt vor“.

### Tests

`tests/Feature/OfflineSubmissionTest.php` (Nachreichen, Nachweis, Reihenfolge, Rechte, Sammelabruf,
Live-Schutz), `tests/Feature/OfflineActionCatalogTest.php` (Kataloge zeigen auf echte Routen mit
Zugriffsprüfung, Erfassungszeit), `tests/Feature/OfflineInboxTest.php` (Stapel, Akte, Schritte, Recht,
Standort-Bindung), `ios/glatttHubTests/OfflineInboxSnapshotTests.swift`.

## Changelog

- **01.01.2027** — Kasse findet ihren Stand ohne gewählten Standort; Wissen lädt nur geänderte Seiten vor; Klickanleitungen App 32 und 33.

- **01.01.2027** — Papierzettel nachtragen, Kasse (Bewegungen, Abschluss), Laser-Wartung und Wissen
  ohne Netz. Keine Migration.

- **31.12.2026** — Begleitete Beratung ohne Fernseher: Folien auf dem iPad, Deck und Medien vorgeladen,
  Nachtrag über die Warteschlange.

- **31.12.2026** — Ausfüllen aus der Formular-Akte unter „Mehr“ nativ.
- **31.12.2026** — Umschlag-Aktion nativ im Formular.
- **31.12.2026** — Upselling nativ: Vorbelegung im Vertrag, Schrittfolge aus dem Kundenprofil.
- **31.12.2026** — Seite „Offline-Eingänge“ (Web beide Designs, nativ, Recht, Mitteilung).
- **31.12.2026** — Fundament am Hub: Eingangsbuch, Kataloge, Erfassungsnachweis, Erfassungszeit,
  Live-Schutz, Sammelabruf. Migration `2026_12_31_100000_create_offline_submissions_table`.
