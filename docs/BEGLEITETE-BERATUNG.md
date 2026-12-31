# Begleitetes Beratungsgespräch

!!! info "Stand 30.09.2026: erster Aufschlag, nur für Super-Admin"
    Die Rechte `run_guided_consultation` und `manage_consultation_decks` hat vorerst nur die Rolle
    „Super-Admin“. Freigabe an die Institute im Admin je Rolle, sobald Fernseher in den Räumen hängen
    und der Pilot läuft. Die Klickanleitung entsteht vor der Freigabe.

## Für Endanwender

Die Beraterin führt das Beratungsgespräch mit einem Foliendeck, das live auf dem Fernseher im Raum
läuft. Gesteuert wird es vom iPad (App) oder im Browser. Gestartet wird aus der **Terminansicht**:
Bei Beratungsterminen erscheint der Knopf **„Begleitetes Beratungsgespräch“**. Danach wird der Raum
von Hand gewählt, und der Fernseher im Raum übernimmt sofort.

Das Deck folgt dem Leitfaden in fünf Phasen: Welcome, Bedarfsanalyse, Trying is Buying, glattt Paket
und Verkauf. Links steht der Leitfaden mit Häkchen und Pflichtfolien, in der Mitte „Jetzt sagen“
(die grünen Sätze, nur am iPad) mit der Bedienung der Folie. Rechts stehen die Fernseher-Vorschau,
die Gast-Karte und „Weiter“. Bei den drei Beratungsformularen schrumpft der Leitfaden zur Leiste,
und das Formular steht im Vordergrund. Der Gast liest jede Eingabe am Fernseher mit.

Was im Gespräch angetippt wird (Zonen, Methode, Probleme, Zahlungsart), landet beim Beenden als
Vorschlag im Beratungsprotokoll. Die Decks pflegt das Büro unter **Verkauf → Beratungs-Decks**,
je Institut ein eigenes Deck als Kopie der Vorlage.

Entscheidungen und Entwürfe: Planungsdokument „Begleitetes Beratungsgespräch — Aufschlag“ (Claude-Doc)
und Entwürfe Runde 2, Variante A (Jan, 30.09.2026).

## Für Entwickler

### Überblick

Der Hub ist die einzige Wahrheit über eine laufende Sitzung. Presenter (Web oder in der iPad-App
eingebettet) schickt Befehle, der Hub schreibt den Zustand mit fortlaufender Revision (`rev`),
Presenter und Fernseher holen ihn ab. **Erster Aufschlag: Abfrage im Sekundentakt** (`?rev=N` →
`204`, wenn unverändert). Der geplante Websocket (Laravel Reverb als eigener Cloud-Run-Dienst)
meldet später nur „neue Revision“; die Endpunkte bleiben gleich, die Abfrage bleibt Rückfallebene.

| Teil | Datei |
| --- | --- |
| 04.10.2026 | Hotel-Test: Körperkarte im Dunkelmodus (Masken) und ohne Überlauf, Zonen und Laufzeit-Schalter auf der Paketfolie, Körperkarte am Fernseher auf der Paketfolie (Ganzkörper zart, sonst pulsierend), Formular am Fernseher im Wortlaut; Echtzeit-Socket erkennt Abriss (TV 1.1.0 Build 7/8) |
| Sitzungslogik | `app/Services/GuidedConsultation/GuidedConsultationService.php` |
| Folientypen | `app/Services/GuidedConsultation/ConsultationSlideTypes.php` |
| Vorlage nach Leitfaden | `app/Services/GuidedConsultation/ConsultationDeckTemplate.php` |
| Körperkarte (Ebenen + Klickflächen) | `app/Services/GuidedConsultation/BodyZoneAreas.php` |
| Presenter, Start, Fernseher im Browser | `app/Http/Controllers/Hub/GuidedConsultation/GuidedConsultationController.php` |
| Beratungs-Decks | `app/Http/Controllers/Hub/GuidedConsultation/ConsultationDeckController.php` |
| Apple TV | `app/Http/Controllers/Tv/TvConsultationController.php`, Heartbeat-Feld `consultation` |
| Views | `resources/views/hub/guided-consultation/*` (Presenter, Fernseher, Decks, Partials) |
| JavaScript | `public/js/guided-consultation.js`, `public/js/consultation-decks.js` |
| Formular-Spiegel | `public/js/components/form-fill.js` → `startMirrorIfEmbedded()` |
| Styles | `theme_glattt.css`, Abschnitt „BEGLEITETES BERATUNGSGESPRÄCH“ |
| Tests | `tests/Feature/GuidedConsultationTest.php` |

