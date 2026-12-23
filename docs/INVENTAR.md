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
  Teil-Etikett: Akte mit Umlagern und Statuswechsel. Behälter-Etikett: Entnehmen/Hinzufügen
  direkt am Stammplatz des Artikels. Hersteller-Seriennummer oder EAN: zuordnen.
- **Behälter-Etikett (seit 23.12.2026).** Für die Kiste, in der Material nach Menge liegt: Name,
  QR-Code, Stammplatz, Mindestbestand, Kategorie und Bestellangaben, aber **keine Menge** — die
  ändert sich ständig, das Etikett bleibt gültig. Gibt es für jeden Artikel, auch für Einzelteil-
  Artikel (Kiste mit gleichen Ersatzteilen; die Stücke behalten ihr Teil-Etikett).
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
| Laser-Teile | `app/Services/Inventory/InventoryLaserParts.php` | Abhakliste und Verknüpfung mit Anbauteilen, Komponenten und ganzen Lasern |
| Laser-Material | `app/Services/Inventory/LaserConsumableBridge.php` | Ein Bestand für Laser-Verbrauchsmaterial, Spiegel ins Laser-Modul |
| Endpunkte | `app/Http/Controllers/Inventory/InventoryApiController.php` | JSON unter `hub/inventory/api/*` |
| Web-Seite | `resources/views/hub/inventory/`, `public/js/inventory.js` | Überblick, Artikel, Lagerplätze, Bewegungen, Etiketten |

Rechte: `view_inventory` (lesen), `manage_inventory` (buchen und verwalten). Beide gingen per
Migration an die Rollen, die `manage_laser_master_data` tragen (Büro).

### Datenmodell

| Tabelle | Inhalt |
|---|---|
| `inventory_locations` | Baum Lager → Regal → Brett (`kind` warehouse/shelf/bin — die unterste Ebene heißt in der Oberfläche „Brett“ und wird von unten nach oben gezählt), `code` in Klarschrift (`K-R03-B2`), optional `laser_location_id` (je Laser-Standort höchstens ein Lager) |
| `inventory_categories` | Kategorien als Daten (seit 02.12.2026): `key` (steht in `inventory_items.category`), `label`, `sort_order`, `is_system`. Die sieben mitgelieferten behalten ihre Schlüssel — an `laser_part` und `laser_consumable` hängt Logik —, eigene entstehen über `POST categories` aus dem Artikel-Formular (Web: „Neue Kategorie“, App: letzter Eintrag der Auswahl) und stehen vor „Sonstiges“. Gelesen wird nur über `InventoryCategory::labels()` (je Anfrage einmal); gleicher Name wird abgelehnt. Umbenennen und Löschen gibt es noch nicht. |
| `inventory_items` | Stammdaten; `kind` unit (Einzelteile) oder stock (Verbrauchsmaterial), Kategorie, Einheit, Gebinde, Mindestbestand, EAN, Lieferant, Preis, optional `laser_consumable_id` |
| `inventory_stocks` | Menge je Artikel und Platz — nur über den `InventoryService` schreiben |
| `inventory_units` | Einzelteile mit Code `T-00412` (aus der ID), Seriennummer, Status, Lagerzustand (`condition`), Platz, optional `asset` (Morph auf `LaserAttachment`/`LaserComponent`/`Laser`) |
| `inventory_movements` | Bewegungsbuch, nur anhängen: receipt, withdrawal, transfer, correction, status |
| `inventory_label_formats` | Etikettenformate (siehe unten) |
| `inventory_print_jobs` | Druckliste: Etiketten, die noch gedruckt werden sollen (je Etikett ein offener Eintrag, erneut gesetzt zählt die Anzahl hoch) |

Status eines Teils: `in_stock`, `mounted`, `shipped`, `in_repair`, `defective`, `retired`.

**Lagerzustand eines Teils** (`inventory_units.condition`, seit 04.12.2026): `new` (Neu), `repaired`
(Repariert), `used` (Gebraucht), leer = nicht erfasst (Bestand von vor der Spalte). Gewählt beim
Anlegen (`POST units` mit `condition`, im Web und in der App vorbelegt mit „Neu“), geändert über
`POST units/{id}/condition` (`InventoryService::setUnitCondition()`, Eintrag „Zustand: Neu →
Repariert“ im Bewegungsbuch). **Kommt ein Teil aus der Reparatur zurück ins Lager** (Status
`in_repair` → `in_stock`, auch durch Umlagern), wird es von selbst „repariert“. Die Auswahl liefert
`overview.unit_conditions`. Der Lagerzustand ist bewusst getrennt vom Status (wo ist das Teil?) und
vom Zustand im Laser-Modul (Risse, defekt).
Montiert, versendet, in Reparatur und ausgemustert nehmen dem Teil den Lagerplatz; wer ein Teil
wieder einlagert, setzt es damit auf „Im Lager“.

