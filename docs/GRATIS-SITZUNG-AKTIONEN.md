# Gratis-Sitzung als Zugabe-Aktion

Stand: 27.11.2026 · erste Aktion: **Weihnachtssitzung**, Unterschrift 01.12.–31.12.2026

## Für Endanwender

Wer im Aktionszeitraum ein Paket unterschreibt, bekommt je Körperzone **eine zusätzliche Sitzung
gratis**. Der Hub bucht sie nach dem Vertragsabschluss selbst in Phorest (als eigenes Abo
„Weihnachtssitzung …“) und verwendet sie beim ersten Termin **vor** den Paket-Sitzungen. Die Kundin
hat damit insgesamt eine Sitzung mehr; verpasst sie später einen Termin, ist das der „Joker“.

- Gilt für jeden neuen Paket-Vertrag in allen Instituten, auch bei Einmalzahlung.
- Gilt **nicht** für Upselling und Vertragsänderungen.
- Kombinierbar mit Gutschein-Aktion und Freunde werben.
- Die erste Rate vor Ort fällt weiterhin beim ersten Termin an.

Eine Klickanleitung folgt, sobald die Hinweise in Vertragsformular und Terminansicht stehen.

## Für Entwickler

### Warum eigene Leistungen

Der Hub kennt keine Sitzungszahl (sie steckt im Phorest-Abo) und schickt beim Buchen und Beenden nur
Leistung, Person und Zeit — von welchem Abo abgebucht wird, entscheidet Phorest. Bei zwei offenen Abos
auf **derselben Leistung** ist die Reihenfolge nicht verlässlich (Prod, 27.11.2026: 8-mal das ältere,
6-mal das neuere zuerst). Deshalb hat jedes Gratis-Abo eine **eigene Leistung**, und der Hub bucht
diese gezielt.

### Datenmodell

| Tabelle | Inhalt |
|---|---|
| `bonus_session_campaigns` | Aktion: `name`, `signed_from`, `signed_until`, `is_active`, `full_body_course_id`, `contract_clause` |
| `bonus_session_campaign_courses` | Gratis-Abo je Körperzone (`body_zone_id`, `phorest_course_id`) |
| `contracts` | `bonus_session_campaign_id` (Anspruch), `bonus_session_purchased_at`, `bonus_session_error` |

### Ablauf (`App\Services\Promotions\BonusSessionService`)

1. **Anspruch** — `assign()` läuft in `ContractCreationService::createFromSubmission()` und
   `createFromInstituteCapture()` direkt nach der Anlage. Maßgeblich ist `signed_at` (ersatzweise das
   Anlagedatum), nie der Kauftag: Bei Ratenzahlung läuft der Phorest-Kauf oft erst nach der
   SEPA-Unterschrift. Kein Anspruch bei `upsell_mode`, `upsell_replaces_contract_id`, Altimport;
   Vertragsänderungen im Fernabsatz laufen nicht über diese Wege.
2. **Gutschrift** — `grant()` wird von `PhorestContractPurchaseService::createFromContract()` nach dem
   erfolgreichen Vertragskauf gerufen: eigener 0-€-Kauf der Gratis-Abos, Belegnummer
   `<Vertragsnummer>-Z`. Wirft nie; ein Fehler steht in `bonus_session_error` und blockiert den Vertrag
   nicht. Fehlt für eine Zone das Gratis-Abo, wird nichts gebucht.
3. **Reihenfolge** — `replacedServiceIds()` in `BookingCalendarService::resolveClientServiceIds()` und
   `resolveClientServiceOptions()`: Solange ein Gratis-Abo offen ist, entfällt die Leistung des
   zugehörigen Paket-Abos (`body_zones.phorest_course_id` bzw. Ganzkörper-Abo). Das gilt für alle
   Buchungswege (Seitenblatt, Folgetermin, Direkt behandeln, Buchungs- und Verlege-Links, App).

### Einlösung

Der Hub beendet Termine per 0-€-Kauf (`PhorestController::markAppointmentRowsPaid()`). Phorest setzt
den Termin dabei auf PAID, bucht aber **keine Abo-Einheit ab** — auch nicht mit `clientCourseItemId`
am Kauf-Posten; `remainingUnits` lässt sich über die API nicht schreiben (am echten System verprobt,
30.11.2026). Nur die Phorest-Kasse bucht ab. Ohne Gegenmaßnahme bliebe das Gratis-Abo offen und der
Hub würde die Gratis-Leistung bei jedem Termin erneut buchen. Deshalb:

- `BonusSessionService::redeem($clientId, $serviceIds)` läuft beim „Termin beenden“ und **archiviert**
  das Gratis-Abo, dessen Leistung gerade behandelt wurde (voller Stand zurück, nur `archived = true`,
  Ablaufdatum unberührt). Wirft nie.
