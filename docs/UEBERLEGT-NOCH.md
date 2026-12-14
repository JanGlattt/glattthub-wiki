# Überlegt noch — Anrufliste für Beratungen ohne Abschluss, verpasste Termine und Reaktivierung

## Für Endanwender

Kundinnen, deren Beratung ohne Vertrag endete („überlegt noch“, „Folgetermin“, „Sonstiges“), waren
schon im Institut, der Melaninwert ist gemessen. Die Seite **Verkauf → Überlegt noch** sammelt sie,
damit das Institut sie anruft. Nach dem Anruf gibt es drei Wege: **Link per WhatsApp** (persönlicher
Link, mit dem die Kundin sich selbst ein neues Beratungsgespräch bucht), **Termin buchen** (direkt im
Buchungsfenster) oder **Nicht erreicht** (die Kundin kommt nach drei Tagen wieder nach oben, nach drei
Versuchen fällt sie aus der Liste). Der Termin bekommt in Phorest automatisch die Notiz „Überlegt noch
— erneutes Beratungsgespräch …“, damit die Beraterin vorher weiß, wen sie vor sich hat.

Seit dem 18.10.2026 stehen zwei weitere Gründe in derselben Liste. **Termin verpasst:** Wer zu einer
Beratung nicht erschienen ist, bekommt am nächsten Tag um 10 Uhr automatisch eine WhatsApp mit einem Link
für einen neuen Termin; bucht sie nicht, steht sie zwei Tage später zum Anrufen ganz oben (roter Chip).
**Reaktivierung:** Kundinnen mit einer Beratung im Vorjahr ohne Vertrag stehen in einem eigenen Reiter —
nur an freigegebenen Standorten und nur mit Werbeeinwilligung. Dort wird nicht angerufen, sondern
angekreuzt und der Link an die Auswahl geschickt.

Seit dem 14.12.2026 gibt es außerdem **Nachfassen ohne Anruf**: „Alle anschreiben“ über der offenen Liste
schickt allen Kundinnen des Instituts mit einer Beratung ohne Abschluss eine WhatsApp mit ihrem
Buchungslink — jede bekommt sie höchstens einmal, mit dem Text passend zu ihrer Beratung (mit oder ohne
Probebehandlung). Für eine einzelne Kundin gibt es denselben Knopf in der Zeile.

Damit die Liste auch nach der Umstellung auf den Hub gefüllt bleibt, fragt **„Termin beenden“** bei
Beratungsterminen das Ergebnis der Beratung als Pflicht ab; ein Vertrag im Termin wird automatisch als
„Vertrag abgeschlossen“ erfasst.