### Datenmodell

- `consultation_decks`: `name`, `branch_id` (null = Vorlage), `is_active`, SoftDeletes.
- `consultation_deck_slides`: `sort_order`, `type`, `phase` (1–5), `title`, `say` (Jetzt sagen),
  `notes`, `is_required`, `content` (JSON je Typ, bereinigt über `ConsultationSlideTypes::cleanContent`).
- `guided_consultation_sessions`: `uuid` (Routen-Schlüssel), `branch_id`, `appointment_id`,
  `client_id`, `client_first_name`, `screen_id`, `user_id`, **`slides` eingefroren** beim Start,
  `guest` (Gast-Karte), `state`, `result`, `current_index`, `rev`, `blackout`, `last_command_at`,
  `ended_at`, `consultation_record_id`.
- `guided_consultation_slide_views`: Verweildauer je Folie (Pflichtfolien gezeigt, Zeit je Phase).
- `consultation_records.guided_session_id`: Protokoll weiß, dass es begleitet war.
- Vorlage-Deck per Migration `2026_09_30_100200` (18 Folien nach Leitfaden).

Ein Deck je Institut, sonst gilt die Vorlage (`deckFor()`). Formular-Folien lösen ihr Formular beim
Start auf: feste `form_id`, sonst Namensvarianten aus `form_match` (mit `|` getrennt), für Vertrag und
SEPA zusätzlich über `settings.contract.enabled` bzw. `settings.sepa_mandate.enabled`.

### Endpunkte

| Methode | Pfad | Zweck |
| --- | --- | --- |
| GET | `/hub/beratung/begleitet/check` | Beratungstermin? (`consultation_services`) + Räume mit Fernseher |
| POST | `/hub/beratung/begleitet` | Sitzung starten (`branch_id`, `appointment_id`, `screen_id`) |
| GET | `/hub/beratung/begleitet/{uuid}` | Presenter (Variante A), `?shell=native` in der App |
| GET | `/hub/beratung/begleitet/{uuid}/state?rev=` | Stand für die Beraterin, 204 ohne Änderung |
| POST | `/hub/beratung/begleitet/{uuid}/command` | `goto`, `next`, `prev`, `zone`, `choice`, `payment`, `package`, `form`, `blackout` |
| POST | `/hub/beratung/begleitet/{uuid}/end` | Beenden, mit `outcome` entsteht/ergänzt das Beratungsprotokoll |
| GET | `/hub/beratung/begleitet/fernseher/{screen}` | Fernseher im Browser (Test, Ersatz) |
| GET | `/api/tv/consultation?rev=` | Apple TV (`X-Hub-Device`, Bremse `tv-live` 240/min) |
| GET/POST/PUT/DELETE | `/hub/beratung/decks…` | Beratungs-Decks |

Rechte: `run_guided_consultation` (alle Sitzungs-Endpunkte), `manage_consultation_decks` (Decks).
Standort-Bindung über `allowed_branch_ids` wie in der Terminliste.

### Datenschutz am Fernseher

