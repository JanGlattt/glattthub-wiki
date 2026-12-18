# Freundesgutscheine

## Für Endanwender

Bestandskundinnen bekommen eine WhatsApp mit einem persönlichen Link und können bis zu **drei Gutscheine über
50 €** an Freundinnen und Freunde verschenken. Jeder Gutschein gilt **nur für ein glatttPaket**, nur für Personen
**ohne früheren Vertrag**, **einmal pro Person** und nicht zusammen mit „Freunde werben“. Der Vertrag muss bis zum
**28.02.2027** unterschrieben sein. Die Schenkerin bekommt keine Prämie.

In Phorest entsteht der Gutschein erst, wenn die beschenkte Person ihn mit Name und Handynummer einlöst. Beim
Vertragsabschluss erscheint er im Preis-Modul unter den Gutscheinen. Im Hub prüft das System die Bedingungen; **an der
Phorest-Kasse muss das Team auf die Notiz am Gutschein achten** („NUR FÜR EIN GLATTTPAKET“).

**Versand** (Admin → Betrieb → Kundennachrichten → Freundesgutscheine): Empfängerinnen ermitteln, Testnachricht an
die eigene Kundenakte, Standort einschalten, stapelweise senden (höchstens 500 je Klick und Standort). Der Versand
läuft seit dem 18.12.2026, nur zwischen 9 und 20 Uhr. **Erfolg:** Karte „Freundesgutscheine“ im Bericht „Gutschein-Aktion“; wer wem
geschenkt hat, steht auf der Admin-Seite.

## Für Entwickler

### Ablauf

1. `FriendVoucherCampaign::collect()` legt Schenkerinnen an (`friend_voucher_givers`, je Kundin und Handynummer einmal).
2. `dispatchBatch()` plant `SendFriendVoucherWhatsappJob` ein; `send()` prüft die Einwilligung noch einmal live in Phorest.
3. `/shared/freundesgutscheine/{token}` — Schenkerin erzeugt bis zu drei Links (`friend_vouchers`, Status `open`).
4. `/shared/freundesgutschein/{code}` — beschenkte Person löst ein (`FriendVoucherService::claim()`), der Gutschein wird
   sofort angelegt, sonst über `CreateFriendVoucherJob` (idempotent über die vorab gespeicherte Seriennummer).
5. Vertrag: `FriendVoucherRules::assertRedeemable()` prüft, `contract_voucher_redemptions` hält die Verrechnung fest.

### Ausdrucken

Beide Seiten bieten eine Karte als PDF (A5 quer, Vorlage `pdf.voucher-gift`). Auf der Karte der Schenkerin
(`…/{token}/{position}/drucken`) führt der QR-Code zur Einlöseseite, weil es noch keine Gutscheinnummer gibt; nach dem
Einlösen ist sie nicht mehr abrufbar. Die beschenkte Person druckt ihren Gutschein mit Nummer (`…/{code}/drucken`, nur
auf dem Gerät, das eingelöst hat).

### Empfängerinnen

Vertrag `active`, oder `completed`/`modified` mit Besuch in den letzten 12 Monaten; volljährig, Handynummer,
`sms_marketing_consent` im Phorest-Spiegel, sichtbares Institut, nicht archiviert oder gesperrt. Das Institut kommt aus
dem jüngsten Vertrag.

### Schutzregeln

- **Einheitliche Absage** beim Einlösen: Die Seite verrät nicht, ob eine Handynummer zu einer Kundin gehört. Dazu
  `throttle:friend-voucher` (10 je Minute und Adresse, 20 je Tag und Link).
- Name und Gutscheinnummer sieht nur das Gerät, das eingelöst hat — den Link kennt auch die Schenkerin.
- Link-Vorschauen (WhatsApp, Facebook …) zählen nicht als „geöffnet“.
- **STOP** als Antwort (`ProcessSuperchatWebhookJob` → `handleInbound()`) sperrt die Schenkerin und setzt
  `smsMarketingConsent` in Phorest auf `false`.
- Versand nur mit `APP_ENV=production`: Der Knopf der Vorlagen zeigt fest auf `hub.glattt.com`.

### Von der Konsole starten

`scripts/freundesgutscheine.sh` (mit persönlichem gcloud-Login) ruft `/api/cron/friend-vouchers` auf:
`status`, `ermitteln`, `test <Kundennummer> <Institut>`, `an|aus <Institut>`, `senden <Institut> <Anzahl>`. Dahinter
steht `friend-vouchers:campaign` mit denselben Sperren wie auf der Admin-Seite. Kein Scheduler-Job.

### Auswertung

`VoucherCampaignStatisticsService::getFriendVouchers()` → Statistik `gutscheinaktion.friends` (Web, Dashboard, App),
CSV-Quelle `voucher-campaign-friends`. Die ersten drei Stufen zählen Schenkerinnen, danach Gutscheine bzw. Beschenkte.
Testempfängerinnen (`is_test`) zählen nirgends mit.

### Fallstricke

- Beschenkte ohne Kundenakte werden über die Handynummer zugeordnet. Bucht sie mit einer anderen Nummer, fehlen Termin
  und Vertrag in der Auswertung.
- Staging arbeitet gegen das echte Phorest: Einlösen dort legt einen echten Gutschein an.
- Die Aktion kostet die Schenkerin gegenüber „Freunde werben“ die Prämie — Nachfragen sind zu erwarten.

### Dateien

`app/Services/FriendVouchers/*`, `app/Http/Controllers/Shared/SharedFriendVoucherController.php`,
`app/Filament/Pages/FriendVouchers.php`, `resources/views/shared/friend-voucher*.blade.php`,
Tests `tests/Feature/FriendVoucherTest.php`.

## Changelog

- **17.12.2026** — Erste Fassung, fünf WhatsApp-Vorlagen je Institut von Meta genehmigt.