### Codes und der Link im QR-Code

- Platz: `P-` + Platzcode (`P-K-R03-B2`), gedruckt als „K · R03 · B2“.
- Teil: `T-` + fünfstellige ID.
- Artikel (Behälter-Etikett): `A-` + fünfstellige ID (`A-00042`), Spalte `inventory_items.code`,
  entsteht im `created`-Hook aus der ID, Bestand per Migration `2026_12_23_100000`. Der Resolver
  erkennt nur `A-` mit Ziffern dahinter — Platzcodes stehen immer hinter `P-`, auch ein Lager „A“
  kollidiert also nicht. Die App wandelt getipptes `a-00042` entsprechend um.
- Scan eines Behälter-Etiketts: Die Antwort trägt zusätzlich `focus_location` — den Stammplatz,
  ohne Stammplatz den einzigen Platz mit Bestand. App und Web öffnen damit sofort das Buchen an
  diesem Platz (auch wenn dort noch 0 liegen); bei einer EAN fehlt das Feld, die Platzwahl bleibt.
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
`POST categories`,
`PUT items/{id}`, `POST bookings`, `POST units`, `POST units/{id}/move`,
`POST units/{id}/status`, `POST units/{id}/condition`, `POST|PUT|DELETE label-formats`, `GET labels/zpl`, `GET labels/sheet`,
`POST print-jobs`, `POST print-jobs/{id}/printed`, `DELETE print-jobs/{id}`.

`POST bookings` kennt vier Aktionen: `receive` (Zugang), `withdraw` (Entnahme, braucht
`target_branch_id` = Phorest-Branch-ID oder `office`), `transfer` (braucht `to_location_id`),
`correct` (`quantity` ist der gezählte Bestand). Ein Bestand fällt nie unter null — der Hub
antwortet mit 422 und einem deutschen Text.

### Etikettenformate und Druck

Die Etikettengröße ist eine Einstellung, kein Code: `inventory_label_formats` hält je Format
Name, Art, Breite × Höhe in mm, Material (`gap` Lücke, `mark` Schwarzmarke, `continuous` Endlos),
Auflösung (203/300 dpi), Aufbau (`qr_left`, `qr_top`), optional die Schwärzung und den Standard.

**Je Rolle ein Format „für alle Etiketten“ (`usage = all`, seit 04.12.2026).** Im Lager liegt eine
Rolle im Drucker, und niemand wechselt sie je Etikett-Art: Teil-Etikett, Brett-Etikett und
Regalschild kommen deshalb von derselben Rolle. Angelegt sind die beiden bestellten Rollen
(Polyethylen, Thermotransfer mit Harzband): **75 × 50 mm** (Standard) und **60 × 30 mm**. Der
Standard unter den `all`-Formaten ist die eingelegte Rolle. Ein eigenes Format je Art (`unit`,
`location`, `shelf`) bleibt möglich und geht als Standard seiner Art vor
(`InventoryLabelFormat::defaultFor()`).

`overview` liefert die Formate zweimal: `label_format_rows` wie angelegt (Web-Verwaltung) und
`label_formats` je Etikett-Art aufgefächert — ein `all`-Format steht dort dreimal mit derselben ID.
Die App filtert nach der Art; so wählen auch ältere App-Stände jede Rolle.

`GET labels/zpl?kind=unit|location|test|calibrate&id=&format_id=&copies=` liefert die fertigen
Druckdaten als Text. Der `LabelZplRenderer` rechnet Millimeter in Druckpunkte um. **Die App
schickt die Bytes unverändert an den Drucker** — eine andere Rolle braucht ein neues Format,
keinen App-Build. `kind=test` druckt einen Rahmen an der Etikettenkante, `kind=calibrate` (`~JC`)
lässt den Drucker nach einem Rollenwechsel die Etikettenlänge neu messen.

**Aufbau des Etiketts (seit 04.12.2026):**