!!! nutzerhandbuch "Bedienung: Verkauf 5 – Überlegt noch"
    [https://hilfe.hub.glattt.com/verkauf/5/](https://hilfe.hub.glattt.com/verkauf/5/) · in der App:
    [App 27 – Überlegt noch in der App](https://hilfe.hub.glattt.com/app/27/) · Ergebnis beim Beenden:
    [Terminansicht 6](https://hilfe.hub.glattt.com/terminansicht/6/)

## Für Entwickler

!!! info "Menü seit 15.11.2026"
    Die Admin-Einstellungen (Vorlagen für „Überlegt noch“, „Termin verpasst“, „Reaktivierung“, „Nicht bestätigt“) öffnen sich aus **Betrieb → Kundennachrichten**, je Nachricht mit eigenem Schalter je Standort. Siehe [Kundennachrichten](KUNDENNACHRICHTEN.md).

### Vierter Grund: „Nicht bestätigt“ (seit 15.11.2026)

Storniert der Hub einen Termin, weil die [Terminbestätigung](TERMINERINNERUNGEN.md#terminbestatigung-mit-frist-seit-15112026)
bis zur Frist ausblieb, legt `AppointmentConfirmationService::followUp()` sofort einen Fall mit
`reason = unconfirmed` an (`outcome = unconfirmed`, „nicht bestätigt“) und verschickt über
`StillConsideringLinkSender::sendAutomatic()` die Nachricht mit dem Buchungslink — WhatsApp-Vorlage
und E-Mail stehen je Standort im Admin „Überlegt noch“, Abschnitt „Nicht bestätigt“
(`unconfirmed_template_id`, `unconfirmed_variable_mapping`, `unconfirmed_email_subject/_body`;
zusätzliche Platzhalter Termin-Datum und -Uhrzeit). Ohne Buchung steht der Fall nach
`MISSED_CALL_AFTER_DAYS` Tagen zum Anrufen an. Je Kundin bleibt es bei höchstens einem laufenden Fall.

### Absicht und Entscheidungen (Jan, 17.10.2026)

- **Keine Automatik.** Der Anruf kommt zuerst, die WhatsApp hängt am Anruf („ich schick dir gleich
  den Link“). Darum prüft der Link-Versand keine Marketing-Einwilligung — es ist eine angefragte
  Service-Nachricht (eine Zeile in `StillConsideringLinkSender::blockers()`, falls sich das ändert).
- Liste ab Beratungen vom 01.01.2026, laufend; neue Fälle zwei Tage nach dem Gespräch.
- Wiedervorlage nach „nicht erreicht“ drei Tage, Schluss nach drei Versuchen; Link sieben Tage gültig.
- Institute rufen an (Recht `manage_still_considering`, Datensichtbarkeit Standort).
- Entwurf 1 „Anrufliste mit Ergebnis-Blatt“, Web und App.

### Welle 2: Termin verpasst und Reaktivierung (Jan, 18.10.2026)

Entwurf 1 „Ein Stapel, Grund als Chip“: `still_considering_cases.reason` = `considering` | `missed` |
`reactivation`; Fälle ohne Beratungsprotokoll tragen statt `consultation_record_id` den Phorest-Termin
(`source_appointment_id`). Je Kundin gibt es höchstens einen laufenden Fall, egal aus welchem Grund.

**Termin verpasst** (`StillConsideringService::createMissedCases()`): Beratungs-Service in
`stats_historic_appointments` der letzten drei Tage mit `state = BOOKED` und `activation_state = ACTIVE`.
Ausgeschlossen, weil die Kundin da war oder selbst abgesagt hat: Start im Hub (`appointment_session_logs`),
Beratungsergebnis zum Termin, Selfservice-Absage (`upcoming_appointments.client_cancelled_at` — die Absage
verschiebt nur in die Absage-Spalte, der Termin bleibt aktiv), jeder andere wahrgenommene Termin der Kundin
ab dem Tag (`CHECKED_IN`/`PAID`, etwa die Behandlung bei Beratung + Behandlung), Vertrag, offener Termin.

!!! note "Online und offline zählen gleich"
    Unterschieden wird über die beiden Beratungs-Services (`consultation_services.is_online`: „Nur gratis
    Beratungsgespräch“ online, „..Beratungsgespräch“ offline) — nie über die Phorest-Quelle (Jan,
    18.10.2026). Der Fall trägt `booking_source` = `online`/`offline`, die Phorest-Notiz nennt
    „Online-Beratung“ bzw. „Offline-Beratung“.

Der Tageslauf `still-considering:daily` (10:00, Cron `/api/cron/still-considering-daily`) schickt an
Standorten mit „Automatisch nachfassen“ (`missed_enabled`) für Termine von gestern/vorgestern den Link
(`StillConsideringLinkSender::sendAutomatic()`): WhatsApp-Vorlage „Termin verpasst“, sonst E-Mail. Der Fall
bleibt `open` mit `next_call_on` in zwei Tagen; geht nichts raus oder ist das Nachfassen aus, ist er sofort
fällig. Die Phorest-Notiz beginnt mit „Termin verpasst — neues Beratungsgespräch …“.

**Reaktivierung** (`createReactivationCases()`): letzte wahrgenommene Beratung 2025, danach kein Termin,
nie ein Vertrag (jeder Status), nichts gebucht — nur für freigegebene Standorte (`reactivation_enabled`,
Wellen). Die Werbeeinwilligung (WhatsApp = `smsMarketingConsent`, E-Mail = `emailMarketingConsent`) prüft
`CheckStillConsideringConsentJob` je Fall in Phorest (`consent_*`) — `client_statistics` führt sie nicht.
Sichtbar ist nur, wer eingewilligt hat oder noch geprüft wird. Versand gesammelt über
`POST hub/ueberlegt-noch/reaktivierung/senden` (höchstens 50, je Fall `SendStillConsideringLinkJob`,
Einwilligung vor jeder Nachricht live).

### Nachfassen per Sammelknopf (Jan, 14.12.2026)

Die Leitung Hannover hat zwei WhatsApp-Texte geliefert, mit denen Kundinnen nach einer Beratung ohne
Abschluss angeschrieben werden — **ohne vorherigen Anruf**. Über der offenen Liste steht dafür „Alle
anschreiben (N)“ (gilt für das im Standortfilter gewählte Institut, sonst für alle sichtbaren), dazu
„Nachfassen“ in jeder Zeile bzw. „Nachfassen per WhatsApp“ in der Akte der App. Beides fragt vorher nach.

| Regel | Umsetzung |
|---|---|
| je Kundin höchstens einmal | `still_considering_cases.nudge_sent_at`; geprüft in Abfrage, Job und Sender |
| zwei Texte nach dem Datum der Beratung | ab `StillConsideringCase::NUDGE_TRIAL_FROM` (13.11.2026) „mit Probebehandlung“ (`nudge_trial_template_id`), davor „ohne Probebehandlung“ (`nudge_template_id`) — `nudgeVariant()`, `StillConsideringSetting::nudgeTemplateFor()` |
| Platzhalter | fest für alle zehn Vorlagen (`NUDGE_VARIABLE_MAPPING`): `{{1}}` Vorname, `{{2}}` Datum der Beratung, `{{3}}` Buchungs-Token im Knopf `https://hub.glattt.com/shared/booking/{{3}}` |
| wer anschreibbar ist | `reason = considering`, `status = open`, noch nie nachgefasst, nicht in den letzten 30 Minuten eingereiht, Handynummer in `client_statistics`, Vorlage der Variante hinterlegt und „WhatsApp aktiv“ — `StillConsideringService::nudgeable()` / `nudgeCandidates()` (eine Regel für Zähler, Zeilen-Knopf und Versand) |
| Sammelversand | `POST hub/ueberlegt-noch/nachfassen/senden` (optional `branch_id`), höchstens 100 je Klick (`NUDGE_BULK_MAX`), jüngste Beratung zuerst, je Kundin ein `SendStillConsideringNudgeJob` (Queue `default`, 3 Sekunden gestaffelt); Antwort mit `queued`, `remaining`, `not_approved` |
| einzelne Kundin | `POST hub/ueberlegt-noch/{case}/nachfassen` — synchron, Antwort wie die übrigen Zeilen-Aktionen |
| danach | Status „Link geschickt“, `link_*` wie nach einem Link, Wiedervorlage am Ablauftag; Ereignis `nudge_sent` (Variante, Vorlage) bzw. `nudge_failed` (Grund); Phorest-Notiz „Ohne Anruf per WhatsApp nachgefasst am … von …“ |

`data` liefert dafür den Block `nudge` (`ready`, `trial`, `plain`, `by_branch`, `configured`, `bulk_max`,
`trial_from`, `requires_consent`) und je Zeile `nudgeable`, `nudge_sent_at`, `nudge_variant(_label)`.

!!! warning "Meta-Freigabe"
    Die Vorlagen sind als *marketing* eingereicht. Solange Meta sie nicht genehmigt hat, meldet der
    Einzelknopf „Vorlage noch nicht von Meta genehmigt“ (kein Link, `nudge_sent_at` bleibt leer) und der
    Sammelknopf reiht nichts ein. Im Admin steht die hinterlegte Vorlage bis dahin mit dem Zusatz „noch
    nicht von Meta genehmigt“ in der Auswahl.

!!! warning "Einwilligung — offene Entscheidung"
    `StillConsideringLinkSender::NUDGE_REQUIRES_CONSENT` steht auf `false`: wie beim Link nach dem Anruf
    wird keine Marketing-Einwilligung geprüft. Auf `true` gestellt, prüft `nudgeBlocker()` vor jedem
    Versand live die SMS-Marketing-Einwilligung in Phorest. Das ist die einzige Stelle.

Die bestehende Vorlage für den Link **nach** dem Anruf („wie gerade besprochen …“, `template_id`) bleibt
unverändert. Deshalb ist der Sammelversand eine eigene Job-Klasse: Ein Worker mit altem Code würde über
den Link-Job genau diese Nachricht an nie angerufene Kundinnen schicken.

Admin: Abschnitt „Nachfassen ohne Anruf (Sammelknopf)“ in **Überlegt noch** (zwei Vorlagen je Standort).
In „Kundennachrichten“ zählt die Nachricht unter „Überlegt noch“ mit, eine eigene Karte gibt es nicht.

### No-Show-Aktion Oktober 2026 (Jan, 28.10.2026)

Einmalige E-Mail an jede Kundin, die im Oktober 2026 ihr Beratungsgespräch verpasst hat: persönlicher
Buchungslink (Slots wie auf der Website, nur bis 31.10.) und das Angebot **„erste Zahlung im glatttPaket
gratis“** bei Abschluss. Wortlaut immer „erste Zahlung“, nie „Rate“.

- **Wer:** dieselbe Regel wie „Termin verpasst“ — `StillConsideringService::missedConsultations(von, bis)`
  (seit 28.10.2026 die gemeinsame Abfrage, `createMissedCases()` nutzt sie auch), Zeitraum 01.10.–gestern,
  ohne Vertrag, ohne neuen gebuchten Termin. **Zusätzlich raus** (Jan, 28.10.2026): wer nach dem No-Show
  irgendeinen Termin gebucht hat — WhatsApp-Link, Institut oder Website, egal ob erschienen, wieder nicht
  erschienen oder abgesagt (`rebookedSince()`: spätere Einträge in `stats_historic_appointments` und
  `upcoming_appointments`, gebuchter „Termin verpasst“-Fall, eingelöster Nachfass-Link). `collect()` prüft vor
  jedem Lauf neu und setzt nicht mehr passende offene Empfängerinnen auf `skipped`. Lücke: Termine weiter als
  30 Tage voraus kennt der Hub nicht.
- **Einwilligung:** bewusst **nicht** geprüft — Entscheidung der Geschäftsführung, sie trägt das Risiko.
  Wer am Folgetag schon die automatische WhatsApp bekam, bekommt die Mail trotzdem (in Kauf genommen).
- **Link:** `booking_share_tokens` mit `source = noshow_promo`, `max_date = 2026-11-01` (exklusiv),
  `expires_at` 31.10. 23:59. `booking_note` beginnt mit **„AKTION: ERSTE ZAHLUNG IM GLATTTPAKET GRATIS“** und
  landet über `noteFor()` ganz vorne in der Phorest-Terminnotiz — so sieht das Institut im Gespräch, dass die
  erste Zahlung entfällt. Die Buchungsseite zeigt dann das Aktionsbanner (`booking-promo-banner`) und in der
  Bestätigung den Hinweis.
- **Versand:** `NoShowPromoMail` (Entwurf B „Geschenk-Karte“) über den Standard-Absender `no.reply@glattt.com`,
  landet im E-Mail-Protokoll. Je Kundin eine Zeile in `promo_mail_recipients` (Status, Öffnung, Link).
- **Auslösen:** `bash scripts/promo-noshow.sh prod preview|test <adresse>|send|report` (Jans Terminal, Cron-Token
  aus dem Secret Manager) → `POST /api/cron/noshow-promo` → `promo:noshow-oktober`. Kein Scheduler-Job.
- **Messung:** verschickt → geöffnet (Pixel `/shared/aktion/{tracking}/o.gif`, nur Richtwert wegen Apple Mail)
  → Link aufgerufen (`accessed_at`) → gebucht (`booked_at`) → Vertrag (Kunden-ID, nach Versand).
- **Offen:** Die erste Zahlung entfällt nicht automatisch am Vertrag — das Institut bzw. Büro setzt sie
  anhand der Terminnotiz um.

### Datenmodell

| Tabelle | Inhalt |
|---|---|
| `still_considering_cases` | je Kundin ein Fall zur letzten Beratung ohne Abschluss: `status` (`open`, `link_sent`, `booked`, `declined`, `unreachable`, `closed`), `close_reason` (`contract`, `appointment`, `new_consultation`), `attempts`, `next_call_on`, Link (`link_token_id`, `link_channel`, `link_expires_at`), Buchung (`booked_via` = `link`/`hub`/`manual`), `note_pending_since`/`note_written_at`, `contract_id` (Erfolg auch nach der Buchung) |
| `still_considering_events` | Verlauf: Ergebnis, Link, Notiz, Selbstbuchung, Abschluss, nachgetragene Notiz |
| `still_considering_settings` | je Standort Superchat-Kanal + Vorlage + Platzhalter, E-Mail-Text, `campaign_note` (Aktion für die Notiz); seit Welle 2 je Grund `missed_*` / `reactivation_*` (Schalter, Vorlage, Platzhalter, E-Mail); seit 14.12.2026 `nudge_template_*` / `nudge_trial_template_*` (Nachfassen ohne/mit Probebehandlung) |
| `booking_share_tokens.booking_note` | Phorest-Notiz, die eine Selbstbuchung über den Link mitschreibt (`source = still_considering`) |

### Services und Endpunkte

- `StillConsideringService` — einzige Stelle für Anlegen/Schließen (`refresh()`, beim Laden der Seite
  höchstens alle 10 Minuten, dazu der Tageslauf um 10:00), Ergebnisse, Notiz-Text (`bookingNote()`), Buchung aus
  Hub (`bookedFromHub`) und Link (`bookedFromLink`, aus `BookingShareToken::markBooked()`),
  `writePendingNotes()` (läuft nach jedem `sync:upcoming-appointments`).
- `StillConsideringLinkSender` — Token (Modus `new`, Beratungs-Service des Standorts, Slots wie auf der
  Website), WhatsApp-Vorlage über `WhatsappTemplateSender`, E-Mail `StillConsideringLinkMail`.
- Web und App (`hub/ueberlegt-noch/…`, Gate `manage_still_considering`): `data` (`?refresh=1`),
  `{case}/ergebnis` (`booked|unreachable|declined`), `{case}/notiz`, `{case}/link` (`whatsapp|email`),
  `{case}/kanaele`, `{case}/wieder-oeffnen`, seit 14.12.2026 `nachfassen/senden` und `{case}/nachfassen`.
- Buchung aus der Liste: `hub/booking/api/book` mit `still_considering_case_id` — Notiz davor, Fall
  abgehakt. Web öffnet das Buchungsfenster der Terminübersicht per `open-appointment-booking` mit
  Vorauswahl; die App den Slot-Finder mit `BookingTarget.stillConsideringCaseId`. Beide bieten
  „Termin an anderem Gerät bereits gebucht“ (Ergebnis `booked`, Notiz wird nachgeschrieben).

### Beratungsergebnis beim Termin-Ende

`AppointmentConsultationOutcome` entscheidet: Termin mit aktivem Beratungs-Service (auch Beratung +
Behandlung) → ohne Vertrag Pflichtauswahl aus vier Optionen, mit Vertrag (Formular-Einreichung am Termin
→ `contracts.form_submission_id`) automatisch `contract_signed` (Zahlungsart, Ganzkörper aus dem Vertrag),
schon erfasst → keine Frage. Status: `GET /phorest/appointment/{b}/{a}/consultation-outcome`; gespeichert
wird über den Notiz-Endpunkt (`consultation_outcome`). Die Terminnotiz ist die Notiz des Ergebnisses,
`EnsurePhorestAppointmentNoteJob` wacht wie auf der Institutsseite.

!!! warning "Ältere App-Builds"
    Die Pflicht greift nur mit `consultation_outcome_supported: true` (Web und App ab dem Build mit der
    Frage). Ältere Builds beenden weiter ohne Frage — erst `IOS_APP_MIN_VERSION` anheben, bevor das
    serverseitig erzwungen wird.

### Relevante Dateien

`app/Services/StillConsidering/*`, `app/Services/Consultation/AppointmentConsultationOutcome.php`,
`app/Http/Controllers/StillConsideringController.php`, `resources/views/hub/still-considering/*`,
`public/js/still-considering.js`, Admin `app/Filament/Resources/StillConsideringSettings/*`,
iOS `glatttHub/StillConsidering/*`, Tests `StillConsideringTest`, `StillConsideringNudgeTest`,
`AppointmentConsultationOutcomeTest`, `StillConsideringSnapshotTests`.

## Changelog

- **14.12.2026** — Nachfassen per Sammelknopf: „Alle anschreiben“ je Institut und „Nachfassen“ je Zeile
  (Web + App), WhatsApp ohne Anruf, je Kundin einmal, zwei Texte nach dem Stichtag 13.11.2026.

- **28.10.2026** — No-Show-Aktion Oktober: Aktions-Mail mit Buchungslink bis 31.10., „erste Zahlung gratis“ in der Terminnotiz; gemeinsame Abfrage `missedConsultations()`.
- **18.10.2026** — Welle 2: „Termin verpasst“ (automatische WhatsApp am Folgetag, nach zwei Tagen
  anrufen) und Reiter „Reaktivierung“ (Einwilligung, Sammelversand), Web und App; Tageslauf 10:00.
- **17.10.2026** — Seite „Überlegt noch“ (Web + nativ), Buchungslink, Phorest-Notiz, Admin-Vorlagen;
  Beratungsergebnis beim „Termin beenden“ (Web + App), Verkauf automatisch aus dem Vertrag.
