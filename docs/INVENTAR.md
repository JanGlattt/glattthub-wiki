# Inventar – Lager, Etiketten und Scan

Das Inventar führt alles, was im Keller der Scharnhorststraße (Büro) liegt: Laser-Ersatzteile,
Laser-Verbrauchsmaterial, Behandlungsbedarf, Büro- und Marketing-Material, Geräte und Möbel.
Diese Seite beschreibt **Absicht, Datenmodell, Services, Endpunkte, Etikettendruck und
Fallstricke**. Stand: Etappe 1 (01.12.2026, auf Staging).

## Für Endanwender — Überblick

- **Zwei Arten von Artikeln.** *Verbrauchsmaterial* wird als Menge an einem Lagerplatz geführt;
  das Etikett klebt am Platz, nicht an der Ware. *Einzelteile* (große Ersatzteile) bekommen je
  Stück ein eigenes Etikett und einen Status.
- **Ein Scan entscheidet, was passiert.** Platz-Etikett: entnehmen, hinzufügen, zählen.
  Teil-Etikett: Akte mit Umlagern und Statuswechsel. Hersteller-Seriennummer oder EAN: zuordnen.
- **Jede Buchung steht im Bewegungsbuch** mit Person, Zeit, Menge und Ziel. Bei einer Entnahme
  ist das Ziel (Institut oder Büro) Pflicht — daraus entsteht der Verbrauch je Institut.
- **Gedruckt und gescannt wird in der App**, verwaltet wird auch im Web unter
  *Betrieb → Inventar*.

!!! nutzerhandbuch "Bedienung: Betrieb 6 – Inventar · App 31 – Inventar"
    [Betrieb 6 – Inventar](https://hilfe.hub.glattt.com/betrieb/6/) (Web: Seite, Lagerplätze,
    Buchen, Druckliste und Etikettenformate) ·
    [App 31 – Inventar](https://hilfe.hub.glattt.com/app/31/) (Scannen, Buchen, Teil-Akte,
    Etikett drucken)

## Für Entwickler

### Architektur

| Baustein | Datei | Aufgabe |
|---|---|---|
| Schreibstelle | `app/Services/Inventory/InventoryService.php` | Einzige Stelle, die Bestände und Teile ändert: Transaktion, Zeilensperre, Zeile im Bewegungsbuch |
| Antworten | `app/Services/Inventory/InventoryPresenter.php` | Eine Antwortform für Web und App |
| Scan | `app/Services/Inventory/InventoryScanResolver.php` | Gescannten Text auflösen (Platz, Teil, Seriennummer, EAN) |
| Etiketten | `app/Services/Inventory/LabelZplRenderer.php` | Druckdaten (ZPL) aus dem Etikettenformat |
| Laser-Teile | `app/Services/Inventory/InventoryLaserParts.php` | Abhakliste und Verknüpfung mit Anbauteilen/Komponenten |
| Laser-Material | `app/Services/Inventory/LaserConsumableBridge.php` | Ein Bestand für Laser-Verbrauchsmaterial, Spiegel ins Laser-Modul |
| Endpunkte | `app/Http/Controllers/Inventory/InventoryApiController.php` | JSON unter `hub/inventory/api/*` |
| Web-Seite | `resources/views/hub/inventory/`, `public/js/inventory.js` | Überblick, Artikel, Lagerplätze, Bewegungen, Etiketten |

Rechte: `view_inventory` (lesen), `manage_inventory` (buchen und verwalten). Beide gingen per
Migration an die Rollen, die `manage_laser_master_data` tragen (Büro).

### Datenmodell

| Tabelle | Inhalt |
|---|---|
| `inventory_locations` | Baum Lager → Regal → Fach (`kind` warehouse/shelf/bin), `code` in Klarschrift (`K-R03-F2`), optional `laser_location_id` (je Laser-Standort höchstens ein Lager) |
| `inventory_items` | Stammdaten; `kind` unit (Einzelteile) oder stock (Verbrauchsmaterial), Kategorie, Einheit, Gebinde, Mindestbestand, EAN, Lieferant, Preis, optional `laser_consumable_id` |
| `inventory_stocks` | Menge je Artikel und Platz — nur über den `InventoryService` schreiben |
| `inventory_units` | Einzelteile mit Code `T-00412` (aus der ID), Seriennummer, Status, Platz, optional `asset` (Morph auf `LaserAttachment`/`LaserComponent`) |
| `inventory_movements` | Bewegungsbuch, nur anhängen: receipt, withdrawal, transfer, correction, status |
| `inventory_label_formats` | Etikettenformate (siehe unten) |
| `inventory_print_jobs` | Druckliste: Etiketten, die noch gedruckt werden sollen (je Etikett ein offener Eintrag, erneut gesetzt zählt die Anzahl hoch) |

