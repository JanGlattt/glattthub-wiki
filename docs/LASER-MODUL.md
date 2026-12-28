# Laser-Modul – Inventar, Wartung & Nachverfolgung

Internes Modul zur vollständigen Verwaltung der **Cynosure-Vectus-Laser** (dauerhafte
Haarentfernung). Es ersetzt die bisherigen Excel-Listen und den WhatsApp-Foto-Versand durch eine
lückenlose digitale Nachverfolgung über die gesamte Lebensdauer jedes Geräts und Teils. Diese
Seite beschreibt **Absicht, Fachregeln, Datenmodell, Services, Routen, Scheduler und den
Altdaten-Import**; die Bedienung Schritt für Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Serie „Laser" 1–13 im Nutzerhandbuch"
    [Laser 1 – Dashboard und Geräteliste](https://hilfe.hub.glattt.com/laser/1/) ·
    [2 – Ein Gerät im Detail](https://hilfe.hub.glattt.com/laser/2/) ·
    [3 – Wartung 1: Flow Maintenance](https://hilfe.hub.glattt.com/laser/3/) ·
    [4 – Wartung 2: Laser prüfen](https://hilfe.hub.glattt.com/laser/4/) ·
    [5 – Wartung 3: Anbauteile](https://hilfe.hub.glattt.com/laser/5/) ·
    [6 – Wartung 4: Lager und Abschluss](https://hilfe.hub.glattt.com/laser/6/) ·
    [7 – Fehler melden](https://hilfe.hub.glattt.com/laser/7/) ·
    [8 – Reparaturen abwickeln](https://hilfe.hub.glattt.com/laser/8/) ·
    [9 – STK und Behördenanzeige](https://hilfe.hub.glattt.com/laser/9/) ·
    [10 – Anbauteile im Detail](https://hilfe.hub.glattt.com/laser/10/) ·
    [11 – Laser und Teile inventarisieren](https://hilfe.hub.glattt.com/laser/11/) ·
    [12 – Stammdaten und Verbrauchsmaterial](https://hilfe.hub.glattt.com/laser/12/) ·
    [13 – Reports zum Laser-Park](https://hilfe.hub.glattt.com/laser/13/)

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Architektur-Überblick](#architektur-uberblick)
    - [Berechtigungen](#berechtigungen)
    - [Oberfläche: Seiten, Reiter und Assistenten](#oberflache-seiten-reiter-und-assistenten)
    - [Wartungsassistent: Countdown, Pflichtfotos, Entwurf](#wartungsassistent-countdown-pflichtfotos-entwurf)
    - [Prüfungen in der Wartung](#prufungen-in-der-wartung-zahler-nummern-tausch-seit-27122026)
    - [Wartungsprotokoll ansehen](#wartungsprotokoll-ansehen-seit-25112026)
    - [Auswertungen und Lebensweg](#auswertungen-und-lebensweg-seit-27122026)
    - [„Noch da?“: Teile ohne Info](#noch-da-teile-ohne-info-seit-27122026)
    - [Datenmodell (Tabellen)](#datenmodell-tabellen)
    - [Enums](#enums)
    - [Services](#services)
    - [Livewire-Komponenten](#livewire-komponenten)
    - [Geschäftsregeln (Auszug)](#geschaftsregeln-auszug)
    - [Scheduler & Push](#scheduler-push)
    - [Routen](#routen)
    - [Tests](#tests)
    - [Startstand aus der Wartungsliste](#startstand-aus-der-wartungsliste-start-im-hub-29102026)
    - [Migration der Altdaten (CSV-Import, geparkt)](#migration-der-altdaten-csv-import-seit-29102026-geparkt)

---

## Für Anwender — Überblick

**Was das Modul leistet.** Das Laser-Modul (Hub → Laser) bildet den kompletten Lebenszyklus der
Geräte ab: **Inventar** mit allen fest verbauten Komponenten und wechselbaren Anbauteilen (je mit
eigener Seriennummer), die **wöchentliche Wartung** über einen geführten Assistenten mit
Foto-Dokumentation, **Reparaturen** mit Versand, Rückkehr, Kosten und Pflicht-Rechnung, ein
**Fehler-Log** mit Foto und Video, **Verbrauchsmaterial**-Bestände je Standort mit
Nachbestell-Warnung, **STK** (Sicherheitstechnische Kontrolle) und **Behördenanzeigen**,
**Reports** sowie eine **lückenlose Historie** je Gerät und Teil: wann angeschafft, zu welchem
Wert, mit Rechnung, plus jede Bewegung, Statusänderung, Wartung, jeder Fehler und jede Reparatur.
Die Landing-Seite ist ein Dashboard mit vier Warn-Kennzahlen (überfällige Wartungen, anstehende
STKs, Geräte in Reparatur, Lager-Unterschreitungen) und den zugehörigen Listen.

**In der App** (seit 26.09.2026) beginnt das Modul beim **Raum**: Das iPad zeigt die Räume des eigenen
Instituts mit dem Laser darin, Wartungsstand, Anbauteilen und Störungen, daneben die Aufgaben von
heute mit direktem Knopf; „Alle“ ist die Werkbank über alle Institute. Geräteakte, Reparatur, STK und
Behördenanzeige laufen dort nativ — Anleitung App 5.

**Grundsätze, die überall gelten:**

- **Die Top-Unit-Seriennummer ist die führende Geräte-ID** — in Inventar, Behörde, STK, Wartung
  und Fehler-Log. Jede Seriennummer im System ist eindeutig.
- **Wöchentliche Wartung ist Pflicht** für jeden aktiven Laser; fehlt in der laufenden
  Kalenderwoche ein Protokoll, gilt das Gerät als überfällig und es geht eine Erinnerung raus.
- **Der 5-Minuten-Countdown der Flow Maintenance lässt sich nicht abkürzen.** Die Zeit zählt
  **der Server**, nicht der Bildschirm: Wird das Fenster geschlossen, läuft sie weiter.
- **Ohne Fotos kein Weiterkommen.** Jede Foto-Kachel ist Pflicht, solange das Teil montiert ist;
  hochgeladene Fotos bleiben im Entwurf erhalten, wenn die Wartung unterbrochen wird.
- **Eine Rechnung ist Pflicht**, sobald Anschaffungsdaten erfasst werden und bei jeder
  Reparatur-Rückkehr.
- **Ein als defekt markiertes Teil erzeugt automatisch einen Reparatur-Vorgang.**
- **Zähler und Seriennummern werden bei jeder Wartung geprüft** (seit 27.12.2026). Passt ein Zählerstand
  nicht, fragt der Hub nach, statt zu sperren.
- **Jedes relevante Ereignis landet in der Historie** des Geräts bzw. Teils.

**Wo was erledigt wird** — die Anleitung nennt Felder, Pflichtangaben und Folgewirkungen:

| Vorgang | Anleitung |
|---|---|
| Dashboard lesen, Geräteliste, interaktive Bauteil-Ansicht | Laser 1 |
| Gerätedetail: Reiter, Komponenten und Anbauteile, Historie, Anschaffung | Laser 2 |
| Wartung Schritt 1: Flow Maintenance, Countdown, unterbrochener Entwurf | Laser 3 |
| Wartung Schritt 2: Impulse, FLOW und die Pflichtfotos des Lasers | Laser 4 |
| Wartung Schritt 3: Handstück, Laserköpfe, Skintel, Defekt melden | Laser 5 |
| Wartung Schritt 4: Lager-Check, Abschluss, Protokoll wiederfinden und mit Fotos ansehen, PDF | Laser 6 |
| Fehler erfassen, die Fehlercodes, Gespräch zum Fehler | Laser 7 |
| Reparatur anlegen, versenden, Rückkehr verbuchen | Laser 8 |
| STK und Behördenanzeige erfassen | Laser 9 |
| Anbauteil im Detail: Stammdaten, Wartungen, Verlauf | Laser 10 |
| Laser und Teile inventarisieren, Ersatzteil erfassen | Laser 11 |
| Stammdaten: Standorte, Dienstleister, Verbrauchsmaterial und Bestände | Laser 12 |
| Reports zum Laser-Park | Laser 13 |
| Laser-Auswertung: Impulse je Raum, Fehlercodes, Reparaturkosten | Berichte 19 |

---

## Für Entwickler

### Architektur-Überblick

Das Modul folgt der Hub-Konvention: Controller delegieren an Services, Livewire-Komponenten kapseln die interaktiven Flows, Blade-Views sind aus Partials zusammengesetzt. **Keine Filament-Resources** – alles läuft im Hub.

- **Code** (Klassen, Tabellen, Spalten): Englisch · **UI/Enum-Labels**: Deutsch
- Geldbeträge in **Cents** (`*_cents`)
- Datei-Uploads über `gcs-private` (Cloud) bzw. `public` (lokal)
- Berechtigungen über Spatie Permission

### Berechtigungen

| Permission | Zweck |
|-----------|-------|
| `view_laser` | Modul, Geräte, Historie, Reports lesen |
| `perform_laser_maintenance` | Wartungen durchführen & Fehler melden |
| `manage_laser_inventory` | Inventar verwalten (Geräte, Teile, Anschaffung, Standortwechsel) |
| `manage_laser_repairs` | Reparaturen, STK & Behördenanzeigen verwalten |
| `manage_laser_master_data` | Stammdaten (Standorte, Dienstleister, Verbrauchsmaterial) |

Definiert in `database/seeders/PermissionSeeder.php`.

### Oberfläche: Seiten, Reiter und Assistenten

**Dashboard** (Landing-Seite) — vier Warn-Kennzahlen mit Listen: überfällige Wartungen,
anstehende STKs, Geräte in Reparatur, Lager-Unterschreitungen (`LaserDashboardService`).
Einstiege oben zu **Geräte**, **Reports** und (mit Berechtigung) **Stammdaten**.

**Geräteliste** — Geräte-Tabelle (Status, Standort, Komponenten-/Anbauteil-Anzahl, Link zu
Details) plus **interaktive Laser-Grafik**: ein Foto des Cynosure Vectus mit klickbaren
SVG-Bereichen; ein Klick auf einen Bereich (oder auf die Legenden-Buttons links) zeigt rechts
die Tabelle aller Teile dieses Typs. Die Seriennummer in jeder Tabelle verlinkt die Detailseite
des Teils.

| Bereich | Zeigt |
|---|---|
| Top-Unit | Top-Unit-Komponenten + Power-Supply-Tabelle darunter |
| Center-Unit | Center-Unit-Komponenten |
| Bottom-Unit | Bottom-Unit-Komponenten + Pumpen-Tabelle darunter |
| Handstück | Alle Handstücke mit SN, Laser-Zuordnung, Standort, Zustand |
| Laserkopf | Laserkopf groß (erste Karte) + Laserkopf klein (zweite Karte) |
| Skintel | Alle Skintels |

**Gerätedetail** (acht Reiter):

| Reiter | Inhalt |
|--------|--------|
| Übersicht | Stammdaten, Status, Standort |
| Komponenten & Anbauteile | Fest verbaute Teile + montierte Anbauteile mit Zustand |
| Wartungen | Protokoll-Historie, Überfälligkeits-Badge, Button „Wartung durchführen" |
| Reparaturen | Reparatur-Vorgänge, Versenden/Rückkehr |
| Fehler | Fehler-Log |
| Historie | Lückenlose Ereignis-Chronologie |
| Anschaffung | Anschaffungsdaten + Rechnungen |
| STK & Behörde | Sicherheitstechnische Kontrollen + Behördenanzeigen |

> Die **Top-Unit-Seriennummer** ist überall die führende Geräte-ID (Inventar, Behörde, STK, Wartung, Fehler).

**Detailseiten für Teile** (`/hub/laser/components/{serial}`, `/hub/laser/attachments/{serial}`),
je fünf Tabs:

| Tab | Inhalt |
|---|---|
| Übersicht | Stammdaten, Typ, Zustand, aktuell verbaut in welchem Laser/Standort |
| Wartungen | Alle Wartungsprotokolle, in denen dieses Teil erfasst wurde (inkl. Datum, Laser, Standort, Techniker; bei Handstück auch Puls-Zähler und Zustand zum Zeitpunkt der Wartung) |
| Reparaturen | Direkte Reparatur-Vorgänge (Datum, Dienstleister, Status, Kosten, Rückkehr, Ergebnis) |
| Verlauf | Alle AssetHistory-Ereignisse + Standort-Bewegungen |
| Anschaffung | Kaufdatum, Wert, Lieferant, Rechnungsnummer, Garantie, Inbetriebnahme, Bemerkung |

**Inventarisierungs-Assistent „Laser inventarisieren"** (3 Schritte, `LaserInventoryForm`):

1. **Gerät & Komponenten** – Top-Unit-SN (Pflicht, eindeutig), Modell, Betriebsstatus, Standort und optional die weiteren Komponenten (Center-/Bottom-Unit, Power Supply, Pumpe) mit Zustand. Für jeden Komponenten-Typ kann wahlweise eine **neue Seriennummer** eingegeben oder eine **vorhandene Komponente aus dem Lager** ausgewählt werden (nur freie, nicht bereits verbaute Teile werden angeboten).
2. **Anbauteile** – wechselbare Teile (Handstück, großer/kleiner Laserkopf, Skintel) mit SN, Zustand und Pulses-Count; je Teil wählbar, ob montiert oder im Lager. Auch hier kann für jeden Slot aus vorhandenen freien Anbauteilen gewählt oder ein neues Teil erfasst werden.
3. **Anschaffung** (optional) – Datum, Wert, Lieferant, Rechnungsnummer, Garantie, Inbetriebnahme. **Sobald Anschaffungsdaten erfasst werden, ist der Rechnungs-Upload Pflicht.**

Alle Seriennummern müssen eindeutig sein; nach dem Anlegen springt die Ansicht ins neue Gerätedetail.

**Assistent „Ersatzteil inventarisieren"** (2 Schritte, `LaserPartInventoryForm`) — einzelne
Komponenten oder Anbauteile **ohne Laser** (Lagerbestand, Ersatzteile): Typ aus einer
gemeinsamen Liste aller Komponenten- und Anbauteil-Typen, Seriennummer, Zustand, Puls-Zähler
(nur Handstück), optionaler Lagerstandort; danach optional die Anschaffung mit denselben Feldern
inkl. Rechnungs-Upload. Das Teil erscheint danach in der interaktiven Geräte-Ansicht als „nicht
verbaut" und ist bei der nächsten Laser-Inventarisierung als vorhandenes Teil wählbar.

**Fehler erfassen** (Reiter *Fehler*): Fehlercode (bekannte Codes 005–110, Sanduhr blau/weiß,
„ohne Fehler abgestürzt" oder Freitext), optional das **betroffene Bauteil**, Beschreibung und
**Foto und/oder Video**.

**Gespräch zum Fehler** (seit 15.11.2026): Jede Meldung öffnet einen eigenen Raum im Team-Chat.
Alle am Standort des Lasers, die Melderin und die Rollen der Regel „Laser-Störung“ (heute admin und Büro) lesen mit und bekommen Antworten als
Mitteilung. Oben im Raum steht der Fehler als Karte (Status, Bauteil, Fotos, „Zum Laser“); der
Laser-Service setzt dort „In Bearbeitung“ und „Behoben“. „Behoben“ schließt das Gespräch, es bleibt am
Laser und — mit zugeordnetem Bauteil — in der Teile-Akte lesbar. Der Push zur Meldung öffnet direkt
diesen Raum.

**Reparatur-Ablauf**: *Anlegen* (Asset, Defektbeschreibung, manuell oder automatisch bei Defekt)
→ *Versenden* (Versanddatum, Dienstleister, Zieladresse, Tracking, Kostenvoranschlag; bei
Laser-Reparatur wechselt der Betriebsstatus auf „In Reparatur") → *Rückkehr* (Datum, Ergebnis
repariert / ausgetauscht / nicht reparabel, **Pflicht-Rechnung** und Kosten; bei „ausgetauscht"
wird die neue Seriennummer gepflegt und die alte ausgemustert).

**Stammdaten & Verbrauchsmaterial**: Standorte, Reparaturdienstleister und
Verbrauchsmaterial-Typen; Material-Bestände je Standort mit Mindestbestand-Warnung und Anzeige
des nächsten fälligen Wechsels.

**Reports** (sechs Auswertungen): Überfällige Wartungen, Anstehende STKs, Geräte in Reparatur
(mit Kostensummen), Defekt- & Fehlerquote, Asset-Wert/Inventarübersicht sowie Reparaturhistorie
& -kosten (`LaserReportService`).

### Wartungsassistent: Countdown, Pflichtfotos, Entwurf

Die wöchentliche Wartung ist für **aktive** Laser Pflicht; der Assistent (`MaintenanceWizard`)
hat drei Schritte. Die folgenden Regeln sind **Stand 18.09.2026** und dürfen beim Umbau des
Assistenten nicht verloren gehen:

**Schritt 1 – Flow Maintenance & Reinigung.** Ein **5-Minuten-Countdown** mit harter Sperre:
„Weiter" ist erst nach vollständigem Ablauf möglich, der Countdown kann nicht pausiert oder
übersprungen werden. Während dieser Zeit keine Arbeiten am Display – die Reinigung des Geräts
erfolgt parallel.

- **Der Server zählt die Zeit, nicht der Browser** (seit 18.09.2026): Der Startzeitpunkt liegt im
  Entwurf (`laser_maintenance_drafts.countdown_started_at`), „abgeschlossen" gilt erst, wenn seit
  dem Start wirklich fünf Minuten vergangen sind — `MaintenanceWizard::COUNTDOWN_SECONDS` = 300,
  Prüfung in `markCountdownCompleted()` (Toleranz 2 s). Wird das Fenster zwischendurch
  geschlossen, läuft die Zeit weiter und der Countdown steht beim Wiederöffnen dort, wo er
  tatsächlich ist.
- **Der offene Assistent pausiert die automatische Abmeldung** (seit 11.10.2026, vorher hielt
  der laufende Countdown sie jede Sekunde wach): Während der fünf Minuten wird am Bildschirm
  nicht gearbeitet — ohne diesen Schutz würde die Inaktivitäts-Abmeldung des Hubs mitten in die
  Wartung greifen und den Assistenten schließen. Umsetzung: `x-effect` auf `$wire.showModal` →
  `window.autoLogoutManager.hold('laser-maintenance', 'Laser-Wartung')`, die Sidebar zeigt
  „Auto-Logout pausiert · Laser-Wartung"; in der App dasselbe nativ (`LaserMaintenanceView`).

**Schritt 2 – Zustandsprüfung je Anbauteil.** Vier Substeps für die vier Anbauteil-Typen
(Handstück, Laserkopf groß, Laserkopf klein, Skintel). Je Substep: Zustand (5 Stufen),
Puls-Zähler (nur Handstück), **Skintel-Tests** (Handflächenwert 0–50, Unterarmwert 0–50 — seit
20.12.2026 **Pflicht**, sobald ein Skintel montiert ist, in `MaintenanceWizard::validateAnbauteil()`
und `MaintenanceWizardService::anbauteilErrors()` gleich; Anlass: Bielefeld trug sie nicht ein),
Skintel-Probleme mit Beschreibung) und **Foto-Slots** (Handstück: 4, Laserkopf groß: 2,
Laserkopf klein: 2, Skintel: 3).

- **Alle Foto-Kacheln sind Pflicht** (seit 18.09.2026), solange das Teil am Laser montiert ist;
  ohne alle Fotos geht es nicht zum nächsten Teil. Gleiches gilt für die **acht Laser-Fotos**.
  Regelwerk: `MaintenanceWizard::photoRules()`.
- Wird ein Teil als **Defekt** markiert, wird automatisch ein Reparatur-Vorgang erstellt
  (`AUTO_DEFEKT`, idempotent).

**Schritt 3 – Lager-Check & Abschluss.** Zubehör-Checks, Wasserfilter-Wechsel, Anzahl
verbrauchter Chiller-Fluid-Flaschen (reduziert seit 27.12.2026 den Bestand des Instituts) und — seit 10.10.2026 —
die **gezählten Lux-Lotion-Flaschen**: Das Feld ist mit dem Bestand laut Hub vorbelegt, gezählt
wird, was noch da ist (Leitungs-Workshop, Jan 10.10.2026). Beim Abschluss wird der Bestand am
Institut auf die gezählte Zahl **gesetzt** (`MaintenanceService::setLuxLotionStock()`), der
Verbrauch seit der letzten Zählung wird abgeleitet (`lux_lotion_verbrauch` = Bestand vorher −
gezählt, nie negativ) und im Protokoll gespeichert (`lux_lotion_bestand`, `lux_lotion_verbrauch`,
beide nullable = nicht gezählt). Lux-Lotion und Chiller-Fluid sind verschiedene Produkte; der Typ
`LUX_LOTION` (Einheit Flasche) wird von der Migration `2026_10_10_170000` angelegt, Lieferungen
werden weiterhin unter Verbrauchsmaterial gebucht. Web und App zeigen Bestand laut Hub,
Mindestbestand, den abgeleiteten Verbrauch und eine Warnung unter dem Mindestbestand
(`MaintenanceApiController::state()` liefert `lux_lotion {menge, mindestbestand}` oder `null`,
wenn der Typ fehlt). Speichern schreibt das Protokoll und einen Historien-Eintrag.

**Entwurf.** Wird der Assistent zwischendurch geschlossen, bleibt der Fortschritt (inkl.
Countdown-Status) als Entwurf erhalten und kann fortgesetzt werden. **Auch die Fotos bleiben
erhalten:** Jedes Foto wandert beim Hochladen sofort in die Entwurfs-Ablage
(`laser/drafts/<laser>-<user>/` auf der Medien-Platte, `draftPhotos` im Entwurf) und beim
Abschluss von dort ans Protokoll (`LaserMediaService::adoptStored()`); „Wartung verwerfen"
löscht die Ablage.

**Native App (seit 23.09.2026).** Der Assistent existiert ein zweites Mal als native Ansicht der
iOS/iPadOS-App (`ios/glatttHub/Laser/`), aber mit **derselben Logik und demselben Entwurf**: Die
Regeln (Countdown auf dem Server, Pflichtfotos, Impulse ≥ letzter Wert, Skintel 0–50, Abschluss
über `MaintenanceService`) stehen seither im `App\Services\Laser\MaintenanceWizardService`, den
das Livewire-Fenster **und** die JSON-Endpunkte `hub/laser/api/maintenance/{laserId}/…`
(`MaintenanceApiController`, Recht `perform_laser_maintenance`, Web-Sitzung) nutzen. Ein im Web
begonnener Entwurf lässt sich in der App fortsetzen und umgekehrt (`laser_maintenance_drafts` je
Laser + Nutzer, Payload-Schlüssel = Livewire-Eigenschaften). Endpunkte: `GET …` Ausgangslage
(Teile, letzte Impulse, Kacheln, Entwurf mit Foto-URLs), `POST …/countdown` (Start, idempotent),
`POST …/countdown/complete` (422 mit Reststand, wenn das Gerät zu früh meldet), `PUT …/draft`
(Felder still sichern), `POST …/validate {step, substep, fields}` (Schritt 2 = Laser, 3 = Anbauteil;
422 mit `errors` Feld → Meldung, Foto-Lücken als `photos.<slot>`), `POST …/photos/{slot}`
(multipart `photo`, ersetzt das alte Foto der Kachel), `DELETE …/photos/{slot}`, `POST …/complete`,
`DELETE …/draft`; dazu `GET hub/laser/api/lasers` für die native Laser-Liste (Fälligkeit, letzte
  **Standortfilter (seit 29.09.2026, TestFlight-Befunde 193/194):** `GET hub/laser/api/lasers` und
  `GET hub/laser/api/error-lasers` nehmen `branch_id` (über `LaserLocation.branch_id`, `visibleBranch`);
  die App schickt ihren Standortfilter mit, das Web ruft sie weiter ohne Filter.
Wartung, Entwurfs-Schritt). In der App öffnet der Web-Knopf „Wartung durchführen" der Geräteseite
den nativen Assistenten (Bridge fängt `open-maintenance-wizard` ab), nach dem Abschluss lädt die
Web-Seite sich über `glattt:laser-maintenance-saved` neu. Tests: `tests/Feature/Laser/MaintenanceApiTest.php`.

**Teil montieren oder tauschen im Assistenten (Web und App, seit 25.10.2026):** In Schritt 3 steht
über jedem Anbauteil die Seriennummer bzw. „Nicht montiert“ und der Knopf **Montieren/Tauschen**.
Beide Oberflächen nutzen `LaserAttachmentService` (`available()` — nicht montierte Teile des Typs,
defekte am Ende mit `defekt: true`; `findOrRegister()` — neu eingetippte Seriennummer, Präfix aus
`AnbauteilTyp::serialPrefixes()`, Historie `ANSCHAFFUNG`; `mount()` — beim Tausch Pflicht-Zustand des
ausgebauten Teils und seit 27.12.2026 die Frage, wohin es kommt). App: `GET/POST hub/laser/api/maintenance/{id}/parts/{key}`
(`attachment_id` **oder** `new_serial`), Web: `MaintenanceWizard::openPartPicker()/mountPart()`, Partial
`partials/part-picker.blade.php`. Nach dem Tausch verwirft `MaintenanceWizardService::forgetPartPhotos()`
die Entwurfs-Fotos des alten Teils, Zustand und Handstück-Pulse sind wieder offen. Zustand ist im Web
nur noch Pflicht, wenn ein Teil montiert ist (wie in der App).

!!! nutzerhandbuch "Bedienung: Laser 5 – Wartung 3: Anbauteile"
    https://hilfe.hub.glattt.com/laser/5/

### Material, Sendungen und Ersatz im Institut (seit 27.12.2026)

Die Laser-Seite zeigt dem Institut, was aus dem Keller unterwegs ist, was es selbst hat und welche losen
Teile herumliegen. Fachlich gehören Bestand und Wege zum [Inventar](INVENTAR.md); hier steht nur die
Sicht mit den Laser-Rechten (`LaserInstituteService`, `LaserInstituteController`,
`partials/institute.blade.php`, `public/js/laser-institute.js`).

| Endpunkt (`hub/laser/api/app/…`) | Zweck | Recht |
|---|---|---|
| `GET institute?branch_id=` | Material mit Mindestbestand, offenen Anfragen und `reach_weeks`, Ankünfte, lose Teile, `can_maintain` | `view_laser` |
| `POST institute/supply` | Nachschub anfordern | `perform_laser_maintenance` |
| `POST institute/transfers/{id}/receive` | Einen Posten als angekommen melden | `perform_laser_maintenance` |
| `POST institute/parts/{id}/to-central` | Teil „soll abgeholt werden“ oder „nehme ich mit“ (`taken_along`) | `perform_laser_maintenance` |
| `GET parcels/{S-…}`, `POST parcels/{S-…}/receive` | Paket ansehen, ganz bestätigen | `view_laser` / `perform_laser_maintenance` |
| `GET lasers/{id}/spares` | Passender Ersatz im Institut und im Keller | `view_laser` |
| `POST`, `DELETE lasers/{id}/spares/{teil}/reserve` | Vormerken, Freigeben (`override` nach Rückfrage) | `perform_laser_maintenance` |

- **Instituts-Bindung:** `guardBranch()`/`guardLaser()` prüfen `allowed_branch_ids` — ein Institut sieht und
  bestätigt nur Eigenes.
- **Material wird je Institut geführt**, nicht mehr je Raum: `InstituteStore` liefert das Institutslager zu
  jedem Raum. Chiller-Fluid, Wasserfilter und Lux-Lotion einer Wartung gehen dort ab
  (`LaserConsumableBridge::consume()`); ein Wasserfilter-Wechsel zieht einen Filter ab.
- **Zu wenig Bestand hält keine Wartung auf.** Der fehlende Teil wird als Fehlmenge ans Büro gemeldet.
- **Teiletausch fragt nach dem Verbleib** des ausgebauten Teils (`removed_destination`: bleibt im Institut,
  mitgenommen, Abholung) und warnt, wenn das neue Teil für einen anderen Laser vorgemerkt ist
  (`confirm_reserved`).
- **Etikett am Paket:** `/i/S-00042` führt auf `/hub/laser?paket=S-00042`, auch in der App.

### Prüfungen in der Wartung: Zähler, Nummern, Tausch (seit 27.12.2026)

**Absicht:** Nach einem Teiletausch blieb im Hub oft die alte Seriennummer stehen. Impulse, Historie und
Ersatzplanung je Teil waren dann falsch, ohne dass es auffiel. Verlässlich sind Zähler und Fotos. Alle Regeln
stehen im `MaintenanceCheckService`, Web-Assistent und App nutzen dieselben.

- **Beide Zähler sind Pflicht** (Maschine, Handstück). Ausweg: „lässt sich nicht ablesen“ mit Grund.
- **Unglaubwürdiger Wert:** unter dem letzten Stand oder mehr als `MAX_PULSES_PER_DAY` (15.000) Impulse je Tag
  seit der letzten Ablesung. Die Grenze liegt zwischen dem höchsten echten Schnitt (8.323 am Tag) und den
  Tippfehlern (ab 82.000). Die Fachkraft bestätigt oder korrigiert, gesperrt wird nie.
- **Differenz Maschine − Handstück:** Jeder Schuss zählt auf beiden, die Differenz bleibt also gleich, solange
  dasselbe Handstück montiert ist. Weicht sie ab, ist eine Antwort Pflicht: „vertippt“, „Handstück getauscht“
  (führt in den Tausch) oder „stimmt trotzdem“ mit Grund. Die letzte Antwort meldet der Hub dem Büro
  (Anlass aus Migration `2026_12_27_270000`).
- **Seriennummern** von Laser und Teilen werden je Wartung bestätigt, in der App mit der Kamera, sonst von Hand.
- **Bestätigungen hängen am Wert:** `sprungMaschineOk` merkt sich den Zählerstand, `abgleichOk` das Paar
  „Maschine-Handstück“, `nummern.<teil>` den Text „scan:MHP…“. Ändert sich Zähler oder Teil, gilt die alte Antwort nicht mehr.
- **Tausch:** Grund aus einer Liste je Teiletyp (`Tauschgrund::forTyp()`) und Etikettfoto des neuen Teils sind
  Pflicht; das Foto entfällt nach einem Code-Scan.
- **Neue Nummern** laufen als „Nummer bestätigen“ zum Büro (`SerialReviewService`, Inventar → Laser-Teile). Die Wartung
  geht weiter. Bei einem Tippfehler übernimmt das richtige Teil Einbauort, Zustand und Lebenslauf des falschen,
  auch in Protokollen und Inventar.
- **Zustand in fünf Stufen:** neu ist „Muss getauscht werden“.
- **Ältere App-Stände** kennen diese Pflichten nicht. Sie gelten nur, wenn der Client `checks >= CLIENT_LEVEL` (2)
  sendet; das Web verlangt sie immer.

**Fehlercodes** (`Fehlercode`) nennen ihre Bedeutung und das wahrscheinlich betroffene Bauteil; das Formular schlägt es vor.

### Auswertungen und Lebensweg (seit 27.12.2026)

Berichtsseite `/hub/reports/laser` („Laser-Auswertung“, `LaserReportController`, Recht `view_laser`) mit drei
Registry-Statistiken; Details zu den Karten in [STATISTIK-INVENTAR.md](STATISTIK-INVENTAR.md).

- **Quelle der Ablesungen** ist `LaserHistory` mit austauschbaren `LaserReadingSource`-Klassen, heute nur
  `MaintenanceReadingSource`. Der Altbestand seit 2022 kommt später als weitere Quelle dazu, ohne dass sich an den
  Karten etwas ändert.
- **Impulse je Raum und Monat** (`LaserStatisticsService::getPulses()`): Die Differenz zweier Maschinenzähler
  verteilt sich gleichmäßig auf die Tage dazwischen und zählt für den Raum, in dem die Maschine an dem Tag stand.
  „Ø glattt pro Raum“ rechnet immer über alle Institute; der Standortfilter schränkt nur die gezeigten Räume ein.
  `MachineCounter` lässt unplausible Stände weg und nennt sie in `issues`, statt sie zu verrechnen. Angebrochene
  Monate tragen `covered_from`/`covered_until`.
- **Reparaturkosten** (`RepairCostRules`, einzige Stelle der Einordnung): Anbauteile zählen, an der Maschine nur
  Netzteil/Diodentreiber, Chiller-Modul, Wassertank und Display. STK, Wartung und Verbrauch zählen nie. Ein Ausfall
  ohne Betrag, Rechnung, Dienstleister und Austausch ist ein **Problem**, keine Reparatur. Dafür trägt
  `laser_repairs.bauteil` das betroffene Bauteil (`Bauteil`); fehlt es an der Maschine, steht der Vorgang unter
  „ohne Bauteil“. Nachtragen: `PATCH hub/laser/api/app/repairs/{id}/part`.
- **Lebensweg je Teil** (`PartJourneyService`, Feld `journey` in Teil-Akte und Inventar-Teil): Einbauten mit Laser,
  Räumen, Tagen und Impulsen, Zustandswechsel, Reparaturen mit Kosten. Die Impulse kommen aus dem geprüften
  Maschinenzähler, weil Laserköpfe keinen eigenen haben. `pulses: null` heißt „nicht gemessen“, nicht null.
- Speichern eines Protokolls leert die Cache-Gruppe `laser` (`LaserStatisticsService::flushCache()`).

### „Noch da?“: Teile ohne Info (seit 27.12.2026)

`PartInfoService` findet lose Teile, zu denen im Institut seit einem Monat oder in der Zentrale seit drei Monaten
niemand etwas eingetragen hat. Als Info zählt jede Buchung (Wartung, Ein- und Ausbau, Umlagern, Reparatur,
Erstaufnahme) und „Noch da“ per Tipp, Scan, „Brett prüfen“ oder Inventur (`inventory_sightings`). Eingebaute Teile,
Teile in Reparatur und unterwegs bleiben außen vor.

- Die Fristen zählen frühestens ab 28.12.2026; die erste Runde der Zentrale verteilt sich auf sechs Wochen.
- Anzeige: Inventar („Zu erledigen“, `/hub/inventory#ungesehen`) und Laser-Seite des Instituts
  (`/hub/laser#material`), Aufgabe `missing_info` in der Raum-Sicht. Dazu höchstens **eine Sammelmeldung je Woche**
  aus `laser:check-reminders`.
- Endpunkte: `GET|POST hub/inventory/api/no-info` (`keys` aus der Liste oder `codes` vom Scanner, `via`) und
  `POST hub/laser/api/app/institute/no-info` (nur eigene Teile, Recht `perform_laser_maintenance`).

### Wartungsprotokoll ansehen (seit 25.11.2026)

Die Wartungsliste zeigte je Wartung nur Datum, KW, Person, Pulses und FLOW; alle weiteren Werte und
die bis zu 19 Fotos lagen gespeichert vor, waren aber nirgends abrufbar. Seitdem öffnet ein Klick auf
eine Wartung das ganze Protokoll — nur lesend, ein abgeschlossenes Protokoll wird nicht bearbeitet.

- **Eine Antwort für drei Oberflächen:** `MaintenanceProtocolViewService::detail()` liefert Kopf,
  die vier Abschnitte des Assistenten (`flow`, `machine` mit `pulses_delta` zur Vorwartung, `parts`,
  `stock`), `comment`, `photo_groups` (Fotos nach Bereich in Assistenten-Reihenfolge), `previous`/`next`
  (Nachbar-Wartung desselben Lasers) und `pdf_path`. Web-Modal, Blatt der App und PDF lesen genau
  diese Struktur — eine neue Angabe im Protokoll wird dort ergänzt, nicht je Oberfläche.
- **Endpunkte** (Recht `view_laser`): `GET hub/laser/api/app/protocols/{id}`,
  `GET …/protocols/{id}/photos/{mediaId}/{thumb|full}`, `GET hub/laser/protocols/{id}/pdf`.
  Der Altbestand (`source = legacy`) bleibt über den globalen Scope ausgeblendet (404).
- **Fotos nie als Original:** Ein Wartungsfoto darf 10 MB groß sein. Die Foto-Route liefert ein
  verkleinertes JPEG (`thumb` 480 px, `full` 2000 px, fürs PDF 900 px), dreht Hochkant-Aufnahmen nach
  EXIF und legt das Ergebnis einmal je Größe neben das Original (`laser/photo-derived/{id}-{kante}.jpg`,
  derselbe Speicher). Die Antwort ist `private, immutable` für eine Woche. Kein signierter
  Bucket-Link an die Oberfläche: Das Recht prüft jede Anfrage, die App lädt über die Hub-Sitzung.
- **Kachel am Foto (`laser_media_files.slot`):** Bis dahin trug ein Foto nur die Beschriftung der
  Kachel — „Innen“ und „Außen“ gibt es beim großen und beim kleinen Kopf. Der Assistent schreibt seit
  25.11.2026 den Kachel-Schlüssel mit (`LaserMediaService::adoptStored(…, $slot)`); die Migration
  `2026_11_25_100000_add_slot_to_laser_media_files` trägt den Bestand aus Beschriftung und
  Übernahme-Reihenfolge nach und überspringt Kacheln nicht montierter Anbauteile (keine Seriennummer
  im Protokoll). Fotos ohne Kachel erscheinen unter „Weitere Fotos“.
- **Lager-Häkchen und Wasserfilter** fragt der Assistent im Hub nicht ab; sie stammen nur aus der
  Wartungsliste. Das Protokoll zeigt sie deshalb nur, wenn mindestens eines gesetzt ist.
- **Web:** Partial `hub/laser/partials/maintenance-protocol-modal` + `public/js/laser-protocol.js`
  (`laserProtocolModal()`), geöffnet per Fenster-Ereignis `open-maintenance-protocol` (`{ id }`).
  Eingebunden in Geräteakte, Komponenten- und Anbauteil-Seite und im Dashboard (Datum der letzten
  Wartung an der Laser-Karte; der Knopf liegt in einem Navigate-Link und stoppt deshalb `mousedown`).
  Bildvorschau mit Pfeilen und Pfeiltasten durch alle Fotos; Escape schließt erst das Foto, dann das
  Fenster. Theme-Abschnitt „LASER — Wartungsprotokoll ansehen“.
- **PDF:** `MaintenanceProtocolPdfService` + `pdf/laser-maintenance-protocol` (dompdf, Schrift über
  die zentralen Optionen); Fotos eingebettet, drei je Zeile, je Bereich ein Block.
- **App:** `LaserProtocolView.swift`, siehe `IOS-APP.md`, Abschnitt „Native Laser-Seite“.
- **Tests:** `tests/Feature/Laser/MaintenanceProtocolViewTest.php` (Abschnitte, Nachbarn, Foto
  verkleinert und abgelegt, fremdes Foto 404, PDF, Recht, Altbestand, Abfragen konstant, Migration).

!!! nutzerhandbuch "Bedienung: Laser 6 – Wartung 4: Lager und Abschluss"
    https://hilfe.hub.glattt.com/laser/6/

### Datenmodell (Tabellen)

Alle Tabellen mit Prefix `laser_` (bzw. `lasers`). Migrationen: `database/migrations/2026_06_27_100000` … `100019`.

| Tabelle | Model | Zweck |
|---------|-------|-------|
| `lasers` | `Laser` | Gerät; Route-Key = `top_unit_serial` |
| `laser_components` | `LaserComponent` | Fest verbaute Komponente (Self-FK `parent_component_id`); `laser_id` ist nullable (Lagerbestand möglich) |
| `laser_attachments` | `LaserAttachment` | Wechselbares Anbauteil (montiert oder im Lager); Unique auf `(serial, typ)` |
| `laser_acquisitions` | `Acquisition` | Anschaffung (polymorph 1:1, Wert in Cents) |
| `laser_location_movements` | `LocationMovement` | Standortbewegung (polymorph) |
| `laser_locations` | `LaserLocation` | Standort (optionaler FK auf Phorest-Branch) |
| `laser_repair_providers` | `RepairProvider` | Reparaturdienstleister |
| `laser_consumables` | `Consumable` | Verbrauchsmaterial-Typ |
| `laser_consumable_stocks` | `ConsumableStock` | Bestand je Material+Standort |
| `laser_media_files` | `LaserMediaFile` | Polymorpher Upload (`kind`: invoice/photo/video/protocol/proof) |
| `laser_asset_histories` | `AssetHistory` | Lückenlose Ereignis-Historie (polymorph) |
| `laser_maintenance_protocols` | `MaintenanceProtocol` | Wöchentliches Wartungsprotokoll |
| `laser_maintenance_drafts` | `MaintenanceDraft` | Serverseitiger Wizard-Entwurf |
| `laser_errors` | `LaserError` | Fehler-Log |
| `laser_repairs` | `Repair` | Reparatur-Vorgang (polymorph) |
| `laser_safety_inspections` | `SafetyInspection` | STK (jährlich) |
| `laser_authority_notifications` | `AuthorityNotification` | Behördenanzeige |
| `inventory_sightings` | `InventorySighting` | „Noch da“ je Teil (`subject_type` attachment, component, unit) |

`laser_maintenance_protocols.corrections` (JSON) hält nachträgliche Korrekturen fest: Feld, alter und neuer Wert, Quelle, Zeitpunkt.

**Polymorphe Assets:** `Laser`, `LaserComponent` und `LaserAttachment` sind über eine **Morph-Map** (`LASER` / `KOMPONENTE` / `ANBAUTEIL`, nicht-strikt) in `AppServiceProvider` registriert. Das Trait `App\Models\Laser\Concerns\IsLaserAsset` liefert `acquisition()`, `assetHistories()` und `locationMovements()`.

### Enums

`app/Enums/Laser/`: `Zustand`, `KomponentenTyp`, `AnbauteilTyp`, `StandortTyp`, `Betriebsstatus`, `AssetTyp`, `EreignisTyp`, `VerbrauchsmaterialTyp`, `Einheit`, `MediaKind`, `Fehlercode`, `FehlerStatus`, `ReparaturStatus`, `ReparaturAusloeser`, `ReparaturErgebnis`, `VersandRichtung`, `STKStatus`, `Tauschgrund`, `Bauteil`. Jedes Enum hat `label()` (Deutsch) und meist `options()` für Dropdowns; Status-Enums zusätzlich `color()` für Badges.

### Services

`app/Services/Laser/`:

| Service | Verantwortung |
|---------|---------------|
| `AssetHistoryService` | Zentraler Event-Logger (`record()`), von allen Flows genutzt |
| `LaserMediaService` | Polymorpher Datei-Upload (`upload()`/`uploadMany()`), Entwurfs-Ablage (`adoptStored()`) |
| `LaserInventoryService` | Anlage, Standortwechsel, Statuswechsel, Mount/Unmount, Anschaffung |
| `MaintenanceService` | Wartungsabschluss; Zustände, Chiller-Fluid-Verbrauch, Lux-Lotion-Zählung (Bestand setzen), **AUTO_DEFEKT → Reparatur** |
| `RepairService` | Reparatur anlegen/versenden/zurücknehmen inkl. Statuslogik |
| `ComplianceService` | STK + Behördenanzeige; `refreshStatuses()` |
| `LaserInstituteService`, `InstituteStore` | Material, Ankünfte, lose Teile und Ersatz aus Sicht des Instituts; Institutslager zu einem Raum |
| `ConsumableService` | Bestandsführung pro Standort, Low-Stock, fällige Wechsel |
| `LaserDashboardService` | Dashboard-KPIs + Warnlisten |
| `LaserReportService` | Aggregationen für die 6 Reports |
| `MaintenanceCheckService` | Zähler- und Nummernprüfung der Wartung |
| `SerialReviewService` | „Nummer bestätigen“: neue Seriennummern bestätigen oder korrigieren |
| `LaserStatisticsService`, `History/*` | Impulse je Raum, Fehlercodes; Ablesungen und geprüfter Maschinenzähler |
| `PartJourneyService`, `RepairCostRules` | Lebensweg je Teil; was als Reparaturkosten zählt |

### Fehler-Chat (seit 15.11.2026, Entwurf 2 „Chat-Raum mit angehefteter Fehlerkarte“)

**Absicht (Jan, 15.11.2026):** Auf einen gemeldeten Fehler antworten, ohne neue Oberfläche — der
bestehende Team-Chat trägt das Gespräch (Fotos, Sprachnachricht, Push mit Direkt-Antwort, Abgleich).

- **Raum je Fehler:** `chat_rooms.type = laser_error`, `system_key = laser-error:{id}` (damit gelten die
  Schutzregeln der System-Räume: nicht umbenennen, keine Mitglieder von Hand), `subject_type/subject_id`
  zeigen auf den Fehler. `laser_errors.chat_room_id` verweist zurück.
- **Mitglieder** (`LaserErrorChatService::memberIds`): alle Chat-berechtigten Konten mit
  `home_branch_id` = `laser_locations.branch_id` des Lasers (Entscheidung Jan: „Alle am Standort“), die
  Melderin und die Rollen bzw. fest eingetragenen Personen der Regel `laser_service/error_reported`
  (Jan, 16.11.2026). Bewusst **nicht** deren Rechte: `manage_laser_repairs` haben in Prod auch Institute MA
  und Leitung — der erste Raum hatte 37 Mitglieder aus allen Standorten. `syncMembers()` bringt einen
  bestehenden Raum auf die Regel (Migration `resync_laser_error_chat_members`). Wer den Raum später aus der Akte öffnet
  (`POST /hub/laser/api/errors/{id}/chat`), tritt bei — auch für Altfehler ohne Raum, die dabei einen
  bekommen.
- **Reihenfolge beim Melden:** `LaserErrorService::record()` legt Fehler, Bauteil und Raum an und ruft
  **danach** `HubNotificationDispatcher::laserErrorReported()` — der Push verlinkt `/hub/chat/raum/{id}`.
  Der `NotificationEventObserver` meldet `LaserError` deshalb nicht mehr selbst (sonst gäbe es den Raum
  beim Push noch nicht). Ohne Raum fällt der Link auf `/hub/laser/devices/{sn}#errors` zurück; vorher
  zeigte er nur auf die Geräteliste, App und Web öffneten nie den Fehler.
- **Bauteil:** `laser_errors.part_type` (`component` | `attachment`) + `part_id`, nur Teile, die am Laser
  verbaut sind (`parsePart`). Setzen beim Melden (`part_ref`) oder später von Laser-Service bzw. Melderin.
- **Status:** `FehlerStatus` hatte bis 15.11.2026 keinen Schreibweg (alles blieb „Offen“). Jetzt
  `POST …/status` (nur `manage_laser_repairs`), mit Vermerk im Raum (`system` = `laser_error_status`).
  `BEHOBEN` setzt `resolved_at`/`resolved_by_user_id`, archiviert den Raum (`archived_at` + alle
  Mitgliedschaften `is_archived`) — schreibgeschützt und aus den Chatlisten; „Wieder öffnen“ holt ihn zurück.
- **Karte:** `GET …/card` liefert Code, Status, Bauteil, Medien (temporäre URLs), Laser-Pfad, Rechte und
  Bauteil-Auswahl. Die Raumliste trägt nur `subject` — die Karte lädt der Client beim Öffnen, damit die
  Chatliste keine Laser-Abfragen braucht. Web `loadLaserCard()` in `public/js/chat.js`, App
  `LaserErrorPinCard` (`ios/glatttHub/Laser/LaserErrorChat.swift`); beide laden bei einem Vermerk
  `laser_error_*` neu.
- **Akten:** Fehler-Zeilen tragen `part_label`, `chat_room_id`, `replies` (ohne Vermerke), `last_reply`;
  die Teile-Akte (`partDetail`) listet `errors` des Bauteils. Web-Reiter *Fehler*: Spalten Bauteil und
  Gespräch, Antworten-Zahl per `withCount` (keine Abfrage je Zeile, Test misst es).

### Livewire-Komponenten

`app/Livewire/Hub/Laser/`: `LaserMasterData`, `LaserInventoryForm`, `LaserPartInventoryForm`, `MaintenanceWizard`, `LaserErrorForm`, `RepairForm`, `ComplianceForm`, `ConsumableStocks`. Modale öffnen via Alpine-Event (`$dispatch('open-…', { … })`) und `#[On(...)]`-Listener. Dropdowns nutzen die Komponente `<x-dropdown-glattt model="$wire.…">`.

### Geschäftsregeln (Auszug)

1. Top-Unit-SN ist die führende Geräte-ID.
2. Wöchentliche Wartungspflicht je **AKTIV**-Laser; „überfällig", wenn in laufender KW kein Protokoll (`Laser::isMaintenanceOverdue()`).
   Flow-Maintenance-Countdown: 300 s (`MaintenanceWizard::COUNTDOWN_SECONDS`), Start in `laser_maintenance_drafts.countdown_started_at`, Abschluss nur serverseitig (`markCountdownCompleted()` prüft die Zeit, Toleranz 2 s); der offene Assistent pausiert die automatische Abmeldung (seit 11.10.2026, siehe SESSION-ABLAUF.md).
3. STK jährlich; Reminder 60 + 30 Tage vorher.
4. **DEFEKT** (Komponente/Anbauteil) → automatischer Reparatur-Vorgang (`AUTO_DEFEKT`, idempotent).
5. Versand → Laser `IN_REPARATUR` + `AssetHistory(REPARATUR_VERSAND)`.
6. Rückkehr → `AssetHistory(REPARATUR_RUECKKEHR)`; bei `AUSGETAUSCHT` neue SN, alte `VERSCHROTTUNG`.
7. Beide Zähler sind Pflicht oder „nicht ablesbar“ mit Grund; auffällige Werte brauchen eine Antwort, sperren aber nie (seit 27.12.2026).
8. Verbrauchsmaterial: Warnung bei Unterschreitung Mindestbestand; ein Bestand je Institut (seit 27.12.2026).
9. Rechnung Pflicht-Upload bei Anschaffung **und** Reparatur-Rückkehr.
10. **Alle Foto-Kacheln sind Pflicht** (Laser: 8, je montiertes Anbauteil seine 2–4; `MaintenanceWizard::photoRules()`); Fotos werden im Entwurf gesichert; Video nur im Fehler-Modal.
11. Jedes relevante Ereignis schreibt automatisch einen `AssetHistory`-Eintrag.

### Scheduler & Push

- Command `laser:check-reminders` (`app/Console/Commands/CheckLaserReminders.php`), täglich 07:30 in `routes/console.php`.
- Push über `PushNotificationService::sendByType($key, [...])` (Queue `push`). Typen: `laser.maintenance-due`, `laser.stk-due`, `laser.low-stock` (Seeder `PushNotificationTypeSeeder`).
- Versendet werden: **STK** 60 und 30 Tage vor Fälligkeit (jeweils einmalig), **überfällige Wartung** je aktivem Laser ohne Protokoll in der laufenden KW und **Verbrauchsmaterial** unter Mindestbestand.

### Routen

Prefix `hub/laser`, Namen `hub.laser.*`: `dashboard`, `master-data`, `consumables`, `devices.index`, `devices.show` ({laser} = `top_unit_serial`), `components.show` ({serial}), `attachments.show` ({serial}), `reports.{index,overdue-maintenance,stk,repairs,defects,asset-value,repair-history}`.

**JSON-Endpunkte der nativen App** (seit 26.09.2026, `LaserAppApiController` + `LaserAppService`,
Web-Sitzung): lesend mit `view_laser` — `GET hub/laser/api/app/rooms?institute=<branch|zentrallager|all>`
(Räume eines Instituts mit Laser, Ersatzteilen und Beständen, Aufgaben von heute, letzte Ereignisse,
Wartungstreue der letzten 13 ISO-Wochen; `all` liefert die Werkbank: vier Kennzahlen, alle offenen
Fälle, Kurzberichte), `GET …/lasers/{id|top_unit_serial}` (Geräteakte mit allen acht Reitern in einer
Antwort, `repair_assets` und `providers` für die Blätter), `GET …/parts/{serial}` (Komponente oder
Anbauteil). Schreibend mit `manage_laser_repairs` — `POST …/lasers/{id}/repairs`
(`asset_ref` = `laser:ID|component:ID|attachment:ID`, `defektbeschreibung`), `POST …/repairs/{id}/ship`,
`POST …/repairs/{id}/return` (multipart, `rechnung` Pflicht), `POST …/lasers/{id}/stk` (`protokoll`
optional), `POST …/lasers/{id}/authority` (`nachweis` optional) — dieselben Regeln wie `RepairForm`
und `ComplianceForm`, Antwort 422 mit `errors`. Institute entstehen aus `LaserLocation.branch_id`
(Phorest-Branch-ID) über `AppBranchList`; Standorte ohne Institut bilden `zentrallager`. Details der
App-Seite: `IOS-APP.md`, Abschnitt „Native Laser-Seite“.

**Wartungsprotokoll** (seit 25.11.2026, `view_laser`): `GET hub/laser/api/app/protocols/{id}`,
`GET …/protocols/{id}/photos/{mediaId}/{thumb|full}` und `GET hub/laser/protocols/{id}/pdf` — siehe
„Wartungsprotokoll ansehen“.

### Tests

`tests/Unit/Laser/` und `tests/Feature/Laser/` – Inventory, Maintenance, Repair, Compliance, Consumable, Dashboard, Reports, Permissions, Attachment-Movement und der Reminder-Command (Push gemockt). Ausführen:

```bash
php artisan test --filter=Laser
```

### Startstand aus der Wartungsliste (Start im Hub 29.10.2026)

Bis zum Start wurde die Wartung weiter in der Google-Tabelle geführt; der erste Import endete am
11.06.2026, die Teile-Zuordnung im Hub war seitdem falsch (jedes Teil hing am Laser, an dem es
zuletzt gesehen wurde — 35-1949 hatte vier Handstücke). Entscheidung Jan, 25.10.2026: **nur der
Listen-Auszug ab 02.09.2026 ist die Grundlage**, der Altbestand wird geparkt.

**Herkunft (`source`) an `laser_maintenance_protocols` und `laser_errors`** (Migration
`2026_10_25_120000`): `null` = im Hub erfasst, `legacy` = Altbestand, `wartungsliste` = Startstand.
`MaintenanceProtocol` blendet `legacy` per globalem Scope `SCOPE_OHNE_ALTBESTAND` **überall** aus
(Dashboard, Akte, App, Berichte, Erinnerungen); zurückholen per
`withoutGlobalScope(MaintenanceProtocol::SCOPE_OHNE_ALTBESTAND)`. Alle Laser-Abfragen laufen über das
Modell — wer je `DB::table('laser_maintenance_protocols')` schreibt, muss `source` selbst filtern.

**Befehl** `laser:import-stand` (`App\Services\Laser\Import\MaintenanceListImporter`):

```bash
php artisan laser:import-stand                       # Trockenlauf mit Bericht
php artisan laser:import-stand --apply               # einspielen
php artisan laser:import-stand <csv> --korrekturen=<json> --apply
```

Standard-Dateien: `database/data/laser/wartungsliste-2026-10-23.csv` und
`database/data/laser/korrekturen-2026-10.json`. Der Lauf ist **wiederholbar** — er entfernt die
`wartungsliste`-Protokolle und -Fehler des vorigen Laufs und setzt den Stand neu; ein späterer
Auszug wird einfach mit neuer CSV eingespielt.

Ablauf in einer Transaktion (Trockenlauf = Rollback, Dateien werden erst nach dem Commit gelöscht):

1. Standorte: `H.K`/`HB.K`/`BS.K` heißen `H.Lager`/`HB.Lager`/`BS.Lager`, `BI.Lager` wird angelegt.
2. Altbestand parken (`source = legacy`: ohne Spezialistin, bis `altbestand_bis`).
3. Hub-Testdaten aus der Korrekturdatei löschen, die Braunschweiger Wartungen vom 22.10.2026 auf den
   richtigen Laser umhängen (jede Zeile wird gegen Laser und Datum geprüft), alle offenen
   Wartungs-Entwürfe verwerfen.
4. **Raum je Laser** = Raum seiner letzten Zeile, wenn dort zuletzt auch er stand; alle übrigen Laser
   → `zentrallager` (`IM_LAGER`), mit `STANDORT_BEWEGUNG` in der Historie.
5. **Teile**: erst alle lösen, dann montieren, was die **letzte Zeile mit Zählerstand** des Lasers nennt
   (leer = nicht montiert); Lagerbestand aus der letzten Zeile je `*.Lager`. Teile mit „5./6.“
   (muss getauscht werden / geht nicht) und alle Teile aus dem Auszug ohne aktuellen Platz →
   Zentrallager, `DEFEKT`. Teile nur aus dem Altbestand → Zentrallager, Zustand unverändert.
6. Ein Protokoll je Zeile mit Maschine (`source = wartungsliste`), KW aus dem Datum, Kürzel über
   `kuerzel` auf Hub-Konten (unbekannte Kürzel als Text im Kommentar), Chiller-Fluid = Untergrenze
   von „1-2“/„3-5“, beide Kommentarspalten zusammen.
7. Fehler- und Sanduhr-Zähler → `laser_errors` mit Status `BEHOBEN` (nur Historie).

**Sicherungen:** Dieselbe Seriennummer an zwei Stellen am selben Tag ist ein **Konflikt** und
verhindert `--apply` (Auflösung über `zuordnung` in der Korrekturdatei); ebenso Hub-Wartungen nach
dem letzten Listen-Datum (sonst würde der Listen-Stand sie überschreiben, `--force` übergeht das).
Nummern mit dem Präfix eines anderen Teiltyps (MHP/RHP, VL, VS, 25A/25B) werden ignoriert und gemeldet.

**Pulse-Prüfung im Assistenten** (`MaintenanceWizardService::lastPulses`): Maschine = letztes
Protokoll **mit** Zählerstand; Handstück = letzter Wert **desselben** Handstücks (sonst dessen
`pulses_count`). Vorher blockierte nach einem Handstück-Tausch der Stand des alten Handstücks.

**Produktion:** wie jedes einmalige Command über Proxy und lokale Env (Wissen
`artisan-command-auf-prod-ausfuehren`), immer erst den Trockenlauf.

### Korrektur der Historie (Dezember 2026)

`laser:correct-history` setzt die am 27.12.2026 mit dem Laser-Techniker abgeglichenen Seriennummern und Räume
richtig, im heutigen Einbau **und** in den Wartungen seit dem Tausch. 35-3150 und 35-3151 waren in der Wartungsliste
vertauscht: BI.03 ist 35-3151, BS.02 ist 35-3150, Wartungen und Fehler der Räume wandern mit. Der alte Wert bleibt mit
Quelle in `corrections` und in der Historie. Ohne `--apply` zeigt der Befehl nur die Vorschau; ein zweiter Lauf ändert
nichts mehr. Danach `laser:align-inventory` (doppelte Artikel, Material-Verknüpfungen) und
`inventory:fill-part-numbers` (Teilenummern), beide ebenfalls erst als Vorschau.

### Migration der Altdaten (CSV-Import, seit 29.10.2026 geparkt)

!!! warning "Nicht mehr ausführen"
    `laser:import-history --fresh` leert alle Laser-Tabellen. Seit dem Start im Hub gilt der
    Startstand aus `laser:import-stand`; die Protokolle dieses Imports tragen `source = legacy`
    und sind ausgeblendet.

Die historischen Wartungsdaten (~2.225 Zeilen, Zeitraum 2022–2025) wurden über das Artisan-Command `laser:import-history` importiert.

```bash
php artisan laser:import-history \
  --fresh \
  "/pfad/zur/datei.csv"
```

`--fresh` löscht alle bestehenden Laser-Tabellen-Inhalte vor dem Import (TRUNCATE).

**Import-Ergebnis:**
- 18 Standorte (`laser_locations`)
- 16 Laser (`lasers`)
- 114 Anbauteile (`laser_attachments`)
- 1.928 Wartungsprotokolle (`laser_maintenance_protocols`)

**CSV-Mapping:**

| CSV-Spalte | DB-Feld | Hinweis |
|---|---|---|
| Maschine | `lasers.top_unit_serial` | Nur Zeilen mit „35-"-Prefix |
| Datum | `datum` | Format TT.MM.JJJJ |
| Raum | `laser_locations.code` | Alle Räume werden als Standorte angelegt |
| Pulses Maschine | `pulses_maschine` | Tausender-Punkt wird entfernt |
| FLOW (LMP) | `flow_lmp` | Komma → Punkt |
| Handstück/Kopf/Skintel REFERENZ | `*_serial` | Uppercase-Normalisierung |
| Status `1./2./3./4.` | `Zustand`-Enum | 1./2.=GUT, 3.=KLEINE\_RISSE, 4.=GROSSE\_RISSE |
| Z.*- und *.Lager-Räume | `Betriebsstatus::IM_LAGER` | Für Laser-Betriebsstatus |

**Bekannte Besonderheiten:**
- Keine Center-Unit, Bottom-Unit, Power Supply, Pumpe in den Altdaten
- `vsn1n15004` → `VS1N15004`, `RHPF100011` → `RHPF10011` (Tippfehler-Korrekturen)
- `MHPJ24013` in Laserkopf-Groß-Spalte → als Handstück importiert
- `VL3J25002` taucht als Laserkopf groß und klein auf → Unique-Constraint auf `(serial, typ)` geändert (Migration 100019)
- Techniker-Kürzel nicht auf User gemappt (`laser_specialist_user_id = NULL`)

**Nötige Schema-Änderungen vor Prod-Import** (Migrationen 100018 + 100019):

```sql
-- Migration 100018: laser_components.laser_id nullable + aktueller_standort_id
ALTER TABLE `laser_components`
  DROP FOREIGN KEY `laser_components_laser_id_foreign`,
  MODIFY COLUMN `laser_id` BIGINT UNSIGNED NULL,
  ADD CONSTRAINT `laser_components_laser_id_foreign`
    FOREIGN KEY (`laser_id`) REFERENCES `lasers`(`id`) ON DELETE CASCADE,
  ADD COLUMN `aktueller_standort_id` BIGINT UNSIGNED NULL AFTER `laser_id`,
  ADD CONSTRAINT `laser_components_aktueller_standort_id_foreign`
    FOREIGN KEY (`aktueller_standort_id`) REFERENCES `laser_locations`(`id`) ON DELETE SET NULL;

-- Migration 100019: laser_attachments Unique serial → (serial, typ)
ALTER TABLE `laser_attachments`
  DROP INDEX `laser_attachments_serial_unique`,
  ADD UNIQUE KEY `laser_attachments_serial_typ_unique` (`serial`, `typ`);
```
