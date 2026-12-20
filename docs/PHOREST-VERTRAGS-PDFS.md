# Altverträge als PDF aus Phorest

> **Status:** Hub-Seite gebaut (18.12.2026), Abzug aus Phorest läuft  
> **Artisan-Command:** `phorest:import-form-documents`  
> **Tabelle:** `phorest_form_documents`

## Für Endanwender

Verträge, die von 2023 bis zum Hub-Start in Phorest unterschrieben wurden, liegen dort als
ausgefülltes Formular („2. Lastschrift + Behandlungsvertrag“ und viele Varianten davon). Der Hub
übernimmt diese Formulare **als PDF in der Fassung, die Phorests Knopf „Drucken“ ausgibt**. Kundinnen
kennen ihren Vertrag in genau dieser Form.

Die PDFs stehen an denselben Stellen wie die Vertrags-PDFs aus dem Hub, gekennzeichnet mit der
Marke **„Phorest“**:

- **Vertrag → Übersicht:** Hat ein Vertrag kein Hub-Formular, öffnet „Vertrag herunterladen“ das
  Phorest-PDF.
- **Kundenakte → Dokumente** (Web und App): Alle übernommenen Formulare der Kundin stehen dort, auch
  die Zusätze (abweichender Kontoinhaber, Erlaubnis bei Minderjährigen …).

Sehen darf sie, wer auch die Hub-Vertrags-PDFs sehen darf (Recht `view_form_submissions`).

## Für Entwickler

### Warum ein Abzug über die Weboberfläche

Phorests Third-Party-API kennt **keinen** Endpunkt für ausgefüllte Formulare oder Dokumente
(geprüft 18.12.2026, API 1.51.0; nur `consultation-link` für noch auszufüllende Formulare). Die
Weboberfläche `my.phorest.com` nutzt dagegen zwei interne Abfragen:

| Zweck | Abfrage |
|---|---|
| Formularliste je Kundin | `POST https://api-gateway-eu.phorest.com/api-facade/graphql`, Operation `ConsultationForms(clientId, first, after)`; `after` ist der Base64-Offset (`"MA=="` = 0), Kanten haben **kein** `cursor`-Feld |
| Formular-Inhalt | `GET …/consultation-service/business/{businessId}/client/{clientId}/forms/{formId}` (+ `/details` mit `branchName`, `visitDate`, `serviceName`) |
| Ansicht | `https://my.phorest.com/a/{accountId}/clients/{clientId}/form/app/{formId}`; das Formular steckt in einem iframe von `app.phorest.com/…/consultations/forms/{formId}` |

Der Knopf „Drucken“ ruft nur `window.print()` im iframe auf — Phorest speichert **kein** PDF. Der
Abzug übernimmt deshalb das gerenderte HTML des iframes (ohne Skripte, mit `<base>`), lädt es in
eine leere Seite und druckt es per Chromium `Page.printToPDF` mit Druck-Medien (A4,
`printBackground: false`). Ergebnis: dieselbe Druckfassung, inklusive Unterschrift (Data-URI).

Die Phorest-Anmeldung kommt aus einem sichtbaren, von Jan angemeldeten Browser (Profil lokal);
Zugangsdaten und Token werden nicht gespeichert. `app.phorest.com` lässt sich nicht direkt
aufrufen (braucht den Boot-Token der äußeren Seite) — immer über `my.phorest.com` gehen.

### Ablauf

1. **Titelsammlung:** für alle Kundinnen mit Vertrag oder Phorest-Paket ab 2023 die Formularliste
   holen (nur lesen). Ergebnis: alle vorkommenden Formulartitel mit Anzahl — die Titel wurden über
   die Jahre oft umbenannt.
2. **Auswahl:** Jan legt fest, welche Titel Verträge (`contract`) und welche Zusätze (`addon`) sind.
3. **Abzug:** je ausgewähltem Formular PDF + eine Zeile in `manifest.jsonl`
   (`formId, clientId, kind, title, visitDate, completedAt, branchId, branchName, staff, staffId,
   notes, file, size, pages`). Wiederaufnehmbar.
4. **Übernahme:** `gcloud storage`/Befehl lädt die PDFs in den privaten Bucket und legt die Zeilen an:

```bash
php artisan phorest:import-form-documents manifest.jsonl --files-dir=<ordner> --dry-run
php artisan phorest:import-form-documents manifest.jsonl --files-dir=<ordner>
```

### Zuordnung zum Vertrag