- Schon **vor** dem Beenden gilt `replacedServiceIds($openCourses, $clientId)`: Der Folgetermin wird
  im Hub gebucht, bevor der laufende Termin beendet ist. Steht die Gratis-Leistung in einem nicht
  stornierten Termin der Kundin (Terminhistorie aus Phorest über `getClientServiceHistory`, kennt auch
  künftige Termine; dazu der Spiegel der bezahlten Termine), bekommt der nächste Termin die
  Paket-Leistung und die Gratis-Leistung wird nicht mehr angeboten. Nach einer Absage steht sie
  wieder an erster Stelle. Der Abruf läuft nur für Kundinnen mit offenem Gratis-Abo.

Ein eingelöstes Gratis-Abo steht in Phorest also als „archiviert, Rest 1“ (Hub-Abschluss) oder mit
Rest 0 (Kasse hat ausgecheckt).

### Aktionscode oder Gratis-Sitzung (entweder-oder)

Kundinnen mit Black-November-Code wählen im Dezember 2026 zwischen ihrem Aktionsrabatt und der
Weihnachtssitzung (Jan, 01.12.2026). Die Rabatte mit Kürzel `BN26-…` gelten dafür bis 31.12.2026.

- `BonusSessionService::assign()`: Trägt der Vertragsrabatt ein Aktionskürzel
  (`price_discounts.promo_code`), entsteht kein Anspruch. Rabatte ohne Kürzel schließen nichts aus.
- `PromoCodeService::assertPromoNotDropped()` lehnt einen Vertrag ohne den gewonnenen Rabatt nicht
  mehr ab, solange eine Zugabe-Aktion läuft (`bonusAlternative()`).
- Vertragsformular (`form-fill.js`): Der Aktionsrabatt bleibt vorgewählt; der Aktions-Hinweis zeigt
  einen Umschalter „<Gewinn> | <Name der Aktion>“ (`promoChoose()`). Abgewählt bleibt abgewählt, auch
  wenn ein Zonen-Tipp den Rabatt zurücksetzt (`promoDeclined`). `/api/forms/promo-suggestion` liefert
  dazu `alternative: { name }`.

### Nachbuchen

```bash
php artisan promo:grant-bonus-sessions --dry-run
php artisan promo:grant-bonus-sessions [--contract=ID]
```

Erfasst Verträge mit Anspruch ohne Buchung, deren Paket in Phorest steht (Kauf `success` oder
`skipped`). Wiederholbar.

### Anlage in Phorest und im Admin

- Je Körperzone eine Leistung „<Zone> [Weihnachtssitzung 2026]“ (Name der Paket-Leistung plus
  Zusatz, z. B. „Arm - Links [Weihnachtssitzung 2026]“) zu **0 €** mit der Dauer der Paket-Leistung,
  Kategorie „2026 - glattt-Pakete“, **nicht online buchbar** (neue Leistungen sind es standardmäßig),
  und ein gleichnamiges Abo mit 1 Sitzung, in jeder Filiale einlösbar; Ganzkörper ein eigenes Abo.
  Seit 30.11.2026 in Magdeburg angelegt und über die Filial-Bibliothek allen sechs Standorten
  zugewiesen; die Abo-IDs gelten unternehmensweit.
- Die Zuordnung zur Aktion „Weihnachtssitzung 2026“ kommt aus der Migration
  `2026_11_30_120000_assign_christmas_bonus_session_courses` (über das Paket-Abo der Zone).
- Namen nicht mit „Abo“, „Auffrischung“, „Flex“, „Kostenlos“, „Erste.Sitz“ oder „Freund“ beginnen.
- Admin → Verkauf → **Gratis-Sitzung (Aktionen)** (Recht `manage_body_zones`): Zeitraum, Gratis-Abo je
  Zone und für Ganzkörper.

### Fallstricke

- Eine Leistung mit Preis schließt der Hub nicht per 0-€-Kauf ab, die Kasse müsste rabattieren.
- Termine, die direkt in Phorest gebucht werden, umgehen die Reihenfolge; das Gratis-Abo bleibt offen
  und wird beim nächsten Hub-Termin gebucht.
- Gratis-Abos sind kein Paket: Die Zufriedenheitsbefragung nimmt sie aus; „Aktive Körperzonen“ rechnet
  die Gratis-Sitzung dem Paket derselben Zone zu (Kauf ± 31 Tage); Bewertungen zählen sie als Sitzung 1.
- Widerruf: Die Maske „Pakete auf 0 setzen“ wählt das offene Gratis-Abo mit vor. Kein Wertersatz für
  eine genutzte Gratis-Sitzung.

### Dateien

`app/Services/Promotions/BonusSessionService.php`, `app/Models/BonusSessionCampaign*.php`,
`app/Console/Commands/GrantBonusSessions.php`, `app/Filament/Resources/BonusSessionCampaigns/`,
`tests/Feature/Promotions/BonusSessionTest.php`
