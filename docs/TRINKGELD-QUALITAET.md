# Trinkgeld & Qualität

Nach jeder abgeschlossenen Behandlung bekommt die Kundin — verzögert und im Sendefenster des
Standorts — eine Nachricht (WhatsApp, SMS/RCS oder E-Mail in der je Standort festgelegten
Reihenfolge) mit ihrem persönlichen Bewertungslink. Auf der Seite begrüßt sie ihre Behandlerin
(Foto, Vorname, Text), sie vergibt **Sterne für die heutige Behandlung** und für ihr **bisheriges
Ergebnis** (je mit Kommentar, alles freiwillig) und kann über die Mollie-Engine ein **Trinkgeld**
geben, das **zu 100 % und ohne Abzug** über den Lohnmonat bei der Behandlerin landet — die
Mollie-Gebühr trägt das Unternehmen (Entscheidung Jan, 10.10.2026: ein Abzug der Gebühr vom
Trinkgeld ist rechtlich nicht erlaubt). Diese Seite beschreibt **Fachregeln, Ablauf, Datenmodell, Rechte und
Fallstricke**; die Bedienung Schritt für Schritt steht im Nutzerhandbuch.

!!! note "Trinkgeld im Hub zurzeit ausgeblendet (29.12.2026)"
    Seite, Karten, Kennzahlen und Exporte zeigen nur die Bewertungen, die Seite heißt „Bewertungen“. Das Trinkgeld-Angebot
    an die Kundin, die Zahlung und der Lohnmonat laufen unverändert weiter. Einzige Weiche ist
    `App\Support\TipVisibility` (`TIPS_VISIBLE`, Standard aus): Sie filtert `StatisticRegistry`, `KpiRegistry`,
    `ReportExportService` und Dashboards und liefert `show_tips` an Web und App. Neue Trinkgeld-Anzeigen gehen immer
    über diese Klasse.