- **QR-Code** links als ZPL-Code (`^BQ`), der **Textteil als Bild** (`^GFA`, Z64 = zlib + Base64 +
  CRC-16) in der Hausschrift — dieselben Schriftdateien wie die PDFs (`FontSettingsService::pdfFaces()`,
  Standard Lato). Der Klartext steht zusätzlich als `^FX`-Kommentar in den Druckdaten.
- Weil die Breite an der Schriftdatei gemessen wird, **bricht der Titel an Wortgrenzen um** (bis
  drei Zeilen), Zusatzzeilen bis zwei; die Schrift wird kleiner, bevor etwas mit „…“ gekürzt wird.
  Die eingebaute Druckerschrift ließ sich nur schätzen und druckte Überlänge übereinander.
- Unten rechts steht das **glattt-Symbol** (einfarbig aus `public/images/glattt-icon.png`), links
  daneben der Code des Teils.
- **Zustand als schwarzer Balken mit weißer Schrift** über dem Text (`conditionBadge()`, auch als
  `label_badge` an jedem Teil in den Antworten). Rangfolge: Status des Teils (IN REPARATUR, DEFEKT,
  AUSGEMUSTERT) → Schaden aus dem Laser-Modul (KLEINE RISSE, GROSSE RISSE, DEFEKT) → **Lagerzustand**
  (NEU, REPARIERT, GEBRAUCHT) → „GUT“ aus dem Laser-Modul. Ohne all das bleibt das Etikett ohne
  Balken. Ändert sich der Zustand, muss das Etikett neu gedruckt werden.
- Der PDF-Bogen (`LabelSheetService`) zeigt denselben Balken, aber kein Symbol.

Vorschau ohne Drucker: Druckdaten an einen ZPL-Betrachter geben (z. B. Labelary) — nur mit
Beispieldaten, keine echten Seriennummern an fremde Dienste.

Drucker: Zebra ZD421 Thermotransfer (203 dpi, WLAN und Bluetooth). Der zuerst betrachtete ZQ300 druckt nur thermodirekt;
Zebra nennt dafür etwa ein Jahr Haltbarkeit — zu kurz für Ersatzteile.

### Anbindung an das Laser-Modul

- **Teile bleiben im Laser-Modul.** Ein Inventar-Teil verweist per `asset` auf das Anbauteil
  bzw. die Komponente; Zustand und Montage stehen weiter dort. `GET laser-parts` listet alle
  nicht montierten Teile mit dem Stand „schon im Inventar?“, `POST units` mit
  `asset_source`/`asset_id` verknüpft (und legt nie doppelt an).
- **Ganze Laser (seit 04.12.2026).** Dieselbe Liste führt mit `source = laser` die Laser, die nicht
  in einem Behandlungsraum arbeiten (Betriebsstatus Im Lager, In Reparatur, Außer Betrieb); aktive
  Laser stehen bewusst nicht darin. Seriennummer ist die der Top-Unit (auch der Scan findet sie),
  der Artikel heißt „Laser <Modell>“, statt eines Zustands liefert die Zeile den Betriebsstatus.
  Der Zustandsbalken auf dem Etikett kommt beim Laser nur aus Status und Lagerzustand.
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
  WLAN; der Druckweg wird je Gerät in der Druckseite gewählt.
- **WLAN-Druck geht über TLS-Port 9143, nicht 9100.** Zebra-Drucker, die seit 08/2025 in der EU
  verkauft werden (EU-RED, Link-OS ab 7.4.2), haben TCP 9100 ab Werk abgeschaltet — der ZD421 im
  Büro lehnte die Verbindung ab, die App meldete „antwortet nicht“ (18.12.2026).
  `NetworkLabelPrinter` schickt das ZPL deshalb über TLS an 9143 („Raw über TLS“) und versucht
  9100 nur, wenn der Drucker 9143 ablehnt (ältere Geräte). Das Zertifikat des Druckers ist
  selbstsigniert: `LabelPrinterTrust` merkt sich je Adresse den Fingerabdruck beim ersten Kontakt
  und lehnt danach jedes andere ab; wer die Adresse über „Ändern“ neu sichert, lernt den Drucker
  neu an (getauschtes oder zurückgesetztes Gerät). Am Drucker muss nichts freigeschaltet werden.
  Prüfen ohne App: `printf '^XA…^XZ' | openssl s_client -quiet -connect <ip>:9143`.