1. **Mandatsreferenz** aus der Phorest-Notiz (`M-REF: 6323-HB.000163`). Verglichen wird nur über
   Buchstaben und Ziffern — Phorest schreibt `6323-HB.000163`, der Altimport `6323-HB000163`.
   Gesucht wird in `contracts.contract_number`, `client_mandates.mandate_reference` und
   `contract_mandates.mandate_reference`.
2. **Kundin + Datum:** Vertrag derselben Phorest-Kundin mit `signed_at` am Formular-Tag, sonst der
   nächste innerhalb ±7 Tagen.
3. Sonst bleibt `contract_id` leer: Das PDF steht dann nur in der Kundenakte.

Der Import ist wiederholbar (Schlüssel `phorest_form_id`). Von Hand gesetzte Zuordnungen
(`match_method = manual`) überschreibt er nicht.

### Datenmodell `phorest_form_documents`

| Spalte | Bedeutung |
|---|---|
| `phorest_form_id` | Phorest-Formular-ID (eindeutig) |
| `phorest_client_id` | Phorest-Kunden-ID |
| `contract_id` | zugeordneter Vertrag oder `null` |
| `kind` | `contract` oder `addon` |
| `title`, `visit_date`, `completed_at` | Formulartitel, Besuchstag, abgeschlossen am (Ortszeit) |
| `branch_id`, `branch_name`, `staff_name`, `phorest_staff_id` | Institut und Mitarbeiterin laut Phorest |
| `consultation_notes`, `mandate_reference` | Phorest-Notiz und daraus gelesene Mandatsreferenz |
| `match_method` | `mref`, `date`, `manual` oder `null` |
| `disk`, `file_path` | `gcs-private`, `phorest-forms/{clientId}/{formId}.pdf` |

### Endpunkte und Oberfläche

| | |
|---|---|
| `GET /hub/phorest-documents/{id}/pdf` | PDF inline (`hub.phorest-documents.pdf`) |
| `GET /hub/phorest-documents/client/{clientId}` | Liste je Kundin (`hub.phorest-documents.client`) |

Beide hinter `can:view_form_submissions`, wie `hub.forms.submission.pdf`. Die Liste ist bewusst
**nicht** in `/api/forms/submissions/client/{id}` gemischt: Terminansicht und App prüfen darüber
Pflichtformulare (z. B. SEPA-Mandat), Phorest-PDFs dürfen das nicht beeinflussen.

- Web: `contracts/v2/partials/tab-overview.blade.php` (Knopf, wenn kein `formSubmission`),
  `clients/partials/documents.blade.php` (zweite Liste in der Dokumenten-Karte), Marke
  `<x-phorest-mark />` / `.phorest-mark-glattt`.
- App: `ClientDocumentsTab` lädt den zweiten Endpunkt dazu (`ClientPhorestDocument`), Tipp öffnet
  das PDF in QuickLook. Ältere App-Versionen zeigen die Einträge nicht, brechen aber nicht.
- Modell: `Contract::phorestDocuments()`, `Contract::phorestContractDocument()`.

### Fallstricke

- Die PDFs enthalten IBAN und Unterschrift: nur im privaten Bucket, nie in Logs oder Tickets.
- `updatedAt` aus GraphQL ist Ortszeit ohne Zone, der REST-Inhalt liefert UTC mit `Z`.
- Viele Formulare tragen keine Mandatsreferenz; die Datumszuordnung ist der Regelfall.
- Chromium übernimmt den Seitentitel der Phorest-Weboberfläche („PhorestDesktop“) als PDF-Titel.
  Der Hub setzt beim Ausliefern „Formular – Kundin – Datum“ per inkrementeller PDF-Aktualisierung
  (`App\Support\PdfDocumentTitle`); die Dateien im Bucket bleiben unverändert.
- Der Abzug läuft unter Jans Phorest-Anmeldung — Phorest sieht viele Lese-Abfragen; geschrieben
  wird in Phorest nichts.

## Changelog

- **20.12.2026:** Import auf Prod: 13.695 PDFs (34 über Mandatsreferenz, 12.600 über Datum, 1.061 ohne
  Vertrag); Import lädt vorab und schreibt in Blöcken (vorher > 25 Min über den Proxy); PDF-Titel
  „Formular – Kundin – Datum“.
- **18.12.2026:** Hub-Seite (Tabelle, Import, Anzeige Web + App), Titelsammlung und Probe-Abzug.