Status eines Teils: `in_stock`, `mounted`, `shipped`, `in_repair`, `defective`, `retired`.
Montiert, versendet, in Reparatur und ausgemustert nehmen dem Teil den Lagerplatz; wer ein Teil
wieder einlagert, setzt es damit auf „Im Lager“.

### Codes und der Link im QR-Code

- Platz: `P-` + Platzcode (`P-K-R03-F2`), gedruckt als „K · R03 · F2“.
- Teil: `T-` + fünfstellige ID.
- Im QR-Code steht `<APP_URL>/i/<Code>`. Die Route `/i/{code}` leitet im Browser auf
  `/hub/inventory?scan=<Code>`; die App öffnet den Link als Universal Link
  (`AppleAppSiteAssociationController`, Komponente `/i/*`).
- `GET hub/inventory/api/scan?code=` nimmt Link oder Klartext und antwortet mit
  `kind` = `location` | `unit` | `item` | `laser_part` | `unknown` plus den Feldern der
  jeweiligen Detailantwort.

### Endpunkte (`hub/inventory/api`)

Lesen (`view_inventory`): `overview`, `locations`, `locations/{id}`, `items`, `items/{id}`,
`units/{id}`, `scan`, `movements`, `laser-parts`, `label-formats`, `print-jobs`.

Schreiben (`manage_inventory`): `POST locations`, `PUT locations/{id}`, `POST items`,
`PUT items/{id}`, `POST bookings`, `POST units`, `POST units/{id}/move`,
`POST units/{id}/status`, `POST|PUT|DELETE label-formats`, `GET labels/zpl`, `GET labels/sheet`,
`POST print-jobs`, `POST print-jobs/{id}/printed`, `DELETE print-jobs/{id}`.

`POST bookings` kennt vier Aktionen: `receive` (Zugang), `withdraw` (Entnahme, braucht
`target_branch_id` = Phorest-Branch-ID oder `office`), `transfer` (braucht `to_location_id`),
`correct` (`quantity` ist der gezählte Bestand). Ein Bestand fällt nie unter null — der Hub
antwortet mit 422 und einem deutschen Text.

### Etikettenformate und Druck

Die Etikettengröße ist eine Einstellung, kein Code: `inventory_label_formats` hält je Format
Name, Art (`unit` = Teil, `location` = Platz), Breite × Höhe in mm, Material (`gap` Lücke,
`mark` Schwarzmarke, `continuous` Endlos), Auflösung (203/300 dpi), Aufbau (`qr_left`,
`qr_top`), optional die Schwärzung und das Standardformat je Art.

`GET labels/zpl?kind=unit|location|test|calibrate&id=&format_id=&copies=` liefert die fertigen
Druckdaten als Text. Der `LabelZplRenderer` rechnet Millimeter in Druckpunkte um und setzt
QR-Code und Schrift in den verfügbaren Platz. **Die App schickt die Bytes unverändert an den
Drucker** — eine andere Rolle braucht ein neues Format, keinen App-Build. `kind=test` druckt
einen Rahmen an der Etikettenkante, `kind=calibrate` (`~JC`) lässt den Drucker nach einem
Rollenwechsel die Etikettenlänge neu messen.

Drucker: Zebra ZD421 Thermotransfer (203 dpi, WLAN und Bluetooth). Der zuerst betrachtete ZQ300 druckt nur thermodirekt;
Zebra nennt dafür etwa ein Jahr Haltbarkeit — zu kurz für Ersatzteile.

### Anbindung an das Laser-Modul

- **Teile bleiben im Laser-Modul.** Ein Inventar-Teil verweist per `asset` auf das Anbauteil
  bzw. die Komponente; Zustand und Montage stehen weiter dort. `GET laser-parts` listet alle
  nicht montierten Teile mit dem Stand „schon im Inventar?“, `POST units` mit
  `asset_source`/`asset_id` verknüpft (und legt nie doppelt an).
- **Laser-Verbrauchsmaterial hat einen Bestand.** Die Wahrheit steht in `inventory_stocks`;
  `laser_consumable_stocks.menge` ist ein Spiegel, damit Dashboard, App, Erinnerungen und
  `ConsumableStock::low()` unverändert lesen. Mindestbestand je Standort und letzter Wechsel
  bleiben im Laser-Modul. Der Spiegel zeigt die Summe im ganzen Lager des Laser-Standorts,
  also auch in Regalen und Fächern darunter.
- Die Migration `2026_12_01_130000_move_laser_consumables_to_inventory` legt je Material einen
  Artikel und je Laser-Standort mit Bestand ein Lager an. Behandlungs- und Schulungsräume
  stehen deshalb in `inventory_locations`, werden im Platzbaum aber ausgeblendet.

### Fallstricke