- **`~SD` aus dem Etikettenformat überschreibt die im Drucker gespeicherte Druckdichte** (Büro:
  25 für Harzband). Ist `darkness` am Format gesetzt, muss der Wert zum Farbband passen.

**Versatz je Format (`offset_x_mm`, `offset_y_mm`, seit 21.12.2026).** Bedruckt der Drucker eine Rolle
zu hoch oder zu weit links, schiebt `LabelZplRenderer::at()` jeden Feldanfang (`^FO`) um diese
Millimeter (−5 bis 5; positiv = nach rechts bzw. unten). Der Versatz steckt nur in den Druckdaten —
keine `^LT`/`^LS`-Befehle, der Drucker bleibt, wie er eingestellt ist. Geprüft wird mit dem Testdruck:
Der Rahmen muss rundum 1,5 mm vom Rand stehen. Anlass: ZD421 im Büro druckte die Rolle 75 × 50 mm
auch nach dem Kalibrieren rund 2 mm zu hoch und 1,5 mm zu weit links.

### Tests

`tests/Feature/InventoryApiTest.php` (Buchen, Pflicht-Ziel, kein Bestand unter null, Scan,
Teile, Etikettenformate und Druckdaten, Druckliste und PDF-Bogen, Mindestbestand, Artikelfotos,
Rechte, Seite,
QR-Link, Laser-Teile),
`tests/Feature/InventoryLaserConsumableTest.php` (Übernahme, Brücke in beide Richtungen).

### Fester Platz, Suche und Regalplan

- **Stammplatz** (`inventory_items.home_location_id`): Jeder Artikel gehört auf ein Brett — je
  Artikel, nicht je Stück. Der `InventoryService` setzt ihn beim ersten Einlagern (`adoptHome`)
  und ändert einen gesetzten Platz nie still; verlegt wird er über `PUT items/{id}`
  (`home_location_id`). Jede Artikel-Zeile trägt `home` (Platz-Zeile oder null).
- **Liegt falsch:** `overview.misplaced` listet Bestand an einem fremden Brett und Einzelteile im
  Lager, die woanders liegen als ihr Artikel hingehört.
- **„Wo ist …?“:** `GET find?q=` sucht nach Name, EAN, Bestellnummer, Seriennummer und
  Etikett-Code und liefert je Artikel `places` (Platz, Menge, `is_home`). Dieselbe Suche speist die
  Gruppe „Inventar“ der globalen Hub-Suche (`GlobalSearchService::searchInventory`).
- **Regalplan:** `GET map` liefert den Platzbaum, je Knoten `home_items` (was dort hingehört, mit
  Foto und `quantity_here`). Die Bretter werden von unten nach oben gezeichnet.
- **Etiketten:** Regalschild und Brett-Etikett kommen von der eingelegten Rolle (Format
  `usage = all`); ein eigenes Regalschild-Format (`usage = shelf`) geht vor, wenn eines angelegt
  ist. Am Brett steht, was dorthin **gehört**.
- **Platz-Foto:** `POST|DELETE locations/{id}/photo`, Ablage und Auslieferung wie beim Artikelfoto.
- **Platzcodes:** Die Migration `2026_12_01_200000_…` stellt `…-F<n>` auf `…-B<n>` um, wo der neue
  Code frei ist. Schon gedruckte Etiketten mit `F` lösen danach nicht mehr auf.

### Entnahme-Listen, Bestellungen, Inventur

`InventoryWorkflowService` und `InventoryWorkflowController`; Mengen ändert weiterhin nur der
`InventoryService`.

| Ablauf | Tabellen | Endpunkte | Regel |
|---|---|---|---|
| Entnahme-Liste | `inventory_pick_lists`, `…_lines` | `pick-lists`, `pick-lists/{id}`, `…/lines/{id}/pick`, `…/close` | Zeilen in Laufreihenfolge (Platzcode, Stammplatz zuerst); Abhaken bucht eine Entnahme für das Institut der Liste |
| Bestellung | `inventory_orders`, `…_lines` | `orders` (mit `suggestion`), `orders/{id}`, `…/lines/{id}/receive`, `…/close` | Vorschlag = unter Mindestbestand, aufgefüllt auf das Doppelte in ganzen Gebinden; Wareneingang am Stammplatz |
| Inventur | `inventory_counts`, `…_lines` | `counts`, `counts/{id}`, `…/lines/{id}`, `…/close` | Soll = Bestand beim Start; der Abschluss vergleicht mit dem Bestand **dann** und korrigiert nur gezählte Zeilen; Einzelteile zählt der Lauf nicht |

