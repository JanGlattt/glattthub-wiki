# Behandlungseinstellungen (Treatment Settings)

Die Behandlungseinstellungen — im Hub „Einstellungszettel" — erfassen und dokumentieren die
Laser-Parameter je Körperzone eines Termins (Laserkopf, Hauttyp/Skintel, Haar, empfohlene und
genutzte ms/Joule, Notizen, Fotos). Die Daten werden pro Kundin und Zone über alle Behandlungen
hinweg protokolliert, mit automatischer Sitzungsnummer, Behandlungshistorie als Tabelle und
Warnungen, wenn die Werte nicht steigen. Das Modul ist für Tablets ohne Tastatur gebaut. Diese
Seite beschreibt Verhalten, Datenmodell, Endpunkte, UI-Komponenten und Fallstricke; die Bedienung
Schritt für Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Terminansicht 8 und Kundenverwaltung 6 im Nutzerhandbuch"
    [Terminansicht 8 – Behandlungstermin & Einstellungszettel](https://hilfe.hub.glattt.com/terminansicht/8/) —
    Behandlungstermin starten, Zone wählen, Zettel ausfüllen und speichern, wenn die Werte nicht steigen,
    Fortschritt im Blick, Behandlung beenden ·
    [Kundenverwaltung 6 – Unterlagen & Behandlungsverlauf](https://hilfe.hub.glattt.com/kundenverwaltung/6/) —
    Einstellungszettel und Behandlungsfotos im Kundenprofil lesen.

    Angrenzend: [Terminansicht 10 – Sitzungsbestätigung](https://hilfe.hub.glattt.com/terminansicht/10/)
    (das Pflichtformular, das den Einstellungszettel sperrt).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Funktionsumfang und Verhalten](#funktionsumfang-und-verhalten-seit-februar-2026)
    - [Zonen gemeinsam behandeln & zweite Einstellung](#zonen-gemeinsam-behandeln-zweite-einstellung-seit-13102026)
    - [Werte korrigieren](#werte-korrigieren-seit-29102026)
    - [Qualitätskontrolle](#qualitatskontrolle-seit-02112026)
    - [URL-Struktur](#url-struktur)
    - [Dateistruktur](#dateistruktur)
    - [Datenbank-Schema](#datenbank-schema)
    - [UI-Komponenten](#ui-komponenten)
    - [Controller-Methoden](#controller-methoden)
    - [Behandlungsnummerierung](#behandlungsnummerierung)
    - [Tablet-Optimierung](#tablet-optimierung)
    - [SQL für Cloud-Deployment (veraltet)](#sql-fur-cloud-deployment-veraltet)
- [Verwandte Dokumentation](#verwandte-dokumentation)

---

## Für Anwender — Überblick

**Was das Modul leistet.** Während eines laufenden Behandlungstermins öffnet die Kachel
„Einstellungszettel" in der Terminansicht eine Körpergrafik; ein Tipp auf eine Zone (oder eine
selbst benannte Zusatz-Zone wie „Kinn") zeigt alle bisherigen Sitzungen dieser Zone als Tabelle
und darunter die geführte Eingabe der aktuellen Sitzung in sechs Gruppen (Laserkopf, Hauttyp,
Haar, empfohlene Werte, genutzte Werte, Notizen und Fotos). Die Sitzungsnummer und die
Mitarbeiterin kommen automatisch aus Historie und Phorest-Termin. Im Kundenprofil sind dieselben
Daten lesbar (Reiter mit Behandlungsverlauf und Fotogalerie); Tippfehler lassen sich dort seit
29.10.2026 korrigieren — mit Verlauf, wer wann was geändert hat.

**Grundsätze:**

- **Der Zettel ist gesperrt, bis die Pflichtformulare des Termins erledigt sind** (z.B. die
  Sitzungsbestätigung) — die Kachel zeigt ein Schloss und nennt, was fehlt.
- **Die Werte sollen steigen:** Liegen die genutzten Joule außerhalb der empfohlenen Spanne oder
  unter dem Wert der letzten Sitzung, warnt das System rot und fragt vor dem Speichern nach.
- **Skintel oder Hauttyp** — eines von beiden ist Pflicht; fällt das Skintel-Gerät aus, wird der
  Hauttyp I–VI gewählt.
- **Fotos erst nach dem Speichern** der Sitzung; sie liegen im privaten Cloud-Speicher und sind nur
  über zeitlich begrenzte Links abrufbar.
- **Zwei Einstellungen in einer Zone** (seit 13.10.2026): Wird eine Zone mit zwei Köpfen oder bei
  unterschiedlicher Haut/unterschiedlichen Haaren behandelt (typisch: Gesicht mit großem und kleinem
  Kopf), nimmt der Zettel eine zweite Einstellung mit eigenem „Bereich" auf. Sie zählt nicht als
  eigene Sitzung.
- **Zonen, die zusammen behandelt werden** (Brust + Bauch, beide Arme, Beine …): Nach dem Speichern
  fragt der Zettel „Heute zusammen behandelt?" und übernimmt die Werte auf Wunsch für die
  mitbehandelten Zonen — nur wenn sich die Zonen nicht unterscheiden. Welche Zonen zusammengehören,
  pflegt das Büro im Admin unter **Betrieb → Gemeinsame Zonen**.
- **Haaranalyse, Qualitätskontrolle und Vertragstermine brauchen keinen Zettel** — sie zählen weder
  als offene Behandlung noch als „Behandlung ohne Einstellungszettel".
- **Qualitätskontrolle** (seit 02.11.2026): eigene Kachel neben dem Zettel — betroffene Zonen wählen,
  je Zone ein Kommentar und Fotos, ohne Einstellungen und ohne Sitzungszähler. Die Befunde stehen in der
  Kundenakte und als Hinweis im Zettel der nächsten Behandlung.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Behandlungstermin starten, Zone wählen, Zettel ausfüllen und speichern, Warnungen, Behandlung beenden | Terminansicht 8 |
| Gesperrter Einstellungszettel: Sitzungsbestätigung ausfüllen | Terminansicht 10 |
| Einstellungszettel und Behandlungsfotos im Kundenprofil lesen | Kundenverwaltung 6 |
| Zweite Einstellung, „Heute zusammen behandelt?" | Terminansicht 8 |
| Papierzettel nachtragen, Behandlerin nicht mehr im Team | Kundenverwaltung 6 |
| Werte eines Eintrags korrigieren, Verlauf „korrigiert“ ansehen | Kundenverwaltung 6 |
| Qualitätskontrolle: Zone, Kommentar, Fotos, Befunde in der Kundenakte | Terminansicht 13, App 3 |

---

## Für Entwickler

Das Modul ist für den Einsatz auf **Tablets ohne Tastatur** optimiert:

- **Interaktive Körpergrafik** - Klick auf Zone öffnet Einstellungsformular
- **Touch-optimierte Buttons** - Alle Bedienelemente mind. 48px groß
- **Benutzerdefinierte Zonen** - Zusätzliche kleine Zonen (z.B. Kinn, Oberlippe) hinzufügen
- **Behandlungshistorie als Tabelle** - Alle vorherigen Behandlungen einer Zone auf einen Blick
- **Automatische Nummerierung** - Behandlungsnummer wird pro Zone/Kunde gezählt
- **Behandlungszähler** - Badge zeigt an, wie oft eine Zone bereits behandelt wurde
- **iPad-Zahlentastatur** - Numerische Felder öffnen automatisch die Zahlentastatur
- **Sperre durch Pflichtformulare** - `treatmentLocked` in der Terminansicht (siehe `APPOINTMENT-VIEW.md`,
  „Formular-Kette, Pflichtformulare & Mitunterzeichner"); Behandlungs-Chips der Sitzungs-Karte werden
  über das Event `update-configured-zones` und `GET …/treated-zones` nachgeführt

---

### Funktionsumfang und Verhalten (seit Februar 2026)

#### Behandlungshistorie im Kundenprofil

Die Behandlungseinstellungen sind jetzt auch als **Tab im Kundenprofil** verfügbar (nicht nur in der Termin-Session). Details siehe [CLIENT-DETAIL-MODULE.md](CLIENT-DETAIL-MODULE.md).

- **Read-only Ansicht** aller bisherigen Behandlungen pro Körperzone
- **Termin-Datum** und **Mitarbeitername** aus Phorest-API (nicht aus DB-Timestamps)
- **Foto-Galerie** mit Navigation
- Nur Zonen mit vorhandenen Behandlungen werden angezeigt
- Layout: Körpergrafik + Buttons oben, Tabelle volle Breite unten

#### Behandlungszähler-Badges

Alle Körperzonen zeigen jetzt einen **Behandlungszähler** an:

- **Standard-Zonen**: Badge mit "1x", "2x", etc. zeigt Anzahl vorheriger Behandlungen
- **Custom-Zonen**: Ebenfalls mit Behandlungszähler
- **Teal-Highlighting**: Bereits behandelte Zonen werden farblich hervorgehoben

#### Automatisches Laden von Custom-Zonen

Custom-Zonen eines Kunden werden aus der Datenbank geladen:

- Alle Custom-Zonen aus vorherigen Terminen erscheinen automatisch
- Gruppiert nach `custom_zone_name` mit Behandlungsanzahl
- Keine manuelle Neueingabe notwendig

#### Behandlungshistorie als Tabelle

Das Modal zeigt die **komplette Behandlungshistorie** in Tabellenform:

| Sitz. | MA | Kopf | Skintel/Typ | Haarfarbe | Dicke | Dichte | Empf. ms | J-Range | Genutzte ms | Genutzte Joule | Notizen |
|-------|----|------|-------------|-----------|-------|--------|----------|---------|-------------|----------------|---------|
| 1 | Lina L. | Klein | 10 | Schwarz | Dick | Hoch | 100 | 10-30 | 100 | 20 | Test |
| **2** | _automatisch_ | _Eingabe_ | ... | ... | ... | ... | ... | ... | ... | ... | ... |

- Historie-Tabelle: Vorherige Sitzungen (readonly) — inkl. **MA** (Mitarbeiter des jeweiligen Phorest-Termins, wird automatisch erfasst)
- Darunter Formularsektion **„Sitzung #N erfassen"** als **geführte Eingabe in 6 Gruppen** (eine Reihe):

  | Gruppe | Felder |
  |---|---|
  | 0 Laserkopf | Groß oder Klein (Dropdown) |
  | 1 Hauttyp | Skintel-Wert **oder** Typ I–VI |
  | 2 Haar | Haarfarbe, Haardicke, Haardichte |
  | 3 Empfohlen | Empf. ms + J-Range min–max |
  | 4 Genutzt | Genutzte ms + Genutzte Joule |
  | 5 Notizen | Notizen + Fotos |

  Nur die **aktive Gruppe** zeigt Eingabefelder (Standard-Komponenten: Floating Labels,
  `<x-dropdown-glattt>` — keine nativen Selects); alle anderen Gruppen zeigen ihre Werte als
  Text und sind per Klick wieder editierbar. Reine Auswahl-Gruppen springen nach der Auswahl
  automatisch weiter, Zahlen-Gruppen per „Weiter"-Button/Enter. Abgeschlossene Gruppen sind mit ✓
  markiert; der MA wird automatisch aus dem Phorest-Termin übernommen.
- Modal-Breite: 1400px für optimale Tabellenansicht
- **Dropdown-Overflow:** Offene `dropdown-glattt`-Panels dürfen unten über den Modalrand
  hinausragen — `.treatment-form-container:has(.dropdown-glattt-panel[data-open="true"])`
  setzt `overflow: visible`, nur solange ein Panel offen ist (gleiche Mechanik wie
  `.modal-glattt-dropdown-safe`); sonst bleibt der Container Scroll-Container für lange Historien
- Ladezustand: Skeleton-Card mit Zonen-Kachel-Raster statt Spinner

#### Red Flags (Joule-Warnungen)

Beim Erfassen der genutzten Joule warnt das System live (rotes Feld + Hinweisbanner) und
zusätzlich mit einem Bestätigungs-Popup vor dem Speichern („Trotzdem speichern"), wenn:

- die genutzten Joule **außerhalb der J-Range (min–max)** liegen, oder
- die genutzten Joule **niedriger als bei der letzten Sitzung** derselben Zone sind
  (Hintergrund: Nach 3–4 Sitzungen sollten die Einstellungen steigen).

#### Skintel-Ausfall: Hauttyp I–VI

Neben dem Skintel-Wert (0-100) kann alternativ der **Hauttyp I–VI** (Fitzpatrick) gewählt
werden — für den Fall, dass das Skintel-Gerät nicht funktioniert. Beim Speichern ist
**Skintel oder Typ** Pflicht (eines von beiden reicht). Anzeige in der Spalte „Skintel/Typ"
(z.B. `45` oder `Typ III`).

#### iPad-Zahlentastatur

Alle numerischen Eingabefelder haben `inputmode="numeric"`:

- **Skintel** (0-100)
- **Empf. ms**
- **J-Range min** / **max**
- **Genutzte ms**
- **Genutzte Joule**

Auf iPad/iPhone erscheint automatisch die Zahlentastatur.

#### Foto-Dokumentation

Pro Behandlung können **Fotos** hochgeladen werden:

- **Kamera-Button** in der Foto-Spalte öffnet Dateiauswahl/Kamera
- **iPad-Kamera**: `capture="environment"` aktiviert direkte Kameraaufnahme
- **Speicherort**: Google Cloud Storage (privater Bucket `gcs-private`)
- **Signierte URLs**: Fotos sind nur mit zeitlich begrenztem Link abrufbar (1 Std.)
- **Galerie-Ansicht**: Alle Fotos einer Behandlung in Modal anzeigen
- **Vollbild**: Klick auf Foto öffnet in voller Größe

**Wichtig:** Behandlung muss zuerst gespeichert werden, bevor Fotos hochgeladen werden können.

---

### Gesichtskarte (seit 10.10.2026)

**Absicht (Leitungs-Workshop, Jan 10.10.2026 — Entwurf A „frei zeichnen").** Behandelt die Kundin
das Gesicht (Flex GESICHT oder Ganzkörper), zeichnet die Behandlerin in der Zone „Gesicht" des
Einstellungszettels auf einer Gesichts-Vorlage ein, **wo genau** behandelt wird. Beim nächsten
Gesichts-Termin liegt die letzte Karte vor („übernommen vom …") und wird angepasst — jede Fassung
bleibt je Termin erhalten. Die Kundenakte (Reiter Behandlungseinstellungen, Zone Gesicht) zeigt den
Verlauf nur lesend; bearbeitet wird im Termin.

- **Vorlage:** `public/images/facemap/face.png` — Jans Original-Zeichnung aus dem Workshop (1018 × 1457 px,
  weißes Blatt), Koordinatenraum der Striche 0–100 × 0–143; die App führt dieselbe Datei als Bildsatz
  `facemap-face` (1x/2x). Eine SVG-Nachzeichnung war zu grob (Jan, 10.10.2026) und ist entfernt.
- **Daten:** `treatment_face_maps` (Migration `2026_10_10_200000`), eine Karte je
  `phorest_appointment_id` (unique), `phorest_client_id` für den Verlauf, `treatment_setting_id`
  der Gesichts-Zeile wenn vorhanden, `strokes` JSON `[{tool: pen|mark, width, points: [[x, y], …]}]`
  in Vorlagen-Koordinaten (Web und App identisch), `stroke_count`, `note`, `copied_from_id`
  (Vorlage aus dem vorherigen Termin), Soft Deletes. `TreatmentFaceMap::sanitizeStrokes()` klemmt
  Koordinaten in die Vorlage und kappt bei 400 Strichen à 2.000 Punkten.
- **Erkennung:** `FaceMapService::facePlanned()` — `PlannedZoneResolver` liefert `gesicht` oder
  `full_body`. `getTreatmentSettingsData` gibt `faceMap {planned, required, exists}` mit; Web und
  App zeigen den Hinweis „Gesichtskarte fehlt", solange geplant und nicht vorhanden.
- **Pflicht (Admin):** `face_map_settings.required` (eine Zeile, `FaceMapSetting::required()`,
  60 s gecacht), Filament-Seite „Gesichtskarte" unter Betrieb (Recht `manage_treatment_settings`).
  Jan 10.10.2026: zunächst **freiwillig mit Hinweis**. Ist der Schalter an, weist
  `PhorestController::appendAppointmentNote` das Beenden einer Gesichtsbehandlung ohne Karte mit
  422 ab (`face_map_missing: true`, `FaceMapService::missingRequired()` über die Termin-Gruppe);
  die Übergabe bei „Direkt behandeln" ist ausgenommen.
- **Endpunkte** (`TreatmentFaceMapController`): `GET hub/appointment/{b}/{a}/face-map?client_id=`
  → `{required, current, previous, template, width, height, client_id}` (Recht
  `view_appointment_detail`); `POST …/face-map {client_id?, strokes[], note?, copied_from_id?}`
  (Recht `manage_treatment_settings`); `GET hub/treatment-settings/client/{id}/face-maps` → Verlauf.
- **Web:** Alpine `faceMapPad` (`public/js/components/face-map-pad.js`, in der Terminansicht
  geladen) + `<x-face-map-pad />`: SVG mit `<image>` der Vorlage und `<path>` je Strich,
  Pointer-Events (Finger, Maus, Pencil; `touch-action: none`), Werkzeuge Stift, Marker
  (halbtransparent), Radierer (trifft den Strich), Rückgängig, Löschen, Hinweis, Speichern. Block
  `.treatment-face-map` unter den Gruppen des Zettels, nur bei `currentZoneKey === 'gesicht'`;
  Hinweis `.face-map__notice` über der Zonen-Grafik. Kundenakte: `faceMapHistory()` im Partial
  `clients/partials/treatment-settings`. Stil: Abschnitt „GESICHTSKARTE" in `theme_glattt.css`.
- **App:** `AppointmentView/FaceMap.swift` — `FaceMapStroke`/`FaceMapRecord` (gleiches JSON),
  `FaceMapModel` (Laden, Zeichnen, Radierer, Speichern), `FaceMapCanvas` (SwiftUI `Canvas` über dem
  Bildsatz, `DragGesture` — Finger wie Pencil), `FaceMapSection` im `ZoneFormContent` der Zone
  Gesicht, `FaceMapNotice` im Zettel, `FaceMapHistoryCard` im Kundenakte-Reiter Behandlung.
  Snapshots `face-map`/`face-map-ipad`/`face-map-history` (`FaceMapSnapshotTests`).
- **Tests:** `tests/Feature/TreatmentFaceMapTest.php` (Speichern, Vorlage, Verlauf, Bereinigung,
  Pflicht per Schalter, Rechte).

### Behandlungsdaten nachtragen (seit 10.10.2026)

**Absicht (Jan, 10.10.2026 — Entwurf C „Sitzungs-Assistent").** Die alten Behandlungsdaten stehen
auf Papierzetteln und kommen Schritt für Schritt in den Hub. Ein Papierzettel ist eine **Sitzung**:
ein Datum, eine Behandlerin, mehrere Zonen mit Werten — genau so nimmt der Assistent sie auf. Er
öffnet sich in der Kundenakte (Reiter Behandlungseinstellungen: Hinweis „N Behandlungen ohne
Einstellungszettel" und Knopf „Sitzung nachtragen") und in der Terminansicht (Zettel-Übersicht
„Frühere Sitzungen nachtragen" sowie im Zonen-Formular unter dem Verlauf), im Web wie in der App.

!!! nutzerhandbuch "Bedienung: Kundenverwaltung 6 – Unterlagen & Behandlungsverlauf, Terminansicht 8 – Einstellungszettel"
    https://hilfe.hub.glattt.com/kundenverwaltung/6/ · https://hilfe.hub.glattt.com/terminansicht/8/

- **Datenmodell:** `treatment_settings.treated_at` (Behandlungsdatum) und `source`
  (`appointment` = aus dem Termin, `backfill` = Nachtrag); `phorest_appointment_id` ist seit der
  Migration `2026_10_11_100000` nullable. Die Migration füllt `treated_at` bestehender Einträge aus
  `stats_historic_appointments`, deshalb braucht die Kundenakte Phorest nur noch für Einträge ohne
  Datum. **Seit 09.11.2026 schreibt auch die Terminansicht `treated_at` und `source` beim Speichern**
  (`saveTreatmentSettings`, Termindatum aus Phorest) — bis dahin blieben Termin-Zettel ohne Datum
  (Prod: 3.307 Zeilen an 548 Terminen), und bei einem in Phorest gelöschten und neu angelegten Termin
  stand die Sitzung „ohne Datum“ und „offen“ (BS001135, 27.10.2026). Bestand:
  `treatments:fill-treated-at --dry-run` (aus dem Spiegel, auch gelöschte Zeilen). Verlauf und
  **Sitzungsnummern sortieren nach `treated_at`** — ein Nachtrag von 2025 wird
  Sitzung 1, der Hub-Eintrag rückt nach (`TreatmentBackfillService::renumber`, auch nach Löschen).
- **Sitzungen zur Vorbelegung** (`TreatmentBackfillService::sessions`): vergangene Termine der
  Kundin aus `stats_historic_appointments`, nur `PAID`, gruppiert nach Tag + Behandlerin + Standort.
  Beratungen (`consultation_services.is_consultation`), Desinfektion, Extrazeit, Flow und Wartung
  zählen nicht als Zone, gehören aber zur Gruppe — der Zettel kann an jeder Termin-ID der Gruppe
  hängen — oder, seit 09.11.2026, nur am **Tag** (`treated_at = Sitzungstag`), weil ein in Phorest
  neu angelegter Termin neue IDs bekommt. Zonen werden aus den Leistungsnamen erraten: voller
  Zonenname, Namensteile ab fünf Zeichen („Unterschenkel“, „Rücken“) und die Aliase der
  Körperzonen-Zuordnung ab fünf Zeichen als ganzes Wort („INTIMZONE“ → intim); Ganzkörper lässt die
  Auswahl offen. „offen" = Gruppe ohne Eintrag; die Anzahl ist der Hinweis in der Akte. **„teilweise“**
  (seit 09.11.2026) = Zettel vorhanden, aber eine gebuchte Zone fehlt (`missing_zone_keys`; Paare wie
  Unterschenkel/Arme/Rücken gelten mit einer Seite als erfasst, `PAIRED_ZONE_KEYS`) — Anlass H004300,
  03.11.2026: Füße erfasst, Gesäß vergessen, die Sitzung galt als erfasst.
- **Regeln (Jan):** Pflicht nur Datum und mindestens eine Zone; Behandlerin darf „unbekannt" sein,
  Werte dürfen leer bleiben. Etikett **„Papier"** mit der eintragenden Person bleibt dauerhaft.
  Löschen dürfen Ersteller, Leitung und Büro (Recht `delete_treatment_backfill`, erbt von
  `view_bonus_board_branch`/`_all`); Einträge aus dem Termin werden nie gelöscht. Kein Foto-Upload.
- **Endpunkte** (`TreatmentBackfillController`): `GET /hub/treatment-settings/client/{id}/sessions`
  (Sitzungen, `open_count`, Behandlerinnen aus `phorest_staff`, Zonen, Optionen) · `POST
  /hub/treatment-settings/client/{id}/backfill` (eine Sitzung, `entries[]` je Zone; 422 bei Datum in
  der Zukunft, fehlender Zone oder Termin + Zone schon erfasst; **409 mit `duplicate: true`**, wenn
  dieselbe Zone am selben Tag schon einen Eintrag hat — mit `confirm_duplicate: true` erneut senden) · `DELETE
  /hub/treatment-settings/{id}/backfill`. `GET /hub/treatment-settings/client/{id}` liefert je
  Eintrag `is_backfill`, `can_delete`, `created_by_name`, `treated_at`, auf Datenebene
  `openSessionsCount` und `canBackfill`; der Zettel-Endpunkt gibt `is_backfill` und `treated_at` mit.
- **Web:** Alpine-Komponente `treatmentBackfill` (`public/js/components/treatment-backfill.js`) mit
  Blade-Komponente `<x-treatment-backfill-modal config="…">`; die Seite öffnet sie per
  `$dispatch('open-treatment-backfill', { zoneKeys })`. „Speichern & nächste Sitzung" springt zur
  nächsten offenen Sitzung (seit 03.12.2026 mit leeren Feldern); „Letzte Werte" übernimmt den jüngsten Eintrag der Zone
  (`latest()`-Rückruf: Kundenakte `treatmentsByZone`, Zettel `treatmentHistory`). In der
  Terminansicht werden `clientId`/`branchId` als Funktion übergeben (Kundin erst nach dem Laden
  bekannt), die Terminliste zeigt nur Tage vor dem heutigen.
- **Tabelle wie der Papierzettel (seit 03.12.2026):** Der Web-Assistent zeigt je Zone **eine Zeile**
  (zweite Einstellung als weitere Zeile darunter), die Spalten in der Reihenfolge des Zettels: Skintel,
  Hauttyp, Kopf, Dicke, Farbe, Dichte, Empf. ms, Empf. J min, Empf. J max, Genutzt ms, Genutzt J. Die
  gebuchten Zonen sind vorgewählt, die Zonen-Auswahl klappt über „Zonen ändern" auf (`zonePickerOpen`).
  **Skintel oder Hauttyp ist je Zone Pflicht** (`missingSkin`, „nicht behandelt" ausgenommen): `canSave`
  bleibt falsch, Zeile und Fußleiste nennen die Zone. Die Regel wird nur im Web geprüft — der Endpunkt
  bleibt tolerant, weil die App dieselbe Route nutzt. Auswahlfelder sind Knöpfe (`.backfill-sheet-pick`)
  mit einer am Fenster festen Liste (`openMenu()`, nach oben/unten je nach Platz) und Tastenwahl
  (`pickKey()`: Anfangsbuchstabe, Hauttyp per Ziffer, Entf leert); Enter springt in dasselbe Feld der Zeile
  darunter (`focusBelow()`). Notiz, „Nicht behandelt", Bereich, „+ 2. Einstellung", „Letzte Werte" und
  „Gleiche Werte für …" liegen hinter den drei Punkten der Zeile (`detailOpen`). Hat eine Zeile Werte,
  steht unter dem Zonennamen „Werte übernehmen für …" (`openCopyMenu()` → `copyTo()`): dieselben
  Laserwerte in eine andere Zone der Sitzung oder in alle anderen. **Jede Sitzung beginnt leer**
  (`resetValues()` beim Sitzungswechsel und nach „Speichern & nächste Sitzung", Jan 03.12.2026): Es gibt
  keine automatische Vorlage mehr, weder aus der vorigen Sitzung noch aus dem Verlauf — nur noch auf Knopf
  („Letzte Werte"). **Fallstrick:** Die Tabelle rollt selbst
  (`.backfill-sheet-wrap` mit `max-height`), nicht der Modal-Body — nur so bleibt die Kopfzeile stehen,
  weil `position: sticky` am nächsten rollenden Elternteil hängt. Das Korrektur-Fenster nutzt weiter das
  Raster `.backfill-grid` (Spalte je Zone).
- **Behandlerin nicht mehr im Team** (seit 13.10.2026): Die Auswahl kennt nur aktive
  `phorest_staff`; die Option „Nicht mehr im Team …" schickt `staff_name` (Freitext, ohne
  `staff_id`). Gespeichert in `treatment_settings.staff_name`; überall, wo Behandlerinnen-Namen
  aufgelöst werden, greift `TreatmentBackfillService::staffLabel()` (Phorest-Name, sonst Freitext).
- **Standort ohne Sitzung** (seit 15.10.2026): Hat die Kundin keine abgerechnete Sitzung im Hub,
  schickt der Assistent der Kundenakte keinen Standort mit — das Speichern scheiterte an „branch
  id“ (Asana Leitung Braunschweig, 14.10.2026). `branch_id` ist jetzt optional;
  `TreatmentBackfillService::resolveBranchId()` nimmt den Standort der Behandlerin
  (`phorest_staff`), sonst den letzten Termin der Kundin (`stats_historic_appointments`), die
  Kundenstatistik oder den Heimat-Standort der Nutzerin; ohne jede Quelle 422 mit deutscher Meldung.
- **„2 Kleine Zonen“ immer benennen** (seit 15.10.2026, Asana MaSo): Für die Zone
  `zwei_kleine_zonen` ist `area_label` Pflicht — im Nachtrag **und** im Einstellungszettel des
  Termins, auch ohne zweite Einstellung. Prüfung zentral in `TreatmentSetting::smallZonesLabelMissing()`
  (422 mit `SMALL_ZONES_LABEL_MESSAGE`). Web zeigt dafür das Feld „Bereich“ („Welche zwei Zonen?“),
  die App `SmallZonesAreaField`. **Falle:** Web und App verwarfen `area_label` ohne zweite
  Einstellung — bei dieser Zone bleibt er jetzt im Payload (`keepArea` bzw. `isSmallZones`).
  Beim Vertrag fragt das Formular die beiden Zonen schon seit 08/2026 ab (`small_zones_details`).
- **Gleiche Zone am selben Tag** (seit 26.10.2026, Asana „Observations from uploading Zetteln“):
  Zweimal gespeichert ergab zwei Sitzungen am selben Tag, weil der Server nur „Termin + Zone“
  prüfte. Dieselbe Zone kann aber wirklich zweimal am Tag behandelt werden (Jan), daher **Rückfrage
  statt Sperre**: `TreatmentBackfillService::duplicateZoneNames()` sucht Einträge der Kundin am Tag
  (Termin **und** Nachtrag, nur Haupt-Einstellungen), der Controller antwortet 409 + `duplicate`;
  Web zeigt den Hinweis „Schon erfasst“ über der Fußleiste, die App einen Alert, beide mit „Trotzdem
  speichern/sichern“. „Termin + Zone“ bleibt harte Sperre (422) und wird vorher geprüft. App-Builds
  vor dieser Änderung zeigen die Rückfrage nur als Fehlermeldung ohne „Trotzdem“.
- **„Sitzung ohne Termin“ leert Datum und Behandlerin** (seit 26.10.2026): Vorher blieb das Datum
  der zuvor gewählten Sitzung stehen — der Knopf wirkte wirkungslos und „Speichern“ legte dieselbe
  Sitzung noch einmal an. Zonen und Werte bleiben als Vorlage; ohne Datum ist Speichern gesperrt.
- **Nicht-Behandlungen** fallen seit 13.10.2026 über `NonTreatmentServices` aus den Sitzungen
  (siehe nächster Abschnitt) — vorher galten Termine mit nur Haaranalyse oder QK als „offen".
  Seit 15.10.2026 zählt auch „Abweichender Kontoinhaber unterschreiben“ nicht (`unterschreib` im
  Muster); „*Vertrag unterschreiben“ fiel schon über das Sternchen bzw. `vertrag` heraus.
- **Speichern, das „nicht richtig funktioniert“ (Befund 02.12.2026, eine Woche Prod-Log):** Von rund
  1.900 Nachtrag-Speicherungen wurden 104 abgelehnt (422), 43 kamen aus der App ohne Anmeldung an (401).
    - *Englische Meldungen:* Der Hub hat keine deutschen Validierungs-Texte; „The entries.0.used_jules
      field must not be greater than 999.“ verstand niemand (bis zu 14 Versuche hintereinander). Texte und
      Feldnamen kommen jetzt aus `App\Services\Treatments\TreatmentValidation` (Nachtrag, Korrektur und
      Zettel im Termin): „„Genutzte Joule“ darf höchstens 999 sein.“
    - *Ablehnungen stehen im Log:* `TreatmentValidation::logRejection()` schreibt „Behandlungswerte:
      Speichern abgelehnt“ mit Endpunkt, Status, Grund, betroffenen Feldern, Nutzer-ID und Gerät — ohne
      Werte und ohne Kundin. Damit lässt sich die nächste Rückmeldung aus Cloud Logging beantworten.
    - *„teilweise“ ließ sich im Web nicht ergänzen:* `pickSession()` wählte alle gebuchten Zonen vor, auch
      die schon erfassten — der Hub lehnte dann die ganze Sitzung ab („schon erfasst“). Jetzt bleiben
      erfasste Zonen abgewählt (`recordedZoneKeys()` aus `entry_zone_ids`, wie in der App) und ein Hinweis
      nennt sie.
    - *Felder zeigen eine Vorlage, nie den gespeicherten Stand:* Wer eine erfasste Sitzung antippt, sieht
      die Vorlage-Werte der Zone (jüngster Eintrag bzw. zuletzt getippte Werte) — das las sich wie
      „überschrieben“. Der Hinweis sagt das jetzt ausdrücklich; ändern geht nur über den Stift in der Akte.
    - *Notiz wanderte mit:* Im Web blieb nach „Speichern“ die Notiz (und „Nicht behandelt“) in `values`
      stehen und stand beim nächsten Öffnen in der nächsten Sitzung; in der App nahm „Sichern & nächste
      Sitzung“ die Notiz mit. 336 von 1.598 Nachtrag-Notizen gleichen wörtlich der Notiz der Sitzung
      davor. Beide leeren Notiz und Schalter jetzt nach jedem Speichern; die Laserwerte bleiben Vorlage.
    - *App meldete mitten im Nachtragen ab:* Der Assistent aus der Kundenakte pausierte die Auto-Abmeldung
      nicht (Terminansicht und Einstellungszettel tun es). Die Zeit lief beim Lesen des Papierzettels ab,
      das Vollbild-Blatt blieb über der Anmeldeseite stehen, jedes „Sichern“ endete mit „Unauthenticated.“
      Das Blatt trägt jetzt `.holdsAutoLogout("Nachtragen")`, 401/419 haben einen deutschen Text (wirkt
      erst mit dem nächsten App-Build).
    - *Doppelklick auf „Speichern & nächste Sitzung“:* Ein Klick innerhalb von 0,8 s nach dem Speichern
      wird verworfen — er träfe schon die nächste Sitzung mit den kopierten Werten.
- **Zahlenfelder nehmen nur ganze Zahlen** (`num()` in Nachtrag und Korrektur): Bis 02.12.2026 wurden
  die Ziffern zusammengezogen — „11,1“ wurde `111` (Prod: 41 Nachträge mit ≥ 61 Joule, häufig 101, 102,
  111, 112; 78 Zeilen mit J-Range „von“ größer „bis“). Jetzt wird ab Komma/Punkt abgeschnitten, das Feld
  zeigt den gespeicherten Wert und ein Hinweis erklärt es. Vor dem Speichern fragt der Web-Assistent bei
  unplausiblen Werten nach (`implausibleValues()`: Joule > 60, ms > 100, J-Range von > bis) — Rückfrage,
  kein Verbot. Der Altbestand ist nicht korrigiert.
- **Reihenfolge im Web-Assistenten (Jan, 02.12.2026):** Die älteste Sitzung steht oben, die nächsten
  darunter (Sortierung im Client, die App behält ihre Reihenfolge). „Speichern & nächste Sitzung“ nimmt
  die nächste offene Sitzung **nach** der gewählten (`nextOpenAfter()`), erst danach offene davor, und
  rollt die gewählte Zeile ins Bild.
- **Zettel im Termin ohne Phorest:** Liefert Phorest den Termin beim Speichern nicht, nimmt
  `appointmentFromLocalData()` Kundin, Behandlerin und Datum aus `stats_historic_appointments` bzw. aus
  einem schon gespeicherten Zettel des Termins; nur ohne beides bleibt es bei der Absage (404).
- **Tests:** `tests/Feature/TreatmentBackfillTest.php` (Gruppierung, Neudurchzählung, 422-Fälle,
  Rückfrage bei gleicher Zone am Tag, Löschrechte, Kundenakte-Felder). Wissen: `.github/knowledge/behandlungsdaten-nachtragen.md`.

### Zonen gemeinsam behandeln & zweite Einstellung (seit 13.10.2026)

**Absicht (Asana „KpZ die wir zusammen behandeln", Leitung Braunschweig; Entscheidung Jan
13.10.2026: Web Entwurf A1 + B1).** Zonen, die im Institut in einem Durchgang behandelt werden,
sollen nicht mehrfach abgetippt werden, und eine Zone soll zwei Einstellungen tragen können, wenn
mit zwei Köpfen gearbeitet wird oder Haut/Haare innerhalb der Zone abweichen. Gilt im Zettel der
Terminansicht und im Nachtrag, Web und App.

!!! nutzerhandbuch "Bedienung: Terminansicht 8 – Einstellungszettel, Kundenverwaltung 6 – Behandlungsverlauf"
    https://hilfe.hub.glattt.com/terminansicht/8/ · https://hilfe.hub.glattt.com/kundenverwaltung/6/

**Zweite Einstellung — Datenmodell.** Eigene Zeile in `treatment_settings` mit `parent_id` auf die
Hauptzeile und `setting_index = 2`; sie übernimmt Termin, Zone, Sitzungsnummer, Datum, Behandlerin
und `source` der Hauptzeile (`TreatmentSetting::syncSecondSetting()`, beim Neudurchzählen
`syncSecondIdentity()`). `area_label` (max. 60 Zeichen) benennt den Bereich, an beiden Zeilen.
Notizen, Fotos und Gesichtskarte hängen nur an der Hauptzeile. Der Unique-Index ist jetzt
(`phorest_appointment_id`, `body_zone_id`, `setting_index`).

!!! warning "Globaler Scope `primary`"
    `TreatmentSetting` blendet zweite Einstellungen per globalem Scope aus (`whereNull('parent_id')`).
    Damit stimmen alle bestehenden Zähler, Sitzungsnummern, Verläufe und Auswertungen ohne Änderung.
    Wer zweite Einstellungen braucht, lädt die Relation `secondSetting` (serialisiert als
    `second_setting`) oder fragt mit `withoutGlobalScope(TreatmentSetting::SCOPE_PRIMARY)`.
    **Raw-SQL auf `treatment_settings`** muss `parent_id IS NULL` selbst setzen, sonst zählt eine
    Zone doppelt. Löschen der Hauptzeile nimmt die zweite mit (FK `cascadeOnDelete` + `deleting`-Hook).

**Zweite Einstellung — API.** Der Speicher-Endpunkt nimmt je Eintrag `area_label` und `second`:
*fehlt* = unverändert (ältere App-Builds), `null` = entfernen, Objekt mit den Laser-Feldern
(`TreatmentSetting::LASER_FIELDS`) + `area_label` = anlegen/ändern. Der Daten-Endpunkt liefert an
`existingSettings` und `treatmentHistory` je Zeile `second_setting`; ebenso die Kundenakte
(`treatmentsByZone`). Der Nachtrag nimmt `entries[].second` und `entries[].area_label`.
Web und App zeigen die zweite Einstellung im Verlauf als Unterzeile „4b". Pflichtfelder und
Joule-Warnung gelten für beide; verglichen wird mit der jeweils gleichen Einstellung der letzten
Sitzung (`primaryJoulesWarnings` / `secondJoulesWarnings` in `treatment-settings.js`).

**Gemeinsame Zonen — Gruppen.** Tabelle `treatment_zone_groups` (`name`, `body_zone_keys` JSON,
`custom_zone_names` JSON, `sort_order`, `is_active`), gepflegt im Admin unter **Betrieb →
Gemeinsame Zonen** (`TreatmentZoneGroupResource`, Recht `manage_treatment_settings`). Die Migration
legt die Liste aus Braunschweig an: beide Arme · Arme und Hände · LA + BW (Linea alba,
Brustwarzen) · Brust und Bauch · Schultern, oberer und unterer Rücken · Oberschenkel, beide
Unterschenkel, Füße · Intim, Bikini, Pofalte. LA, BW und Pofalte bleiben **freie Zonen** (Jan) —
sie werden über den normalisierten Schlüssel erkannt (`TreatmentZoneGroup::customKey()`, gleich
`custom_…` im Web und `BodyZoneCatalog.customKey` in der App). Das Gesicht steht in keiner Gruppe:
großer und kleiner Kopf sind ein Fall für die zweite Einstellung.
`TreatmentZoneGroup::payload()` liefert die aktiven Gruppen mit mindestens zwei Zonen als
`zoneGroups` (Zettel-Endpunkt) bzw. `zone_groups` (Sitzungen des Nachtrags).

**Gemeinsame Zonen — Ablauf (A1 „Vorschlag nach dem Speichern").** Nach dem Speichern einer Zone
sammelt der Zettel alle Partnerzonen aus allen Gruppen der Zone. Gibt es darunter eine, die in
diesem Termin noch nicht erfasst ist, fragt er „Heute zusammen behandelt?": geplante Zonen
(`plannedZones.keys`, bei Ganzkörper alle Standardzonen) sind vorgehakt, freie Zonen nie, bereits
erfasste ausgegraut. „Für … übernehmen" schickt **einen** POST mit je einem Eintrag pro Zone —
nur Laser-Werte (+ `area_label` und zweite Einstellung), keine Notizen, keine Sitzungsnummer (die
vergibt der Server je Zone). Keine Joule-Rückfrage für die Kopien; sie wurde an der Quelle
bestätigt. Im Nachtrag kopiert „Gleiche Werte für …" clientseitig in die Spalten der Partnerzonen,
die in derselben Sitzung gewählt sind; gespeichert wird mit der Sitzung.

**Nicht-Behandlungen.** `App\Services\Treatments\NonTreatmentServices::PATTERN` ist die eine
Stelle für Leistungen ohne Laser: Phorest markiert sie mit führendem `*` („*Haaranalyse 10 min",
„*Qualitätskontrolle 30 min", „*Vertrag unterschreiben"), dazu Desinfektion, Extrazeit, Beratung,
Flow, Wartung und „QK". Der Nachtrag filtert damit seine Sitzungen; `GET …/treated-zones` gibt das
Muster als `non_treatment_pattern` mit, und die Sitzungs-Karte der Terminansicht (Web
`appointment-unified.js`, App `AppointmentDetailModel.sessionChips`) blendet solche Leistungen aus den
Behandlungs-Chips aus. Das Muster ist ohne Begrenzer geschrieben, damit PHP, JavaScript
(`new RegExp(p, 'iu')`) und `NSRegularExpression` es gleich lesen.

**Tests:** `tests/Feature/TreatmentZonesTogetherTest.php` (zweite Einstellung anlegen/behalten/
entfernen, Zähler nur Hauptzeilen, Gruppen im Daten-Endpunkt, Mehrfach-Speichern mit eigener
Sitzungsnummer, Nachtrag mit Freitext und zweiter Einstellung inkl. Neudurchzählung und Löschen,
Haaranalyse/QK, Muster).

### Werte korrigieren (seit 29.10.2026)

Jeder Eintrag im Behandlungsverlauf der Kundenakte lässt sich nachträglich berichtigen — Nachträge vom
Papierzettel **und** Einstellungszettel aus dem Termin, jeweils mit zweiter Einstellung. Anlass waren
Tippfehler in den ersten Tagen nach dem Start (Entscheidung Jan, 29.10.2026). Jede Korrektur bleibt mit
altem und neuem Wert, Person und Zeitpunkt nachvollziehbar.

!!! nutzerhandbuch "Bedienung: Kundenverwaltung 6 – Unterlagen & Behandlungsverlauf"
    [hilfe.hub.glattt.com/kundenverwaltung/6/](https://hilfe.hub.glattt.com/kundenverwaltung/6/)

- **Recht:** wie beim Löschen eines Nachtrags — wer den Eintrag erfasst hat (`created_by_user_id`) oder
  wer `delete_treatment_backfill` hat (Leitung, Büro); anders als beim Löschen gilt das für **alle**
  Einträge (`TreatmentSetting::canBeEditedBy()`). Route `PATCH /hub/treatment-settings/{id}` mit
  `can:manage_treatment_settings`, die Eintrags-Prüfung im Service antwortet 403.
- **Datum:** änderbar bei Nachträgen **und** (seit 09.11.2026) bei Termin-Zetteln ohne `treated_at`
  (Web `canEditDate`, iOS `TreatmentCorrectionSheet`); ein Termin-Zettel mit Datum bleibt gesperrt
  („kommt aus Phorest“).
- **Felder:** Behandlerin (`staff_id` bzw. Freitext `staff_name`), Laserkopf, Skintel/Hauttyp, Haar,
  Empfehlung, genutzte Werte, Notiz, Bereich, `second.*` für die zweite Einstellung. Das **Datum** nur bei
  Nachträgen (beim Termin kommt es aus Phorest → 422, in der Zukunft → 422); nach einer Datumsänderung
  zählt `TreatmentBackfillService::renumber()` die Zone neu, `syncSecondIdentity()` zieht die zweite
  Einstellung nach. „Nicht behandelt“ und die Zone selbst sind nicht korrigierbar (dafür löschen und neu
  nachtragen).
- **Semantik:** PATCH — nur mitgeschickte Felder zählen. `TreatmentCorrectionService::update()` vergleicht
  mit dem Bestand und schreibt nur Abweichungen; ohne Abweichung entsteht keine Verlaufszeile („Keine
  Änderung.“). Web und App schicken deshalb einfach das ganze Formular.
- **Verlauf:** Tabelle `treatment_setting_changes` (`treatment_setting_id`, `user_id`, `changes` JSON
  `{feld: [alt, neu]}`, Zeitstempel; zweite Einstellung als `second.<feld>`, Behandlerin als Klartext unter
  `staff`). Relation `TreatmentSetting::corrections()` (neueste zuerst) — bewusst nicht `changes()`, das
  kollidiert mit Eloquents internem `$changes`.
- **Liste:** `GET /hub/treatment-settings/client/{id}` lädt `corrections.user` mit (keine Abfrage je
  Eintrag) und liefert je Eintrag `can_edit`, `was_corrected` und `corrections` (`at_label`, `user_name`,
  `items[]` mit `label`, `old`, `new` — fertig formatiert über `TreatmentCorrectionService::present()`).
- **Web:** Stift je Zeile öffnet `<x-treatment-correction-modal>` (Alpine `treatmentCorrection`,
  `public/js/components/treatment-correction.js`) im Raster des Nachtrag-Assistenten; das Abzeichen
  „korrigiert“ klappt den Verlauf unter der Tabelle auf (eine Unterzeile im keyed `x-for` bräuchte mehrere
  Wurzelelemente). Der Löschen-Knopf bleibt Nachträgen vorbehalten.
- **App:** `TreatmentCorrectionSheet` (`ios/glatttHub/Clients/`), erreichbar über den Knopf „Korrigieren“,
  das Kontextmenü und Wischen nach rechts (`SwipeToDeleteCard(onEdit:)`, links bleibt Löschen);
  „korrigiert“ mit aufklappbarem Verlauf (`TreatmentCorrectionHistory`). Alle neuen Felder sind optional,
  ältere Hubs liefern `can_edit = false`.
- **Tests:** `tests/Feature/TreatmentCorrectionTest.php` (Erstellerin korrigiert Termin-Eintrag mit
  Verlauf, keine Änderung ohne Verlauf, Rechte 403/Leitung, Datum nur bei Nachträgen mit
  Neudurchzählung, zweite Einstellung, Listenfelder), iOS `TreatmentCorrectionSnapshotTests`.

### Qualitätskontrolle (seit 02.11.2026)

Bei einer Qualitätskontrolle (QK) wollten die Institute Fotos ablegen — das ging nur an einem
Einstellungszettel, und mit „Nicht behandelt“ verschwand der Foto-Knopf (Asana „Photos for quality
control topics“, Hannover 02.11.2026). Seitdem hat die QK einen eigenen Weg: Zone wählen, je Zone
**ein Kommentar** und **beliebig viele Fotos**, ohne Einstellungen. Entscheidungen Jan (02.11.2026):
Kommentar je Zone, Kachel bei gebuchter QK-Leistung plus Knopf im Zettel, Ablage in der Kundenakte im
Reiter Behandlung; Entwurf 1 „Grafik und Befund-Karten“ (Web, iPhone, iPad).

!!! nutzerhandbuch "Bedienung: Terminansicht 13 – Qualitätskontrolle"
    [hilfe.hub.glattt.com/terminansicht/13/](https://hilfe.hub.glattt.com/terminansicht/13/)

- **Bewusst getrennt von `treatment_settings`:** eine QK ist keine Sitzung. Sie zählt nicht in der
  Sitzungsnummer, nicht im Behandlungszähler und nicht in „Behandlung ohne Einstellungszettel“ (das regelt
  weiter `NonTreatmentServices::PATTERN`).
- **Tabellen:** `quality_checks` (je Termin eine Zeile, `phorest_appointment_id` unique,
  `phorest_client_id`, `phorest_branch_id`, `checked_on` = Termindatum, `created_by_user_id`, SoftDeletes)
  → `quality_check_zones` (`zone_key` der Körpergrafik oder `custom_…`, `zone_name`, `body_zone_id`
  nullable, `comment`, `sort_order`; unique je QK + Zone) → `quality_check_photos` (gleicher Speicher
  wie die Behandlungsfotos: Cloud `gcs-private`, lokal `public`, Pfad `quality-check-photos/{client}`).
  Löschen einer Zone löscht die Foto-Dateien über `QualityCheckZone::deleting`; ohne Zonen wird die QK
  weich gelöscht und beim nächsten Befund wiederhergestellt.
- **Service:** `App\Services\Treatments\QualityCheckService` — einzige Stelle für Anlegen
  (`saveZone()`, legt die QK beim ersten Befund an), Entfernen, Fotos, Verlauf (`history()`) und den
  Hinweis für die nächste Behandlung (`findingsByZone()`: letzter Befund je Zone, ohne den laufenden Termin).
  Erkennung der gebuchten QK-Leistung über `SERVICE_PATTERN` (`qualit(ä|ae)tskontrolle|\bqk\b`).
- **Endpunkte** (`QualityCheckController`, Web und App gleich):

| Methode | Pfad | Recht |
|---|---|---|
| GET | `/hub/appointment/{b}/{a}/quality-check` | `view_appointment_detail` |
| PUT | `/hub/appointment/{b}/{a}/quality-check/zones/{zoneKey}` (`zone_name`, `comment`, optional `client_id`, `appointment_date`) | `manage_treatment_settings` |
| DELETE | `/hub/appointment/{b}/{a}/quality-check/zones/{zoneKey}` | `manage_treatment_settings` |
| POST | `/hub/quality-check/zones/{zoneId}/photos` (`photo`, Bild bis 10 MB) | `manage_treatment_photos` |
| DELETE | `/hub/quality-check/photos/{photoId}` | `manage_treatment_photos` |
| GET | `/hub/quality-check/photos/{photoId}/view` (Umleitung auf zeitlich begrenzte Adresse) | `manage_treatment_photos` |
| GET | `/hub/treatment-settings/client/{clientId}/quality-checks` (Verlauf, neueste zuerst) | `view_appointment_detail` |

  Kundin und Termindatum schickt der Client mit; fehlen sie beim ersten Befund, fragt der Controller
  Phorest. `treated-zones` liefert zusätzlich `quality_check_pattern` und `quality_check_zones` (Kachel),
  `session/treatment-settings/data` liefert `qualityFindings` (Hinweis im Zonen-Formular).
- **Web:** Kachel in `session-grid.blade.php` (`qualityCheckTileVisible`: gebuchte Leistung oder schon
  Befunde), Ansicht `currentView === 'quality-check'` mit Partial `appointment-unified/partials/quality-check`
  und Alpine-Komponente `public/js/quality-check.js`; Knopf „Qualitätskontrolle erfassen“ im Zettel.
  Die Körpergrafik ist dieselbe wie im Zettel, aber im **eigenen Kanal**: `@include('partials.body-zone-
  selector-treatment', ['channel' => 'quality-check'])` setzt allen Fenster-Ereignissen `quality-check-`
  voran — ohne Kanal hätte ein Tipp auf die Grafik der QK den Einstellungszettel geöffnet. Kundenakte:
  Karte „Qualitätskontrollen“ (`qualityCheckHistory`) **außerhalb** des Behandlungs-Blocks, damit auch
  Kundinnen ganz ohne Zettel ihre Befunde zeigen; mit gewählter Zone nur deren Befunde.
- **App:** `QualityCheckModel` / `QualityCheckView` (siehe Wiki `IOS-APP.md`).
- **Tests:** `tests/Feature/QualityCheckTest.php` (Befund mit Fotos und Verlauf, keine Zettel-Zeile,
  Kachel-Felder, Hinweis je Zone, Entfernen samt Datei, Rechte, Leistungserkennung), iOS
  `QualityCheckSnapshotTests`.

### 🔗 URL-Struktur

```
/hub/appointment/{branchId}/{appointmentId}/session/treatment-settings
```

#### Zugang

Erreichbar über die **Unified Terminansicht** → Session-Grid → Kachel "Behandlungseinstellungen".

---

### 📁 Dateistruktur

```
resources/views/
├── hub/
│   └── appointment-unified/
│       ├── index.blade.php                 # Unified Terminansicht (mit View-Switching)
│       └── partials/
│           └── treatment-content.blade.php # Behandlungseinstellungen-Content
└── partials/
    └── body-zone-selector-treatment.blade.php  # Spezialisierte Körperzonen-Komponente

app/
├── Http/Controllers/
│   └── AppointmentViewController.php       # Controller (treatment-settings Routes)
└── Models/
    ├── TreatmentSetting.php               # Eloquent Model
    └── TreatmentSettingPhoto.php          # Foto-Model für Behandlungsfotos

database/migrations/
├── 2026_02_23_100000_create_treatment_settings_table.php
├── 2026_02_23_140313_add_custom_zone_name_to_treatment_settings_table.php
├── 2026_02_23_142037_make_body_zone_id_nullable_in_treatment_settings.php
└── 2026_02_23_154906_create_treatment_setting_photos_table.php
```

---

### 🗃️ Datenbank-Schema

#### Tabelle: `treatment_settings`

```sql
CREATE TABLE `treatment_settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    
    -- Termin-Referenz (Phorest)
    `phorest_appointment_id` VARCHAR(64) NOT NULL,
    `phorest_branch_id` VARCHAR(64) NOT NULL,
    `phorest_client_id` VARCHAR(64) NOT NULL,
    `phorest_staff_id` VARCHAR(64) NULL,
    `staff_name` VARCHAR(100) NULL COMMENT 'Behandlerin als Freitext (Nachtrag, nicht mehr im Team)',
    
    -- Körperzone (nullable für benutzerdefinierte Zonen)
    `body_zone_id` BIGINT UNSIGNED NULL,
    `custom_zone_name` VARCHAR(100) NULL COMMENT 'Benutzerdefinierte Zone (z.B. Kinn)',

    -- Zweite Einstellung derselben Zone (seit 13.10.2026)
    `setting_index` TINYINT UNSIGNED NOT NULL DEFAULT 1 COMMENT '1 = Hauptzeile, 2 = zweite Einstellung',
    `parent_id` BIGINT UNSIGNED NULL COMMENT 'Hauptzeile der zweiten Einstellung (ON DELETE CASCADE)',
    `area_label` VARCHAR(60) NULL COMMENT 'Bereich innerhalb der Zone, z.B. Oberlippe',
    
    -- Behandlungsnummer an dieser Zone (1, 2, 3...)
    `treatment_number` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    
    -- Geräteparameter
    `skintel` TINYINT UNSIGNED NULL COMMENT 'Skintel-Wert 0-100',
    `skin_type` TINYINT UNSIGNED NULL COMMENT 'Hauttyp I-VI (1-6), Fallback bei defektem Skintel',
    `machine_head` ENUM('large', 'small') NULL,
    `hair_color` ENUM('s', 'd', 'hb', 'b') NULL,
    `hair_thickness` ENUM('d', 'm', 'f') NULL,
    `hair_density` ENUM('d', 'm', 'nd') NULL,
    
    -- Empfohlene Einstellungen (vom Laser vorgeschlagen)
    `recommended_ms` SMALLINT UNSIGNED NULL,
    `recommended_jules_min` SMALLINT UNSIGNED NULL,
    `recommended_jules_max` SMALLINT UNSIGNED NULL,
    
    -- Tatsächlich genutzte Einstellungen
    `used_ms` SMALLINT UNSIGNED NULL,
    `used_jules` SMALLINT UNSIGNED NULL,
    
    -- Notizen
    `notes` TEXT NULL,
    
    -- Meta
    `created_by_user_id` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    
    PRIMARY KEY (`id`),
    INDEX (`phorest_appointment_id`),
    INDEX (`phorest_branch_id`),
    INDEX (`phorest_client_id`),
    INDEX (`phorest_staff_id`),
    UNIQUE KEY (`phorest_appointment_id`, `body_zone_id`, `setting_index`), -- seit 13.10.2026
    FOREIGN KEY (`body_zone_id`) REFERENCES `body_zones` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
);
```

#### Enum-Werte

| Feld | Wert | Bedeutung |
|------|------|-----------|
| `machine_head` | `large` | Großer Maschinenkopf |
| | `small` | Kleiner Maschinenkopf |
| `hair_color` | `s` | Schwarz |
| | `d` | Dunkel |
| | `hb` | Hellbraun |
| | `b` | Blond |
| `hair_thickness` | `d` | Dick |
| | `m` | Mittel |
| | `f` | Fein |
| `hair_density` | `d` | Dicht |
| | `m` | Mittel |
| | `nd` | Nicht dicht |

#### Tabelle: `treatment_setting_photos`

```sql
CREATE TABLE `treatment_setting_photos` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    `treatment_setting_id` BIGINT UNSIGNED NOT NULL,
    
    -- Datei-Informationen
    `file_path` VARCHAR(500) NOT NULL,
    `disk` VARCHAR(50) NOT NULL DEFAULT 'gcs-private',
    `original_filename` VARCHAR(255) NULL,
    `mime_type` VARCHAR(50) NULL,
    `file_size` INT UNSIGNED NULL,
    
    -- Optional: Beschreibung
    `caption` VARCHAR(255) NULL,
    `sort_order` TINYINT UNSIGNED NOT NULL DEFAULT 0,
    
    -- Meta
    `uploaded_by_user_id` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    
    PRIMARY KEY (`id`),
    INDEX (`treatment_setting_id`),
    FOREIGN KEY (`treatment_setting_id`) REFERENCES `treatment_settings` (`id`) ON DELETE CASCADE,
    FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
);
```

**Storage:**
- **Produktion**: Google Cloud Storage privater Bucket (`gcs-private`)
- **Lokal**: `storage/app/public` (`public` disk)
- **Pfad**: `treatment-photos/{client_id}/{uuid}.{extension}`

---

### 🎨 UI-Komponenten

#### Körpergrafik (Body Zone Selector Treatment)

Eine spezialisierte Variante der Körperzonen-Komponente:

```blade
@include('partials.body-zone-selector-treatment', [
    'configuredZones' => ['achseln', 'bikini'],  // Bereits konfigurierte Zonen
])
```

**Unterschiede zur Standard-Komponente:**
- Alle Zonen (inkl. Gesicht) sind wählbar
- Buttons statt Checkboxen
- Klick öffnet Modal (kein Multi-Select)
- Visuelle Markierung für konfigurierte Zonen (grün)
- Benutzerdefinierte Zonen können hinzugefügt werden

**Events:**
| Event | Payload | Beschreibung |
|-------|---------|--------------|
| `treatment-zone-clicked` | `{ zoneKey, zoneName, zoneImage, isCustom }` | Zone wurde geklickt |
| `update-configured-zones` | `{ zones: string[] }` | Konfigurierte Zonen aktualisieren |
| `update-custom-zones` | `{ zones: Array }` | Custom-Zonen aktualisieren (inkl. treatmentCount) |
| `update-zone-treatment-counts` | `{ counts: Object }` | Behandlungszähler pro Zone |
| `custom-zone-added` | `{ key, name, isCustom }` | Benutzerdefinierte Zone hinzugefügt |
| `custom-zone-removed` | `{ key }` | Benutzerdefinierte Zone entfernt |

#### Benutzerdefinierte Zonen

Für kleine Bereiche, die nicht auf der Körpergrafik sind:

- **Freitext-Eingabe** unter "Weitere Zonen"
- Hinzufügen per Enter oder Plus-Button
- Sofortiges Öffnen des Einstellungsformulars
- Löschen per X-Button
- Werden bei nächstem Laden wiederhergestellt (wenn gespeichert)

**Beispiele:** Kinn, Oberlippe, Augenbrauen, Zehen, Ohrläppchen

#### Einstellungsformular (Modal)

Touch-optimiertes Modal mit **Behandlungstabelle**:

**Header:**
- Zonenname + Behandlungsnummer
- Schließen-Button (X)

**Historie-Tabelle mit Spalten (Reihenfolge nach Vorgabe der Fachabteilung, 07/2026); die aktuelle Sitzung wird darunter als geführtes Gruppen-Formular in derselben Reihenfolge erfasst (siehe oben):**
| Spalte | Beschreibung |
|--------|-------------|
| Sitz. | Sitzungsnummer |
| MA | Mitarbeiter (automatisch aus dem Phorest-Termin, readonly) |
| Kopf | Maschinenkopf (G/K Buttons) |
| Skintel/Typ | Skintel-Wert (0-100, numerisch) **oder** Hauttyp I–VI (Dropdown, Fallback bei defektem Skintel) |
| Haarfarbe | Dropdown (Blond/Hellbraun/Dunkelbraun/Schwarz) |
| Dicke | Dropdown (Fein/Mittel/Dick) |
| Dichte | Dropdown (Niedrig/Mittel/Hoch) |
| Empf. ms | Empfohlene Millisekunden (numerisch) |
| J-Range | Empfohlene Joule min–max (zwei Felder) |
| Genutzte ms | Genutzte ms (numerisch, hervorgehoben) |
| Genutzte Joule | Genutzte Joule (numerisch, hervorgehoben, mit Red-Flag-Warnung) |
| Notizen | Freitextfeld |

**Behandlungshistorie:**
- Alle vorherigen Sitzungen werden als readonly-Zeilen angezeigt
- Aktuelle Sitzung ist die letzte editierbare Zeile
- Genutzte Werte (ms, Joule) werden farblich hervorgehoben
- DB-Spalten heißen historisch weiterhin `used_jules` etc. — nur die UI-Labels wurden auf „Joule" korrigiert

---

### 🔧 Controller-Methoden

#### `sessionTreatmentSettings()`
Rendert die Hauptansicht.

```php
Route::get('/appointment/{branchId}/{appointmentId}/session/treatment-settings', 
    [AppointmentViewController::class, 'sessionTreatmentSettings']);
```

#### Geplante Zonen (`PlannedZoneResolver`)

`App\Services\Treatments\PlannedZoneResolver::resolve(array $serviceNames)` leitet aus den
Servicenamen der Termin-Gruppe (verschachtelte Services + direkt anschließende Buchungen, wie
`getMergedServices`) die geplanten Zonen ab — `body_zones.phorest_service_id` ist unbelegt, die
Namen tragen die Zone im Klartext („Erste.Sitz 59 UNTERER RÜCKEN", „Flex ARME", „Arm - Links").
Muster-Tabelle im Service (Reihenfolge zählt: „UNTERSCHENKEL" vor „OBERSCHENKEL", „OBERARME+SCHULTERN"
vor „ARM"); Sammelbegriffe fächern auf (ARME → beide Arme, EIN ARM → beide Kandidaten), Ganzkörper/„GK"
setzt `full_body`, „2 Kleine Zonen" setzt `open`. Nicht-Behandlungen (Beratung, Desinfektion,
Extrazeit, Rasur, Vorauszahlung …) werden ignoriert; ein unbekannter Name landet in `unmapped` und
gibt — wenn sonst keine Zone erkannt wurde — alles frei, damit nie jede Zone zur Rückfrage wird.
Genutzt von der iOS-App (Hervorhebung + Rückfrage bei fremder Zone); das Web-Formular ignoriert das
Feld bisher. Tests: `PlannedZoneResolverTest`, `TreatmentSettingsTest::test_daten_endpoint_nennt_geplante_zonen`.

**Unbekannte Servicenamen werden mitgeschrieben (seit 23.09.2026).** Jeder Name in `unmapped`
landet über den `UnknownServiceRecorder` in `planned_zone_unknown_services` (Name + Standort,
mit Zähler und letztem Auftreten). Auswerten und aufräumen:

```bash
php artisan treatments:unknown-zones            # Liste, meistgesehen zuerst
php artisan treatments:unknown-zones --prune    # Namen entfernen, für die es inzwischen ein Muster gibt
```

Jeder Eintrag ist ein fehlendes Muster in `PlannedZoneResolver::PATTERNS` (bzw. `IGNORE`, wenn es
keine Behandlung ist). Solange er fehlt, gibt der Zettel alle Zonen frei — es geht nichts kaputt,
die Hervorhebung fehlt nur. Das Mitschreiben ist bewusst still: Ein Fehler dabei darf die
Terminansicht nie stören. Test: `UnknownServiceRecorderTest`.

#### `getTreatmentSettingsData()`
Liefert alle Daten per AJAX.

```php
Route::get('/appointment/{branchId}/{appointmentId}/session/treatment-settings/data', 
    [AppointmentViewController::class, 'getTreatmentSettingsData']);
```

**Response:**
```json
{
    "success": true,
    "data": {
        "appointment": { "id", "branchId", "clientId", "staffId" },
        "existingSettings": { ... },        // Bereits erfasste Einstellungen (aktueller Termin)
        "bodyZones": [ ... ],               // Alle aktiven Körperzonen
        "treatmentHistory": { ... },        // Alle vergangenen Behandlungen pro Zone (Array)
        "previouslyTreatedZones": [ ... ],  // Zonen aus früheren Terminen (mit Metadaten)
        "clientCustomZones": [ ... ],       // Alle Custom-Zonen des Kunden (gruppiert)
        "zoneTreatmentCounts": { ... },     // Anzahl Behandlungen pro Zone
        "treatmentNumbers": { ... },        // Nächste Behandlungsnummer pro Zone
        "plannedZones": {                   // Im Termin geplante Zonen (seit 22.09.2026)
            "keys": ["achseln", "unterer_ruecken"],
            "full_body": false,             // Ganzkörper gebucht → keys = alle Zonen
            "open": false,                  // alle Zonen frei (Ganzkörper, „2 Kleine Zonen", keine erkannte Zone)
            "unmapped": []                  // Servicenamen ohne erkannte Zone (Diagnose)
        },
        "options": {
            "hairColors": { "s": "Schwarz", ... },
            "hairThickness": { "d": "Dick", ... },
            "hairDensity": { "d": "Dicht", ... },
            "machineHeads": { "large": "Groß", "small": "Klein" }
        }
    }
}
```

#### Neue Response-Felder

##### `treatmentHistory`
Alle vergangenen Behandlungen pro Zone als Array (für Tabellenanzeige):
```json
{
    "gesicht": [
        { "treatment_number": 1, "skintel": 10, "used_ms": 100, ... },
        { "treatment_number": 2, "skintel": 12, "used_ms": 95, ... }
    ]
}
```

##### `clientCustomZones`
Custom-Zonen des Kunden (aus allen Terminen):
```json
[
    { "key": "custom_zehen", "name": "Zehen", "isCustom": true, "treatmentCount": 2 },
    { "key": "custom_kinn", "name": "Kinn", "isCustom": true, "treatmentCount": 1 }
]
```

##### `zoneTreatmentCounts`
Anzahl der Behandlungen pro Standard-Zone:
```json
{
    "gesicht": 2,
    "brust": 1,
    "achseln": 3
}
```

#### `saveTreatmentSettings()`
Speichert Einstellungen.

```php
Route::post('/appointment/{branchId}/{appointmentId}/session/treatment-settings', 
    [AppointmentViewController::class, 'saveTreatmentSettings']);
```

**Request Body:**
```json
{
    "settings": [{
        "body_zone_id": 5,           // Oder null bei custom zone
        "custom_zone_name": "Kinn",  // Nur bei benutzerdefinierten Zonen
        "skintel": 42,
        "machine_head": "large",
        "hair_color": "d",
        "hair_thickness": "m",
        "hair_density": "m",
        "recommended_ms": 100,
        "recommended_jules_min": 20,
        "recommended_jules_max": 40,
        "used_ms": 80,
        "used_jules": 35,
        "notes": "Leichte Rötung"
    }]
}
```

#### Foto-API-Routen

```php
// Foto hochladen
Route::post('/treatment-settings/{treatmentSettingId}/photos', 
    [AppointmentViewController::class, 'uploadTreatmentPhoto']);

// Fotos einer Behandlung abrufen
Route::get('/treatment-settings/{treatmentSettingId}/photos', 
    [AppointmentViewController::class, 'getTreatmentPhotos']);

// Foto löschen
Route::delete('/treatment-settings/photos/{photoId}', 
    [AppointmentViewController::class, 'deleteTreatmentPhoto']);

// Foto anzeigen (signierte URL Redirect)
Route::get('/treatment-settings/photos/{photoId}/view', 
    [AppointmentViewController::class, 'viewTreatmentPhoto']);
```

**Upload Request:**
- `photo`: File (max 10MB, Bildformate)
- `caption`: Optional (string, max 255 Zeichen)

**Response (getTreatmentPhotos):**
```json
{
    "success": true,
    "data": [{
        "id": 1,
        "file_path": "treatment-photos/abc123/photo.jpg",
        "original_filename": "IMG_1234.jpg",
        "mime_type": "image/jpeg",
        "file_size_human": "2.5 MB",
        "thumbnail_url": "https://...",  // Signierte URL (1 Std.)
        "url": "https://...",            // Signierte URL (1 Std.)
        "created_at": "2026-02-23T12:00:00Z"
    }]
}
```

---

### 🔄 Behandlungsnummerierung

Die Behandlungsnummer ist ein **abgeleiteter Wert** und wird immer vom Hub vergeben:

- Pro **Kunde** und **Körperzone** (oder `custom_zone_name`), aufsteigend nach **Behandlungsdatum**
  (`treated_at`, sonst Anlagetag) — Papier-Nachträge zählen mit, „Nicht behandelt“ nicht.
- Einzige Rechenstelle ist `TreatmentBackfillService::renumber()`. Sie läuft nach **jedem** Speichern:
  Nachtrag, Löschen, Datumskorrektur und (seit 02.12.2026) auch nach jedem Speichern des Zettels im Termin.
- Ein mitgeschicktes `treatment_number` wird **ignoriert**. Bis 02.12.2026 übernahm
  `saveTreatmentSettings()` die Nummer des Geräts; die stammte vom Laden der Terminansicht. Wurde
  inzwischen eine ältere Sitzung nachgetragen, entstand eine doppelte Nummer bzw. die neu gezählte Nummer
  wurde beim erneuten Speichern zurückgeschrieben (Prod: ein Fall, 24.10.2026).
- Die Nummern sind dadurch lückenlos (1 … N je Zone). Eine Nummer „von Hand“ gibt es nicht — fehlende
  frühere Sitzungen werden nachgetragen, nicht per Startnummer ausgeglichen.
- `created_by_user_id` bleibt beim erneuten Speichern des Zettels stehen (Erstellerin = wer die Zeile
  angelegt hat). Vorher wurde sie von jeder weiteren Speicherung überschrieben und verlor damit das Recht
  zu korrigieren (`canBeEditedBy()`).
- Alle Zonen eines Aufrufs („Für 3 Zonen übernehmen“) laufen in einer Transaktion.

#### „Nicht behandelt (zu spät)“ (seit 20.10.2026)

Kommt eine Kundin zu spät, wird nicht jede gebuchte Zone gelasert (Asana „Late comers GK / KPZ“). Im Zettel
gibt es je Zone den Schalter **„Nicht behandelt“** (Web und App): Der Eintrag bleibt als Beleg mit Notiz
stehen, trägt aber keine Laserwerte und zählt **nicht** als Sitzung der Zone.

- Spalte `treatment_settings.not_treated` (bool, Standard `false`, rückwärtskompatibel). Ältere App-Builds
  senden das Feld nicht und behandeln alles wie bisher.
- Zähler (`getNextTreatmentNumber`, `zoneTreatmentCounts`, `treatmentCount`, „N Sitzungen“) lassen solche
  Zeilen aus. Die Zeile selbst behält die Nummer der **letzten behandelten Sitzung davor** (0 davor), damit
  die Historie sortiert bleibt; die Oberfläche zeigt „–“ und das Etikett „nicht behandelt“.
- `TreatmentBackfillService::renumber()` zählt nur behandelte Zeilen; der Speicher-Endpunkt ruft es nach
  jedem Speichern auf (die nächste Sitzung rückt nach).
- Beim Speichern werden Laserwerte, Bereich und zweite Einstellung verworfen; „Heute zusammen behandelt?“
  und die Pflicht „Bereich“ bei „2 Kleine Zonen“ entfallen.
- **Nachtrags-Assistent (Papierzettel):** derselbe Schalter je Zone und Sitzung (Web: Zeile „Nicht behandelt“ im
  Raster, Spalte ausgegraut; App: Schalter im Zonenformular bzw. Rasterzeile auf dem iPad). `entries[].not_treated`
  geht über `TreatmentBackfillController::store` in `TreatmentBackfillService::store`, das Laserwerte, Bereich und
  zweite Einstellung verwirft und `renumber()` die Nummer der letzten behandelten Sitzung davor vergeben lässt.
  „Letzte Werte" und „Gleiche Werte für …" überspringen solche Spalten; „Speichern & nächste Sitzung" setzt den Schalter zurück.

#### Fallstricke (20.10.2026)

- `foreach ($arr as &$zone)` in `getTreatmentSettingsData()` hinterließ eine Referenz; die spätere
  `foreach ($bodyZones as $zone)` überschrieb das **letzte** Element von `previouslyTreatedZones` — die zuletzt
  behandelte Zone fehlte in der Übersicht (Asana „2 Kleine Zonen does not show up“). Nach jeder Referenz-Schleife
  `unset($zone)`.
- „2 Kleine Zonen“ hat keine Grafik; der Zonen-Selektor führt sie in der Kategorie „Sonstiges“ nur als Knopf.
- Der Freitext „Bereich“ im Nachtrags-Raster erscheint nur bei „2 Kleine Zonen“ und bei Zonen mit zweiter
  Einstellung (`needsArea()`), nicht mehr in jeder Spalte.
- Kundennummer + Name stehen im Zettel-Kopf (Web: `.apt-client-number-chip`, App: `ClientNumberChip`), weil die
  Nummer beim Laser eingegeben wird.
- `NonTreatmentServices::PATTERN` enthält auch „Kundeninformation / Einverständnis“ (Beratungstag), sonst galt
  ein Beratungstag als „Behandlung ohne Zettel“.
- Kundensuche nach Nummer (`ClientSearchService::numberVariants`) ist groß-/kleinschreibungs- und
  nullentolerant; ohne Treffer sucht sie über `contracts.legacy_kundennummer` → `client_id` (auch archivierte
  Kundinnen per Phorest-ID), erst dann live per `externalId`.

---

### 📱 Tablet-Optimierung

Alle UI-Elemente sind für Touch ohne Tastatur optimiert:

| Element | Mindestgröße | Hinweis |
|---------|--------------|---------|
| Option-Buttons | 48px Höhe | Google/Apple Richtlinie |
| Input-Felder | 52px Höhe | Einfaches Tippen |
| Close-Button | 48x48px | Großes Tap-Target |
| Speichern-Button | 52px Höhe | Gut erreichbar |

**Weitere Anpassungen:**
- Schriftgrößen erhöht (1rem statt 0.875rem)
- Modal-Breite: **1400px** (für Behandlungstabelle)
- Größere Abstände zwischen Elementen
- Numerische Eingaben mit `inputmode="numeric" pattern="[0-9]*"` für Zahlentastatur
- Kein Körperzonen-Bild im Modal-Header (nur Zonenname)

---

### SQL für Cloud-Deployment (veraltet)

> **Veraltet:** Dieses Hand-SQL stammt aus der Zeit vor dem automatischen Migrations-Lauf.
> Seit 07/2026 fährt der Docker-Entrypoint `php artisan migrate --force --isolated` beim Deploy —
> Schema-Änderungen laufen ausschließlich über die Migrationen in `database/migrations/`
> (siehe Dateistruktur). Der Block bleibt nur als Referenz für die Spalten-Kommentare stehen.

Ursprüngliches SQL zum Anlegen der Tabelle in der Cloud-Datenbank:

```sql
-- Behandlungseinstellungen: Laser-Einstellungen pro Termin und Körperzone
CREATE TABLE IF NOT EXISTS `treatment_settings` (
    `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    
    -- Termin-Referenz (Phorest)
    `phorest_appointment_id` VARCHAR(64) NOT NULL,
    `phorest_branch_id` VARCHAR(64) NOT NULL,
    `phorest_client_id` VARCHAR(64) NOT NULL,
    `phorest_staff_id` VARCHAR(64) NULL COMMENT 'Laser-Spezialist',
    
    -- Körperzone (nullable für benutzerdefinierte Zonen)
    `body_zone_id` BIGINT UNSIGNED NULL,
    `custom_zone_name` VARCHAR(100) NULL COMMENT 'Name für benutzerdefinierte kleine Körperzonen (z.B. Kinn, Oberlippe)',
    
    -- Behandlungsnummer an dieser Zone (1, 2, 3...)
    `treatment_number` TINYINT UNSIGNED NOT NULL DEFAULT 1,
    
    -- Geräteparameter
    `skintel` TINYINT UNSIGNED NULL COMMENT 'Skintel-Wert 0-100',
    `skin_type` TINYINT UNSIGNED NULL COMMENT 'Hauttyp I-VI (1-6), Fallback bei defektem Skintel',
    `machine_head` ENUM('large', 'small') NULL COMMENT 'Maschinenkopf: groß oder klein',
    `hair_color` ENUM('s', 'd', 'hb', 'b') NULL COMMENT 'Haarfarbe: s=schwarz, d=dunkel, hb=hellbraun, b=blond',
    `hair_thickness` ENUM('d', 'm', 'f') NULL COMMENT 'Haardicke: d=dick, m=mittel, f=fein',
    `hair_density` ENUM('d', 'm', 'nd') NULL COMMENT 'Haardichte: d=dicht, m=mittel, nd=nicht dicht',
    
    -- Empfohlene Einstellungen (vom Laser vorgeschlagen)
    `recommended_ms` SMALLINT UNSIGNED NULL COMMENT 'Empfohlene Millisekunden',
    `recommended_jules_min` SMALLINT UNSIGNED NULL COMMENT 'Empfohlene Jules MIN',
    `recommended_jules_max` SMALLINT UNSIGNED NULL COMMENT 'Empfohlene Jules MAX',
    
    -- Tatsächlich genutzte Einstellungen
    `used_ms` SMALLINT UNSIGNED NULL COMMENT 'Genutzte Millisekunden',
    `used_jules` SMALLINT UNSIGNED NULL COMMENT 'Genutzte Jules',
    
    -- Notizen
    `notes` TEXT NULL,
    
    -- Meta
    `created_by_user_id` BIGINT UNSIGNED NULL,
    `created_at` TIMESTAMP NULL,
    `updated_at` TIMESTAMP NULL,
    
    PRIMARY KEY (`id`),
    INDEX `treatment_settings_appointment_idx` (`phorest_appointment_id`),
    INDEX `treatment_settings_branch_idx` (`phorest_branch_id`),
    INDEX `treatment_settings_client_idx` (`phorest_client_id`),
    INDEX `treatment_settings_staff_idx` (`phorest_staff_id`),
    UNIQUE KEY `treatment_settings_appointment_zone_unique` (`phorest_appointment_id`, `body_zone_id`),
    CONSTRAINT `treatment_settings_body_zone_fk` FOREIGN KEY (`body_zone_id`) REFERENCES `body_zones` (`id`) ON DELETE CASCADE,
    CONSTRAINT `treatment_settings_user_fk` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

---

## Verwandte Dokumentation

- [APPOINTMENT-VIEW.md](APPOINTMENT-VIEW.md) - Terminansicht
- [BODY-ZONE-SELECTOR.md](BODY-ZONE-SELECTOR.md) - Körperzonen-Komponente
- [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) - GLATTT Design System

---