`tvPayload()` liefert nur: Vorname, aktuelle Folie ohne `say`/`notes`, Auswahl, Paketangebot,
Formular-Spiegel. Nie Nachname, Alter, Phorest-Notiz, Buchungsquelle oder Vorgeschichte. Die
Gesundheitsfragen erscheinen vollständig, inklusive Freitext (Entscheidung 6). Formulare zeigen die
Angaben des Gastes selbst, also auch Nachname und Adresse im Vertrag. Die IBAN maskiert der Hub
(`DE89 •••• •••• 3000`). Ohne Befehl endet eine Sitzung nach 20 Minuten (`IDLE_MINUTES`), der
Fernseher kehrt zum Programm zurück.

### Formular-Spiegel

Das Formular bleibt die Hub-Engine: Der Presenter bettet
`/hub/appointment/{branch}/{appointment}?view=forms&shell=native&form={id}&mirror=1` als iframe ein.
`form-fill.js` erkennt `mirror=1` im iframe und schickt bei jeder Änderung (150 ms entprellt) die
**sichtbaren** Felder mit Anzeigewert per `postMessage` an den Presenter. Der Presenter reicht sie
als Befehl `form` weiter. Der Fernseher rechnet keine Bedingungen selbst. Die Einführungstour ist
im eingebetteten Formular abgeschaltet (`onboarding-tour.blade.php`).

**Wortlaut am Fernseher (seit 04.10.2026, Jan: „Nur dann kann der Kunde das wirklich
nachvollziehen“):** Der Spiegel trägt jetzt auch Absätze und Hinweise (ohne Text; Schlüssel
`mirrorKey()` = `field_name` oder `f{id}`). Den Wortlaut — Absätze, Ja/Nein-Fragen mit Nummer,
Optionen, Einwilligungen, Rechtsdokumente im Volltext, Platzhalter schon ersetzt, als Klartext —
schickt `form-fill.js` **einmal je Stand** (`mirrorTexts()`, Nachricht `glattt-form-texts`, erneut
nach dem Laden der Kontextdaten). Der Presenter reicht ihn als Befehl `form_texts` weiter; der Hub
legt ihn 12 h in den Cache (`guided-form-texts:{uuid}:{form_id}`), der Zustand trägt nur den
Fingerabdruck (`state.form_texts[form_id]`). `tvPayload()` liefert `form_texts` auf Formularfolien:
Elemente nur, wenn der Fernseher mit `?texts=<hash>` einen anderen Stand meldet — so geht der lange
Text einmal übers Netz, nicht bei jedem Tastendruck. Apple TV (`ConsultationFormSlide`) und Fernseher
im Browser zeigen damit das Formular im Wortlaut; das aktive Feld rückt nach oben (Versatz statt
ScrollView, wegen des Fokus).

### Paketempfehlung

Aus den gewünschten Zonen und der gültigen Preisliste des Instituts
(`PriceList::getPriceListForDate`): Monatsbetrag und Laufzeit, Ganzkörper ab `max_body_zones`.
Den Gesamtpreis zeigt der Fernseher nur, wenn die Beraterin ihn einblendet (Leitfaden: nie ohne
Notwendigkeit den Gesamtpreis nennen).

**Flexible Preislisten (seit 30.09.2026, Wiki `FLEXIBLE-PREISE.md`):** Im Presenter erscheint ein
Regler für die Laufzeit bzw. ein Feld für die Monatsrate (Umschalter „Laufzeit | Monatsrate“). Die
Eingabe geht entprellt als Befehl `{type: 'package', flex_mode, flex_value}` an den Hub,
`packageOffer()` rechnet mit `FlexiblePriceCalculator::option()`; Fernseher (Web und Apple TV) zeigen
nur an: Rate, Laufzeit, letzte Rate (wenn kleiner), Normalpreis durchgestrichen, Gesamt und
Einmalzahlung auf Knopfdruck, Rabatte (Ersparnis auf den Gesamtpreis) in der rechten Spalte.
Ändert sich der Umfang (Preisfolie oder Körperkarte), gilt wieder die Mitte der Laufzeit-Skala.
`end()` legt die Wahl in `result.package` ab. Das eingebettete Vertragsformular bekommt beim ersten
Öffnen `&flex_group=…&flex_mode=…&flex_value=…`; `flexApplyGuidedPrefill()` (flex-price-mixin.js)
übernimmt die Wahl, sobald im Formular dasselbe Paket (gleiche Zonenzahl) in den Preisen steht.
Tests: `GuidedConsultationFlexPriceTest`.