!!! nutzerhandbuch "Bedienung: Team 5 – Bewertungen"
    [https://hilfe.hub.glattt.com/team/5/](https://hilfe.hub.glattt.com/team/5/) — Seite
    „Bewertungen“, Ranking, Bewertungsliste mit Filter (Stand 29.12.2026).

    Angrenzend: „Terminansicht" (Nachricht beim Beenden aussetzen), „Kundenverwaltung"
    (Sperre im Kundenprofil), Serie „App" (native Seite und Startseiten-Karte).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Entscheidungen (Jan, 29.09.2026)](#entscheidungen-jan-29092026)
    - [Ablauf](#ablauf)
    - [Datenmodell](#datenmodell)
    - [Rechte](#rechte)
    - [Admin-Konfiguration](#admin-konfiguration)
    - [Endpunkte](#endpunkte)
    - [Trinkgeld, Gebühr und Auszahlung](#trinkgeld-gebuhr-und-auszahlung)
    - [Auswertungen](#auswertungen)
    - [Terminansicht, Kundenprofil, Startseite](#terminansicht-kundenprofil-startseite)
    - [Dank nach dem Trinkgeld (My glattt)](#dank-nach-dem-trinkgeld-my-glattt)
    - [Dateien](#dateien)
    - [Gotchas](#gotchas)
    - [Verweise](#verweise)

---

## Für Anwender — Überblick

- **Nachricht nach der Behandlung:** Wird ein Behandlungstermin in der Terminansicht beendet, plant
  der Hub eine Nachricht an die Kundin (Standard: 15 Minuten später, im Sendefenster 08–21 Uhr).
  Reine Beratungstermine, gesperrte Kundinnen und ausgeschlossene Behandlerinnen lösen nichts aus.
- **Die Kundin bekommt die Nachricht immer (seit 29.10.2026):** Das Team kann sie weder beim
  Beenden abwählen noch im Kundenprofil sperren. Abmelden kann sich nur die Kundin selbst über den
  Link in der Nachricht. Grund: Die Bewertung soll ein unverfälschtes Bild jeder Behandlung geben.
- **Ausnahme je Standort:** Im Admin lässt sich „Team darf die Nachricht abwählen“ einschalten.
  Dann steht im Beenden-Dialog (Web und App) wieder „Diesmal keine Nachricht senden“ (nur dieses
  Mal / dauerhaft) bzw. bei gesperrter Kundin „Diesmal trotzdem senden“, und im Kundenprofil
  (Reiter *Info*, „Nachrichten nach der Behandlung“) lässt sich die Nachricht je Kundin sperren.
- **Seite „Bewertungen"** (Team → Bewertungen; bis 29.12.2026 „Bewertungen & Trinkgeld", Trinkgeld-Teile nur mit `TIPS_VISIBLE`):
  **Sterne zuerst**, weil bisher fast nur Sterne und kaum Trinkgeld kommen (Jan, 30.10.2026) —
  Kennzahlen, Ranking und Verlauf zeigen standardmäßig die Sterne und lassen sich auf Trinkgeld
  umschalten. Darunter die **einzelnen Bewertungen** als kompakte Zeilen mit Filter (Alle · Mit
  Kommentar · Kritik · Behandlerin); der Name der Kundin öffnet ihr Kundenprofil. Ganz unten die
  Auszahlungen je Monat. Die Leitung sieht alle Behandlerinnen ihrer Institute, jede Behandlerin
  nur sich — ihr Platz gilt trotzdem im Verhältnis zum Team. Kommentare nur mit eigenem Recht.
- **Startseite:** Die Karte „Meine Bewertungen" (nach „Mein Bonus") zeigt Trinkgeld und Bewertung
  diesen Monat, den Platz im Team, den Abstand zum nächsten Platz und den letzten Kommentar — im
  Web und in der App.
- **Bericht Mitarbeiterperformance:** Die Karten „Trinkgeld & Sterne je Behandlerin" und „… im
  Verlauf" stehen auch dort und im Eigenen Dashboard.
- **Auszahlung:** Bezahlte Trinkgelder eines Monats landen **in voller Höhe** (der Betrag, den die
  Kundin gegeben hat) als Lohnart „Trinkgeld" im Lohnmonat des Folgemonats; mit der Übergabe an die
  Steuerberatung gelten sie als ausgezahlt. Die Mollie-Gebühr ist Unternehmenskosten und wird nur
  zur Information gezeigt („Gebühr (Unternehmen)").

---

## Für Entwickler

### Entscheidungen (Jan, 29.09.2026)

- **Auslöser** ist das Beenden in der Terminansicht (Phorest PAID über `appendAppointmentNote`),
  nicht das geplante Termin-Ende. Nur Behandlungstermine (mindestens eine Zeile, deren Service nicht
  in `consultation_services.is_consultation` steht).
- **Behandlerin** ist immer das zugeordnete Hub-Konto (`TreatmentStaffResolver`: `phorest_staff.
  glatthub_user_id` → `users.phorest_user_id` → `phorest_staff_ids`); bei mehreren Zeilen die
  Staff-ID der längsten Behandlungszeile. Ohne Hub-Konto keine Nachricht.
- **Kanäle je Standort frei sortierbar** (WhatsApp über Superchat, SMS/RCS über Twilio, E-Mail);
  genau eine Zustellung: der erste Kanal, der nicht scheitert. WhatsApp und SMS brauchen die
  SMS-Marketing-Einwilligung aus Phorest, E-Mail die E-Mail-Einwilligung.
- **Anrede Du** in Nachricht und Seite. Der Anrede-Text der Seite ist je Standort eine Vorlage
  (`{vorname}`, `{behandlerin}`, `{institut}`); jede Behandlerin kann im Profil einen persönlichen
  Satz ergänzen. Das Profilfoto erscheint nur mit ihrer Freigabe (`feedback_photo_consent`), sonst
  Initialen — die Seite ist per Link öffentlich.
- **Alles freiwillig:** Sterne, Kommentare und Trinkgeld sind optional; Google-Link bei 5 Sternen
  (heutige Behandlung), je Standort abschaltbar, URL aus `review_whatsapp_settings.review_url`.
- **Gebühr:** die tatsächliche Mollie-Gebühr aus den Kontobewegungen (Balance Transactions), bis
  dahin je Zahlart geschätzt und als „vorläufig" gekennzeichnet — **nie ein Abzug vom Trinkgeld**,
  sondern Kosten des Unternehmens (seit 10.10.2026).
- **Auszahlung monatlich über die Lohnliste** (Lohnart `tips`, steuerfrei als Durchleitung —
  Freigabe der Steuerberatung offen).
- **Rechte:** Leitung alle Behandlerinnen ihrer erlaubten Institute, Behandlerin nur sich;
  Kommentare über ein eigenes Recht. **Admin-Backend** steuert alles je Standort.
- **App:** Entwurf 1 „Rangliste mit meiner Zeile"; Startseite erst Bonus, dann „Meine
  Bewertungen" mit Trinkgeld und Bewertung diesen Monat. Artefakt:
  https://claude.ai/artifact/1nY15PXvRcRtb6BHNtdMgT

### Ablauf

1. `PhorestController::appendAppointmentNote` (Beenden) validiert optional `feedback_decision`
   (`send`, `skip`, `skip_forever`, `send_once`, `send_unblock`) und ruft nach dem PAID-Abschluss
   `TreatmentFeedbackScheduler::afterSessionEnded()`.
2. Der Planer setzt dauerhafte Entscheidungen um (`ClientContactPreference`), prüft Modul,
   Behandlungszeile, Behandlerin und Sperre, legt je Termin-Gruppe genau eine
   `treatment_feedback_requests`-Zeile an (unique `appointment_id`; `skipped` oder `scheduled` mit
   `scheduled_for` = `TreatmentFeedbackSetting::scheduledSendTime()`) und stellt
   `SendTreatmentFeedbackJob` mit Verzögerung ein.
3. Der Job ruft `TreatmentFeedbackSender::send()`: erneute Prüfung (Modul, Sperre — außer bei
   `send_once`/`send_unblock` —, Ausschluss, höchstens eine Nachricht je Kundin und Tag), Kundin
   live aus Phorest, frischer Token (`token_ttl_days`), Kanal-Schleife in Reihenfolge; Ausgang in
   `status`, `channel`, `channel_attempts`, `channel_error`.
4. Öffentliche Seite `/shared/danke/{token}` (IAP-Bypass, noindex): Bewertung einmalig, danach
   Dank, Google-Link, Trinkgeld-Kasse (Livewire `TipPaymentPage`, Mollie Components, Apple Pay).
   `/shared/danke/{token}/abmelden` sperrt die Kundin (Quelle `customer`).
5. Trinkgeld: `TipPaymentService::startPayment()` → `treatment_tips` (eine Zeile je
   Mollie-Zahlung), Webhook `MollieWebhookController` (dritter Zweig) → `ProcessTreatmentTipJob`
   → `syncFromMollie()` → `markPaid()` (Row-Lock) → Meldung an die Behandlerin. Rücksprung-Seite
   `/shared/danke/trinkgeld/{uuid}` pollt `…/status`.
6. Sicherheitsnetze: `feedback:dispatch-due` (alle 15 Min, geplante Anfragen > 10 Min überfällig),
   `tips:reconcile` (stündlich: offene Zahlungen abgleichen, Gebühren aus Mollie nachziehen).
   Cloud-Scheduler-Jobs `/api/cron/dispatch-treatment-feedback` und `/api/cron/reconcile-treatment-tips`
   müssen angelegt werden (`--max-retry-attempts=3`).

### Datenmodell

Migration `2026_09_29_200000_create_treatment_feedback_tables`:

| Tabelle | Zweck |
|---|---|
| `treatment_feedback_settings` | Je Standort: `enabled`, `delay_minutes`, `send_from`/`send_until`, `channel_order` (json), Superchat `channel_id`/`template_id`/`variable_mapping`, `sms_body`, `email_subject`/`email_body`, `page_intro`, `tips_enabled`, `tip_presets_cents`, `tip_min_cents`, `google_review_enabled`, `token_ttl_days` |
| `treatment_feedback_requests` | Je beendetem Termin: Termin-Gruppe, Kundin, Behandlerin (`staff_user_id`), `status` (scheduled/sent/skipped/failed/cancelled), `decision`, `scheduled_for`, Versand (`channel`, `channel_attempts`, `channel_error`), Token, Antwort (`stars_today`, `stars_overall`, `comment_today`, `comment_overall`, `compliments` (json, seit 03.10.2026), `callback_requested_at`, `responded_at`, `google_link_shown`, `opted_out_at`) |
| `treatment_tips` | Je Mollie-Zahlung: Betrag, `fee_cents`/`fee_source` (estimated/mollie), `net_cents`, `status` (open/paid/failed/canceled/expired/refunded), Mollie-IDs, `paid_method`, `paid_at`, `payout_month`, `paid_out_at` |
| `client_contact_preferences` | Je Phorest-Kunden-ID: `feedback_blocked`, seit wann, von wem, Quelle (`hub`/`customer`) |
| `users` (neu) | `treatment_feedback_excluded`, `feedback_photo_consent`, `feedback_personal_text` |
| `payroll_wage_types` | Lohnart `tips` („Trinkgeld", automatisch, steuerfrei) |

### Rechte

Migration `2026_09_29_200100_add_tips_permissions` (Katalog `PermissionCatalog`):
`view_tips` (Seite, eigene Zahlen; erbt von `view_bonus_board`), `view_team_tips` (alle
Behandlerinnen der erlaubten Institute; erbt von `view_bonus_board_branch`/`_all`),
`view_tip_comments` (Kommentare lesen; erbt wie `view_team_tips`). Die Terminansicht-Endpunkte
und die Kunden-Sperre laufen unter `view_appointment_detail`.

### Admin-Konfiguration

- **Team → Trinkgeld & Qualität** (`TreatmentFeedbackSettingResource`, „Standorte laden"):
  Modul an/aus, **Team darf abwählen** (`staff_can_skip`, Standard aus), Verzögerung, Link-Gültigkeit, Sendefenster, Kanal-Reihenfolge (Repeater, ziehbar),
  Superchat-Kanal und Meta-Vorlage mit Variablen-Zuordnung (`first_name`, `full_name`,
  `staff_first_name`, `branch_name`, `feedback_link`, `feedback_token`, `static`), SMS-Text,
  E-Mail-Betreff/-Text, Anrede-Text der Seite, Google-Link, Trinkgeld an/aus, Vorauswahl (€),
  Mindestbetrag.
- **Testversand** (Abschnitt in derselben Seite, seit 29.09.2026, TestFlight-Befund 201):
  „Test-WhatsApp", „Test-SMS", „Test-E-Mail" an eine frei eingegebene Nummer bzw. Adresse —
  mit dem aktuellen Formularstand (auch ungespeichert, auf einer `replicate()`-Kopie) und
  Beispieldaten (Anna Muster, Behandlerin = Vorname der Absenderin). `TreatmentFeedbackSender::sendTest()`
  legt **keine** Anfrage an, prüft keine Einwilligungen und verknüpft den Superchat-Kontakt der
  Testnummer mit keiner Kundin; E-Mail-Betreff mit `[TEST]`. Link (auch der Abmeldelink) zeigt
  auf die **Vorschau** `GET /shared/danke/vorschau/{branch}` — relativ signiert
  (`signed:relative`, 7 Tage), damit der WhatsApp-URL-Button den Pfad als „Link-Token" an
  `/shared/danke/` hängen kann. Die Vorschau rendert die echte Seite im gespeicherten Stand mit
  Hinweis-Banner; Absenden, Trinkgeld-Kasse (kein Mollie-Skript) und Abmelden sind ohne Wirkung.
- **Benutzer → Mitarbeiter-Verknüpfung:** „Von Trinkgeld & Qualität ausschließen", „Profilfoto auf
  der Bewertungsseite zeigen", „Persönlicher Satz".
- **Protokolle → Trinkgeld & Qualität – Protokoll** (`TreatmentFeedbackRequestResource`, nur lesen):
  jede Anfrage mit Versand-Ausgang, Sternen, Trinkgeld, Fehler/Grund, Kommentare im Modal.
- **Meta-Vorlage (Superchat):** Du-Form, eine Vorlage je Standort (Stand 17.10.2026):
  „Hallo {{Vorname}}, danke für deinen Besuch heute bei glattt in Bielefeld! 💛 Wie war deine
  Behandlung bei {{Freitext}}? … {{Freitext}} Ganz lieben Dank!" mit URL-Button (Dynamische URL)
  Basis `https://hub.glattt.com/shared/danke/` + Variable „Nur der Link-Token". Zuordnung im Admin:
  Vorname der Kundin, Vorname der Behandlerin, **„Trinkgeld-Satz"** (der Hub setzt je nach Schalter
  „Trinkgeld anbieten" den Satz mit Trinkgeld oder den Alternativ-Text ein — eine Vorlage für beide
  Fälle), Link-Token. Vorlage legt Jan in Superchat an; ohne genehmigte Vorlage greift der nächste Kanal.
- **Danke-WhatsApp (WhatsApp 2):** eigene Vorlage im selben Kanal, URL-Button Basis
  `https://hub.glattt.com/shared/danke/` + Variable „Nur Token/google" — so läuft der Klick über
  den Zähl-Umweg. Schalter, Uhrzeit am Folgetag (Standard 18:00) und Variablen im Abschnitt
  „Danke-WhatsApp (am Folgetag)".

### Endpunkte

| Route | Zweck |
|---|---|
| `GET/POST /shared/danke/{token}` | Bewertungsseite, Abgabe (einmalig) |
| `GET/POST /shared/danke/{token}/abmelden` | Abmeldung (Bestätigungs-Schritt) |
| `POST /shared/danke/{token}/rueckruf` | „Rückruf anfordern" nach der Bewertung (bis 3 Sterne, mit `callback_time`) |
| `GET /shared/danke/{token}/google` | Zähl-Umweg zum Google-Bewertungsfenster: merkt den Klick (Anfrage + `client_contact_preferences`), leitet weiter |
| `GET /shared/danke/trinkgeld/{uuid}`, `…/status` | Rücksprung von Mollie, Polling |
| `POST /api/shared/pay/applepay-session` | Apple-Pay-Merchant-Session (geteilt mit der Bezahlseite) |
| `GET /hub/treatment-feedback/appointment/{branch}/{id}/status` | Stand für den Beenden-Dialog (`enabled`, `blocked`, `would_send`, `reason`, `staff_name`) |
| `GET/POST /hub/treatment-feedback/client/{clientId}/preference` | Kunden-Sperre lesen/setzen |
| `GET /hub/staff/trinkgeld` | Seite (Web) |
| `GET /hub/staff/trinkgeld/data` | Ranking + `me` + `team_size` + `scope` + `kpis` (Statistik `personal.tip-ranking`) |
| `GET /hub/staff/trinkgeld/kpis` | KPI-Portfolio der Quelle `trinkgeld` |
| `GET /hub/staff/trinkgeld/verlauf` | Monate (Statistik `personal.tip-history`) |
| `GET /hub/staff/trinkgeld/bewertungen` | Einzelbewertungen (`staff_user_id`, `filter` = `comment`/`critical`, `limit`, `offset`); Antwort mit `counts` (all/comment/critical, folgen der Behandlerin), `staff` (Auswahlliste, folgt nicht der Behandlerin), `service_short`, `session_number` (die wievielte Sitzung, `null` = nicht bestimmbar), `staff_name` (Vor- und Nachname) sowie `branch_short`/`branch_name`/`branch_color` (Standort-Abzeichen) je Zeile; Namen der Auswahlliste vollständig, `can_read_comments` |
| `GET /hub/staff/trinkgeld/sitzungen` | Sterne nach Sitzungsnummer (Statistik `personal.rating-by-session`): `buckets` (1 … 9, `10+`) mit `ratings_count` und je Skala `count_today|overall`, `avg_stars_today|overall`, `dist_today|overall` (fünf Einträge, Index 0 = 1 Stern), dazu `unknown` (nicht bestimmbar), `total`, `scope` |
| `GET /hub/staff/trinkgeld/auszahlung` | Monate mit Behandlerinnen (Statistik `personal.tip-payouts`) |
| `GET /hub/staff/trinkgeld/me` | Eigene Kachel (Startseite Web) — dieselben Daten liefert `GET /api/app/start` als `tips` |
| `POST /api/webhooks/mollie` | Webhook (dritter Zweig: `treatment_tips.mollie_payment_id`) |
| `POST /api/cron/dispatch-treatment-feedback`, `…/reconcile-treatment-tips` | Cron |

Alle Hub-Endpunkte filtern über `date_from`/`date_to`/`branch_id` (`BranchVisibility`); die
Team-Sicht entscheidet `TipStatisticsService` anhand von `view_team_tips`.

### Trinkgeld, Gebühr und Auszahlung

- Zahlarten: alle aktiven Mollie-Methoden außer SEPA-Lastschrift und Überweisung
  (`TipPaymentService::EXCLUDED_METHODS`); Karte über Mollie Components, Apple Pay direkt,
  alles andere mit vorgewählter Methode zum Anbieter. Beträge zwischen Mindestbetrag und
  `tip_max_cents` (Standard 100 €, höchstens 500 €); ohne `tip_custom_enabled` nur die Vorauswahl —
  geprüft in `TipPaymentService::startPayment()`, nicht nur in der Kasse.
- Gebühr: beim Anlegen geschätzt (`estimateFee()`, Listenpreise DE netto je Zahlart), nach der
  Zahlung mit der bekannten Zahlart neu geschätzt, stündlich durch `MollieFeeResolver` ersetzt
  (Balance Transactions `type=payment`, `context.paymentId`, `deductions`/`resultAmount`;
  `fee_source=mollie`, `mollie_settlement_id`). Zahlungen ohne Mollie-Abrechnung (PayPal) behalten
  die Schätzung.
- Lohnmonat: `PayrollService::build()` nimmt bezahlte Trinkgelder des **Vormonats** (`paid_at`) je
  `staff_user_id` → `users.hr_employee_id` als Lohnart `tips` (Quelle `SOURCE_TIPS`, `source_ref`
  mit `tip_ids`); `export()` markiert sie mit `payout_month`/`paid_out_at`. **Betrag = Summe
  `amount_cents` (brutto, 100 %)** — seit 10.10.2026 (Jan); davor wurde `net_cents` (nach
  Mollie-Gebühr) genommen, was rechtlich nicht zulässig ist. Bereits gebaute oder übergebene
  Lohnmonate vor diesem Datum werden **nicht rückwirkend** geändert — wer sie korrigieren will,
  erfasst die Differenz als manuellen Posten. `fee_cents`/`net_cents` bleiben am Trinkgeld erfasst
  (Gebühr des Unternehmens, Zufluss bei Mollie), fließen aber nirgends mehr in eine Auszahlung;
  Hinweistext der Lohnart per Migration `2026_10_10_190000_tips_wage_type_hint_gross_payout`.

### Auswertungen

- Statistik-Registry (Kategorie Personal, Recht `view_tips`): `personal.tip-ranking` („Sterne &
  Trinkgeld je Behandlerin"; Umschalter `rankingMetric`, Standard `stars` = Balken Ø Sterne beider
  Skalen auf 0–5, `tips` = Balken Trinkgeld + Punkte Ø Sterne; Tabelle Ranking mit Spalte „Gebühr
  (Unternehmen)"), `personal.tip-history` (Umschalter `historyMetric`, Standard `stars` = Balken
  Anzahl Bewertungen, `tips` = Balken Trinkgeld; Linien Ø Sterne; Gebühr nur in der Tabelle),
  `personal.tip-payouts` (Balken „Auszahlung an die Behandlerinnen (100 %)" = Trinkgeld und daneben
  „Mollie-Gebühr (Unternehmen)" — **nicht gestapelt**, die Gebühr ist kein Teil der Auszahlung).
  Partials `resources/views/statistics/personal/tip-*.blade.php`, JS in
  `public/js/statistics/personal.js`. Die Antworten tragen `tips_cents` (voller Betrag),
  `fee_cents`, `net_cents` (nur Information, für ältere App-Builds) und in `…/auszahlung`
  zusätzlich `payout_cents` (= `tips_cents`).
- KPI-Registry Quelle `trinkgeld` (`TipStatisticsService::getKpis`, Vorperiode), seit 30.10.2026
  Sterne zuerst: `trinkgeld.avg_stars_today` (einzige hervorgehobene), `avg_stars_overall`,
  `ratings_count`, `response_rate`, dann `tips_total`, `tips_count`, `avg_tip`, `fees` („Gebühr
  (Unternehmen)", seit 10.10.2026 statt `tips_net`). Die Seite speichert die Reihenfolge unter
  `tips-kpis-v2` — der neue Schlüssel sorgt dafür, dass alte gespeicherte Reihenfolgen nicht die
  Sterne nach hinten schieben.
- Belegliste „Bewertungen" (keine Registry-Karte, Einzeldatensätze): `TipStatisticsService::ratings()`
  mit `filter`; **Kritik** = `stars_today ≤ 3` oder `stars_overall ≤ 3` oder `callback_requested_at`
  oder eine Problem-Karte (`whereJsonContains` je Schlüssel aus `feedback_issues`) — dieselbe Regel
  steht in `tipsPage.isCritical()` und `TipsRatingRow.isCritical` (App). `shortServices()` macht aus
  Phorest-Servicenamen eine Kurzform („Abo.LS-39 ACHSELN, ..Desinfektion" → „Achseln"; Präfixe,
  Desinfektion/Extrazeit fallen weg, Versalien werden normal geschrieben).
- **Sitzungsnummer (Maren Schlüter / Jan, 27.11.2026):** der wievielte **bezahlte Behandlungstag** der
  Kundin bis einschließlich des bewerteten Termins. `Treatments\TreatmentSessionCounter` liest den
  Termin-Spiegel `stats_historic_appointments` mit denselben Regeln wie die Sitzungen des
  Nachtrag-Assistenten (`TreatmentBackfillService::sessions()`): nur `state = PAID`, nicht gelöscht
  (`deleted`), nicht storniert (`activation_state != CANCELED`), keine Beratung
  (`consultation_services.is_consultation`, Join über die **Service-ID**), keine Begleitleistung
  (`NonTreatmentServices`: Desinfektion, Extrazeit, Haaranalyse, QK, „Vertrag unterschreiben“ …).
  Mehrere Termine am selben Tag sind **eine** Sitzung. Nummer = Behandlungstage **vor** dem Tag + 1 —
  der bewertete Tag zählt immer mit, auch wenn der Spiegel ihn erst beim nächsten Abgleich als bezahlt
  führt; `null`, wenn Kundin oder Datum fehlen oder der Spiegel keinen einzigen Behandlungstag der
  Kundin kennt. Papier-Nachträge (`treatment_settings`) fließen nicht ein — gezählt werden Termine.
  Gebündelt: `treatmentDays()` holt die Tage aller Kundinnen einer Seite in **einer** Abfrage (je
  1.000 Kundinnen), `numberOn()` zählt in PHP. Die Belegliste zeigt „Intim, Brust, Bauch · 7. Sitzung“
  (`tipsPage.serviceLine()`, App `TipsRatingRow.serviceLine`).
- **`personal.rating-by-session` „Sterne nach Sitzungsnummer“** (27.11.2026, Route
  `hub.staff.tips.rating-by-session`, `TipStatisticsService::ratingsBySession()`, gecacht wie die
  Nachbarn über `StatisticsCache`): Bewertungen im Zeitraum nach `responded_at` (wie Ranking und
  Verlauf), Team oder nur ich, Standort über `BranchVisibility`. Rubriken 1. … 9. Sitzung einzeln,
  ab der 10. gebündelt (`SESSION_BUCKET_MAX`), immer alle zehn; nicht bestimmbare in `unknown`
  (Hinweis über dem Diagramm, eigene CSV-Zeile). Diagramm: gestapelte Balken = Bewertungen je Sitzung
  nach 1–5 Sternen (Ampel aus den Statusfarben), Linie Ø Sterne (rechte Achse 1–5), Umschalter
  `sessionScale` Behandlung | Ergebnis (wirkt auch auf die Tabelle; Ø dort aus den Summen
  abgeleitet). Partial `rating-by-session.blade.php`, auf der Seite unter dem Verlauf.
  **Lesehilfe:** Bewertungen gibt es erst seit 09/2026 — hohe Sitzungsnummern stammen von
  Bestandskundinnen, die 1. Sitzung von Neukundinnen; kleine Rubriken schwanken stark.
- CSV-Export: `rating-by-session` (je Sitzung beide Skalen mit Ø, Anzahl und 1–5 Sternen), `tip-ranking`, `tip-history` (auch auf der Mitarbeiterperformance), `tip-payouts`
  (Spalten Trinkgeld, Auszahlung an die Behandlerin, Gebühr (Unternehmen) — keine Netto-Spalte mehr).
- Benachrichtigungs-Katalog `treatment_feedback`: `tip_received` und `rating_received` an die
  Behandlerin (`event_owners`), `low_rating` (≤ 2 Sterne auf einer Skala) an `view_team_tips`.

### Abwahl durch das Team (`staff_can_skip`, 29.10.2026)

Jan wollte, dass jede Kundin die Nachricht bekommt; am ersten Tag in den Instituten hatten zwei
Mitarbeiterinnen sie mehrfach abgewählt. Seitdem gilt je Standort `treatment_feedback_settings.staff_can_skip`
(Standard `false`):

- **`TreatmentFeedbackSetting::staffCanSkip($branchId)`** ist die einzige Abfrage. Ist sie `false`,
  setzt `TreatmentFeedbackScheduler::afterSessionEnded()` die übergebene `feedback_decision` auf
  `null` — auch aus älteren App-Versionen, die die Frage noch zeigen.
- **Sperren:** `ClientContactPreference::isFeedbackBlocked($clientId, $includeTeamBlocks)`. Ohne
  Abwahl-Recht zählt nur `feedback_blocked_source = customer` (Abmeldelink). Alte Team-Sperren
  (`hub`) bleiben in der Tabelle, wirken aber nicht — Planer, Sender (`preflightSkipReason`,
  `sendThanks`) und Portal-Banner prüfen so.
- **Kundenprofil:** `GET …/preference` liefert `team_can_change`
  (`TreatmentFeedbackSetting::staffCanSkipAnywhere()`, standortlos, weil die Akte keinen Standort hat)
  und meldet eine Team-Sperre ohne Recht als nicht gesperrt. `POST` mit `feedback_blocked: true`
  antwortet dann 403; Aufheben geht immer.
- **Oberfläche:** Status-Endpunkt liefert `staff_can_skip` und `blocked_by_customer`. Web
  (`end-session-modal`, `feedbackDecision()`) und App (`TreatmentFeedbackChoice`,
  `feedbackDecision`) zeigen ohne Recht nur den Hinweis, keine Schalter.

### Terminansicht, Kundenprofil, Startseite

- **Web:** `appointment-unified.js` lädt beim Öffnen des Notiz-Modals den Stand
  (`loadFeedbackStatus()`), das Modal zeigt die Schalter (`feedback-decision-glattt`), die
  Entscheidung geht als `feedback_decision` mit der Notiz; die Antwort trägt `feedback {status,
  scheduled_for}`. **App:** `AppointmentDetailModel.feedbackDecision`, `TreatmentFeedbackChoice`
  im Beenden-Blatt.
- **Kundenprofil:** Web `clientFeedbackPreference()` (Reiter Info, Abzeichen in der Übersicht),
  App `ClientFeedbackPreferenceCard` im Reiter Info — eigener Endpunkt, unabhängig vom
  Phorest-Speichern.
- **Startseite:** Web Kartentyp `tips` (`StartPageConfig`, `_card-tips.blade.php`, Endpunkt
  `hub.staff.tips.me`); App Abschnitt `tips` (`AppStartLayout::SECTIONS`, Standard nach
  `bonus_hero`), `AppStartService` liefert `tips` aus `TipStatisticsService::me()` — ohne je eine
  Anfrage als Behandlerin fehlt der Abschnitt still.

### Dank nach dem Trinkgeld (My glattt)

Entwurf 5 von Jan (01.10.2026, TestFlight M52): Ist ein Trinkgeld in der Kunden-App **vom Hub
als bezahlt bestätigt**, öffnet sich einmal je Anfrage ein Vollbild-Dank. Mit Foto-Freigabe
(`feedback_photo_consent`) fällt ein Polaroid herein, auf das sich „Danke“ schreibt; ohne Foto
springt ein großes goldenes Herz auf, darunter „Danke“ und „von {Vorname}“. Herzen steigen auf,
danach Betrag, Dankestext als Notiz und „Fertig“ (rund 3 s, „Bewegung reduzieren“ = sofort fertig).
Lief die Zahlung über „wird verarbeitet“, kommt der Dank, sobald `tip_paid_cents` im Datenstand
steht (gemerkt in `UserDefaults` `tipThanked.<uuid>`).

- **Text:** `TreatmentFeedbackSetting::thankYouText()` — zuerst `users.tip_thank_you_text`
  (die Mitarbeiterin selbst), sonst `treatment_feedback_settings.thank_you_text` (Standort,
  Admin), sonst `DEFAULT_THANK_YOU_TEXT`. Platzhalter `{kundin}`, `{behandlerin}` (alt:
  `{vorname}`, `{stadt}`); ohne Vornamen bleibt kein „Liebe ,“ stehen. Höchstens 300 Zeichen.
  Der Hub schreibt den fertigen Text als `feedback.thank_you_text` in den Portal-Datenstand.
- **Pflege:** Web-Profil-Karte „Dein Dank fürs Trinkgeld“ (`hub/profile/partials/thank-you-text`,
  nur für Phorest-verknüpfte Konten), glatttHub-App Einstellungen → Darstellung → „Trinkgeld“
  und einmaliger Schritt auf der Startseite (`should_prompt`, „Später“ setzt
  `tip_thank_you_prompted_at`). Endpunkte `GET|PUT /hub/profile/thank-you`,
  `POST /hub/profile/thank-you/prompted` (`ProfileThankYouController`, für Web und App).
- **Schrift:** „Danke“ ist keine Schrift-Darstellung, sondern ein nachgezeichneter Pfad in der
  Form von Dancing Script, gezeichnet wie „Pfad trimmen“ mit Pinselstift-Breite (abwärts dick,
  aufwärts dünn, in Kurven langsamer). Native Umsetzung `PenInk`/`PenWriting`
  (`ios/MyGlattt/Design/DankeWriting.swift`); dasselbe Verfahren schreibt seit 01.10.2026 das
  „My“ im Startbild. Die Web-Vorschau im Profil nutzt die Schrift selbst
  (`public/fonts/DancingScript-Regular.ttf`, OFL).

### Bewertung wie bei Uber (My glattt, 03.10.2026)

Jan wählte Entwurf A plus Schnellbewertung in der Mitteilung (Entwurfsseite
https://claude.ai/artifact/LYTdRBZdTH1mqWYsnSvp6a). Ziel: eine Frage je Schritt, ein Tipp reicht.

- **Ablauf (App, `ios/MyGlattt/Features/Start/FeedbackFlow.swift`):** Sterne → Lob-Karten (ab 4
  Sternen) bzw. Problem-Karten (bis 3) mit „Ergebnis bisher“, Kommentar und — bis 3 Sterne — Schalter
  „Sollen wir uns melden?“ → Trinkgeld (bei **jeder** Sternzahl, Entscheidung Jan) → bestehender Dank.
  Öffnet sich nach dem Termin **einmal von selbst** (`@AppStorage feedbackFlowShown`), sonst über
  Banner, Tageskarte (Sterne antippen) oder Mitteilung. iPhone Vollbild, iPad Form-Sheet.
- **Sterne sofort, Rest als Ergänzung:** Der Sterne-Tipp schickt `stars_today` sofort; Schritt 2
  schickt Karten, Kommentar, `stars_overall`, `callback`. `TreatmentFeedbackResponder::respond()` füllt
  bei einer schon beantworteten Anfrage **nur leere Felder** (`supplement()`), überschreibt nie.
  `compliments = null` heißt „Schritt 2 offen“, `[]` „übersprungen“ — die App liest das aus
  `snapshot.feedback.compliments`.
- **Schnellbewertung aus der Mitteilung:** Der Anlass `feedback_request` (Admin „Kunden-App“, muss
  eingeschaltet sein) trägt `category = FEEDBACK_RATE` und `feedback_id` (Spalte
  `customer_push_messages.data`, `CustomerApnsClient` setzt die Kategorie). Die App registriert fünf
  Aktionen (`QuickRating` in `App/PushSupport.swift`): 4–5 Sterne werden im Hintergrund gesendet,
  1–3 öffnen die App bei „Was war los?“. Damit das Portal die Anfrage sicher kennt, schreibt
  `TreatmentFeedbackSender` vor der Mitteilung die Anfrage in die Konten-Kopie
  (`PortalSnapshotService::refreshFeedback()`); zusätzlich frischt `PortalAppController::feedback()`
  bei unbekannter ID einmal auf.
- **Karten:** Schlüssel und Texte in `CustomerAppSettings` (`feedback_compliments`,
  `feedback_issues`, Admin „Kunden-App“ → „Bewertung nach dem Termin“), an die App über `/ich`
  (`app.feedback`). Der Hub speichert nur bekannte Schlüssel (`cleanCompliments()`). Die Seite
  „Trinkgeld“ zeigt sie als Badges an der Bewertung, dazu „Rückruf gewünscht“.
- **Web-Seite `/shared/danke` (seit 04.10.2026):** dieselben Karten unter den Sternen der heutigen
  Behandlung, ein- und ausgeblendet rein per CSS (`:has` auf den gewählten Stern, Klassen
  `.feedback-cards-positive`/`-issues`, Pillen `.feedback-chip`), Rückruf als Theme-Checkbox in der
  Problem-Gruppe. `SharedTreatmentFeedbackController::withCards()` behält nur die Gruppe, die zur
  Sternzahl passt (eine vorher angetippte, jetzt versteckte Gruppe zählt nicht); mit Sternen wird
  `compliments` mindestens `[]`. Falle: Die Bewertungsworte unter den Sternen reagierten auf jedes
  angehakte `input[value="1"]` — seit dem Rückruf-Häkchen auf `type="radio"` beschränkt.
- **Rückruf:** nur bis 3 Sterne und wenn `feedback_callback_enabled`; Anlass
  `treatment_feedback.callback_requested` an `view_team_tips` (Institutsleitung), Platzhalter
  `{karten}` steht in allen Trinkgeld-Anlässen.
- **Bezahlen:** über die App-Kasse (`?kasse=app`, siehe [Kundenportal](KUNDENPORTAL.md),
  Abschnitt „App-Kasse“).

### Bewertungs-Motor (17.10.2026)

Aus „Bewertungs-WhatsApp" (Knopf in der Terminansicht) und „Trinkgeld & Qualität" wird **eine**
automatische Nachricht nach jeder Behandlung (Booking-Masterplan, Entscheidungen Jan 17.10.2026):

- **Google-Knopf ab 4 Sternen** (vorher nur 5) für die heutige Behandlung — aber nur, bis die
  Kundin ihn **einmal geklickt** hat; danach nie wieder (Seite, App, WhatsApp 2). Einzige Stelle:
  `TreatmentFeedbackResponder::googleLinkFor()`; sie liefert den Zähl-Umweg
  `/shared/danke/{token}/google`, nie die Google-Adresse. Merker `client_contact_preferences.google_review_clicked_at`
  (je Kundin), zusätzlich `treatment_feedback_requests.google_clicked_at`. Die Google-Adresse bleibt
  in `review_whatsapp_settings.review_url`. Das Review-Gating (Google nur bei guten Sternen) ist eine
  bewusste Entscheidung von Jan trotz Google-Richtlinie.
- **WhatsApp 2 „Danke + Google"** am Folgetag (`thanks_send_at`, Standard 18:00), nur bei 4–5 Sternen
  ohne Google-Klick. `scheduleThanks()` plant beim Antworten (`thanks_status = scheduled`),
  `SendTreatmentThanksJob` → `TreatmentFeedbackSender::sendThanks()` prüft den Klick unmittelbar vor
  dem Versand erneut; Sicherheitsnetz im Cron `feedback:dispatch-due`.
- **Rückruf durch den Kundenservice (Büro):** Haken plus Wunschzeit (`callback_time`:
  vormittags/nachmittags/abends), auch nachträglich über „Rückruf anfordern" auf der Danke-Seite.
  `CallbackTicketService` legt ein Ticket an (Kanal `hub`, Tags `rueckruf`/`bewertung`, Anliegen
  „Rückruf", wenn im Admin angelegt) mit allen Angaben als interne Notiz und meldet es dem Team
  (`supportTicketCreated`). Erst ab Stichtag (`SupportMode::usesHub()`), davor nur die Meldung
  „Rückruf gewünscht". Der Kundin wird **keine Frist** genannt.
- **Pflicht** ist nur „Wie war deine Behandlung heute?" (`stars_today` required, Schild „Pflicht");
  alle übrigen Fragen tragen „freiwillig". Fragen linksbündig, Sterne mittig.
- **Trinkgeld:** Schalter `tips_enabled` (ganz), `tip_custom_enabled` (freier Betrag), `tip_max_cents`.
  WhatsApp 1 nennt das Trinkgeld über die Variable „Trinkgeld-Satz" (`tipSentence()`, Texte
  `tip_sentence`/`no_tip_sentence`, nie leer).
- **Manueller Knopf „Bewertungs-WhatsApp"** ruht an Standorten mit aktivem Modul
  (`ReviewWhatsappService::status()`/`send()`).
- App: `PortalSnapshotService` liefert `google_url` (Zähl-Umweg), `callback_time`, `tip_max_cents`,
  `tip_custom_enabled`; die native App wertet die neuen Felder noch nicht aus.

### Dateien

- Services: `app/Services/TreatmentFeedback/` (`TreatmentFeedbackScheduler`,
  `TreatmentFeedbackSender`, `TreatmentStaffResolver`, `TipPaymentService`, `MollieFeeResolver`,
  `TipStatisticsService`)
- Models: `TreatmentFeedbackSetting`, `TreatmentFeedbackRequest`, `TreatmentTip`,
  `ClientContactPreference`
- Jobs/Commands: `SendTreatmentFeedbackJob`, `ProcessTreatmentTipJob`,
  `DispatchDueTreatmentFeedback`, `ReconcileTreatmentTips`
- Controller: `SharedTreatmentFeedbackController`, `TreatmentFeedbackController`, `TipsController`,
  Livewire `Shared\TipPaymentPage`; Mail `TreatmentFeedbackMail`
- Views: `resources/views/shared/treatment-feedback*.blade.php`,
  `livewire/shared/tip-payment-page.blade.php`, `hub/staff/tips.blade.php`, `public/js/tips-page.js`
- Admin: `app/Filament/Resources/TreatmentFeedbackSettings/`, `TreatmentFeedbackRequests/`
- App: `ios/glatttHub/Tips/` (`TipsView`, `TipsModel`, `TipsModels`), `NativeMorePage.tips`,
  `CockpitView.tipsSection`, `TreatmentFeedbackChoice`, `ClientFeedbackPreferenceCard`
- Tests: `TreatmentFeedbackTest`, `TipsPageTest`, `PayrollTipsTest`,
  `TreatmentFeedbackSettingTest`, `TipsSnapshotTests`

### Gotchas

- **Kundenlinks nie mit `url()`:** `url()` übernimmt den Host der Anfrage — ein Testversand aus
  der App erzeugte Links auf `app.hub.glattt.com`. Alle /shared/*-Links laufen seit 30.09.2026 über
  `App\Support\PublicUrl::to()` mit `config('app.public_url')` (`PUBLIC_URL`, Prod
  `https://hub.glattt.com`, gesetzt in `cloudbuild*.yaml`) — auch Bezahlseite, Gutschein,
  Formular- und Buchungslinks, Zufriedenheit.
- **`{institut}` vs. `{stadt}`:** `{institut}` ist der volle Name („glattt Bielefeld“), `{stadt}`
  nur der Ort. Die Standardtexte nutzen `{stadt}`.
- **`appointment_date` ist eine Datum-Spalte mit date-Cast:** SQLite speichert „YYYY-MM-DD
  00:00:00"; Bereiche immer gegen volle Zeitstempel (`startOfDay`/`endOfDay`) vergleichen, sonst
  fehlt der letzte Tag.
- **`portfolioForSource()` liefert kurze IDs** (`tips_total`, nicht `trinkgeld.tips_total`) — die
  KPI-Zeile merkt sich Reihenfolge je kurzer ID.
- **Zweite Nachricht am selben Tag** wird übersprungen (Kundin mit zwei Terminen); die zweite
  Anfrage bleibt mit `skip_reason` im Protokoll.
- **Livewire-Kasse teilt `debt-checkout.js`** (`glatttDebtSubmit`, `glatttDebtApplePayStart`,
  `#mollie-components-config`) — nur eine Kasse je Seite.
- **Statistik-Komponenten im richtigen Block von `personal.js`:** Die Datei hat zwei IIFEs; nur der
  erste kennt `shared` (`monthLabel`, `baseOption`, `axisStyle`). Die drei Trinkgeld-Karten standen
  vom 29.09. bis 30.10.2026 im zweiten Block (Mitarbeiterperformance) → `shared is not defined`,
  alle drei Karten blieben leer (nur der Kopf). Neue Karten des Bereichs gehören in den ersten Block.
- **Offline-Stand in der App:** `TipsSnapshot` muss `nonisolated` außerhalb des `@MainActor`-Modells
  liegen (Swift 6: isolierte Codable-Konformanz erfüllt kein `Sendable`).
- **Mollie-Kontobewegungen filtern nicht nach Zahlung:** der Resolver liest rückwärts bis 1.500
  Bewegungen je Lauf und merkt sie sich; Gebühren älter als 45 Tage werden nicht mehr nachgezogen.

### Verweise

- Zufriedenheitsbefragung (Paketende, manuell): `ZUFRIEDENHEITSBEFRAGUNG.md`
- Bezahlseite und Mollie: `FORDERUNGSMANAGEMENT.md`, `GUTSCHEIN-VERKAUF.md`
- Lohnliste: `LOHNLISTE.md` · Benachrichtigungen: `NOTIFICATIONS.md` · Terminansicht:
  `APPOINTMENT-VIEW.md` · App: `IOS-APP.md` (Abschnitt „Native Trinkgeld")
- Wissen: `.github/knowledge/trinkgeld-qualitaet-modul.md`

## Changelog

| Datum | Änderung |
|---|---|
| 29.12.2026 | Trinkgeld im Hub und in der App ausgeblendet (`TipVisibility`, `TIPS_VISIBLE`), Seite heißt „Bewertungen“; Angebot an die Kundin und Lohnmonat unverändert |
| 27.11.2026 | Sitzungsnummer an jeder Bewertung (`session_number`, „Intim, Brust, Bauch · 7. Sitzung“) und Statistik „Sterne nach Sitzungsnummer“ (`personal.rating-by-session`, Endpunkt `…/sitzungen`, CSV `rating-by-session`), Web und App; Zählung im `TreatmentSessionCounter` |
| 30.10.2026 | Seite heißt „Bewertungen & Trinkgeld“, Sterne zuerst (KPIs, Ranking und Verlauf mit Umschalter Sterne/Trinkgeld), Bewertungen als kompakte Zeilen mit Filter Alle/Kommentar/Kritik/Behandlerin und Link zur Kundenakte, Behandlung in Kurzform, Auszahlungen nach unten; Fix: die drei Karten blieben seit 29.09. leer (`shared is not defined`); App: Reiter „Bewertungen“ mit Filter und Kundin antippen |
| 29.10.2026 | Nachricht nach der Behandlung nicht mehr abwählbar: Schalter „Team darf abwählen“ je Standort (Standard aus); ohne ihn keine Abwahl beim Beenden, keine Sperre im Kundenprofil, alte Team-Sperren wirken nicht, nur die Abmeldung der Kundin zählt |
| 17.10.2026 | Bewertungs-Motor Etappe 1: Google-Knopf ab 4 Sternen bis zum ersten Klick (Zähl-Umweg), Danke-WhatsApp am Folgetag, Rückruf mit Wunschzeit als Kundenservice-Ticket, Pflichtfeld, freier Trinkgeld-Betrag schaltbar mit Obergrenze, Trinkgeld-Satz als Vorlagen-Variable, manueller Bewertungs-Knopf ruht |
| 10.10.2026 | Trinkgeld geht zu 100 % an die Behandlerin (Jan): Lohnmonat nimmt `amount_cents` statt `net_cents`, Mollie-Gebühr nur noch als „Gebühr (Unternehmen)" in Statistik/CSV/App, KPI `trinkgeld.fees` ersetzt `tips_net`, Texte auf Kundenseite, My glattt, Hub-App und Anleitungen; frühere Netto-Lohnmonate bleiben unverändert |
| 04.10.2026 | Bewertungsseite im Browser: Lob-/Problem-Karten und Rückruf wie in der App |
| 03.10.2026 | My glattt: Bewertung wie bei Uber (Sterne, Lob-/Problem-Karten, Rückruf, Trinkgeld bei jeder Sternzahl), Schnellbewertung aus der Mitteilung, Karten auf der Seite „Trinkgeld“, Anlass „Rückruf nach Bewertung gewünscht“ |
| 01.10.2026 | Dank nach dem Trinkgeld in My glattt (Polaroid/Herz, geschriebenes „Danke“), eigener Dankestext am Hub-Konto, Standardtext je Standort |
| 30.09.2026 | Kundenlinks über `PublicUrl`, Mail mit Logo und Behandlerin (Foto/Initiale, Vorname), Knopf an der Stelle des Links, Platzhalter `{stadt}`, Bewertungsseite überarbeitet (Abstände, Wort-Rückmeldung zu Sternen, Kommentar klappt auf, Einblenden) |
| 29.09.2026 | Modul angelegt (Etappen 1–4): Nachricht nach der Behandlung, Bewertungsseite mit Trinkgeld, Admin je Standort, Seite „Trinkgeld", Berichte, Startseite, Terminansicht, Kundenprofil, native App |