- **Keller dem Zentrallager zuordnen.** Damit Laser-Material aus dem Keller im Laser-Modul für
  das Zentrallager zählt, braucht das Keller-Lager den Laser-Standort (Dialog „Lagerplatz“,
  Feld „Gehört zu Laser-Standort“) — oder das von der Migration angelegte Lager wird zum Keller
  umbenannt.
- **Wartung schreibt `menge` direkt.** Die Hooks am Modell `ConsumableStock` buchen solche
  Änderungen ins Inventar durch: mehr wird Zugang, weniger Entnahme. Ein von der Wartung
  gesetzter Zählstand erscheint deshalb nicht als Korrektur.
- **`min_stock` am Artikel** ist bei Laser-Material die Summe der Standort-Mindestbestände zum
  Zeitpunkt der Migration und wird nicht nachgeführt.
- **Die Druckdaten sind bis zum Test am Gerät ungeprüft** (Lage des QR-Codes, Schriftgrößen).
- **Bluetooth zum Zebra** läuft über das MFi-Protokoll `com.zebra.rawport` (ExternalAccessory,
  `BluetoothLabelPrinter` in `ios/glatttHub/Inventory/LabelPrinter.swift`). glatttHub ist dafür
  seit 01.12.2026 bei Apple und Zebra für ZD421-Drucker freigegeben; die **PPID 133363-0044**
  gehört bei jeder App-Store-Einreichung in die Review Notes, sonst lehnt Apple ab. Ein anderes
  Druckermodell braucht eine neue Anfrage bei Zebra (`iOSApp@zebra.com`). Der zweite Weg ist
  WLAN (TCP 9100); der Druckweg wird je Gerät in der Druckseite gewählt.

### Tests

`tests/Feature/InventoryApiTest.php` (Buchen, Pflicht-Ziel, kein Bestand unter null, Scan,
Teile, Etikettenformate und Druckdaten, Druckliste und PDF-Bogen, Mindestbestand, Artikelfotos,
Rechte, Seite,
QR-Link, Laser-Teile),
`tests/Feature/InventoryLaserConsumableTest.php` (Übernahme, Brücke in beide Richtungen).

### Artikelfotos

Jeder Artikel hat ein Foto (`inventory_items.photo_path`) — je Artikel, nicht je Stück: Alle
Teile vom Typ „Laserkopf groß“ teilen sich ein Bild. `InventoryPhotoService` dreht Handy-Fotos
nach dem EXIF-Feld aufrecht und speichert zwei JPEGs (lange Kante 1600 und 400 px) unter
`inventory/items/<id>/<uuid>-full.jpg` bzw. `-thumb.jpg`; `photo_path` hält den Stamm ohne
Größen-Endung. Ablage wie die Laser-Medien: `gcs-private` in der Cloud, `public` lokal.

- `POST items/{id}/photo` (multipart, Feld `photo`, JPEG oder PNG bis 15 MB — das Server-Image liest kein WebP) und
  `DELETE items/{id}/photo` — beide `manage_inventory`, Antwort wie die Artikel-Detailantwort.
- `GET items/{id}/photo/{thumb|full}` liefert das Bild nur über die Hub-Sitzung.
- Jede Artikel-Zeile trägt `photo_url` und `photo_full_url`, jede Teil-Zeile `photo_url` ihres
  Artikels. Die Adresse enthält eine Versionsmarke (`?v=`), ein ersetztes Foto hat also eine neue
  Adresse und darf lange gecacht werden.
- `overview.counts.without_photo` und `overview.without_photo` nennen die Artikel ohne Foto,
  `GET items?without_photo=1` filtert die Liste — für das Nachfotografieren bei der Erfassung.

### Druckliste und Etikettenbogen

Neben dem Etikettendrucker gibt es einen zweiten Druckweg: `GET labels/sheet` liefert die offene
Druckliste als A4-Bogen (PDF, `LabelSheetService`, Vorlage `pdf/inventory-labels`), mit
`location_id` alle Platz-Etiketten eines Lagers oder Regals samt allem darunter. Die Etiketten
stehen in den Maßen ihres Formats mit Schnittrahmen. Die App druckt dieselbe Liste am
Etikettendrucker und meldet jeden Eintrag über `print-jobs/{id}/printed` ab.

### Mitteilung bei Mindestbestand

Katalog-Anlass `inventory.low_stock` (Modul Betrieb, Zielgruppe Recht `manage_inventory`): eine
Sammelmeldung je Tag mit Anzahl und den ersten Artikeln. Sie läuft im täglichen Befehl
`laser:check-reminders` mit — es braucht keinen eigenen Scheduler-Job. Laser-Verbrauchsmaterial
bleibt außen vor, das meldet weiter `laser.low_stock` je Standort.

### Offen (spätere Etappen)

Nachbestellliste mit Lieferanten und Wareneingang gegen eine Bestellung; Inventur als Zähl-Lauf,
Institutslager, Statistik „Verbrauch je Institut“ mit CSV-Export.