**Seit 04.10.2026 (Hotel-Test Jan):**
- **Zonen auf der Paketfolie anpassen:** Die Körperkarte steht rechts neben dem Angebot und ist
  antippbar wie auf „Körperzonen“ (Befehl `zone`), der Preis rechnet sofort neu.
- **Laufzeit-Schalter fester Preislisten:** `packageOffer()` liefert `terms` (alle Laufzeiten des
  Umfangs, z. B. Ganzkörper 19/24 Monate), Befehl `{type: 'package', months}` wählt;
  `null` = Vorbelegung **kürzeste** Laufzeit. Achtung: Die Relation `priceGroups()` sortiert nach
  Zonen und Monaten — ein angehängtes `orderByDesc` greift erst nach `reorder()`; die frühere
  „längste Laufzeit“ war deshalb in Wahrheit immer die kürzeste. Das Vertragsformular bekommt die
  Wahl als `&price_group=…` (`flexApplyGuidedPrefill`).
- **Körperkarte am Fernseher auf der Paketfolie:** `body_graphic` auch für `package`. Ganzkörper
  färbt die übrigen Zonen zart (0,28), sonst pulsieren die gewünschten; mehr KPZ als gewünscht
  (Rabattstaffel) — nur die gewünschten pulsieren. Rabatte rücken unter den Preis.
- **Körperkarte im Dunkelmodus:** eingefärbte CSS-Masken statt `<img>` (wie My glattt): Linien in
  `--text-primary`, Zonen im Verlauf der Legende; Masken je Zone in `theme_glattt.css`
  (`.gc-zone-mask[data-zone]`, Pfade wie `BodyZoneAreas::LAYERS`). Die Fernseher-Folie bleibt hell
  (`.gc-tv-map .gc-zone-base` in `--gc-tv-ink`). `.gc-center > .gc-control` schrumpft nicht mehr —
  vorher ragte die Karte aus der Karte.

### Apple TV und iPad

- Fernseher der Zone „Raum“ bekommen im Heartbeat `consultation: {active, poll_seconds: 1}` und fragen
  dann `/api/tv/consultation` im Sekundentakt ab. Die tvOS-App zeichnet die Folien nativ (weiß mit
  Logo, Körperkarte aus `body_graphic`).
- iPad: Knopf in der nativen Terminansicht, Raumauswahl als Popover, Presenter eingebettet.

### Ohne Fernseher: Folien auf dem iPad (App 1.9.1)

Entscheidungen Jan, 31.12.2026: Entwurf 1 „Wie heute“ (Leitfaden links, Folie groß statt Fernseher-Vorschau,
Knopf „Nur Folie“), in der Raumauswahl **immer wählbar** („Ohne Fernseher“), Ergebnisse werden **nachgereicht**,
Bilder **und Videos** des Decks werden vorgeladen.

- **Ein Weg mit und ohne Netz.** In diesem Modus hält nicht der Hub den Zustand, sondern das Gerät
  (`ios/glatttHub/Guided/GuidedLocalSession.swift`, Gegenstück zu `apply()`). Es gibt keine Sitzung am Hub,
  kein `rev`, keinen Fernseher. Aus dem Zustand baut die App denselben Stand wie `tvPayload()` und zeichnet
  damit **die Folien der Apple-TV-App** (`ios/glatttHubTV/Consultation`, im iOS-Ziel mitgebaut) — eine Quelle
  für Fernseher und iPad.
