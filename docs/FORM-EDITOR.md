# Form Editor Modul

Das Form Editor Modul erstellt, bearbeitet und verwaltet die dynamischen Formulare des
glatttHub: visueller Drag-&-Drop-Editor mit 3-Spalten-Layout, rund zwei Dutzend Feldtypen,
bedingte Anzeige, Pflichtformulare vor der Behandlung, Minderjährigen- und
Mitunterzeichner-Logik, SEPA- und Vertragsauslöser sowie PDF-Export. Diese Seite ist die
**technische Referenz** (Feldtypen, Datenbank-Struktur, Routen, Bedingungen, Readonly,
Datumsregeln, SEPA-Integration, Adress-Suche, Unterschriften-SVG); die Bedienung Schritt für
Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Betrieb 3 und 4 im Nutzerhandbuch"
    [Betrieb 3 – Formulare erstellen](https://hilfe.hub.glattt.com/betrieb/3/) — Formular anlegen,
    Felder anordnen, Regeln und Bedingungen, Einstellungen (Zuordnung, Vertrag, SEPA),
    Minderjährige und Mitunterzeichner ·
    [Betrieb 4 – Formulare teilen & Einreichungen](https://hilfe.hub.glattt.com/betrieb/4/) —
    Formular teilen, die Kundenansicht, Eingereichtes lesen.

    Angrenzend: [Terminansicht 2 – Kundeninformation & Einverständniserklärung](https://hilfe.hub.glattt.com/terminansicht/2/),
    [Terminansicht 5 – Formular an die Kundin weitergeben](https://hilfe.hub.glattt.com/terminansicht/5/),
    [Terminansicht 10 – Sitzungsbestätigung](https://hilfe.hub.glattt.com/terminansicht/10/),
    [Terminansicht 11 – Erlaubnis Minderjährige](https://hilfe.hub.glattt.com/terminansicht/11/),
    [Admin 2 – Inhalte und Dokumente](https://hilfe.hub.glattt.com/admin/2/) (Rechtsdokumente).

## Für Anwender — Überblick

**Was das Modul leistet.** Ein Formular wird einmal im Editor gebaut und danach überall
eingesetzt: im Termin auf dem Tablet, als Link an die Kundin, als eingebettete Ansicht im
Kundenprofil. Der Editor arbeitet visuell — Felder aus der Leiste ins Raster ziehen, rechts
einstellen — und trennt bewusst **Entwurf** und **Veröffentlicht**: Erst ein veröffentlichtes
Formular lässt sich ausfüllen. Was ein Formular am Ende auslöst (Vertragsanlage, SEPA-Mandat,
Kundenzuordnung, Pflicht vor der Behandlung), steckt in seinen Einstellungen, nicht im
einzelnen Feld.

**Grundsätze, die überall gelten:**

- **Ein Formular, eine Quelle.** Alle Ausfüll-Ansichten (Termin, Link, Kundenprofil) rendern
  dasselbe Formular über denselben Feld-Renderer — eine Änderung wirkt sofort in allen.
- **Eingereicht ist eingereicht.** Eine Einreichung hält den Stand zum Zeitpunkt des Absendens
  fest, inklusive bestätigter Rechtsdokument-Fassung und Unterschrift; das PDF ist die
  Ausfertigung dazu.
- **Pflichtformulare sperren den Ablauf.** Ist ein Formular als Pflicht vor der Behandlung
  markiert, bleibt der Einstellungszettel gesperrt, bis es vorliegt. Im Beratungsgespräch zählen
  nur Pflichtformulare, die an einem Beratungs-Service hängen (Kundeninformation, seit 16.11.2026).
- **Bedingte Felder verstecken, was nicht gebraucht wird** — sie werden erst sichtbar (und erst
  dann pflichtig), wenn ihre Bedingung zutrifft.
- **Minderjährige und Mitunterzeichner** ergänzen eine zweite Person: vor Ort oder per Link mit
  Frist, beide Teile landen in **einer** Einreichung.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Formular anlegen, Felder anordnen, Feld-Einstellungen | Betrieb 3 |
| Regeln und Bedingungen, Zuordnung, Vertrag, SEPA, Minderjährige und Mitunterzeichner | Betrieb 3 |
| Formular teilen, Kundenansicht, Einreichungen lesen und als PDF laden | Betrieb 4 |
| Formular im Termin ausfüllen bzw. an die Kundin weitergeben | Terminansicht 2 und 5 |
| Rechtsdokumente (AGB & Co.) pflegen, die im Formular erscheinen | Admin 2 |

## Features

### 🎨 Drag & Drop Editor
- Visueller Formular-Builder mit 3-Spalten-Layout
- Linke Sidebar: Verfügbare Feld-Elemente
- Mitte: Formular-Canvas zum Zusammenstellen
- Rechts: Einstellungen für das ausgewählte Feld

**Bedienung (seit 08/2026 auf SortableJS umgestellt):**

- **Element hinzufügen**: Sidebar-Element in den Canvas ziehen (Einfügeposition wird
  animiert freigemacht) — oder das Element einfach **anklicken**: Es wird hinter dem
  aktuell ausgewählten Feld bzw. am Ende eingefügt
- **Umsortieren**: ausschließlich am **Drag-Griff** (☰ links im Feldkopf) ziehen —
  der Rest der Karte bleibt fürs Auswählen reserviert; alternativ die
  **Pfeil-Buttons** (hoch/runter) im Feldkopf
- **Touch-Geräte**: Drag & Drop funktioniert auch auf Tablets (SortableJS,
  150 ms Halte-Verzögerung gegen versehentliche Drags beim Scrollen). Seit 28.09.2026 mit
  `forceFallback` bei `pointer: coarse` (natives HTML5-Drag ist im WKWebView der App
  unzuverlässig: Ablage bricht ab, Seite scrollt mit) und Auto-Scroll am Rand des Canvas
- **Element hinzufügen (seit 28.09.2026)**: Knopf unter der Feldliste öffnet die vier
  Kategorien der Palette als Fenster und hängt das gewählte Element ans Ende — der einzige
  Weg auf iPad hochkant und am Handy (dort fehlt die Palette unter 768 px), am Schreibtisch
  eine Abkürzung neben dem Ziehen
- **⌘S / Strg+S** speichert sofort (iPad mit Tastatur, Schreibtisch) statt die Seite zu sichern
- **iPad in der App**: der Editor öffnet aus der nativen Formulare-Liste als eingebettetes
  Web-Blatt mit `?shell=native` — Rücksprung zur Übersicht verschwindet, das Blatt hat „Fertig";
  Griff und Zeilenknöpfe sind dort 44 pt hoch (`pointer: coarse`). Nur iPad, nicht iPhone.
  Entscheidung 28.09.2026: kein nativer Nachbau des Editors (Wissen `formulare-web-engine-bleibt`)
- **Löschen mit Rückgängig**: Nach dem Löschen erscheint 8 Sekunden lang eine
  Undo-Leiste über dem Canvas
- **Ungespeicherte Änderungen**: Beim Verlassen der Seite (Navigation oder
  Tab-Schließen) warnt der Editor, solange Feld-Änderungen nicht gespeichert sind

**Technik (für Entwickler):**

- SortableJS (CDN, `@assets` in `editor.blade.php`) — Canvas-Liste mit
  `handle`-Option, Sidebar-Kategorien als Klon-Quellen
  (`group: { pull: 'clone', put: false }`)
- Beim Drop aus der Sidebar wird das **Alpine-Original zurückgetauscht** und der
  Klon entfernt (`evt.clone.parentNode.replaceChild(evt.item, evt.clone)`) —
  sonst initialisiert Alpine den scopelosen Klon neu und zeigt „undefined"
- Indizes immer aus `evt.oldDraggableIndex`/`evt.newDraggableIndex` lesen —
  `evt.oldIndex`/`newIndex` zählen alle Kind-Elemente mit (auch den
  Empty-State-Div) und sind verschoben
- Nach jeder Strukturänderung wird `listVersion` hochgezählt und steckt im
  `x-for`-Key: Alpine baut die Karten frisch aus dem Array auf, statt seine
  Move-Logik gegen die von SortableJS bereits veränderte DOM-Reihenfolge laufen
  zu lassen (DOM/Daten-Divergenz)
- `init()` wird von Alpine **automatisch** aufgerufen — kein `x-init="init()"`
  am Wurzelelement, sonst laufen Sortables, Watcher und Guards doppelt
- Abgesichert durch `tests/Unit/FormEditorSortableConventionTest.php`

### 📋 Unterstützte Feldtypen

| Typ | Beschreibung | Kategorie |
|-----|--------------|-----------|
| `heading` | Überschriften (H2, H3) | Layout |
| `paragraph` | Beschreibungstext | Layout |
| `divider` | Horizontale Trennlinie | Layout |
| `text` | Einzeiliges Textfeld | Eingabe |
| `textarea` | Mehrzeiliges Textfeld | Eingabe |
| `number` | Zahlenfeld | Eingabe |
| `email` | E-Mail-Feld mit Validierung | Eingabe |
| `date` | Datumsauswahl | Eingabe |
| `address_lookup` | Adress-Suche beim Tippen mit Tippfehler-Korrektur (über den Hub, Photon/OSM) | Eingabe |
| `radio` | Single-Choice (Radio Buttons) | Auswahl |
| `checkbox` | Multi-Choice (Checkboxen) | Auswahl |
| `dropdown` | Dropdown-Auswahl | Auswahl |
| `toggle` | Ja/Nein Schalter | Auswahl |
| `consent` | Einwilligungs-Checkbox (z.B. DSGVO): einzelne Checkbox mit frei formulierbarem, mehrzeiligem Text daneben (kein Label darüber — mehrere Einwilligungen stapeln als gleichartige Kästen). „Pflichtfeld" entscheidet, ob angehakt werden muss (serverseitig erzwungen). Text unterstützt `**fett**`, `__unterstrichen__`, `*kursiv*`, `- `-Aufzählungen und `{{platzhalter}}`. Die Einreichung speichert einen Nachweis-Snapshot (`accepted`, `accepted_at` und den damals angezeigten Text) — Tests: `tests/Feature/ConsentFieldTest.php` | Auswahl |
| `gender` | Geschlecht des Kunden, fest an das Phorest-Kundenfeld `gender` gekoppelt: Auswahl Männlich / Weiblich / Divers (Phorest-Rohwerte `MALE`/`FEMALE`/`NON_BINARY`, serverseitig validiert). Der `prefill_key` `client.gender` wird beim Anlegen automatisch gesetzt — das Feld wird mit der Angabe aus Phorest **vorausgefüllt**; ändert der Ausfüllende die Auswahl, greift die Phorest-Änderungserkennung und fragt vor dem Absenden, ob die Änderung ins Phorest-Kundenprofil **zurückgeschrieben** werden soll (nur Hub-Ausfüllansichten; Shared-Link füllt nur vor). Tests: `tests/Feature/GenderFieldTest.php` | Auswahl |
| `yes_no` | Ja/Nein-Frage (z.B. Anamnese „Medizinische Vorgeschichte"): langer, formatierbarer Fragetext (`**fett**`, `__unterstrichen__`, `*kursiv*`, `- `-Aufzählungen, `{{platzhalter}}`) mit Ja/Nein-Auswahl darunter. Die laufende Nummer (`1.`, `2.`, …) ergibt sich automatisch aus der Reihenfolge der Ja/Nein-Felder im Formular. Optional je Frage zuschaltbar: **Zusatzangabe bei „Ja"** (Freitext, Beschriftung konfigurierbar, auf Wunsch Pflicht — serverseitig erzwungen, bei „Nein" wird eine zurückgebliebene Zusatzangabe verworfen). „Pflichtfeld" entscheidet, ob die Frage beantwortet werden muss. Die Einreichung speichert einen Nachweis-Snapshot (`answer`, `details`, `question` = damals angezeigter Fragetext) — Tests: `tests/Feature/YesNoFieldTest.php` | Auswahl |
| `file_upload` | Datei-Upload | Spezial |
| `body_zones` | Körperzonen-Auswahl (Partial) | Spezial |
| `signature` | Unterschriftenfeld (Maus, Finger, Stift) — siehe „Unterschriftenfeld: Tinte auf Papier“ | Spezial |
| `contract_price` | Vertragspreis (readonly) | Spezial |
| `legal_document` | Zentral verwaltetes Rechtsdokument (AGB & Co.) mit Bestätigungs-Checkbox und Versions-Nachweis — siehe [LEGAL-DOCUMENTS.md](LEGAL-DOCUMENTS.md) | Spezial |

> **Mehrere contract_price-Felder:** Ein Formular kann mehrere `contract_price`-Felder mit unterschiedlichen `display_mode` (`rates_only`, `total_only`) und `show_condition` haben (z.B. eins für Ratenzahlung, eins für Gesamtpreis). Der Preiswert wird automatisch in **alle** contract_price-Felder geschrieben, damit das jeweils sichtbare Feld den korrekten Wert an den Server übermittelt.
| `sepa_iban` | SEPA IBAN mit BIC-Autofill | SEPA |
| `sepa_bic` | SEPA BIC (auto-ausgefüllt) | SEPA |
| `sepa_account_holder` | SEPA Kontoinhaber | SEPA |

### 💾 Speichern
- **Formular-Einstellungen** (Vertrag/SEPA/Pflichtformular/Mail & Download) speichern
  automatisch nach 2 Sekunden Inaktivität
- **Feld-Änderungen** (Hinzufügen, Umsortieren, Konfigurieren) werden erst mit dem
  Speichern-Button persistiert — ungespeicherte Änderungen lösen beim Verlassen
  der Seite eine Warnung aus (Dirty-Guard)

### ⚙️ Einstellungsfenster und Chip-Zeile (seit 19.09.2026)

**Für Endanwender:** Alle Formular-Einstellungen stehen im Fenster **„Einstellungen"**
(Knopf rechts im Kopf) mit vier Bereichen im Menüband: **Zuordnung** (Dienstleistungen,
Pflichtformular, Nur Minderjährige, Gültigkeit), **Vertrag & SEPA**, **Mitunterzeichner**,
**Mail & Download**. Unter dem Kopf zeigt eine schlanke **Chip-Zeile** den Stand
(„Keine Dienstleistung · Nur Minderjährige · einmalig pro Kunde · Kein Vertrag · Kein SEPA ·
Mitunterzeichner: E-Mail, WhatsApp/SMS · Kein PDF/Mail nach Absenden"); ein Klick auf
einen Chip öffnet das Fenster am passenden Bereich. Die Felder beginnen damit direkt
unter dem Kopf — vorher nahmen vier Einstellungs-Karten die erste Bildschirmhöhe ein.

**Für Entwickler:** `editor.blade.php` — Statuszeile `[data-editor-status]`
(`.form-editor-status`, Chips `statusServices()`, `statusRequired()`, `statusContract()`,
`statusSepa()`, `statusCosigner()`, `statusMail()` in `form-editor.js`), Fenster
`.form-editor-config-modal` mit `tab-band-glattt` (`settingsTab`, `openSettings(tab)`).
Die Bereiche sind die früheren Karten (`.form-editor-config-section`), unverändert gebunden.

### 🔒 Pflichtformulare vor Behandlung

**Für Endanwender:** Im Bereich „Zuordnung" des Einstellungsfensters kann ein Formular als
**„Pflichtformular vor Behandlung"** markiert werden. Bei Terminen, deren Dienstleistungen
zum Formular passen, muss es dann ausgefüllt sein, bevor in der Terminansicht der
Einstellungszettel geöffnet werden kann (Kachel ist gesperrt, Hinweis-Toast nennt die
fehlenden Formulare). Die **Gültigkeit** ist pro Formular wählbar:

- **Einmalig pro Kunde**: Jede frühere Einreichung des Kunden erfüllt die Pflicht dauerhaft (z.B. Einverständniserklärung)
- **Bei jedem Termin neu**: Für jeden Termin muss eine neue Einreichung existieren (z.B. Tagesanamnese)

Es gibt kein Überspringen — die Pflicht wird hart erzwungen. Der Termin-Start (= Check-in)
selbst bleibt möglich; fehlen Pflichtformulare, springt die Ansicht nach dem Start direkt
zur Formular-Auswahl. Details zur Terminansicht: `APPOINTMENT-VIEW.md`.

**Für Entwickler:** Spalten `forms.is_required_for_treatment` (bool) und
`forms.required_frequency` (`once_per_client` | `per_appointment`). Die Prüfung läuft
clientseitig in `public/js/appointment-unified.js` (Getter `requiredForms`,
`missingRequiredForms`, `treatmentLocked`; Erfüllungs-Check `isRequiredFormFulfilled()`
gegen die Client-Submissions aus `GET /api/forms/submissions/client/{clientId}`, die dafür
`appointment_id` mitliefern).

### ⏳ Gültigkeit einer Unterschrift (seit 18.10.2026)

Eine früher unterschriebene Kundeninformation/Einverständniserklärung muss in späteren Terminen nicht neu
unterschrieben werden — aber nur, solange sie gilt (Entscheidung Jan, 18.10.2026: zunächst 12 Monate,
je Formular einstellbar).

- **Einstellung** im Einstellungsfenster → Zuordnung: **„Unterschrift gilt (Monate)“** (`forms.valid_months`,
  leer = unbegrenzt) und **„Bisherige Unterschriften ungültig machen“** (`forms.signatures_valid_from` = heute;
  „Zurücknehmen“ leert es). Nicht bei „Bei jedem Termin neu“, Vertrag und SEPA (gehören zum einzelnen Kauf).
- **Regel nur einmal:** `Form::signatureValidUntil()` / `signatureStillValid()`. `GET /api/forms/submissions/client/{id}`
  liefert je Einreichung `valid_until` und `expired`; Web (`earlierValidSubmission()`, `isFormDone()`) und App
  (`AppointmentDetailModel.earlierValidSubmission`) lesen nur diese Felder.
- **Terminansicht:** Die Kachel ist bei früherer gültiger Unterschrift grün („Bereits unterschrieben am … ✓ · gilt
  bis …“), ein Tipp bietet Ansehen oder neu ausfüllen. Abgelaufen → „Unterschrift vom … ist abgelaufen — bitte neu
  ausfüllen“. Die Formular-Kette (Vertrag erst nach der Kundeninformation) zählt dieselbe Gültigkeit.
- Migration setzt 12 Monate für Formulare mit „Einverständnis“/„Einwilligung“ im Namen.

### 🧒 Nur bei minderjährigen Kundinnen

**Für Endanwender:** Der zweite Schalter im Bereich „Zuordnung", **„Nur bei
minderjährigen Kundinnen"**, hängt ein Formular unabhängig von der Dienstleistung an
**jeden Termin**, bei dem die Kundin am Termintag **unter 18** ist (z.B. die „Erlaubnis
Minderjährige" der Sorgeberechtigten). Es zählt dann wie ein Pflichtformular: Der
Einstellungszettel bleibt gesperrt, bis es vorliegt — der Behandlungsvertrag ist davon
nicht betroffen (Entscheidung 19.09.2026). Die Gültigkeit (einmalig pro Kunde / bei
jedem Termin neu) gilt auch hier; für die Erlaubnis ist „einmalig pro Kunde" richtig.

Maßgeblich ist das **Geburtsdatum in Phorest**. Die Terminansicht zeigt in der Kunden-
Karte **„Minderjährig (16)"** bzw. **„Geburtsdatum fehlt"**, wenn Phorest keines kennt —
ein fehlendes Datum gilt nie still als volljährig. Trägt die Kundeninformation das Datum
nach (Phorest-Rückschreibung), lädt die Terminansicht die Kundendaten neu und das Formular
erscheint sofort. Im Kundenprofil steht neben dem Geburtsdatum dasselbe Abzeichen und je
Minderjährigen-Formular, ob es **vorliegt**, **auf die zweite Unterschrift wartet** oder
**fehlt**.

**Für Entwickler:** Spalte `forms.requires_minor` (bool). Die Zuordnung rechnet der
Getter `matchingForms` in `public/js/appointment-unified.js` (Service-Überschneidung ODER
`requires_minor && clientIsMinor`), das Alter `clientAgeAtAppointment` aus
`client.birthDate` am `appointmentDate`. `PhorestController::updateClientData()` verwirft
seit 19.09.2026 den 10-Minuten-Cache `phorest_client_{id}`, damit ein nachgetragenes
Geburtsdatum sofort ankommt (`refreshClient()` nach `form-submitted`).

### 👥 Mitunterzeichner — eine zweite Person füllt ihren Teil aus

**Für Endanwender:** Manche Formulare brauchen zwei Unterschriften, z.B. beide
Elternteile bei gemeinsamer Sorge. Im Bereich **„Mitunterzeichner"** des Einstellungsfensters
wird dafür festgelegt:

- die **Auslöser-Frage** und die **Auslöser-Antwort** (z.B. „Die elterliche Sorge steht zu"
  → „beiden Elternteilen gemeinsam"),
- das **E-Mail-Feld der zweiten Person** (liegt im Hauptteil, dorthin geht der Link),
- optional ein **Namensfeld** für die Anrede in der E-Mail.

Jedes Feld, das die zweite Person ausfüllt (ihre Angaben, ihre Unterschrift, die
Überschrift ihres Abschnitts), bekommt im Feld-Panel den Schalter **„Gehört zur zweiten
Person"**. Das Namensfeld für die Anrede darf eines davon sein.

**Beide Eltern nicht vor Ort:** Im Termin die Erlaubnis öffnen und über **„Formular teilen"**
an Elternteil 1 schicken (E-Mail/WhatsApp/SMS). Elternteil 1 wählt im Link „beiden
Elternteilen gemeinsam" → „bekommt einen Link" und den Weg; beim Absenden geht der
Teil-Link automatisch an Elternteil 2.

Optional gibt es ein **Handy-Feld der zweiten Person** — dann kann der Link auch per
**WhatsApp** oder **SMS** gehen (siehe `SHARED-FORM-SYSTEM.md` → „Versandwege").

Beim Ausfüllen erscheint direkt unter der Auslöser-Frage die Wahl **„Die zweite Person …
ist anwesend und unterschreibt jetzt / bekommt einen Link"**, darunter **„Link senden per
E-Mail / WhatsApp / SMS"** (nur die Wege, für die es ein Feld gibt; Standard: Link per
E-Mail, weil oft nur ein Elternteil da ist):

- **Anwesend:** Ihr Teil wird eingeblendet und mit ausgefüllt — eine Einreichung, fertig.
- **Link:** Ihr Unterschriftsfeld bleibt als **Platzhalter** stehen („Unterschreibt die zweite
  Person in ihrem Link — per E-Mail an …"), ihre Angaben (Name, Verhältnis, …) dürfen
  **optional vorausgefüllt** werden (Hinweis über dem Block) und sind im Link vorbelegt und
  änderbar. Der Hauptteil wird eingereicht und die Einreichung
  **wartet** („Wartet auf zweite Unterschrift"). Die zweite Person bekommt einen Link
  (**7 Tage** gültig, einmal verwendbar), sieht das komplette Formular — die gesperrten
  Felder grau, **ihr eigener Teil gold markiert** („Von Ihnen auszufüllen", am Handy mit
  Sprungknopf „Zu meinem Teil") — füllt nur ihren Teil aus und unterschreibt. Erst dann
  gilt das Formular als eingereicht, das PDF entsteht mit beiden Unterschriften neu.
  Schlägt der gewählte Versandweg fehl (z.B. WhatsApp ohne Vorlage), weicht der Hub auf
  E-Mail bzw. SMS aus; die Meldung nach dem Absenden nennt den tatsächlichen Weg.

In der Terminansicht trägt die Kachel solange **„1 von 2 Unterschriften"**, der
Einstellungszettel bleibt gesperrt; ein Tipp auf die Kachel zeigt Empfängerin und Datum
und bietet **„Link erneut senden"** (alter Link verfällt). Beide Eltern bekommen kein PDF
per Mail (Entscheidung 19.09.2026); die Erklärung „mir allein" reicht ohne Nachweis.

**Für Entwickler:** Formular-Settings `settings.cosigner = {enabled, trigger_field,
trigger_value, email_field, phone_field, name_field}` (E-Mail- oder Handy-Feld muss es
geben), Feld-Settings `settings.cosigner_part = true`. Die Wahl reist als Pseudo-Felder
`fields[_cosigner_mode]` (`now`|`link`) und `fields[_cosigner_channel]`
(`email`|`whatsapp`|`sms`) mit und landet in `metadata.cosigner_mode` /
`metadata.cosigner_channel`; der Versand läuft über `FormLinkMessenger`
(`SHARED-FORM-SYSTEM.md`). Logik in `App\Services\Forms\CosignerService` (`config`,
`triggered`, `pending`, `hiddenInLinkMode` — nur Unterschrift/Datei —, `relaxesRequired`,
`initiate`, `remind`, `markCompleted`), JS-Spiegel in
`form-fill.js`/`shared-form-fill.js` (`cosignerTriggered`, `cosignerPartHidden`,
`cosignerChooserAfter`). Wartende Einreichung: `form_submissions.status =
awaiting_cosigner` + `metadata.cosigner {email, token_id, requested_at, reminders}`;
Teil-Link: `form_share_tokens.part = 'cosigner'`, `target_submission_id`, Kontext mit
`cosigner_part`, `locked_fields` (alle Nicht-Teil-Felder) und `prefilled_values`
(inkl. `_cosigner_mode = now`). `SharedFormController::submitCosignerPart()` validiert nur
sichtbare Teil-Felder, schreibt per `updateOrCreate` in die Ziel-Einreichung und baut das
PDF neu. Erinnerung: `POST /api/forms/submissions/{id}/cosigner/remind` (Recht
`fill_forms`, nutzt den zuletzt erfolgreichen Kanal). Mail
`App\Mail\Forms\CosignerRequestMail` (Vorlage `emails.forms.form-link`, Sie-Anrede,
gemeinsames Layout `emails.sepa.layout`). Tests: `tests/Feature/CosignerFormTest.php`.

### ✍️ Unterschriftenfeld: Tinte auf Papier (seit 01.01.2027)

**Für Endanwender:** Unterschrieben wird auf einem hellen Blatt mit Schreiblinie — im Web und in der
App, im hellen wie im dunklen Design. Der Strich verhält sich wie Tinte: schnell geschrieben wird er
dünner, langsam kräftiger, mit einem Stift (Apple Pencil) folgt er dem Druck. „Rückgängig“ nimmt den
letzten Strich zurück. In der App öffnet der Knopf oben rechts das Blatt über den ganzen Bildschirm;
am iPhone liegt es dort quer, das Gerät wird wie ein Klemmbrett gedreht.

**Für Entwickler:**

- **Eine Rechnung, zwei Fassungen:** `SignatureInk` in `public/js/components/signature-pad.js` und
  in `ios/glatttHub/Forms/Fill/SignatureInk.swift` — dieselben Werte (Strichstärke 1,1 bis 3,4,
  Tempo-Maß 1.800 je Sekunde, Glättung 0,7, An- und Abstrich). Wer eine Seite ändert, ändert die andere.
- **Gezeichnet wird, was gespeichert wird:** Aus den Messpunkten (Ort, Zeit, Druck) entsteht eine
  geglättete Mittellinie mit Strichstärke je Punkt, daraus der Umriss als geschlossene Vielecke (Band
  mit runden Enden, Kreis an scharfen Ecken). Alle Vielecke laufen in derselben Richtung um, damit
  die Füllung (nonzero) an Kreuzungen keine Löcher bekommt — `SignatureInkTests` prüft das.
- **SVG-Format (`data-ink="2"`):** je Strich ein `<path d="…Q…Z" fill="currentColor" data-c="M… L…">`.
  `d` ist die Tintenfläche, `data-c` die Mittellinie. Die Mittellinie lesen der Fernseher der
  begleiteten Beratung (`mirrorSignature()` in `form-fill.js`) und die App-Seite „Offline-Eingänge“
  (`OfflineSignatureImage.parse`), die nur Linien zeichnen. Ältere Unterschriften (Linien mit
  `stroke`) bleiben gültig und werden überall weiter angezeigt.
- **PDF:** dompdf zeichnet die gefüllten Pfade; `currentColor` wird wie bisher ersetzt.
- **Web:** Pointer-Events mit allen Zwischenpunkten (`getCoalescedEvents`) und der Vorhersage des
  Browsers (`getPredictedEvents`, nur gezeichnet, nie gespeichert); Stift-Druck aus `pressure`;
  ein Finger kurz nach dem Stift gilt als Handballen. Ändert sich die Breite, wird die Unterschrift
  eingepasst statt abgeschnitten. Farben über `--signature-paper` / `--signature-ink` am
  `.signature-pad-container`. Formular zurücksetzen leert das Feld über das Ereignis
  `signature-clear` am Canvas.
- **App:** `SignatureInkView` (UIKit) nimmt die Berührungen direkt mit `coalescedTouches` und
  `predictedTouches`, Druck und Neigung des Pencils; der laufende Strich liegt in einer eigenen
  Vektor-Ebene. Ein eigener Gesten-Erkenner hält Scrollen und das Herunterziehen eines Blatts fest,
  solange geschrieben wird. Die Striche liegen im `FormFillModel` (`signatureDrawings`) und überstehen
  Schrittwechsel und das große Blatt. Auf einer anders großen Fläche wird die Unterschrift nur
  eingepasst gezeigt und erst umgerechnet, wenn dort weitergeschrieben wird.
- **Prüfstand:** `-glatttProbeSignature` zeigt das Feld in einer scrollbaren Seite ohne Anmeldung;
  `SignatureUITests` schreibt mit echten Berührungen und prüft, dass die Seite nicht mitscrollt.
- **Nicht umgestellt:** die Unterschrift im Kundenportal (`portal-signature.js`, SEPA-Mandat).

### 📄 PDF-Export
- Ausgefüllte Formulare als PDF exportieren
- Automatische PDF-Generierung nach Formular-Einreichung
- Download direkt im Erfolgs-Modal
- Professionelles Layout mit glattt Logo und Firmenbranding
- Fußzeile mit vollständigen Firmendaten (Labrado & Schlüter GmbH)
- Alle Feldtypen werden korrekt dargestellt:
  - Unterschriften als eingebettete Bilder
  - Körperzonen mit benutzerfreundlichen Namen
  - Toggle-Switches mit korrektem Ja/Nein-Status
  - Markdown-Formatierung (**fett**, __unterstrichen__, *kursiv*, `- `-Aufzählungen)

#### Vertrags-Layout (seit 25.08.2026, Renderer-Version 7)

Das PDF-Template (`resources/views/hub/forms/pdf.blade.php`) ist auf einen
Vertrags-Look ausgelegt:

- **Sektionen fließen über Seitengrenzen** — kein pauschales
  `page-break-inside: avoid` je Sektion mehr (das erzeugte fast leere Seiten,
  weil zu lange Sektionen komplett auf die Folgeseite rutschten). Unteilbar
  bleiben: einzelne Felder/Absätze, Überschrift + erstes Feld (`.keep-next`,
  dompdf kennt kein `page-break-after: avoid` — Ausnahme vor mehrseitigen
  Rechtstexten) und Sektionen mit Unterschriftsfeld (`.section-keep`).
- **Kompakte Angaben-Blöcke:** Aufeinanderfolgende einfache Felder (Text,
  E-Mail, Zahl, Datum, Auswahl, Toggle — alles außerhalb der
  `$complexTypes`-Liste) werden gepuffert und als EINE durchgehende Tabelle
  (`.compact-table`) ausgegeben: kleines Versal-Label links (30 %), Wert
  rechts, Haarlinien dazwischen. Die `field-table`-Labels (Preisblock,
  Körperzonen …) nutzen dieselbe Label-Optik und Spaltenbreite, damit
  gestapelte Tabellen fluchten.
- **Blocksatz** für Absätze, Rechtstexte und Einwilligungstexte;
  Zustimmungs-/Bestätigungsvermerke mit goldener Akzentleiste;
  Einwilligung (Text + Vermerk) bleibt zusammen auf einer Seite; der Titel
  eines Rechtsdokuments entfällt, wenn er der Sektions-Überschrift direkt
  darüber entspricht.
- **Seitenränder** kommen aus den Admin-„PDF-Einstellungen"
  (Empfehlung: 80 px links/rechts ≈ 21 mm).
- Layout-Änderungen am Template erfordern einen Bump von
  `FormController::PDF_RENDERER_VERSION` — bestehende PDFs werden dann beim
  nächsten Abruf automatisch neu gerendert.

## UI/UX-Konventionen

Kurzfassung — die Bedienung beschreibt [Betrieb 3](https://hilfe.hub.glattt.com/betrieb/3/):

- **Floating Labels** an allen Eingabefeldern (GLATTT-Design), identisch in Editor und
  Ausfüll-Ansicht — Label schwebt bei Fokus oder vorhandenem Wert nach oben.
- **Sticky Sidebars**: Beide Editor-Spalten scrollen mit der Seite und sitzen unter der
  Header-Bar, damit sie auch bei langen Formularen erreichbar bleiben.
- **Feld-Auswahl**: Das aktive Feld trägt eine grüne Indikator-Leiste als visuelle Rückmeldung.

## Datenbank-Struktur

### Tabellen

#### `forms`
```sql
- id (bigint, PK)
- name (string) - Name des Formulars
- slug (string, unique) - URL-freundlicher Identifier
- description (text, nullable) - Beschreibung
- settings (json) - Zusätzliche Einstellungen
- service_ids (json) - Verknüpfte Phorest-Dienstleistungen (Matching in der Terminansicht)
- is_required_for_treatment (boolean) - Pflichtformular vor Behandlung
- required_frequency (string) - Gültigkeit der Pflicht: once_per_client | per_appointment
- is_published (boolean) - Veröffentlichungsstatus
- is_active (boolean) - Aktiv/Inaktiv
- created_at, updated_at, deleted_at
```

#### `form_fields`
```sql
- id (bigint, PK)
- form_id (FK -> forms)
- type (string) - Feldtyp (text, checkbox, etc.)
- field_name (string) - Eindeutiger Feldname
- label (string) - Anzeigelabel
- description (text, nullable) - Hilftext
- placeholder (string, nullable)
- default_value (text, nullable)
- options (json, nullable) - Optionen für radio/checkbox/dropdown
- validation (json, nullable) - Validierungsregeln
- settings (json) - Feld-spezifische Einstellungen
- prefill_key (string, nullable) - Platzhalter-Key für automatische Vorausfüllung
- is_required (boolean)
- is_readonly (boolean) - Feld ist schreibgeschützt (z.B. für vorausgefüllte Werte)
- sort_order (integer)
- width (string) - full, half, third
- created_at, updated_at
```

#### `form_submissions`
```sql
- id (bigint, PK)
- form_id (FK -> forms)
- user_id (FK -> users, nullable)
- client_id (string, nullable) - Phorest Client ID
- client_name (string, nullable)
- appointment_id (string, nullable) - Phorest Appointment ID
- status (string) - draft, submitted, reviewed
- submitted_at (timestamp, nullable)
- reviewed_at (timestamp, nullable)
- reviewed_by (FK -> users, nullable)
- notes (text, nullable)
- created_at, updated_at
```

#### `form_submission_values`
```sql
- id (bigint, PK)
- submission_id (FK -> form_submissions)
- field_id (FK -> form_fields)
- field_name (string) - Kopie für Referenz
- value (text, nullable)
- file_path (string, nullable) - Für Datei-Uploads
- created_at, updated_at
```

## Installation

### 1. Migrationen ausführen
```bash
php artisan migrate
```

### 2. Assets kompilieren (falls nötig)
```bash
npm run build
```

## Routen

### Web-Routen (mit Auth-Middleware)

| Methode | Route | Name | Beschreibung |
|---------|-------|------|--------------|
| GET | `/hub/forms` | `hub.forms.index` | Formular-Übersicht |
| GET | `/hub/forms/editor/{form?}` | `hub.forms.editor` | Editor (neu/bearbeiten) |
| GET | `/hub/forms/fill/{form}` | `hub.forms.fill` | Formular ausfüllen |
| GET | `/hub/forms/submission/{submission}` | `hub.forms.submission` | Einreichung anzeigen |
| GET | `/hub/forms/submission/{submission}/pdf` | `hub.forms.submission.pdf` | PDF herunterladen |

### API-Routen

| Methode | Route | Beschreibung |
|---------|-------|--------------|
| GET | `/api/forms` | Alle Formulare abrufen |
| GET | `/api/forms/{form}` | Einzelnes Formular |
| POST | `/api/forms` | Formular erstellen |
| PUT | `/api/forms/{form}` | Formular aktualisieren |
| DELETE | `/api/forms/{form}` | Formular löschen |
| POST | `/api/forms/{form}/duplicate` | Formular duplizieren |
| PUT | `/api/forms/{form}/fields` | Felder aktualisieren |
| POST | `/api/forms/{form}/submit` | Formular einreichen |
| GET | `/api/forms/{form}/submissions` | Einreichungen abrufen |
| GET | `/api/forms/field-types` | Verfügbare Feldtypen |

## Komponenten-Dateien

### CSS

Alle Styles sind in `public/css/theme_glattt.css` konsolidiert (Sektionen: Form Editor, Form Fill, Signature Pad).

~~`/public/css/components/form-editor.css`~~ — migriert  
~~`/public/css/components/form-fill.css`~~ — migriert  
~~`/public/css/components/signature-pad.css`~~ — migriert

### JavaScript (Alpine.js)
- `/public/js/components/form-editor.js` - Editor-Logik
- `/public/js/components/form-fill.js` - Ausfüll-Logik
- `/public/js/components/signature-pad.js` - Unterschriften-Canvas

### Blade Views
- `/resources/views/hub/forms/index.blade.php` - Übersicht
- `/resources/views/hub/forms/editor.blade.php` - Editor
- `/resources/views/hub/forms/fill.blade.php` - Ausfüllen (standalone)
- `/resources/views/hub/forms/pdf.blade.php` - PDF-Template

#### Formular-Ausfüllen Views (zentral verwaltet)

Alle Feld-Renderer sind in einem zentralen Partial zusammengefasst:

```
resources/views/partials/form-fields/_field-renderer.blade.php  ← ZENTRALE DATEI
```

Dieses Partial wird von 2 verschiedenen Views eingebunden:

| View | Verwendung |
|------|------------|
| `/resources/views/hub/forms/fill.blade.php` | Standalone Formular-Ausfüllen |
| `/resources/views/hub/appointment-unified/partials/form-fill-inline.blade.php` | Formular in der Unified Terminansicht |

> ⚠️ **Wichtig**: Bei Änderungen an Feldtypen nur `_field-renderer.blade.php` bearbeiten!

## Verwendung

Die Abläufe „Formular anlegen und Felder konfigurieren", „Formular testen/vorschauen" und
„Einreichungen ansehen und als PDF laden" stehen Schritt für Schritt im Nutzerhandbuch:
[Betrieb 3 – Formulare erstellen](https://hilfe.hub.glattt.com/betrieb/3/) und
[Betrieb 4 – Formulare teilen & Einreichungen](https://hilfe.hub.glattt.com/betrieb/4/).
Technisch relevant bleibt: Ein Formular ist erst nach **Veröffentlichen** ausfüllbar
(`forms.is_published`), die Vorschau rendert denselben Feld-Renderer wie die Ausfüll-Ansicht,
und der PDF-Abruf je Einreichung läuft über `FormController` (siehe
[PDF-Konfiguration](#pdf-konfiguration)).

## Body Zones Integration

Das Formular-System nutzt das bestehende Body Zone Selector Partial:
```blade
@include('partials.body-zone-selector', [
    'prefix' => $field->field_name,
    'showList' => $field->settings['show_list'] ?? true
])
```

## Anpassungen

### Neuen Feldtyp hinzufügen

Vorlage: die Commits der Feldtypen `consent` und `yes_no` — sie fassen alle Stellen an.

1. **Registry**: Konstante `FormField::TYPE_*` + Eintrag in `getFieldTypes()` (Label, Icon, Kategorie, `has_value`)
2. **Editor-JS** (`form-editor.js`): Icon in `getFieldIcon()`, ggf. Default-Settings in `getDefaultSettings()`
3. **Editor-View** (`editor.blade.php`): Canvas-Vorschau (`<template x-if>`) + Settings-Block; Ausschluss-Listen (Label/Hilfetext/Prefill/Optionen) mitpflegen
4. **Renderer in `_field-renderer.blade.php`** (zentral für alle 3 Ausfüll-Views)
5. **Ausfüll-JS**: `form-fill.js` (Init-Wert, Validierung, `resetForm()`, `loadDraft()`) **und** die bewusst duplizierte Kopie `shared-form-fill.js` (Init, Validierung)
6. **Serverseitige Validierung**: `FormField::getValidationRules()` (Pflicht-Logik als Closure, `required` allein reicht bei Bool-/Objekt-Werten nicht)
7. **Snapshot/Speicherung** (falls der Wert mehr als ein Skalar ist): `buildXSnapshot()` im Model + Aufruf in **beiden** Submit-Pfaden (`FormController` und `SharedFormController`)
8. **Einreichungs-Payload**: `FormController::buildSubmissionDetailPayload()` (`display_value` etc.)
9. **Readonly-Ansicht**: `_field-readonly.blade.php` (eigenes Template + Ausschluss aus dem Einzeiler-Fallback)
10. **PDF**: `pdf.blade.php` — eigener `@case` + Eintrag in `$complexTypes`, oder nichts tun (Feld landet im kompakten Label/Wert-Block); bei Layout-Änderung `PDF_RENDERER_VERSION` hochzählen
11. **CSS** in `theme_glattt.css`, **Tests** (`tests/Feature/<Typ>FieldTest.php`) und diese Feldtyp-Tabelle

> 💡 **Tipp**: Die Feld-Templates in `_field-renderer.blade.php` verwenden Alpine.js `x-if` Direktiven.
> Einfach ein neues `<template x-if="field.type === 'neuer_typ'">` Block hinzufügen.

### CSS anpassen

Alle Styles nutzen das GLATTT Design System (`theme_glattt.css`):
- CSS-Variablen für Farben
- Glass-Morphism Effekte
- Konsistente Spacing-Werte

## Abhängigkeiten

- **Laravel** - Backend Framework
- **Alpine.js** - Frontend Interaktivität  
- **barryvdh/laravel-dompdf** - PDF-Generierung
- **GLATTT Design System** - CSS Framework

## PDF-Konfiguration

Die PDF-Generierung verwendet DomPDF mit folgender Konfiguration:

### Download & Marker (Stand 09/2026)

- **Download läuft immer durch die App**: `/hub/forms/submission/{id}/pdf` bzw.
  `/shared/form/{token}/pdf` streamen die Datei auch aus dem privaten GCS-Bucket
  (Rechteprüfung, sprechender Dateiname). Kein Redirect mehr auf eine signierte
  `storage.googleapis.com`-URL — die JSON-Antworten liefern nur noch die Hub-URL.
- **Kästchen-Marker** (Bestätigung, Zustimmung, Ja/Nein) nutzen `DejaVu Sans` mit
  `font-weight: normal` für das ✓-Glyph — Lato/Dosis haben es nicht, dompdf zeigte
  sonst ein leeres Kästchen oder ein Fragezeichen. Ja/Nein-Antworten stehen als Zeile
  mit runden Markern direkt unter der Frage; die Unterschrift ist 360 × 120 px groß.
- Änderungen an der Darstellung brauchen einen Bump von
  `FormController::PDF_RENDERER_VERSION`, damit gespeicherte PDFs neu gerendert werden.
- Der Erfolgs-Dialog nach dem Absenden belegt die Versand-E-Mail mit dem im Formular
  ausgefüllten E-Mail-Feld, sonst mit der Phorest-Kundenadresse vor
  (`getCustomerEmailForSubmission()` in `form-fill.js`); eine in den
  Formular-Einstellungen hinterlegte Adresse hat Vorrang.

### Schriftart
Die Dosis-Schriftart wird aus `storage/fonts/` geladen. Falls die Schriftart nicht funktioniert:
```bash
# Font-Cache löschen
rm -f storage/fonts/installed-fonts.json storage/fonts/dosis_*

# Schriftart kopieren (falls nicht vorhanden)
cp public/fonts/Dosis-VariableFont_wght.ttf storage/fonts/
```

### Konfiguration
Die DomPDF-Konfiguration befindet sich in `config/dompdf.php`:
- `font_dir` → `storage/fonts`
- `font_cache` → `storage/fonts`
- `temp_dir` → `storage/fonts`
- `chroot` → Projektverzeichnis

## Ausfüllen am iPad (seit 28.09.2026)

Die Kundin füllt Formulare am iPad aus — in der App als eingebettetes Web-Blatt der
Terminansicht (`?view=forms&shell=native&form={id}`) oder eigenständig über
`/hub/forms/fill/{id}?shell=native` aus der nativen Formulare-Liste. Die Web-Engine bleibt
bewusst die einzige Engine (Entscheidung Jan 28.09.2026, Wissen `formulare-web-engine-bleibt`);
für das iPad wurde sie an vier Stellen nachgezogen:

- **Unterschrift** (`public/js/components/signature-pad.js`): Pointer-Events statt Maus- und
  Touch-Handlern. Apple Pencil liefert Zwischenpunkte (`getCoalescedEvents`), sonst wirken
  schnelle Schwünge im WKWebView eckig; während ein Stift-Strich läuft, werden Finger ignoriert
  (aufgelegter Handballen); `setPointerCapture` hält den Strich auch über den Rand hinaus;
  `pointercancel` beendet ihn sauber. Ausgabe unverändert als SVG mit `currentColor`.
  Theme: `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none` am Canvas.
- **Fußleiste „Was fehlt noch"** (`partials/form-fields/_fill-footer.blade.php`, in
  `fill.blade.php` und `appointment-unified/partials/form-fill-inline.blade.php`): klebt am
  unteren Rand (`position: sticky`, Abstand `--mobile-bottom-nav-space` + `--safe-area-bottom`,
  in der App also über der Tab-Leiste) und zählt offene Pflichtangaben live
  (`missingRequiredFieldNames()` in `form-fill.js`, dieselbe Leer-Logik wie `validate()`).
  „Zur Stelle" scrollt zum ersten Feld (`scrollToField`, Wrapper tragen `data-field-name`)
  und fokussiert es. Nach einem gescheiterten Absenden zählt die Leiste die konkreten Fehler
  („3 Angaben prüfen", auch Formatfehler wie eine ungültige E-Mail), und `submitForm()`
  springt selbst zum ersten Fehler in Formularreihenfolge. Rechts stehen Abbrechen und Absenden.
- **Tastatur je Feld** (`_field-renderer.blade.php`): E-Mail mit `inputmode="email"`,
  `autocomplete="email"`, ohne Autokorrektur und Großschreibung; Zahl mit
  `inputmode="decimal"`; IBAN mit `autocapitalize="characters"` ohne Autokorrektur;
  Text mit `enterkeyhint="next"`. Die Eingabefelder haben 1 rem Schrift, deshalb zoomt
  WebKit beim Fokus nicht.
- **Tippflächen** (`pointer: coarse` im Theme): Checkbox-, Radio- und Toggle-Zeilen mindestens
  44 pt hoch, die Kästchen bleiben 1,25 rem.

`FormsNativeShellTest` prüft, dass Ausfüllen, Editor und Einreichung mit `?shell=native`
ihre Rücksprünge verlieren und die Fußleiste in beiden Ausfüll-Fassungen liegt.

## Bedingte Anzeige (Conditional Fields)

Felder können basierend auf den Werten **anderer Felder** ein-/ausgeblendet
werden — seit 09/2026 mit **mehreren Bedingungen je Feld** und wählbarer
Verknüpfung.

### Konfiguration im Editor

1. Feld auswählen, Schalter „Bedingte Anzeige" einschalten
2. Je Bedingung: **Feld** (Quelle), **Vergleich** (ist gleich, ist nicht gleich,
   enthält, ist ausgefüllt) und **Wert** wählen — der Wert wird aus den Optionen
   des Quellfelds angeboten
3. Weitere Bedingungen mit „Bedingung hinzufügen", entfernen über den Papierkorb
4. Ab zwei Bedingungen erscheint die Verknüpfung: **Alle Bedingungen** (UND)
   oder **Mindestens eine** (ODER)
5. Die Vorschau-Zeile fasst die Regel in Worten zusammen

Mögliche Quellen: Radio, Checkboxen, Dropdown, **Ja/Nein-Fragen** (Werte
„Ja"/„Nein") und das **Geschlechtsfeld** (Weiblich/Männlich/Divers).

Typische Anamnese-Muster:

- „Wenn Frage 3 = Ja, zeige Frage 4" — eine Bedingung auf die Ja/Nein-Frage.
  (Für ein Freitextfeld direkt unter der Frage reicht die eingebaute
  „Zusatzangabe bei Ja" des `yes_no`-Felds.)
- „Wenn **eine der** Fragen 1–5 mit Ja beantwortet wurde, zeige den Hinweis" —
  fünf Bedingungen, Verknüpfung **Mindestens eine**.
- „Frage nur für Kundinnen" — Bedingung auf das Geschlechtsfeld (Weiblich), das
  der Kunde weiter oben im Fragebogen beantwortet; kombinierbar mit weiteren
  Bedingungen über **Alle Bedingungen**.

### Technische Umsetzung

Die Auswertung existiert **genau zweimal** und muss identisch entscheiden:

- **PHP**: `App\Services\Forms\FormFieldVisibility::isVisible($field, $values)` —
  genutzt von `FormController` und `SharedFormController` (Validierung
  versteckter Pflichtfelder überspringen, versteckte Felder nicht speichern)
  sowie vom PDF (`hub/forms/pdf.blade.php`, inkl. `sourceFields()` für die
  Preis-Quellfelder). Tests: `tests/Unit/FormFieldVisibilityTest.php`.
- **JS**: `public/js/form-visibility.js` (`window.GlatttFormVisibility.isVisible`) —
  `shouldShowField()` in `form-fill.js` und `shared-form-fill.js` delegieren nur
  noch. Die Datei wird auf Ausfüll-Seite, Termin-Seite und geteiltem Formular
  **vor** dem jeweiligen Fill-Skript eingebunden.
- **Quellwerte**: Ja/Nein-Fragen liefern `{answer, details}` (im FormData-Pfad
  als JSON-String) und werden auf `answer` reduziert; Checkboxen liefern Arrays
  („ist gleich" = enthalten). Zahl und String gelten als gleich.
- **Editor**: Regel-Liste mit `<x-dropdown-glattt>`; jede Regel trägt einen
  Client-Schlüssel `_key` (stabiler `x-for`-Key), der beim Speichern entfernt
  wird (`settingsForSave()`).
- **Migration** `2026_09_07_120000_convert_form_field_show_condition_to_rules`
  hat das alte Ein-Regel-Format `show_condition` einmalig in `show_conditions`
  überführt; das Altformat wird **nicht** mehr gelesen. Test:
  `tests/Feature/ShowConditionsMigrationTest.php`.

### Beispiel Settings
```json
{
  "show_conditions": {
    "enabled": true,
    "match": "any",
    "rules": [
      { "field": "frage_1", "operator": "equals", "value": "yes" },
      { "field": "frage_2", "operator": "equals", "value": "yes" }
    ]
  }
}
```

## Schreibgeschützte Felder (Readonly)

Felder können als schreibgeschützt markiert werden, um vorausgefüllte Werte vor Änderungen zu schützen.

### Aktivierung

1. Feld auswählen
2. Im Einstellungsbereich "Schreibgeschützt" aktivieren

### Anwendungsfälle

- SEPA-Mandatsreferenz (automatisch generiert)
- Vorausgefüllte Kundendaten
- Berechnete Werte

### Unterstützte Feldtypen

- Text, E-Mail, Telefon 
- Textarea
- Datum
- SEPA-Felder (Kontoinhaber, IBAN, BIC)

## Datumsregeln & Flatpickr

Datumsfelder nutzen Flatpickr (de-DE) mit Kombinationsregeln, die im Editor, im Frontend und im Backend gelten.

### Regeln (kombinierbar)
- Nur Vergangenheit → setzt `max` = heute
- Heute oder Zukunft → setzt `min` = heute
- Fester Zeitraum → `min`/`max` über Start/Ende
- Nächste X Wochen → `max` = heute + X Wochen
- Mindestens X Tage in Zukunft → `min` = heute + X Tage
- Nur bestimmte Tage (z.B. 3, 15, 28) → erlaubt spezifische Kalendertage

### Editor-Steuerung
- Toggle "Datum-Regeln" aktivieren
- Werte setzen; mehrere Tage als Komma-Liste eingeben (z.B. `3, 15, 28`)
- Änderungen werden auf Change/Blur übernommen

### Frontend-Verhalten
- Flatpickr deaktiviert Tage außerhalb der Regeln
- Anzeigeformat: `TT.MM.JJJJ`, gespeicherter Wert: `YYYY-MM-DD`
- Alt-Input aktiv, Mobile-Picker deaktiviert (`disableMobile`)

### Backend-Validierung
- `FormController@validateDateConstraints` prüft dieselben Regeln
- Fehlermeldungen spiegeln min/max und erlaubte Tage

### Dateien
- Logik: `/public/js/components/form-fill.js`
- Editor: `/public/js/components/form-editor.js`
- View: `/resources/views/hub/forms/editor.blade.php`

## SEPA-Formular Integration

Das Formular-System unterstützt spezielle SEPA-Felder für Lastschriftmandate:

### SEPA-Feldtypen

| Typ | Beschreibung |
|-----|-------------|
| `sepa_iban` | IBAN mit MOD-97 Validierung und Auto-Formatierung |
| `sepa_bic` | BIC (automatisch aus IBAN via OpenIBAN API) |
| `sepa_account_holder` | Kontoinhaber mit Vorausfüllung |

### IBAN-Validierung

- Echtzeit-Validierung mit MOD-97 Algorithmus
- Länderprüfung (länderspezifische IBAN-Längen)
- Automatische Formatierung mit Leerzeichen
- Visuelles Feedback (Häkchen/Kreuz)

### Auto-BIC-Lookup

- Bei gültiger IBAN wird BIC automatisch abgerufen
- API: https://openiban.com 
- BIC-Feld ist readonly
- Bankname wird zusätzlich angezeigt

### Backend-Verarbeitung

Beim Einreichen eines SEPA-Formulars werden folgende Felder automatisch extrahiert:

| Formular-Feld | Erkennungskriterium | Datenbank-Spalte |
|---------------|---------------------|------------------|
| IBAN | Feldtyp `sepa_iban` | `payer_iban` (verschlüsselt) |
| BIC | Feldtyp `sepa_bic` | `payer_bic` |
| Kontoinhaber | Feldtyp `sepa_account_holder` | `payer_first_name`, `payer_last_name` |
| Abw. Zahler | Radio mit Label "Kontoinhaber" | `has_different_payer` |
| Adresse | Label enthält "Adresse Kontoinhaber" | `payer_street` |
| PLZ | Label enthält "Postleitzahl" oder "PLZ" | `payer_postal_code` |
| Stadt | Label enthält "Stadt" | `payer_city` |
| E-Mail | Feldtyp `email` oder Label "E-Mail" | `payer_email` |
| Startdatum | Feldtyp `date` + Label "Startdatum" | `first_payment_date` |

Der Bankname wird automatisch via OpenIBAN API aus der IBAN ermittelt.

> **Siehe auch:** [glatttPakete.md](glatttPakete.md#sepa-mandate-kurzubersicht) für Details zur Vertragsverarbeitung

### Vorausfüllung (Prefill)

Felder können mit Platzhaltern vorausgefüllt werden:

```
client.fullName     → Kundenname
client.firstName    → Vorname
client.lastName     → Nachname
client.email        → E-Mail
client.mobile       → Handynummer
client.gender       → Geschlecht (Phorest-Rohwert: MALE/FEMALE/NON_BINARY)
client.genderLabel  → Geschlecht (Anzeige: Männlich/Weiblich/Divers)
client.dateOfBirth  → Geburtsdatum (Anzeige: DD.MM.YYYY)
client.dateOfBirthInput → Geburtsdatum (für Datum-Feld: YYYY-MM-DD)
client.address.street   → Straße
client.address.city     → Stadt
client.address.postalCode → PLZ
appointment.date    → Termindatum (lang)
appointment.time    → Uhrzeit
staff.fullName      → Mitarbeitername
branch.name         → Standort-Name
today.dateShort     → Aktuelles Datum (DD.MM.YYYY)
sepa.mandateReference → Mandatsreferenz aus Datenbank
sepa.creditorId     → Gläubiger-ID (DE33ZZZ00001960715)
```

Statische Werte (ohne Punkt) werden direkt eingetragen.

Die vollständige Platzhalter-Konfiguration befindet sich in `config/form-placeholders.php`.

`{{kategorie.key}}`-Platzhalter werden beim Ausfüllen außerdem in **Absätzen sowie in
Überschriften und deren Unterzeilen** ersetzt (zentraler Renderer
`partials/form-fields/_field-renderer.blade.php`, `replacePlaceholders()` in
`form-fill.js`).

Beim Einreichen wird der **aufgelöste Platzhalter-Kontext mitgespeichert**
(`form_submissions.metadata.placeholder_context`; Hub-Submit sendet ihn aus dem
Browser-Kontext, Shared-Submit übernimmt ihn aus dem Share-Token). Dadurch lösen auch
die **Einreichungs-Ansicht** (Dokumente-Modal & Einreichungs-Seite) und das **PDF** die
Platzhalter serverseitig auf (`FormSubmission::resolvePlaceholderText()`).
Alt-Einreichungen ohne gespeicherten Kontext zeigen weiterhin den Rohtext; bereits
generierte PDFs sind gecacht und werden nicht rückwirkend neu erzeugt.

### Einreichungs-Ansicht (formular-gleich)

Eingereichte Formulare werden **formular-gleich mit gesperrten Feldern** dargestellt —
im Dokumente-Modal des Kundenprofils und auf `/hub/forms/submission/{id}` identisch:
gemeinsamer Payload (`FormController::buildSubmissionDetailPayload()`) + gemeinsamer
Readonly-Renderer `partials/form-fields/_field-readonly.blade.php` (Floating-Label-Felder
readonly, Checkboxen/Radios/Toggles als echte, deaktivierte Theme-Komponenten mit
gesetzten Haken, Unterschrift als SVG). Gesperrte Optik über die Klasse `form-readonly`
in `theme_glattt.css`.

### Kundenzuordnung beim Standalone-Ausfüllen

Einreichungen sind doppelt verknüpft: `form_submissions.client_id` (Phorest-Client-ID,
Anzeige im Kundenprofil → Tab „Dokumente") **und** `appointment_id` (Anzeige in der
Terminansicht). Aus der Terminansicht und über geteilte Links ist der Kundenbezug
automatisch gesetzt. Auf der Standalone-Formularseite (`/hub/forms/fill/{form}`) gibt es
dafür die **„Kunde zuordnen"-Card**: Kundensuche über den lokalen Spiegel
(`/hub/clients/search` — Name, Kunden-Nr., Telefon, E-Mail), die Auswahl lädt die Seite
mit `?clientId=…` neu — dadurch greifen Server-Prefill (`client.*`-Platzhalter) und die
kundenscharfe Ablage. Im Kopf zeigt ein Badge „Mit Kundendaten" / „Ohne Kunde" den
Zustand; „Kunde ändern" setzt die Zuordnung zurück. Ausfüllen ohne Kunde bleibt möglich
(Einreichung dann ohne Kundenbezug).

### Pflichtfeld-Kennzeichnung beim Ausfüllen

In allen Ausfüll-Ansichten (Hub, Terminansicht, geteilter Link) tragen Pflichtfelder ein
**rotes Sternchen** am Label (`form-glattt-label-required`, auch an Floating-Labels), und
oberhalb der Felder erscheint die Legende „Mit \* markierte Felder sind Pflichtfelder"
(nur wenn das Formular Pflichtfelder enthält). So ist vor dem Absenden erkennbar, was
ausgefüllt werden muss.

### Checkboxen: Vorauswahl & Phorest-Einwilligungen

**Für Endanwender:** Bei Checkbox-Feldern kann im Editor pro Option festgelegt werden:

- **Vorausgewählt** — die Box ist beim Öffnen des Formulars bereits angehakt
- **Phorest-Verknüpfung** — die Option wird an eine Einwilligung des Phorest-Kundenprofils
  gekoppelt (SMS/WhatsApp-Marketing, E-Mail-Marketing, SMS-/E-Mail-Terminerinnerung).
  Verknüpfte Optionen werden beim Öffnen aus dem Kundenprofil **vorbelegt** (überschreibt
  „Vorausgewählt") und die getroffene Auswahl wird beim Einreichen automatisch **nach
  Phorest zurückgeschrieben** — auch das Entziehen einer Einwilligung (Haken entfernt).

**Für Entwickler:** Gespeichert im `options`-JSON des Feldes (`checked: bool`,
`phorest_consent: smsMarketingConsent | emailMarketingConsent | smsReminderConsent |
emailReminderConsent`). Logik in `form-fill.js`: `isCheckboxOptionPreChecked()`
(Vorbelegung aus `phorestRawClient`), `trackConsentOptions()` (Ausgangszustand) und
`syncConsentsToPhorest()` (stiller `PUT /phorest/client/{clientId}` nach erfolgreichem
Submit, nur bei tatsächlichen Änderungen; nutzt `version` für Optimistic Locking).

### Phorest-Änderungserkennung

Wenn ein Formular mit Phorest-Kontext geöffnet wird (z.B. aus der Terminansicht) und Felder mit Phorest-Platzhaltern (`client.*`) vorausgefüllt wurden, erkennt das System automatisch Änderungen an diesen Feldern.

#### Ablauf

1. **Tracking**: Beim Initialisieren des Formulars werden die Originalwerte aller `client.*`-Felder gespeichert
2. **Erkennung**: Beim Absenden vergleicht `detectPhorestChanges()` aktuelle Werte mit den Originalwerten
3. **Modal**: Bei erkannten Änderungen öffnet sich das „Kundendaten geändert"-Modal mit Vorher/Nachher-Vergleich
4. **Entscheidung**:
   - **„In Phorest übernehmen"** → Sendet Änderungen via `PUT /phorest/client/{clientId}` an die Phorest API, zeigt Erfolgsbestätigung, dann wird das Formular eingereicht
   - **„Nur in diesem Formular"** → Keine Phorest-Aktualisierung, Formular wird direkt eingereicht

#### Unterstützte Phorest-Felder

| Platzhalter | Phorest API-Feld | Beschreibung |
|-------------|------------------|-------------|
| `client.firstName` | `firstName` | Vorname |
| `client.lastName` | `lastName` | Nachname |
| `client.email` | `email` | E-Mail-Adresse |
| `client.mobile` | `mobile` | Handynummer |
| `client.phone` | `mobile` | Telefon (→ mobile) |
| `client.externalId` | `externalId` | Kunden-ID |
| `client.gender` | `gender` | Geschlecht (`MALE`/`FEMALE`/`NON_BINARY`; Leerwert wird als `null` gesendet) |
| `client.dateOfBirth` | `birthDate` | Geburtsdatum (dd.mm.yyyy → ISO `YYYY-MM-DD`) |
| `client.address.street` | `address.streetAddress1` | Straße |
| `client.address.city` | `address.city` | Stadt |
| `client.address.postalCode` | `address.postalCode` | Postleitzahl |

#### Technische Details

- **Optimistic Locking**: Das Phorest API erfordert `clientId` + `version` im Payload. Die Raw-Client-Daten (inkl. `version`) werden beim Laden des Kontexts aus `/api/forms/context` → `raw.client` gespeichert
- **Datenfluss (Terminansicht)**:
  1. `appointment-unified.js` lädt Kontext via `/api/forms/context`
  2. Speichert `rawClientData = ctxJson.raw.client`
  3. Übergibt an `formFill()` via `{ rawClient: rawClientData }`
  4. `formFill` initialisiert `phorestRawClient` aus dem übergebenen Context
- **Datenfluss (Standalone)**: `loadContextData()` in `form-fill.js` speichert `result.raw.client` direkt als `phorestRawClient`
- **API-Endpoint**: `PUT /phorest/client/{clientId}` → `PhorestController@updateClientData`
- **Pflichtfelder im Payload**: `clientId`, `version`, `firstName`, `lastName` (immer gesendet, auch wenn nicht geändert)
- **Versionskonflikt (409)**: Phorest lehnt ein PUT ab, sobald `version` nicht mehr aktuell ist — der
  Kontext kommt aus `getCachedClient()` (10 Minuten Cache), und während das Formular offen ist, kann
  der Kunde in Phorest oder im Hub geändert werden (Prod-Befund 08.10.2026). `updateClientData()`
  liest den Kunden dann frisch, setzt die aktuelle Version ein und wiederholt **genau einmal**;
  Vor-/Nachname kommen dabei aus dem frischen Datensatz, sofern sie laut `changedFields` nicht
  bewusst geändert wurden (das JS schickt die Liste der geänderten API-Felder mit, sie geht nicht
  an Phorest). Scheitert auch die Wiederholung, antwortet der Endpunkt mit einer deutschen
  Meldung (`message`), die das Modal anzeigt; ebenso bei 400/422 (Eingaben) und 5xx (Phorest
  nicht erreichbar). Ein 403 (fehlendes Recht „Kunden bearbeiten") erkennt das JS vor dem
  JSON-Parsen. Test: `tests/Feature/PhorestClientUpdateConflictTest.php`.

#### Beteiligte Dateien

| Datei | Verantwortung |
|-------|--------------|
| `public/js/components/form-fill.js` | Change-Tracking, Detection, Payload-Build, API-Call |
| `resources/views/partials/phorest-changes-modal.blade.php` | Modal-UI (x-teleport, Design-System) |
| `public/js/appointment-unified.js` | Raw-Client-Daten speichern & weiterreichen |
| `app/Http/Controllers/PhorestController.php` | `updateClientData()` Backend-Endpoint |
| `config/form-placeholders.php` | Platzhalter-Definition mit Kategorien |

### Erfolgs-Modal & Submission-Aktionen

Nach erfolgreichem Absenden zeigt ein Erfolgs-Modal die verfügbaren Aktionen.

#### Per-Form Konfiguration

Im Editor kann über den **„Mail und Download"**-Button (Zahnrad-Icon) pro Formular konfiguriert werden:

| Einstellung | Feld | Default |
|-------------|------|---------|
| PDF-Download aktiviert | `settings.submission_actions.enable_pdf_download` | `true` |
| E-Mail-Versand aktiviert | `settings.submission_actions.enable_email` | `true` |
| Standard-Empfänger | `settings.submission_actions.email_to` | `''` |
| E-Mail HTML-Template | `settings.submission_actions.email_body_html` | `''` |

Der E-Mail-Empfänger unterstützt Platzhalter (z.B. `client.email`), die zur Laufzeit aufgelöst werden.

#### Erfolgs-Modal Features

- **PDF-Download**: Wird im Hintergrund generiert, Button erscheint wenn fertig
- **E-Mail-Versand**: Eingabefeld für Empfänger + Senden-Button mit 3 Zuständen (Senden / Sendet... / Gesendet ✓)
- **Kontext-Navigation**: „Zur Terminansicht" (embedded) oder „Zur Übersicht" (standalone)
- **Neues Formular**: Setzt alle Felder zurück

#### E-Mail-Template

Das HTML-Template (`resources/views/emails/templates/form-submission-modern.html`) unterstützt:
- Dosis-Font via Google Fonts
- Dark Mode (`@media prefers-color-scheme: dark`)
- Mobile Responsive (`@media max-width: 640px`)
- Platzhalter: `{{client.firstName}}`, `{{form.name}}`, `{{submitted_at}}`, `{{client.name}}`
- Server-seitige Auflösung via `FormController@renderSubmissionEmailTemplate()`

#### Beteiligte Dateien

| Datei | Verantwortung |
|-------|--------------|
| `resources/views/partials/form-submission-modal.blade.php` | Shared Modal (PDF + E-Mail) |
| `resources/views/hub/forms/editor.blade.php` | Konfigurations-Modal im Editor |
| `public/js/components/form-fill.js` | Submission-Flow, PDF-Gen, E-Mail-Send |
| `app/Http/Controllers/FormController.php` | Submit, PDF, E-Mail mit Template-Rendering |
| `resources/views/emails/templates/form-submission-modern.html` | HTML E-Mail-Template |

## Adress-Suche (Address Lookup)

**Für Endanwender:** Das Feld schlägt beim Tippen Adressen vor — schon nach drei Buchstaben,
auch bei Tippfehlern („Niderwall 2“ → Niederwall 2, Bielefeld) und auch nur Straßen, wenn die
Hausnummer noch fehlt. Eine Auswahl füllt Straße, PLZ und Ort in den Formularfeldern darunter.
Findet die Suche nichts, sagt sie das und bittet, die Adresse direkt einzutragen.

### Warum über den Hub (seit 03.11.2026)

Bis 11/2026 fragte der Browser **Nominatim** direkt. Das Feld wurde kaum genutzt, aus vier Gründen:
Nominatim findet nur ganze Wörter (`Niederwall 2 Biel` → 0 Treffer; die Nutzungsregeln verbieten
Autocomplete sogar), Treffer ohne Hausnummer wurden ausgefiltert (`Niederwall` → leere Liste),
es gab keine Rückmeldung bei „nichts gefunden“, und Tippfehler fanden nie etwas. Jetzt sucht der
Hub, und Formulare und Reisekosten teilen sich eine Stelle (`AddressSearchService`).

### Ablauf einer Suche

1. **Photon** (OpenStreetMap von komoot, für Vorschläge beim Tippen gebaut) mit dem Suchtext,
   nur Typ `house`/`street`, Länderfilter aus `country_codes` (bei `de` zusätzlich Bounding-Box).
   Photon verzeiht Tippfehler im **Ort** („Bielfeld“) und ein fehlendes Wortende, nicht aber einen
   Fehler **mitten im Straßennamen** („Niderwall“, „Hauptsrasse“, „Jöllenbeker“).
2. **Tippfehler-Korrektur:** Passt kein Treffer zur eingetippten Straße (bzw. keine Hausnummer,
   wenn eine getippt wurde), sucht der Hub im eigenen **Straßenverzeichnis** `address_streets`
   die ähnlichsten Namen (Levenshtein auf normalisierter Schreibweise: Umlaute → ae/oe/ue, ß → ss,
   „Str.“ → strasse; erlaubt 1 Fehler ab 5, 2 ab 9, 3 ab 15 Zeichen; Ort aus der Eingabe muss
   ebenfalls passen). Die besten drei Kandidaten gehen mit Hausnummer und Ort erneut an Photon;
   findet Photon die Hausnummer nicht, bleibt die Straße als Vorschlag. Korrigierte Vorschläge
   tragen `corrected: true` (Abzeichen „Schreibweise korrigiert“).
3. **Rückfall Nominatim**, wenn Photon nach zwei Versuchen (429/50x) nicht antwortet — dann nur
   ganze Adressen, die Korrektur läuft aber auch dort.
4. **Sortierung:** nächste Schreibweise zur Eingabe → passende Hausnummer → PLZ aus den Regionen
   um die Institute → Hausnummern vor Straßen → Photons Reihenfolge. Höchstens 6 Vorschläge,
   Ergebnis 7 Tage im Cache (`address-search:*`), Ausfälle werden nicht gecacht.

### Straßenverzeichnis (`address_streets`)

- Quelle: **OpenPLZ-API** (`openplzapi.org/de`): je Kreis die Orte mit PLZ
  (`Districts/{AGS}/Localities`), dann je PLZ die Straßen (`Streets?postalCode=`, 50 je Seite).
  Abgekürzte Namen („Hauptstr.“) werden als „Hauptstraße“ gespeichert, sonst findet Photon die
  Hausnummer nicht. Straßen anderer Orte mit derselben PLZ fallen weg.
- Regionen: Kreise rund um die Institute, als Kreisschlüssel in `config/address_search.php`
  (24 Kreise, ~80.000 Straßen). Neues Institut → Kreise dort ergänzen.
- **Befüllt sich selbst:** Fehlt ein Kreis oder ist er älter als 90 Tage, stößt die erste Suche
  mit Korrekturbedarf `ImportAddressStreetRegion` je Kreis an (höchstens einmal am Tag,
  Verbindung/Queue `media`, weil ein Kreis bis zu zwei Minuten braucht und die Standard-Verbindung
  nach 90 s doppelt starten würde). Kein Cloud-Scheduler-Job nötig.
- Von Hand: `php artisan address:import-streets [Kreisschlüssel] [--queue]`.
- Kein Unique-Index: MySQL-Sortierung hält „Waldschlösschen“ und „Waldschlößchen“ für gleich;
  entdoppelt wird beim Import über PLZ + Ort + normalisierten Namen.
- **Overpass ist als Quelle ungeeignet:** Am 03.11.2026 liefen alle drei öffentlichen Server
  schon bei einem einzelnen Kreis in 502/504 bzw. Zeitablauf.

### Endpunkte

| Route | Zugriff | Zweck |
|---|---|---|
| `GET /api/forms/address-search?q=&countries=` | `auth` + `view_forms` | Hub-Formulare (Ausfüllen, Terminansicht) |
| `GET /api/shared/form/{token}/address-search?q=&countries=` | gültiger Share-Token | geteilte Formular-Links |
| `GET /travel-expenses/geocode?q=` | wie Reisekosten | nutzt denselben Dienst, nur Hausnummern mit Koordinaten |

Eigene Drossel `address-search` (120/Minute je Person bzw. IP) — bewusst **nicht** `throttle:api`
der Formular-Gruppe, sonst würde das Tippen die übrigen Formular-Aufrufe ausbremsen (geteilter
Zähler, siehe Wissen `laravel-throttle-zaehler-geteilt`).

Antwort je Vorschlag: `type` (`house`/`street`), `street` (mit Hausnummer), `street_name`,
`house_number`, `postal_code`, `city`, `state`, `country`, `lat`, `lon`, `display_name_short`,
`display_name_detail`, `corrected`.

### Oberfläche (`public/js/components/address-lookup.js`)

- Alpine-Komponente `addressLookup(field)`; der Rahmen (`form-fill.js`, `shared-form-fill.js`)
  liefert `values`, `errors`, `shouldShowField()` und `addressSearchUrl()`. Das Skript wird auf
  allen Seiten mit Formularen **vor** dem Formular-Skript geladen (`hub/forms/fill`,
  `forms/shared-fill`, `hub/appointment-unified`).
- Ab 3 Zeichen, 300 ms Pause, Reihenfolge-Schutz (`_seq`): eine langsame alte Antwort
  überschreibt nie die neue.
- Pfeiltasten + Enter wählen (Enter schickt dann nicht das Formular ab), Esc schließt.
- **Straße ohne Hausnummer gewählt:** Straße, PLZ und Ort sind sofort in den Zielfeldern, der
  Cursor bleibt für die Hausnummer im Feld; die nächste Suche hängt PLZ und Ort an.
- Keine Treffer / Dienst nicht erreichbar → Hinweis in der Liste statt leerer Fläche.
- Liste per `x-teleport="body"` und `position: fixed`, Lage aus dem Eingabefeld (nach unten oder
  oben, Höhe begrenzt) — wird in Modalen und Karten nie abgeschnitten.
- Vorbefüllte Zielfelder (Phorest-Kunde): Text wird angezeigt und still geprüft; passt ein Treffer
  mit gleicher Straße und PLZ → „Adresse übernommen“, sonst leiser Hinweis „nicht im Verzeichnis
  gefunden — bitte kurz prüfen“ (vorher gelbe Warnung bei jeder Abweichung).

### Editor-Konfiguration

| Setting | Beschreibung |
|---------|-------------|
| `target_street_field` | Feldname des Textfelds für die Straße |
| `target_postal_code_field` | Feldname des Textfelds für die PLZ |
| `target_city_field` | Feldname des Textfelds für die Stadt |
| `country_codes` | Kommagetrennte ISO-Ländercodes (Standard: `de`) |

### Gespeicherter Wert

Das `address_lookup`-Feld speichert den angezeigten Adresstext (z. B. „Musterstraße 42, 28195
Bremen“). Die Adressteile stehen in den Zielfeldern.

### Fallstricke

- Photon und OpenPLZ sind **öffentliche Dienste ohne Zusage**. Photon drosselt in Spitzen mit
  503; bei Wachstum Photon selbst betreiben (Deutschland-Auszug) und `ADDRESS_PHOTON_URL` setzen.
- Die Korrektur deckt nur Straßen in den konfigurierten Kreisen ab; außerhalb hilft nur Photons
  eigene Toleranz.
- In Tests Photon/OpenPLZ immer mit `Http::fake` abfangen (`tests/Feature/AddressSearchTest.php`).

### Beteiligte Dateien

| Datei | Verantwortung |
|-------|--------------|
| `app/Services/Address/AddressSearchService.php` | Photon, Korrektur, Rückfall, Sortierung |
| `app/Services/Address/StreetIndexImporter.php` | Straßenverzeichnis aus OpenPLZ |
| `app/Jobs/ImportAddressStreetRegion.php`, `app/Console/Commands/ImportAddressStreets.php` | Import im Hintergrund / von Hand |
| `app/Http/Controllers/AddressSearchController.php` | Endpunkte Hub + geteilter Link |
| `config/address_search.php` | Dienste, Cache, Kreise |
| `public/js/components/address-lookup.js` | Feld-Logik (Alpine) |
| `resources/views/partials/form-fields/_field-renderer.blade.php` | Feld-Template |
| `app/Services/TravelExpenses/TravelRouteService.php` | Reisekosten nutzen `geocode()` → derselbe Dienst |
| `public/css/theme_glattt.css` (Abschnitt „Address Lookup“) | Liste, Hinweise |

## Hinweise

- Das Signature Pad speichert Unterschriften als **SVG mit `currentColor`** (siehe [Unterschriften-SVG-Format](#unterschriften-svg-format))
- Datei-Uploads werden in `storage/app/forms/` gespeichert
- Formulare können soft-deleted werden (Papierkorb)
- Auto-Save verhindert Datenverlust beim Bearbeiten
- Bedingte Felder werden weder validiert noch gespeichert wenn ausgeblendet

---

## Unterschriften-SVG-Format

### Nutzersicht

Unterschriften passen sich automatisch an den aktuellen Dark/Light Mode an — die Linienfarbe wechselt mit dem Theme. In PDFs werden Unterschriften immer in Dunkelgrau dargestellt.

### Technische Umsetzung

Seit Februar 2026 werden Unterschriften als **SVG statt PNG** gespeichert. Der Schlüssel ist die Verwendung von `currentColor` als Strichfarbe, wodurch die Unterschrift die aktuelle Textfarbe des Kontexts erbt.

#### Datenfluss

```
Canvas (Zeichnen) → Stroke-Daten (Vektoren) → SVG-String → Base64 Data-URL → Backend → Datei (.svg)
```

#### 1. Signature Pad (`public/js/components/signature-pad.js`)

Unterschriften werden als Vektor-Strokes erfasst:

```js
strokes: []  // Array von { points: [{x, y}, ...] }
```

`generateSvg()` konvertiert die Strokes in SVG:
- Einzelpunkte → `<circle>` Elemente
- Mehrpunkt-Strokes → `<path>` Elemente mit `stroke="currentColor"`
- Output: `data:image/svg+xml;base64,...`

Dark-Mode-Unterstützung:
- `MutationObserver` auf `document.documentElement` class-Änderungen
- `prefers-color-scheme` Media-Query-Listener
- Bei Theme-Wechsel: Canvas wird aus den Stroke-Daten neu gezeichnet (kein Qualitätsverlust)

#### 2. Backend (`app/Http/Controllers/FormController.php`)

Dual-Format-Erkennung beim Speichern:

```php
if (Str::startsWith($signatureData, 'data:image/svg+xml;base64,')) {
    // Neues SVG-Format → .svg Datei
} elseif (Str::startsWith($signatureData, 'data:image')) {
    // Legacy PNG-Format → .png Datei (Abwärtskompatibilität)
}
```

#### 3. Anzeige in verschiedenen Kontexten

| Kontext | Format | Dark-Mode-Anpassung |
|---------|--------|---------------------|
| **Formular-Einreichung** (`submission.blade.php`) | Inline SVG via `{!! $content !!}` | `currentColor` erbt Textfarbe |
| **Kundenprofil-Modal** (`documents.blade.php`) | Inline SVG via `x-html` + Alpine | `currentColor` erbt Textfarbe |
| **PDF-Export** (`pdf.blade.php`) | Base64 `<img>` | `currentColor` → `#1f2937` ersetzt |

#### 4. SVG-Rendering im Kundenprofil-Modal

Im Dokumente-Tab des Kundenprofils werden SVG-Unterschriften inline gerendert mit automatischer Größenanpassung:

```html
<div x-html="field.display_value" x-init="$nextTick(() => {
    const svg = $el.querySelector('svg');
    if (svg) {
        svg.style.width = '100%';
        svg.style.height = 'auto';
        svg.style.display = 'block';
        svg.removeAttribute('width');
        svg.removeAttribute('height');
    }
})"></div>
```

#### 5. PDF-Rendering

PDFs unterstützen kein CSS `currentColor`. Daher wird es vor dem Einbetten ersetzt:

```php
$signatureContent = str_replace('currentColor', '#1f2937', $signatureContent);
$signatureData = 'data:image/svg+xml;base64,' . base64_encode($signatureContent);
```

### Betroffene Dateien

| Datei | Änderung |
|-------|---------|
| `public/js/components/signature-pad.js` | SVG-Generierung statt PNG, Stroke-Vektor-Tracking, Dark-Mode-Observer |
| `public/css/components/signature-pad.css` | Canvas-Styling für Dark/Light Mode |
| `app/Http/Controllers/FormController.php` | Dual-Format-Erkennung (SVG/PNG), .svg Dateipfad |
| `resources/views/hub/forms/pdf.blade.php` | `currentColor` → `#1f2937` Ersetzung für PDF |
| `resources/views/hub/forms/submission.blade.php` | Inline-SVG-Rendering mit `{!! !!}` |
| `resources/views/hub/clients/partials/documents.blade.php` | Inline-SVG via `x-html`, Größenanpassung per `x-init` |

### Abwärtskompatibilität

Bestehende PNG-Unterschriften werden weiterhin korrekt angezeigt. Die Erkennung erfolgt anhand der Dateiendung (`.svg` vs `.png`) bzw. des Base64-Prefixes.

## Verwandte Dokumentation

- [Formular-Teilung (Shared Form System)](SHARED-FORM-SYSTEM.md) – Formulare per Link mit externen Personen teilen
- [PDF-Erstellung](PDF-ERSTELLUNG.md)
- [E-Mail-Versand](EMAIL-VERSAND.md)
- [Verträge & SEPA](CONTRACTS-SEPA-MODULE.md)
