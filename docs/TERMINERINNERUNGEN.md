# Terminerinnerungen (Automatisierung)

Automatische Erinnerungen vor Terminen — per **WhatsApp** (Superchat,
Meta-Template), **SMS** (Twilio, Absender „glattt" statt Telefonnummer) oder
**E-Mail**, mit persönlichem Link zum **Bestätigen, Verlegen oder Absagen**.
Die Kanal-Reihenfolge ist je Erinnerungsstufe frei wählbar (z.B. WhatsApp →
SMS → E-Mail). Konfigurierbar je Terminart × Standort mit beliebig vielen
Erinnerungsstufen (z.B. 7 Tage und 1 Tag vorher). Diese Seite beschreibt
**Fachregeln, Datenfluss, Klassen, Entscheidungen und Betrieb**; die Bedienung
im Admin-Panel steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Admin 4 – Erinnerungen und WhatsApp"
    [hilfe.hub.glattt.com/admin/4/](https://hilfe.hub.glattt.com/admin/4/) — Erinnerungsregeln und
    -stufen anlegen, Kanäle und Vorlagen wählen, Protokolle und Einwilligungen prüfen.

    Angrenzend: [Betrieb 2 – Ein Institut pflegen](https://hilfe.hub.glattt.com/betrieb/2/)
    (Kontaktdaten des Standorts für Fuß und Platzhalter) und
    [Kundenverwaltung 5 – Nachrichten & Kundenservice](https://hilfe.hub.glattt.com/kundenverwaltung/5/)
    (was bei der Kundin ankam).

---

## Für Anwender — Überblick

**Was die Automatisierung leistet.** Vor jedem gebuchten Termin schickt der Hub der Kundin von
selbst eine Erinnerung — über den ersten Kanal, der für sie möglich ist, mit einem persönlichen
Link, über den sie den Termin bestätigen, verlegen oder absagen kann. Welche Termine welche
Nachricht bekommen, steuern **Regeln** je Standort und Terminart mit beliebig vielen **Stufen**
(Vorlauf in Tagen); jede Stufe bringt ihre eigene Kanal-Reihenfolge, ihre WhatsApp-Vorlage, ihren
SMS-Text und ihre E-Mail aus Bausteinen mit. Ein Protokoll hält für jeden Termin fest, was
gesendet, übersprungen oder fehlgeschlagen ist.

**Grundsätze, die überall gelten:**

- **Eine Nachricht je Termin und Stufe, über genau einen Kanal** — der erste mögliche aus der
  eingestellten Reihenfolge; nicht aufgeführte Kanäle werden nie verwendet.
- **Ohne Einwilligung kein Versand.** Quelle ist immer das Phorest-Kundenprofil
  („SMS-Terminerinnerung" für WhatsApp und SMS, „E-Mail-Terminerinnerung" für Mail).
- **Je Termin greift genau eine Regel** — die spezifischste (Standort + Terminart vor Standort vor
  Terminart vor „alle").
- **Der Link ist persönlich und frisch:** Jede Stufe erzeugt einen neuen Link und entwertet den
  alten; er gilt bis zum Terminbeginn.
- **Nichts scheitert still.** Kein möglicher Kanal, Fehlversand oder eine später von Twilio als
  unzustellbar gemeldete SMS erzeugt einen Protokolleintrag mit Grund — und bei Zustellfehlern
  eine Hub-Benachrichtigung ans Institut.
- **Der Testmodus probt den ganzen Ablauf,** ohne zu versenden.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Erinnerungsregeln und -stufen anlegen, Kanäle und Vorlagen wählen | Admin 4 |
| Protokoll lesen, Zustellung prüfen, Fehlversuch wiederholen | Admin 4 |
| Einwilligungen und Opt-in-Vormerke prüfen | Admin 4 |
| Kontaktdaten des Instituts pflegen (Fuß, Anrufen, WhatsApp) | Betrieb 2 |
| Was bei der Kundin ankam, im Kundenprofil nachsehen | Kundenverwaltung 5 |

---

## Für Entwickler

!!! info "Menü seit 15.11.2026"
    Regeln, Kanäle, Protokoll und Opt-in-Vormerke stehen nicht mehr einzeln im Admin-Menü, sondern öffnen sich aus **Betrieb → Kundennachrichten** (Karten „Terminbestätigung“, „Erinnerung mit Weg“, „Erinnerung an die Behandlung“). Der Superchat-Kanal je Standort wird dort unter „Standorte & Kanäle“ gepflegt; neue Platzhalter „Wegzeile“ und „Absendername“. Siehe [Kundennachrichten](KUNDENNACHRICHTEN.md).

!!! info "Seit 15.11.2026: Stufen einzeln ausschaltbar, Aktionszeile, Stichtag"
    Jede Stufe hat den Schalter „Stufe aktiv“ (`appointment_reminder_stages.enabled`). Neuer Platzhalter „Aktionszeile“
    (`promo_line`, in SMS und E-Mail `{{aktion}}`). Die Terminbestätigung mit Frist gilt nur für Buchungen ab dem
    Stichtag in `config/customer_messages.php`. Details: [Kundennachrichten](KUNDENNACHRICHTEN.md#ablauf-zur-probebehandlung-kontakt-vor-bgs-seit-15112026).

### Fachregeln: Auslöser, Kanäle, Voraussetzungen

- Vor jedem gebuchten Termin prüft der Hub alle 15 Minuten, ob eine
  Erinnerung fällig ist (Regeln siehe unten). Je Termin und Stufe wird
  **genau eine** Nachricht über **genau einen** Kanal versendet — der erste
  mögliche aus der an der Stufe eingestellten **Kanal-Reihenfolge**
  (WhatsApp/SMS/E-Mail, frei sortierbar). Ist ein Kanal blockiert (kein
  Consent, keine Nummer, kein Inhalt gepflegt …) **oder schlägt der Versand
  fehl**, rückt der nächste Kanal der Reihenfolge nach; nicht aufgeführte
  Kanäle werden nie verwendet. Ohne explizite Auswahl gilt das
  Bestandsverhalten (WhatsApp bevorzugt, E-Mail-Fallback).
- Voraussetzungen je Kanal:
    - **WhatsApp**: Mobilnummer im Phorest-Profil, Einwilligung
      **„SMS-Terminerinnerung"** (Phorest-Kundenprofil), ein konfigurierter
      Superchat-Kanal des Standorts und eine von Meta genehmigte Vorlage.
    - **SMS**: Mobilnummer + Einwilligung **„SMS-Terminerinnerung"** (gleicher
      Consent wie WhatsApp), Twilio muss konfiguriert sein und die Stufe
      braucht einen SMS-Text. SMS ist freier Text — keine Meta-Freigabe nötig.
      Beim Empfänger steht **„glattt"** als Absender (Alphanumeric Sender ID)
      statt einer Telefonnummer. **Einbahnstraße**: auf diese SMS kann nicht
      geantwortet werden — Bestätigen/Verlegen/Absagen läuft ausschließlich
      über den persönlichen Link.
    - **E-Mail**: E-Mail-Adresse + Einwilligung **„E-Mail-Terminerinnerung"**.
  Ist kein Kanal möglich, wird das im Protokoll sichtbar gemacht (kein
  stilles Scheitern).
- Jede Nachricht enthält einen persönlichen Link ins Selfservice-Modul.
  Der Kunde kann dort **bestätigen** (ein Klick), **verlegen** (neuen Slot
  wählen — der alte Termin wird automatisch storniert) oder **absagen**
  (mit Rückfrage-Stufe; der Termin wandert in Phorest in die Absage-Spalte des
  Instituts und das Institut wird benachrichtigt). Der Link gilt bis zum Terminbeginn; jede neue
  Erinnerungsstufe erzeugt einen frischen Link und entwertet den alten.
- Wird ein Termin storniert oder verlegt, verfallen ausstehende Erinnerungen
  automatisch; der neue Termin bekommt eigene — auch wenn er in Phorest verschoben
  wurde und seine `appointment_id` behalten hat (seit 02.11.2026, siehe Fallstrick unten).

### Terminbestätigung mit Frist (seit 15.11.2026)

Für Probebehandlungen und Beratungen kann eine Regel die **Bestätigung des Termins verlangen** (Jan,
15.11.2026): 72 Stunden vorher geht die Aufforderung raus, 48 Stunden vorher eine Nachfrage, und wer
bis 36 Stunden vorher nicht reagiert, verliert den Termin — er wird in Phorest storniert und der Slot
ist wieder online buchbar.

**Einrichten (Admin → Erinnerungen, Regel der Terminart „Beratung“):**

| Baustein | Einstellung |
|---|---|
| Stufe „72 Stunden vorher“ | Zweck **Bestätigung anfordern** — startet die Frist |
| Stufe „48 Stunden vorher“ | Zweck **Nachfrage, solange nicht bestätigt** (eigene Vorlage) |
| Stufe „3 Stunden vorher“ | Zweck **Erinnerung** (wie bisher) |
| Abschnitt „Terminbestätigung“ | Frist in Stunden (Standard 36), Text des Schnellantwort-Knopfs (Standard „Ich komme“), Schalter **automatisch stornieren** |
| Admin → Überlegt noch, Abschnitt „Nicht bestätigt“ | Vorlage und E-Mail für die Nachricht nach dem Storno |

Ohne den Schalter läuft alles mit (Aufforderung, Stand, Statistik), storniert wird aber nichts — so
lässt sich der Ablauf je Standort erst beobachten.

**Der ganze Ablauf an einer Stelle: Admin → Betrieb → „Ablauf Probebehandlung“** (`App\Filament\Pages\ConsultationFlow`,
seit 15.11.2026). Die fünf Schritte werden an drei Orten gepflegt (Beratungs-WhatsApp, Terminerinnerungen, Überlegt
noch); die Seite liest sie je Standort in der Reihenfolge, in der die Kundin sie erlebt — Danke und Gutschein,
Bestätigung anfordern, Nachfrage, Frist und Storno, Erinnerung mit Weg — mit Zeitpunkt, Vorlage, Kanälen und Stand
(eingerichtet / fehlt / aus, mit Grund) und einem Knopf zur richtigen Stelle. Der Schalter für den automatischen
Storno lässt sich dort direkt umlegen. Die Seite speichert nichts Eigenes (`ConsultationFlowOverview`); welche Regel
für einen Standort gilt, bestimmt dieselbe Auswahl wie beim Versand (`AppointmentReminderService::ruleFor()`).

**Fachregeln** (alle in `AppointmentConfirmationService`):

- **Kurzfristig gebucht = bestätigt.** Liegt zwischen Buchung (`upcoming_appointments.booked_at`,
  ersatzweise `first_seen_at`) und Termin weniger Vorlauf als die Aufforderungs-Stufe, bekommt der
  Besuch den Stand `not_required`; Aufforderung und Nachfrage werden als „übersprungen“ protokolliert.
- **Frist** = N Stunden vor dem Termin; fällt sie vor 9 oder ab 21 Uhr, läuft sie bis 9 Uhr am
  nächsten Morgen (`deadlineFor()`). Storniert wird nur zwischen 9 und 21 Uhr. Der Platzhalter
  „Frist der Terminbestätigung“ (`confirmation_deadline`, in SMS/E-Mail `{{bestaetigung_frist}}`)
  nennt die tatsächliche Uhrzeit, z. B. „Dienstag, 09:00 Uhr“.
- **Kanäle.** WhatsApp allein genügt. Ist WhatsApp nicht möglich oder schlägt fehl, bekommen **SMS
  und E-Mail beide** die Aufforderung (bei gewöhnlichen Erinnerungen bleibt es bei einer Nachricht).
  Ist die WhatsApp nach 60 Minuten nicht zugestellt (`CheckConfirmationDeliveryJob`, Superchat
  Analytics), gehen SMS und E-Mail nach. Aufforderung und Nachfrage teilen sich **einen Link** —
  der Klick auf die erste Nachricht gilt auch nach der Nachfrage noch.
- **Bestätigen** kann die Kundin per **Schnellantwort** in WhatsApp (eingehende Nachricht, deren Text
  dem Knopf entspricht — Emojis und Satzzeichen zählen nicht; Freitext bestätigt nicht und wird nur
  als „hat geantwortet“ vermerkt) oder über den **Link** (bestätigen, verlegen, absagen). Das
  **Institut** bestätigt in der Terminübersicht über das Menü an der Uhrzeit („Termin bestätigen“).
- **Absage der Kundin über den Link:** bis 24 Stunden vor dem Termin echter Storno in Phorest, danach
  Absage-Spalte des Instituts (siehe nächster Abschnitt).
- **Nie stornieren, wenn die Aufforderung niemanden erreicht hat** (keine Einwilligung, keine Nummer,
  alles fehlgeschlagen): Der Besuch bekommt den Stand `unreachable` und steht in der Terminübersicht
  als „Nicht erreicht — anrufen“.
- **Notiz in Phorest.** Vor dem Storno schreibt der Hub eine gestempelte Terminnotiz („Automatisch
  storniert: Termin nicht bestätigt bis … (Aufforderung am … per …)“) — vorher, weil stornierte Zeilen
  keine Notiz mehr annehmen; einmal je Besuch, ein Fehler bremst den Storno nicht. Kein Push ans Team.
- **Nach dem Storno** entsteht ein Fall „Nicht bestätigt“ in der Liste [Überlegt noch](UEBERLEGT-NOCH.md)
  (`StillConsideringCase::REASON_UNCONFIRMED`) und die Kundin bekommt sofort die Nachricht mit ihrem
  Link für einen neuen Termin (WhatsApp, sonst E-Mail); ohne Buchung steht sie nach zwei Tagen zum Anrufen an.

**Stand in der Terminübersicht.** `GET /phorest/appointment-reminder-status` liefert je Termin zusätzlich
`confirmation` (`state`, `deadline_label`, `via_label`, `can_confirm`); die Karte zeigt „Bestätigung
ausstehend“ (mit Frist im Tooltip), „Nicht erreicht — anrufen“ oder „Zugesagt“ (mit dem Weg der
Bestätigung). `POST /phorest/appointment-confirmation/confirm` trägt die Zusage des Instituts ein.
Die **App** bekommt denselben Stand als Feld `confirmation` je Termin in `GET /api/app/appointments`
(`AppAppointmentsService::day()`, außerhalb des Caches angehängt) und zeigt ihn als Zeile in der Terminkarte
mit dem Knopf „Bestätigen“ (auch als Wischen nach rechts); gespeichert wird über denselben POST.

**Mitzählen.** `appointment_confirmations` hält je Besuch und Termindatum den Stand (Frist, Kanäle der
Aufforderung, Weg und Kanal der Reaktion, Art der Absage, neue Buchung nach dem Storno),
`appointment_confirmation_events` jeden Schritt. Der Kanal der Reaktion kommt aus der Kennung am Link
(`?k=s` SMS, `?k=e` E-Mail), sonst aus dem Protokoll zum Link. Daraus rechnet die Statistik-Karte
**Terminbestätigung** (`termine.appointment-confirmations`, Seite „Zukünftige Beratungsgespräche“,
Export-Quelle `appointment-confirmations`): bestätigt (Schnellantwort/Link/Institut), verlegt, selbst
abgesagt, automatisch storniert, nicht erreicht, ausstehend, kurzfristig gebucht, Ø Stunden bis zur
Reaktion, neu belegte Slots, neue Buchung binnen sieben Tagen nach dem Storno (möglicher Fehlstorno)
und die Show-Rate bestätigter gegen kurzfristig gebuchte Termine.

**Ablauf im Takt.** `reminders:dispatch` (alle 15 Minuten) setzt zuerst die Fristen durch
(`enforceDeadlines()`: Abgleich mit dem Terminspiegel, Storno, „nicht erreicht“, Fehlstorno-Blick) und
plant danach die Nachrichten ein — kein eigener Scheduler-Job.

**Fallstricke.**

- Die Schnellantwort kommt als gewöhnliche WhatsApp-Nachricht mit dem Knopftext an (Jan, 15.11.2026);
  verglichen wird der Text der eingehenden Nachricht (`ProcessSuperchatWebhookJob::handleMessage()`).
- Vorlagen mit Schnellantwort-Knopf **und** Link legt Jan in Superchat an; der Hub kennt nur
  Vorlagen-ID und Platzhalter. Der Knopftext muss dem Feld an der Regel entsprechen.
- Ein vom Team stornierter oder verlegter Termin beendet den Stand als `obsolete` („vom Team
  geändert“) — er zählt nicht als Reaktion der Kundin.

### Absage über den Link: Absage-Spalte statt Storno (seit 13.10.2026)

!!! note "Seit 15.11.2026: bis 24 Stunden vorher echter Storno"
    Sagt die Kundin mindestens 24 Stunden vor dem Termin ab, wird der Termin in Phorest **storniert**
    (`BookingService::cancelOnly()`), damit der Slot wieder buchbar ist. Unter 24 Stunden gilt
    weiter die Absage-Spalte wie unten beschrieben (`AppointmentConfirmationService::clientCancelKind()`).


Sagt die Kundin über den Erinnerungs-Link ab, wird der Termin in Phorest **nicht storniert**,
sondern in die Spalte „XX. Absage weniger als 24 st / Nicht gekommen“ des Instituts verschoben
(Jan, 13.10.2026) — das Team sieht die Absage im Kalender, der Raum wird frei.
`BookingService::moveToCancellationColumn()` findet die Spalte über
`CANCELLATION_COLUMN_PATTERN` (`absage|nicht gekommen`; die Namen weichen je Standort ab, z.B.
„MD Absage weniger als 24 Std. / Nicht erschienen“, alle sechs Institute haben eine) und setzt je
Termin-Zeile per PUT `staffId` — mit `version`, Zeiten und `force_selected_time=true`, sonst
`STAFF_NOT_WORKING`. Fehlt die Spalte oder scheitert eine Zeile, wird **diese** Zeile wie früher
storniert, damit die Absage in jedem Fall greift (Log-Warnung).

Der Termin bleibt in Phorest aktiv. Damit er nicht wieder als „gebucht“ zurückkommt und weitere
Erinnerungen auslöst, lässt `SyncUpcomingAppointments` Zeilen mit `client_cancelled_at`
abgesagt. Das Institut bekommt wie bisher die Meldung „Termin vom Kunden abgesagt“.

### Welche Regel greift?

Je Termin greift **genau eine** Regel — die spezifischste:
Standort + Terminart schlägt Standort, Standort schlägt Terminart,
Terminart schlägt „alle". Wird ein Termin kurzfristig gebucht, sodass
mehrere Stufen gleichzeitig fällig wären, wird nur die Stufe mit dem
kleinsten Vorlauf gesendet (die anderen erscheinen als „übersprungen").

### Beratungstermine: Gutschein-Angebot und Schonfrist (seit 13.10.2026)

Gegen die No-Show-Rate setzt die Erinnerung am Vortag einer Beratung die
[Beratungs-WhatsApp](BERATUNGS-WHATSAPP.md) fort (Entscheidung Jan, 13.10.2026):

- **Gutschein-Link wiederverwenden.** Die Platzhalter-Quellen „Gutschein-Kauf-Link“
  (`voucher_link`) und „Gutschein-Token“ (`voucher_token`) liefern den persönlichen
  Kauf-Link, den die Kundin mit der Beratungs-WhatsApp bekommen hat — kein neuer
  Token. Gesucht wird ein **offenes** Angebot: Kampagne „Beratungs-WhatsApp“,
  `used_at` leer, nicht abgelaufen (`ConsultationVoucherOfferService::openOffer()`).
- **Zwei Vorlagen je Stufe.** Meta-Vorlagen sind starr, die Gutschein-Zeile lässt sich
  nicht ausblenden. Nutzt die Hauptvorlage den Gutschein-Link und gibt es kein offenes
  Angebot (schon gekauft, abgelaufen, nie erhalten), geht die **„Vorlage ohne
  Gutschein“** raus (`whatsapp_no_voucher_template_id/_name/_variable_mapping`,
  Auswahl in `AppointmentReminderStage::whatsappTemplateFor()`). Fehlt sie, gilt
  WhatsApp als blockiert und der nächste Kanal rückt nach. Im Admin erscheinen die
  Felder erst, wenn die Hauptvorlage einen Gutschein-Platzhalter zugeordnet hat.
- **Angebot wandert beim Verschieben mit.** Legt der Phorest-Sync eine neue
  Beratung an (`UpcomingConsultationObserver::created`), werden offene Angebote der
  Kundin bis zum Ende des neuen Termintags verlängert — nie verkürzt, abgelaufene
  leben nicht wieder auf. Die Erinnerung verlängert vor dem Versand zusätzlich auf
  ihren Termintag. Da die Bonus-Frist beim Kauf aus dem Token-Ablauf kommt
  (`VoucherCheckoutPage`), wandert auch sie mit.
- **Schonfrist nach der Beratungs-WhatsApp.** Ging die Beratungs-WhatsApp (oder ihr
  SMS-Ersatz, `fallback_sent_at`) an dieselbe Kundin vor weniger als
  **12 Stunden** raus (`SendAppointmentReminderJob::WELCOME_GRACE_HOURS`), wird die
  Erinnerung mit Grund „übersprungen“ — sonst kämen bei „heute für morgen“ gebucht
  zwei Nachrichten fast gleichzeitig.
- **Gutschein-Hinweis in einer Vorlage (Alternative zu zwei Vorlagen).** Platzhalter-Quelle
  „Gutschein-Hinweis“ (`voucher_hint`) mit zwei Texten am Mapping: `text` mit `{link}` (offenes
  Angebot) und `text_fallback` (schon gekauft / kein Angebot). Der Ausweichtext ist Pflicht —
  Meta lehnt **leere** Vorlagen-Variablen ab und erlaubt keine Zeilenumbrüche darin; ganz ohne
  Text greift „Wir freuen uns auf Dich!“ (`AppointmentReminderStage::voucherHint()`). Mit dem
  Hinweis braucht die Stufe keine Vorlage „ohne Gutschein“; die ist nur für die Quellen
  Gutschein-Link/-Token nötig.
- **Neue Platzhalter** für alle Stufen: „Wochentag des Termins“ (`appointment_weekday`,
  bzw. `{{termin_wochentag}}` in SMS/E-Mail) und „Adresse des Instituts“
  (`branch_address`, aus Phorest — vorher nur in SMS/E-Mail).
- **Werbung statt Utility.** Mit Gutschein-Angebot stuft Meta die Vorlage als
  Marketing ein (teurer, je Empfängerin gedrosselt). Bewusst in Kauf genommen: eine
  Nachricht statt zwei (Jan, 13.10.2026).
- **Tage oder Stunden (seit 13.10.2026).** Je Stufe „Vorlauf in Tagen“ (wie bisher: am Tag X
  vor dem Termin zu Beginn des Sendefensters) oder „in Stunden“ (`offset_unit = hours`,
  `offset_hours`): fällig ab Terminbeginn − X Stunden, geprüft alle 15 Minuten
  (`AppointmentReminderStage::isDueFor()`). Das Sendefenster der Regel gilt auch hier — liegt der
  Zeitpunkt davor, geht die Nachricht zu Fensterbeginn raus, sofern der Termin dann noch
  bevorsteht. Bei Stunden-Stufen hält `offset_days` die aufgerundeten Tage (Suchfenster); welche
  von mehreren fälligen Stufen gesendet wird, entscheidet der kleinste Vorlauf in Minuten
  (`leadMinutes()`).

### Beratungen verlegen: wie auf der Website (seit 13.10.2026)

Der Link einer **reinen Beratung** folgt eigenen Regeln (Jan, 13.10.2026). „Rein“ entscheidet
`ReminderLinkService::pureConsultationServiceId()`: genau eine Beratungsleistung, keine Behandlung
daneben, keine B+B-Leistung. B+B ist in Phorest ebenfalls als Beratung markiert („Behandlung &
Beratung (Booking)“, „Gratis Beratungsgespräch und erste Sitzung“) und wird deshalb über den Namen
(`behandlung|sitzung`) ausgenommen — B+B verlegt weiter über die Hub-Slotsuche.

- **Maximaler Buchungsvorlauf wie auf glattt.com (seit 14.11.2026).** Der Link einer reinen Beratung zeigt nur die
  nächsten 21 Tage (Wert aus dem WordPress-Admin, `WebsiteBookingWindow`); Einzelheiten in
  `WORDPRESS-BUCHUNGSWIDGET.md`, Abschnitt „Maximaler Buchungsvorlauf“.
- **Slots exakt wie auf glattt.com.** `WebsiteConsultationSlotService` fragt die
  Phorest-Online-Verfügbarkeit (`isOnlineAvailability`) für genau diesen Beratungs-Service ab und
  dünnt sie aus wie das Buchungs-Plugin (`glattt_thin_availability_slots()`, WPglatttBooking
  0.16.3): je Tag ≥ 45 Minuten Startabstand, im Fenster gewinnt die Spalte „… Beratung …“, bei
  Gleichstand die längste 45-Minuten-Kette, dann der früheste. **Ändert sich die Logik im Plugin,
  muss sie hier nachgezogen werden.** Gebucht wird der Beratungs-Service in der Spalte, die
  Phorest zum Slot liefert.
- **Kein Standortwechsel.** `BranchSwitchService::enabled()` ist für Beratungs-Links immer aus,
  unabhängig vom Admin-Schalter „Kunden-App“.
- **Schluss 4 Stunden vorher.** `expires_at` = Terminbeginn − 4 h
  (`BookingShareToken::CONSULTATION_CUTOFF_HOURS`). Danach zeigt die Seite „Bitte ruf uns kurz an“
  mit dem Institutsnamen und einem Anruf-Knopf (Telefon aus den Instituts-Kontaktdaten); die
  App-API antwortet mit `reason: too_late`. Dasselbe gilt für Bestätigen und Absagen. Ein durch
  eine neuere Erinnerung ersetzter Link zeigt weiter „abgelaufen“ — unterschieden über
  `appointment_starts_at`.
- **Absagen** bleibt wie bei jedem Erinnerungs-Link möglich (siehe unten: Absage-Spalte statt
  Storno).
- Technik: Felder `consultation_service_id` + `appointment_starts_at` an `booking_share_tokens`,
  Slot-Wahl zentral in `RescheduleSlotFinder` (Selfservice-Seite und App-API). Im Kundenportal
  und in My glattt gibt es keine Beratungen zu verlegen — der Zugang entsteht erst mit dem Vertrag.

### Konfiguration und Sichtbarkeit im Hub

- **Terminübersicht** (`/hub/appointments`): Terminkarten zeigen Badges
  „Zugesagt", „Abgesagt" bzw. „Erinnert" — seit 07.10.2026 als umrandete Pille mit Symbol
  (Häkchen, Kreuz, Glocke) neben dem gefüllten Terminstatus; mehrere Pillen halten Abstand und
  stehen bei mittlerer Breite untereinander (`.apt-card__badge--outline` in `theme_glattt.css`).
- **Admin-Backend → Integrationen**:
    - **Terminerinnerungen** — Regeln anlegen: Standort (oder alle),
      Terminart (Beratung/Behandlung/Sonstige oder alle), Sendefenster
      (z.B. 09:00–20:00), Testmodus, und je Regel beliebig viele Stufen
      mit Vorlauf, **Kanal-Reihenfolge**, WhatsApp-Vorlage +
      Variablen-Zuordnung, SMS-Text und E-Mail-Betreff/-Text mit Platzhaltern.
      Dazu je Stufe die **E-Mail-Bausteine** (eingeklappte Sektion):
      Kunden-Kasten (Name + Kundennummer oben rechts), Termin-Karte
      (Datum/Uhrzeit/Institut/Behandlung), Selfservice-Button („Termin
      verlegen oder absagen" — bewusst ohne „bestätigen"; die
      Selfservice-Seite selbst behält die Bestätigen-Option),
      Vorbereitungs-Tipps (Überschrift + Tipps als Titel/Text-Liste +
      Anruf-Abschluss; `**Sternchen**` macht fett, die Instituts-
      Telefonnummer wird automatisch zum tel:-Link), 24-Stunden-Hinweis,
      Abschluss/Gruß, Instituts-Footer und Kalender-Anhang — alle einzeln
      an-/abschaltbar, alle Texte editierbar und platzhalterfähig. Welche
      Termine welche Mail bekommen, steuert die Regel-Zuordnung (z.B.
      Vorbereitungs-Tipps nur in der Behandlungs-Regel aktivieren).
      **Achtung bei Textänderungen am Standard:** Gespeicherte Tipp-Listen
      ersetzen den Code-Standard komplett (`AppointmentReminderStage::emailBlocks()`).
      Ein neuer Pflichtsatz muss deshalb per Daten-Migration in die gespeicherten
      Stufen — so geschehen am 10.10.2026 für den Hinweis auf **lichtempfindlich
      machende Medikamente** (`2026_10_10_171000`: alter Standardtext → neuer
      Wortlaut, Listen ohne den Hinweis bekommen den Tipp angehängt, individuell
      umformulierte Tipps bleiben). Der Wortlaut aller Kundenhinweise („Wir können
      Dich nicht behandeln, wenn …") liegt zentral in `App\Support\ContraindicationHints`.
      **„Vorschau der E-Mail"** rendert den aktuellen, auch ungespeicherten
      Formularstand mit Beispieldaten im echten Versand-Template.
      **Testversand je Stufe:** „Test-E-Mail senden" (aktueller Formularstand,
      [TEST]-Betreff, inkl. Kalender-Anhang, Empfänger vorbelegt mit der
      eigenen Adresse) und „Test-SMS/RCS senden" (SMS-Text mit Beispieldaten
      an eine frei wählbare Nummer — echte SMS-Kosten; eine aktive RCS-Karte
      wird im zuletzt gespeicherten Stand genutzt, da das Content-Template
      erst beim Speichern synchronisiert). Technik:
      `app/Services/Reminders/ReminderTestSender.php`.
- **Instituts-Seite (Betrieb → Institute → Infos)** — Telefon, WhatsApp-Nummer
  und E-Mail je Standort werden dort in der Kontaktdaten-Karte gepflegt
  (Phorest kennt je Branch nur Name + Adresse; Schreibrecht wie
  Farbe/Icon/Bild). Speist den Instituts-Footer inkl. der Buttons
  **„Anrufen"** (tel:) und **„WhatsApp schreiben"** (wa.me) und die
  Platzhalter `{{institut_telefon}}`, `{{institut_whatsapp}}` (löst als
  direkter `wa.me/…`-Link mit normalisierter Nummer auf) und
  `{{institut_mail}}`; `{{institut_adresse}}` kommt automatisch aus Phorest.
    - **Terminerinnerungen: Kanäle** — je Standort der
      Superchat-WhatsApp-Absenderkanal („Standorte laden" legt die Zeilen an).
      Ohne WhatsApp-Kanal wird WhatsApp übersprungen. Der SMS-Versand hat
      **keine Admin-Konfiguration** — er läuft zentral über Twilio (.env,
      siehe Betrieb).
    - **Terminerinnerungen: Protokoll** — jeder Ausgang je Termin und Stufe
      (gesendet/übersprungen/fehlgeschlagen/Testmodus) mit Grund;
      „Erneut versuchen" gibt den Eintrag frei, der nächste Engine-Lauf
      entscheidet neu. Zusätzlich die Spalte **„Zustellung"** (Twilio-
      Callbacks: Zugestellt/Gelesen/Fehlgeschlagen/Nicht zugestellt) mit
      eigenem Filter — so lassen sich kaputte Kontaktdaten gezielt finden.
- **Fehlerhafte Kontaktdaten fallen aktiv auf (29.08.):** Schlägt der Versand
  auf allen Kanälen fehl (z.B. ungültige E-Mail-Adresse oder Nummer) ODER
  meldet Twilio eine als „gesendet" geführte SMS/RCS später als unzustellbar
  (Status-Callback failed/undelivered, meist falsche Handynummer), passiert
  dreierlei: Grund am Protokoll-Eintrag (inkl. Twilio-Fehlercode),
  `Log::warning` im Server-Log und eine **Hub-Benachrichtigung ans Institut**
  („Terminerinnerung fehlgeschlagen" bzw. „… nicht zustellbar") mit Kunde,
  Kontaktdaten und Termin — damit dem Kundenprofil explizit nachgegangen
  werden kann. Die Zustellfehler-Benachrichtigung feuert genau einmal je
  Protokoll-Eintrag.

### Opt-in & Opt-out (Selfservice)

Kunden können ihre Erinnerungs-Einwilligungen jederzeit selbst verwalten —
Pflichtbaustein der Twilio-/Google-RCS-Freigabe („functional opt-in/opt-out
flow" mit öffentlich erreichbarer URL):

- **Aus jeder Nachricht heraus:** Der persönliche Link führt auf die
  Selfservice-Seite; dort gibt es die Karte **„Erinnerungs-Einstellungen"**
  (SMS/Nachricht + E-Mail an/aus, schreibt direkt nach Phorest).
- **Öffentliche Seite `/shared/erinnerungen`:** Handynummer eingeben →
  6-stelliger Bestätigungscode per SMS (Double-Opt-in) → Einstellungen
  schalten. Diese Seite ist die „hosted opt-in experience" für das
  Twilio-Registrierungsformular; das öffentliche Policy-Bild dafür liegt
  unter `/shared/reminder-optin-policy.png` (statisch in `public/shared/` —
  bewusst unter `/shared/*`, weil alles andere auf hub.glattt.com hinter IAP
  liegt). Verifizierte Nummern **ohne** Phorest-Profil (Interessenten,
  Carrier-Prüfer) schließen den Opt-in trotzdem ab: Die Einwilligung landet
  als Vormerk in `reminder_consent_optins` (Admin → „Terminerinnerungen:
  Opt-in-Vormerke"); das Büro übernimmt sie ins Kundenprofil, sobald ein
  Kunde mit der Nummer existiert, und löscht die Vormerkung. Missbrauchs-
  schutz: max. 3 Codes je Nummer bzw. 10 je IP pro Stunde, Code 10 Minuten
  gültig, 5 Fehlversuche.
- **RCS-Antworten (STOP/START/HELP):** Der Twilio-Webhook
  `POST /api/webhooks/twilio` (Signaturprüfung `X-Twilio-Signature`) schaltet
  bei STOP/STOPP den SMS-Consent in Phorest aus, bei START wieder ein und
  antwortet bei HELP/HILFE mit dem Link auf die Einstellungs-Seite —
  Webhook-URL im Twilio-Account auf den Messaging-Eingang legen.
  Freitext-Antworten werden nicht automatisch beantwortet.

Quelle bleibt immer Phorest (`smsReminderConsent`/`emailReminderConsent`);
nach jedem Update wird der Client-Cache geleert, damit Engine und
Kundenprofil sofort den neuen Stand sehen. Gemeinsame Logik:
`app/Services/Reminders/ReminderConsentService.php` (Telefon-Varianten-Suche
wie beim Superchat-Kontaktabgleich, Phorest-Update mit `version`-Locking).

### Testmodus

Regel auf „Testmodus" stellen: Der komplette Ablauf inkl. Kanalwahl läuft
und wird protokolliert (Status „Testmodus", inkl. aufgelöstem Nachrichtentext) —
es wird nichts versendet und kein Link erzeugt.

### Datenfluss

```
sync:upcoming-appointments (15-min kurz --days=8, nachts 03:10 voll 120 Tage)
  Phorest → upcoming_appointments (alle Terminarten, Storno-Tracking wie
  upcoming_consultations: activationState/deleted + „verschwunden"-Erkennung,
  begrenzt auf das synchronisierte Datumsfenster)

reminders:dispatch (15-min, Minute 7/22/37/52 — nach dem Sync)
  AppointmentReminderService: Zeilen → Besuche (Kunde × Tag × Standort),
  Regelwahl (specificity), fällige Stufe, Idempotenz über
  unique(visit_key, stage_id, appointment_date) in appointment_reminder_logs (Status queued)
  → SendAppointmentReminderJob je Besuch × Stufe × Termindatum (Queue default, tries=1)

SendAppointmentReminderJob
  Storno-Recheck → PhorestApiService::getCachedClient (Consents!) →
  Kanal-Reihenfolge der Stufe (channelPriority, Default whatsapp→email) →
  je Kanal Vorab-Blocker prüfen → ReminderLinkService (frischer
  BookingShareToken, expires_at = Terminbeginn, alte Engine-Tokens
  invalidiert) → Versand über den ersten möglichen Kanal, bei Fehlschlag
  rückt der nächste nach:
  WhatsappTemplateSender (Superchat-Template) ODER TwilioSmsService (SMS mit
  Alphanumeric Sender ID, direkt an die Handynummer — kein Superchat-Kontakt)
  ODER AppointmentReminderMail (Laravel-Mail)
  → Protokoll (sent/skipped/failed/test; provider_message_id trägt Superchat-
  bzw. Twilio-Message-ID; bei Ausweichkanal steht die Fehlschlag-Kette im Grund)
```

### Zentrale Klassen & Tabellen

| Baustein | Ort |
|---|---|
| Sync | `app/Console/Commands/SyncUpcomingAppointments.php` → `upcoming_appointments` |
| Engine | `app/Services/Reminders/AppointmentReminderService.php`, `app/Console/Commands/DispatchAppointmentReminders.php` |
| Versand-Job | `app/Jobs/SendAppointmentReminderJob.php` |
| Link-Erzeugung | `app/Services/Reminders/ReminderLinkService.php` (Engine-Tokens: `created_by = null`) |
| Gemeinsame WhatsApp-Versandschicht | `app/Services/Messaging/WhatsappTemplateSender.php` (Payload/Response/`resolveBody` — vorher 3× dupliziert) |
| E-Mail | `app/Mail/AppointmentReminderMail.php` + `resources/views/emails/appointment-reminder.blade.php` — Design „Termin-Karte" (28.08.), Bausteine aus `ReminderMailComposer::compose()`; automatisches E-Mail-Protokoll |
| E-Mail-Bausteine | `appointment_reminder_stages.email_blocks` (JSON, Defaults in `AppointmentReminderStage::defaultEmailBlocks()`, Merge via `emailBlocks()`) + `app/Services/Reminders/ReminderMailComposer.php` (Versand UND Vorschau — identische Zusammenstellung; `richText()` für **fett** + tel:-Links, `buildIcs()` für den Kalender-Anhang über den ganzen Besuch OHNE Leistungsnennung); Vorschau-View `resources/views/filament/reminder-mail-preview.blade.php`; Footer-Icons `public/shared/reminder-icon-{phone,whatsapp}.png` (Migration `2026_08_28_150000`) |
| Instituts-Kontakte | `institute_contacts` (Telefon/WhatsApp/E-Mail je Branch, Cache 5 Min via `InstituteContact::dataFor()`), gepflegt auf der Instituts-Seite (`hub/institutes/tabs/info.blade.php`, Endpoints `GET/POST /phorest/institute/{branchId}/contact`, Schreibrecht `manage_branch_images`); Adresse aus `PhorestApiService::getCachedBranches()` |
| Regeln/Stufen/Kanäle/Protokoll | `appointment_reminder_rules` / `_stages` / `_settings` / `_logs` (Migration `2026_08_16_100000`) |
| SMS-Versand (Twilio) + Kanal-Reihenfolge | `app/Services/TwilioSmsService.php` (Config `services.twilio`, .env) + `appointment_reminder_stages.channel_priority`/`sms_body` (Migrationen `2026_08_27_100000` + `_120000`) |
| Filament | `app/Filament/Resources/AppointmentReminder{Rules,Settings,Logs}/` |
| Selfservice Bestätigen/Absagen | `app/Livewire/Shared/BookingPage.php` (`confirmAppointment`/`cancelAppointment`, nur bei `canRespond` = Engine-Token), `BookingService::cancelOnly()` |
| Hub-Badges | `PhorestController::appointmentReminderStatus` (`GET /phorest/appointment-reminder-status`), `public/js/appointments.js` (`fetchReminderStatus`/`renderClientResponseBadge`) |

### Entscheidungen (Jan, 11.08. + 16.08. + 27.08.2026)

- **Opt-in**: dedizierte Phorest-Felder `smsReminderConsent` /
  `emailReminderConsent` (NICHT die Marketing-Consents des Bewertungslinks,
  NICHT der Kein-Check der Beratungs-WhatsApp). WhatsApp und SMS teilen
  sich den SMS-Consent.
- **SMS über Twilio mit Alphanumeric Sender ID** (27.08.): beim Empfänger
  steht „glattt" statt einer Telefonnummer (in Deutschland dynamisch ohne
  Registrierung, Sender ID wird von den Carriern bewahrt). Ein zentraler
  Account für alle Standorte — bewusst nicht standortgebunden wie WhatsApp;
  der Standortbezug kommt über Platzhalter in den Text. Trade-off: auf die
  SMS kann nicht geantwortet werden (kein STOP, keine Inbox) — Opt-in/Opt-out
  liegt im Phorest-Consent, Reaktionen laufen über den Link. Der zunächst
  gebaute Superchat-SMS-Weg wurde noch am selben Tag wieder ersetzt
  (Migration `2026_08_27_120000`).
- **RCS als konfigurierbarer Ausbau** (27.08.): sobald ein verifizierter
  Twilio-RCS-Absender existiert (Marken-Profil mit Logo, „Überprüft von
  <Carrier>" — Verifizierung über Twilio/Google nötig), wird
  `TWILIO_RCS_SENDER` auf die SID eines **Messaging Service** (`MG…`)
  gesetzt, in dessen Absender-Pool der RCS-Absender und die Sender ID
  „glattt" liegen. Versand dann mit `MessagingServiceSid` + `FallbackFrom`:
  Twilio versucht RCS zuerst und fällt bei Empfängern ohne RCS auf die SMS
  zurück. **Fallstrick (01.10.2026):** `FallbackFrom` wirkt laut Twilio nur
  über einen Messaging Service — mit dem RCS-Absender (`rcs:…`) direkt im
  `From` gibt es keinen Rückfall (der erste Stand bis 01.10.2026 tat genau
  das). Ein `rcs:…`-Wert bleibt als reiner RCS-Testversand möglich.
  Freigabe Google/Twilio für DE am 01.10.2026 erteilt; Service
  „glattt | Termine", eingehende Nachrichten per Webhook auf
  `/api/webhooks/twilio`.
- **RCS-Karten im Backend gestaltbar** (28.08.): je Erinnerungsstufe eine
  Rich Card — Bild-URL, Titel (Platzhalter), bis zu 2 Buttons (Verlege-Link
  oder feste URL) und bis zu 3 Antwort-Chips. Beim Speichern synchronisiert
  `AppointmentReminderStageObserver` → `SyncReminderStageRcsContentJob` die
  Karte als **Twilio-Content-Template** (`TwilioContentService`; Content-
  Ressourcen sind nicht editierbar → neu anlegen, alte SID löschen).
  Versand mit `ContentSid` + Positions-Variablen ({{1}} Titel, {{2}} Text
  ohne Link, {{3}} Buchungs-Token, {{4}} kompletter Link); SMS-Empfänger
  bekommen den `twilio/text`-Fallback des Templates. Der SMS-Text der Stufe
  ist zugleich der Kartentext — der Verlege-Link gehört dann NICHT hinein.
  Scheitert die Karte beim Versand, wird die Text-SMS versucht.
- **Zustell-/Lese-Tracking** (28.08.): jeder Twilio-Send bekommt automatisch
  `StatusCallback` auf `POST /api/webhooks/twilio/status` (signiert) —
  delivered/read landen als `delivery_status`/`delivered_at`/`read_at` am
  Erinnerungs-Protokoll (Lesebestätigungen gibt es nur bei RCS) und speisen
  die Nachrichten-Timeline der Kundenseite (siehe `CLIENT-DETAIL-MODULE.md`).
- **Kanal-Reihenfolge je Stufe** (27.08.): explizit wählbar, welcher Kanal
  zuerst und welcher Fallback ist; Ausweichen sowohl bei Vorab-Blockern als
  auch bei fehlgeschlagenem Versand (bewusste Abwägung: höhere Zustellquote
  vor Restrisiko einer Doppelzustellung bei uneindeutigen API-Fehlern).
- **Token je Stufe frisch** zum Versandzeitpunkt, ältere invalidiert —
  nie ein abgelaufener Link in einer frischen Nachricht.
- **Absage** = Rückfrage-Stufe im Modal, dann echter Phorest-Storno
  (Einzel-Storno je appointmentId) + `NotificationService::forInstitutes`.
  **Bestätigung** = nur Hub-Zustand (`upcoming_appointments.client_confirmed_at`),
  kein Rückschreiben nach Phorest; bewusst keine Benachrichtigung.
- **E-Mail** über das Bestandssystem (SMTP-Settings + zentrales Protokoll),
  kein zweites Vorlagensystem.
- **E-Mail-Design „Termin-Karte" + Baukasten** (28./29.08.): Logo-Kopf wie
  die Mahn-Mail, Anschreiben aus der Vorlage, Kunden-Kasten und Termin-Karte
  als einzige (sehr helle) Farbflächen, Buttons mit Goldkante — alle
  Dark-Mode-Erkenntnisse aus `emails/dunning-message` übernommen. Die
  Inhalte von alter Phorest-Mail und gedruckter Kundeninformation sind
  konfigurierbare Bausteine je Stufe (`email_blocks`); die Steuerung
  „welche Termine bekommen welche Mail" läuft über die Regel-Zuordnung nach
  Terminart, nicht über Automatik im Template. Vorschau im Regel-Editor
  rendert das echte Versand-Template mit dem ungespeicherten Formularstand.
  Da Phorest je Branch keine Kontaktdaten liefert, werden Telefon/WhatsApp/
  E-Mail auf der **Instituts-Seite** gepflegt (Entscheidung 29.08.: Frontend
  statt Admin-Backend).
- **Inhalts-Entscheidungen 29.08.:** Absagefrist in der Mail = **24 Stunden**
  (die 48 h stehen nur absichernd in den AGB). Vorbereitungs-Tipps ersetzen
  die separate „nicht behandelbar"-Checkliste — die Auslöser stecken im
  jeweils passenden Tipp (keine Redundanz); kuratiert aus der
  Kundeninformation, ohne Nachsorge-/Paket-Themen. Mail wirbt nur für
  **verlegen/absagen** (kein „bestätigen"; die Selfservice-Seite behält die
  Option). Echter **Opt-out-Link** im Fuß jeder Mail (persönliche
  Erinnerungs-Einstellungen) — erscheint immer, auch ohne Footer/Button.
  Kalender-Anhang **ohne Leistungsnennung** (Diskretion).

### Meta-Templates (Superchat)

Superchat unterstützt WhatsApp-Templates mit **Dynamic-URL-Buttons**: Basis-URL
fest im Template, der Token kommt als positionelle Variable (Quelle
„Verlege-Token" im Variablen-Mapping — `voucher_token`-Muster der
Beratungs-WhatsApp). Versand via `POST /messages`
(`type: whats_app_template`, Variablen `{position, value}`), Freigabe-Status
per API prüfbar — die Engine sendet nur bei genehmigter Vorlage und fällt
sonst auf E-Mail zurück. Templates werden im Superchat-Postfach angelegt und
von Meta freigegeben (Kategorie **Utility**, Dauer Minuten bis ~48h).

**Vorschlag Template „Vorlauf" (z.B. 7 Tage):**

> Hallo {{1}}, dein Termin bei glattt {{2}} steht an: am {{3}} um {{4}} Uhr.
> Passt der Termin? Unten kannst du ihn bestätigen, verlegen oder absagen.
>
> Button (Dynamische URL): `https://hub.glattt.com/shared/booking/{{1}}` — „Termin verwalten"

**Vorschlag Template „Kurz vorher" (1 Tag / Termintag):**

> Hallo {{1}}, morgen ist es so weit: dein Termin bei glattt {{2}} am {{3}}
> um {{4}} Uhr. Wir freuen uns auf dich! Falls etwas dazwischenkommt,
> kannst du den Termin unten verlegen oder absagen.
>
> Button (Dynamische URL): `https://hub.glattt.com/shared/booking/{{1}}` — „Termin verwalten"

Variablen-Zuordnung im Admin: 1 = Vorname, 2 = Standort-Name, 3 = Termin-Datum,
4 = Termin-Uhrzeit; Button-Variable = „Verlege-Token".

**Beratung am Vortag mit Gutschein (No-Show-Strecke, 13.10.2026, Kategorie Marketing):**

> Hey {{1}}, morgen ist es so weit 🥳 ich freu mich auf Dich um {{2}} Uhr im glattt {{3}}.
> Ich halte den Termin extra für Dich frei, also sei bitte pünktlich da.
> WICHTIG: Passt es doch nicht? Kein Problem, dann klicke auf folgenden Link, um Deinen
> Termin zu verschieben: {{4}}
> Dein 50 € Gutschein für 10 € gilt nur noch bis zu Deinem Termin 👉 {{5}}
> 📍 {{6}}
> Bis morgen! Olivia von glattt {{3}}

Zuordnung: 1 = Vorname, 2 = Termin-Uhrzeit, 3 = Standort-Name, 4 = Verlege-Link,
5 = Gutschein-Kauf-Link, 6 = Adresse des Instituts. Als **Vorlage ohne Gutschein**
derselbe Text ohne die Gutschein-Zeile (eigene Nummerierung). Links als
Dynamic-URL-Buttons gehen ebenso (`booking_token` / `voucher_token`).

### Betrieb

- **Cloud Scheduler** (Region `europe-west3`, `--max-retry-attempts=3`,
  Ziel `https://hub.glattt.com`, Header `X-Cron-Token`):
    - `/api/cron/sync-upcoming-appointments` alle 15 Min (Minute 4/19/34/49);
      nächtlich 03:10 ein voller Lauf über `UpcomingAppointment::HORIZON_DAYS` = 120 Tage. Der Zeitraum steht seit 28.12.2026 im
      Code: Der Scheduler schickt seinen Körper als `octet-stream`, Laravel liest ihn nicht, der frühere Wert 35 kam deshalb nie an und
      es blieb bei 8 Tagen.
    - `/api/cron/dispatch-appointment-reminders` alle 15 Min (Minute 7/22/37/52)
- Der Selfservice-Link läuft über den **öffentlichen Backend-Service ohne IAP**
  (`/shared/booking/*` ist dort bereits ausgenommen — kein neuer Pfad nötig).
- Superchat-Rate-Limit (2500 Requests/5 Min workspace-weit) wird mit
  Contact-Sync & Co. geteilt; `SuperchatApiService::makeRequest()` hat
  bewusst noch kein Retry/429-Handling — bei Skalierungsproblemen dort ansetzen.
- **Twilio-Konfiguration** (Cloud-Run-Env bzw. `.env`): `TWILIO_ACCOUNT_SID`,
  `TWILIO_AUTH_TOKEN`, `TWILIO_SMS_SENDER_ID` (Default `glattt`, max. 11
  Zeichen), optional `TWILIO_RCS_SENDER` (Messaging-Service-SID `MG…`). Ohne Credentials wird der SMS-Kanal
  mit klarem Grund übersprungen. Alphanumeric Sender IDs funktionieren nur
  auf bezahlten Twilio-Accounts.

### Bekannte Grenzen (v1)

- Sichtbarkeit der Kundenreaktion: Terminübersicht (Badges) + Admin-Protokoll;
  Terminansicht/Kundenprofil noch ohne eigene Anzeige.
- Kein lokaler Consent-Spiegel: Consents kommen live aus Phorest
  (`getCachedClient`, 10 Min Cache) — bei sehr großen Versandläufen wäre
  `getClientBatch()` der nächste Schritt.
- Erinnerungs-Zeitpunkt ist tagesbasiert (Vorlauf in Tagen + Sendefenster),
  keine Stunden-Offsets.

Tests: `tests/Unit/AppointmentReminderRuleTest.php`,
`tests/Feature/AppointmentReminderEngineTest.php`,
`tests/Feature/AppointmentReminderJobTest.php`,
`tests/Feature/ReminderNoShowFlowTest.php`,
`tests/Feature/ConsultationRescheduleLinkTest.php`,
`tests/Feature/ReminderHoursAndCancelColumnTest.php`,
`tests/Feature/SharedBookingResponseTest.php`,
`tests/Feature/ReminderConsentPageTest.php`,
`tests/Feature/TwilioInboundWebhookTest.php`.

### Fallstrick: Kanal gesetzt, Liste zeigt „Kein Kanal" (behoben 14.10.2026)

Die Admin-Liste „Terminerinnerungen: Kanäle" zeigte für alle Standorte „Kein Kanal — nur E-Mail", obwohl die
Superchat-Kanal-IDs gespeichert waren und der WhatsApp-Versand lief. Ursache: Das Formular setzte den Kanal-Namen per
`afterStateUpdated` in ein `TextInput->hidden()`, und Filament 4 dehydriert versteckte Felder nie (auch nicht mit
`dehydrated()`). Jetzt `Hidden::make('channel_name')->dehydratedWhenHidden()`, die Liste zeigt ersatzweise die ID
(maßgeblich für den Versand ist `channel_id`, siehe `SendAppointmentReminderJob`), und die Migration
`2026_10_14_090000` hat die Namen aus den Beratungs-WhatsApp-Einstellungen nachgetragen. Wissen:
`.github/knowledge/filament-hidden-feld-wird-nicht-gespeichert.md`.

### Fallstrick: Verschobene Termine wurden nicht mehr erinnert (behoben 02.11.2026)

Osnabrück meldete, dass Kundinnen keine Erinnerungs-SMS/-E-Mail bekommen. Der Versand lief, aber **in Phorest
verschobene Termine** blieben stumm: Phorest behält beim Verschieben die `appointment_id`, der Besuchs-Schlüssel
`visit_key` (kleinste `appointment_id`) blieb also gleich, und die Idempotenz `unique(visit_key, stage_id)` hielt die
Stufe für schon versendet — die Erinnerungen hatte der alte Tag bekommen. Am 02.11.2026 betraf das mindestens
44 künftige Besuche (OS 19, BI 9, BS 8, HB 7, H 1). Seitdem gehört das Termindatum zum Schlüssel (Migration
`2026_11_02_160000`), der Job bekommt das Datum mit und überspringt eine Zeile, deren Termin inzwischen auf einem
anderen Tag liegt. Bereits verschobene Termine holt der nächste Viertelstunden-Lauf nach (nur noch fällige Stufen,
kurzfristig nur die kleinste). Test: `AppointmentReminderEngineTest::test_verlegter_termin_wird_fuer_den_neuen_tag_erneut_erinnert`.