- **Paket** `GET hub/beratung/begleitet/paket?branch_id=` (`GuidedConsultationDeviceService::bundle`): Deck
  (eingefroren wie beim Start), Phasen, Zonennamen, Körperkarte, Logo, Kundenstimmen, Vorher/Nachher, Medien je
  Folie, `calculator_config` und `offers` — die Paketempfehlung für **jede Zonenzahl und Laufzeit** vorgerechnet
  (dieselbe Methode `packageOffer()`). Mit `appointment_id` kommt die Gast-Karte dazu. Steht im
  `OfflineReadCatalog`; die App lädt es je Standort mit dem Tages-Vorladen.
- **Medien** legt `GuidedMediaStore` im Gerätespeicher ab und tauscht die Adressen im Paket gegen lokale
  Dateien. Schlüssel ist Host + Pfad ohne Abfrage (der Hub signiert Medien-Adressen täglich neu). Hub-Adressen
  lädt die Sitzung (Gerätenachweis), fremde Hosts bekommen den Nachweis nie zu sehen.
- **Nachtrag** `POST hub/beratung/begleitet/nachtrag` (`import`): Folien, Zustand, Zeit je Folie, Ergebnis und
  Notiz. Der Hub legt die Sitzung ohne Bildschirm an und schließt sie über `end()` mit der Zeit vom Gerät ab —
  Ergebnis, Beratungsprotokoll und Auswertung wie am Fernseher. Dieselbe Kennung zweimal = dieselbe Sitzung.
  Steht als `guided.import` im `OfflineActionCatalog`, geht ohne Netz also in die Warteschlange der App.
- **Formular-Folien** zeigen das native Formular; gewünschte Zonen, Zahlungsart und empfohlenes Paket sind
  vorbelegt (`FormUpselling.guided`, an den Hub geht dafür nichts Zusätzliches). Nach dem Absenden geht es
  automatisch weiter.
- **Rasierer-Rechner** rechnet am Gerät (`GuidedShavingCalculator`, Port des PHP-Rechners; 24 Paritätsfälle
  im App-Test). Beim Nachtrag rechnet der Hub aus den Eingaben neu.
- **Unterbrechung:** Der Stand liegt nach jedem Befehl im Gerätespeicher; „Termin“ schließt nur den
  Präsentator, ein erneuter Start setzt dieselbe Beratung fort (bis 6 Stunden).
- **Grenzen:** Flexible Preislisten zeigen am iPad nur die Vorbelegung (der Regler braucht den Hub). Die
  Ersttermin-Folie bucht nicht — gebucht wird danach in der Terminansicht. Kein Verdunkeln, kein
  Formular-Spiegel. Zonen wählt man über Chips, nicht in der Grafik.
- Tests: `GuidedConsultationDeviceTest` (Hub), `GuidedLocalSessionTests`, `GuidedShavingCalculatorTests`,
  `GuidedPresenterSnapshotTests` (App).

### Etappe 2 (30.09.2026)

| Folientyp | Inhalt | Presenter | Payload |
| --- | --- | --- | --- |
| `laser`, `growth` | `headline`, `steps` | Schritt vor/zurück („Weiter“ schaltet erst die Schritte) | `step` |
| `calculator` | `headline` | Alter, Methode, Rechnen (Zonen aus der Körperkarte) | `state.calculator` (`ShavingCalculator`) |
| `media` | `media_id`, `caption` | Abspielen/Pause | `media` (signierte URL der Mediathek) |
| `testimonials` | `headline` | — | `testimonials`, `rating` (Bildschirm-Modul) |
| `gallery` | `headline` | Bild wählen | `gallery` (Tag `vorher-nachher` + Zone; Paare mit `vorher`/`nachher`), `state.gallery_index` |
| `appointment` | `headline` | Vorschläge „in 3 Tagen/3 Wochen“, Slot antippen = buchen | `state.appointment` |
| `compare` | `headline`, `columns`, `rows` | — | Zeilen im Editor als „Kriterium \| ja: Notiz \| nein \| teils: Notiz“ |