### Statistik „Verbrauch je Institut“

Registry-Statistik `inventar.verbrauch` (`InventoryConsumptionService`, Partial
`statistics/inventar/verbrauch`, `public/js/statistics/inventar.js`), eingebunden im Reiter
„Verbrauch“ und im Eigenen Dashboard wählbar. Quelle sind die Entnahmen des Bewegungsbuchs
(`target_branch_id`); Einzelteile zählen nicht mit, die Menge mischt Einheiten. CSV-Quelle
`inventory-consumption` (Export-Seite `inventar`).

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
`location_id` alle Platz-Etiketten eines Lagers oder Regals samt allem darunter, mit
`location_id` + `items=1` die Behälter-Etiketten aller aktiven Artikel, deren Stammplatz darin
liegt (sortiert nach Platz, dann Name; Knopf „Behälter-Etiketten als PDF“ am Lagerplatz).

**Behälter-Etikett technisch:** `kind=item` in `labels/zpl` und `print-jobs` (Spalte
`inventory_print_jobs.item_id`), Renderer `LabelZplRenderer::forItem()`, Zeilen aus
`itemLines()` in fester Rangfolge (Platz → Mindestbestand → Kategorie → Best.-Nr./Lieferant) —
reicht die Höhe nicht, fallen sie von unten weg. Format-Art `item`; die Rollen-Formate
`usage = all` gelten mit, `overview.label_formats` fächert sie auch für `item` auf. Ältere
App-Stände ohne `item` fallen in der Druckseite auf die Platz-Formate zurück. Die Swift-Seite baut
dieselben Zeilen für die Vorschau (`InventoryLabelTarget.item`). Die Etiketten
stehen in den Maßen ihres Formats mit Schnittrahmen. Die App druckt dieselbe Liste am
Etikettendrucker und meldet jeden Eintrag über `print-jobs/{id}/printed` ab.

### Druck am Mac (Desktop-App ab 1.3.3)

Seit 21.12.2026 druckt auch die Inventar-Seite des Hubs am Etikettendrucker — aber nur in der
Desktop-App, denn ein Browser kann den Drucker nicht ansprechen (Rohdaten über TLS, Port 9143).
Die Seite holt dieselben Druckdaten wie die iOS-App (`GET labels/zpl`) und reicht sie über die
Preload-Brücke `window.electronLabelPrinter.send(host, zpl)` an den Hauptprozess
(`electron/label-printer.cjs`, Details in [DESKTOP-APP.md](DESKTOP-APP.md), Abschnitt
„Etikettendruck“). Es gibt keinen zweiten Renderer: Versatz, Format und Inhalt sind mit dem Druck
aus der App identisch.

- **Sichtbarkeit:** `printer.available` (Brücke vorhanden) blendet die Karte „Etikettendrucker an
  diesem Mac“ ein, `canPrint` (zusätzlich Adresse gesichert) die Knöpfe „Alle drucken“ und
  „Drucken“ in der Druckliste, „Testdruck“ je Format und „Etikett drucken“ an Lagerplatz und
  Teil-Akte. Im Browser und in älteren App-Versionen bleibt alles wie zuvor.
- **Adresse je Mac:** `localStorage['inventory.printer.host']`. „Sichern“ ruft
  `electronLabelPrinter.forget(host)` — die App lernt das Zertifikat des Druckers neu an.
- **Abhaken:** `printJob()` meldet einen Eintrag erst nach bestätigtem Druck über
  `print-jobs/{id}/printed` ab; „Alle drucken“ bricht beim ersten Fehler ab, der Rest bleibt stehen.
- **Rückmeldung** über `window.showToast`; die Fehlermeldungen kommen fertig aus der App.

### Mitteilung bei Mindestbestand

Katalog-Anlass `inventory.low_stock` (Modul Betrieb, Zielgruppe Recht `manage_inventory`): eine
Sammelmeldung je Tag mit Anzahl und den ersten Artikeln. Sie läuft im täglichen Befehl
`laser:check-reminders` mit — es braucht keinen eigenen Scheduler-Job. Laser-Verbrauchsmaterial
bleibt außen vor, das meldet weiter `laser.low_stock` je Standort.

### Offen

Institutslager als eigene Lager, Anforderungen aus den Instituten, native Fassung der
Statistik-Karte (die App zeigt die Web-Karte).