- **Einwand-Folien:** `consultation_deck_slides.is_hidden`; `next`/`prev` überspringen sie, Befehl
  `objection` schiebt ein und merkt `state.return_index`, `return` springt zurück.
- **Preisfolie:** `package_offer.discounts` aus `PriceList::getApplicableDiscounts()` mit
  `discountCentsForRate()` (Prozent auf eine Rate). Ein durchgestrichener Normalpreis existiert im
  Datenmodell nicht — kommt mit der Preis-Neugestaltung.
- **Rasierer-Rechner:** `App\Services\GuidedConsultation\ShavingCalculator`, Port von WPglatttRechner
  (Werte in `config/shaving_calculator.php`, 16 Paritätsfälle in `ShavingCalculatorTest`). Näherungen:
  Epilieren rechnet wie Waxing, Enthaarungscreme wie Rasieren, Frauenwerte, Hochrechnung bis 60.
- **Unterschrift live:** `form-fill.js` schickt viewBox und Pfade aus dem SVG von `signature-pad.js`;
  der Hub lässt nur Pfadzeichen durch. In SVG funktioniert `<template x-for>` nicht — alle Striche
  als ein Pfad.
- **Echtzeit:** Reverb, siehe [Echtzeit mit Reverb](REVERB-ECHTZEIT.md). Hub sendet nach jedem Befehl
  `guided.changed` (nur `rev` und `uuid`); Presenter fragt mit Socket nur noch alle 10 s ab. Ohne
  eingerichteten Dienst bleibt alles bei der Sekunden-Abfrage.
- Interne Zustandswerte beginnen mit `_` (z. B. `_appointment_services`) und gehen nie an Presenter
  oder Fernseher.

### Fallstricke

- `ClientStatistic` heißt die Kunden-ID `phorest_client_id`, nicht `client_id`.
- `consultation_records` verlangt `appointment_date`, `appointment_status`, `client_id`, `client_name`:
  kommen beim Start aus dem Phorest-Termin in `guest`.
- Lokal heißen Formulare anders als auf Prod („Behandlunsgvertrag“) — deshalb Namensvarianten und
  Einstellungs-Fallback.
- Die Körperkarte ist dieselbe wie in `partials/body-zone-selector.blade.php`. Ändert sich die Grafik
  dort, `BodyZoneAreas` mitziehen.

### Offen

- Realtime über Reverb (eigener Cloud-Run-Dienst) statt Sekunden-Abfrage.
- Folientypen Etappe 2/3: Laser- und Wachstums-Animationen nativ, Rasierer-Rechner (Logik aus
  WPglatttRechner), Bild/Video aus der Bildschirm-Mediathek, Ersttermin buchen, Kundenstimmen.
- Unterschrift als Linie live am Fernseher (heute: „unterschrieben“).
- Auswertung (Pflichtfolien, Zeit je Phase, begleitet vs. klassisch) als Registry-Statistik.
- Native Seite der Beratungs-Decks, Klickanleitung, Freigabe an die Rollen.

## Changelog

- **31.12.2026** — Ohne Fernseher: Folien auf dem iPad, Paket und Nachtrag am Hub (App 1.9.1).

| Datum | Änderung |
| --- | --- |
| 30.09.2026 | Flexible Preise: Regler auf der Paketfolie, Vorbelegung im Vertragsformular, Rabatte rechts neben dem Preis |
| 30.09.2026 | Etappe 2: Animationen, Rechner, Medien, Kundenstimmen, Vorher/Nachher, Ersttermin, Vergleich, Rabatte, Einwände, Unterschrift live, Reverb |
| 30.09.2026 | Erster Aufschlag auf Staging: Presenter Variante A, Fernseher im Browser, Decks je Institut, Vorlage nach Leitfaden, Formular-Spiegel, Protokoll-Vorschlag, Apple-TV-Endpunkt, nur Super-Admin |
