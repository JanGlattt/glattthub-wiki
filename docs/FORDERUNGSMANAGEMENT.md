# Forderungsmanagement

Geführter Mahnprozess vom ersten Zahlungsausfall bis zur Zwangsvollstreckung: Jeder säumige
Zahler wird als **Fall** geführt, der durch feste Stufen wandert — mit automatischen Einstiegen
(Rücklastschrift, Direktzahler, Mandatsentzug, offenes Kundenkonto), Schreiben per Zendesk und
als Brief-PDF, Online-Bezahlseite, Ratenzahlungsvereinbarungen und gerichtlichem Verfahren.
Ersetzt perspektivisch das [Schulden-Modul](SCHULDEN-MODULE.md) als Arbeitsoberfläche — die
Schulden-Listen bleiben vorerst als reine Datenansicht bestehen. Diese Seite beschreibt
**Absicht, Fachregeln (Einstiege, Wege, Mahnstufen, Fälligstellung, Salden), Datenmodell,
Services, Briefbogen, Mail-Rahmen, UI, Cron, Tests und Importe**; die Bedienung Schritt für
Schritt steht im Nutzerhandbuch. Spezifikation: Asana-Task „Forderungsmanagement" (User Story
mit Prozess-Visualisierung).

!!! nutzerhandbuch "Bedienung in der App: App 16 – Forderungen in der App"
    [https://hilfe.hub.glattt.com/app/16/](https://hilfe.hub.glattt.com/app/16/) — seit 27.09.2026
    ist das Forderungsmanagement auch nativ auf iPhone und iPad (Arbeitsliste, Bestand, Fallakte,
    Schreiben); Technik im Wiki `IOS-APP.md`, Abschnitt „Native Forderungen“.

!!! nutzerhandbuch "Bedienung: Serie „Forderungen" 1–6 im Nutzerhandbuch"
    [Forderungen 1 – Übersicht und Fall anlegen](https://hilfe.hub.glattt.com/forderungen/1/) ·
    [2 – Der Fall im Detail](https://hilfe.hub.glattt.com/forderungen/2/) ·
    [3 – Den Prozess führen](https://hilfe.hub.glattt.com/forderungen/3/) ·
    [4 – Zahlungen und Bezahllinks](https://hilfe.hub.glattt.com/forderungen/4/) ·
    [5 – Ratenzahlungsvereinbarung](https://hilfe.hub.glattt.com/forderungen/5/) ·
    [6 – Eskalation und Abschluss](https://hilfe.hub.glattt.com/forderungen/6/)

    Angrenzend: [Verträge 4 – Zahlungen nachtragen und korrigieren](https://hilfe.hub.glattt.com/vertraege/4/)
    (geplatzte Lastschrift ausgleichen), [Verträge 5 – SEPA-Einzug und Rücklastschrift](https://hilfe.hub.glattt.com/vertraege/5/)
    (Rücklastschrift anhängen), [Kundenverwaltung 4 – Vertrag, Zahlung & offene Forderungen](https://hilfe.hub.glattt.com/kundenverwaltung/4/)
    (Fälle im Kundenprofil), [Widerrufe 4 – Die Abwicklung](https://hilfe.hub.glattt.com/widerrufe/4/)
    (Abgabe ans Forderungsmanagement), [Betrieb 2 – Ein Institut pflegen](https://hilfe.hub.glattt.com/betrieb/2/)
    (Bankverbindung des Standorts)
    und [Berichte 10 – Schuldenbericht](https://hilfe.hub.glattt.com/berichte/10/).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Fachregeln](#fachregeln)
        - [Einstiege und Weiche](#einstiege-und-weiche)
        - [Mahnstufen je Weg](#mahnstufen-je-weg)
        - [RLS-Gründe](#rls-grunde)
        - [Versand, Schreiben und Fälligstellung](#versand-schreiben-und-falligstellung)
        - [Zahlungen, Kosten und Ratenzahlungsvereinbarung](#zahlungen-kosten-und-ratenzahlungsvereinbarung)
        - [Ruhend, RLS-Entscheid, Abschreiben, Notizen](#ruhend-rls-entscheid-abschreiben-notizen)
        - [Seiten und Einstiegspunkte](#seiten-und-einstiegspunkte)
        - [Rechte](#rechte)
    - [Online-Bezahlseite](#online-bezahlseite-sharedpaytoken)
    - [Datenmodell](#datenmodell-migration-2026_08_09_100000_create_receivables_tables)
    - [Services](#services-appservicesreceivables)
    - [E-Mail-Rahmen](#e-mail-rahmen-emailsdunning-message)
    - [UI](#ui)
    - [Cron](#cron)
    - [Statistik](#statistik)
    - [Tests](#tests)
    - [Import der Bestandsliste](#import-der-bestandsliste-excelcsv)
    - [Prüfliste](#prufliste-excel-raus-korrigierte-excel-wieder-rein)
    - [Import der Bestands-RZV-Liste](#import-der-bestands-rzv-liste-ratenzahlungen-sheet)
    - [Offen / Nachgang](#offen-nachgang)

---

## Für Anwender — Überblick

**Was das Modul leistet und warum.** Vor dem Modul lebte das Mahnwesen in einer über Jahre
gewachsenen Excel-Liste; Beträge, Stufen und Fristen waren nicht verlässlich, Fälle blieben
liegen. Im Hub ist jeder säumige Zahler ein **Fall**, der in der Regel an einem Vertrag hängt
(Ausnahme: offenes Phorest-Kundenkonto) und durch feste Stufen wandert — je Stufe gibt es genau
**eine nächste Aktion**, die der Hub vorschlägt und mit fertigen Schreiben unterlegt. Nichts
bleibt liegen: Ist eine Frist abgelaufen, erscheint der Fall in der Arbeitsliste **„Zu
erledigen"**; Fälle, bei denen nur ein Zahlungseingang zu prüfen ist, stehen getrennt davon.
Fälle entstehen **von selbst** — aus einer Rücklastschrift, einem unbezahlten Direktzahler-
Vertrag, einem entzogenen SEPA-Mandat oder einem seit zwei Wochen offenen Kundenkonto — oder
werden von Hand angelegt.

**Grundsätze, die überall gelten:**

- **Ein Kunde, ein Fall.** Läuft für einen Kunden bereits ein Fall, wird kein zweiter eröffnet;
  neue Forderungen fließen in den bestehenden ein — sonst bekäme der Kunde zwei Schreiben über
  teils dasselbe Geld.
- **Zwei Wege nach der ersten Rücklastschrift:** der **sanfte Weg** (Erinnerungen per E-Mail,
  Beobachtung des nächsten Einzugs, zuletzt Anhängen der geplatzten Rate ans Planende) und der
  **harte Weg** ab über 50 € Altschulden (Erinnerung über alle Schulden, SEPA pausiert,
  postalische Mahnungen, Fälligstellung der Restsumme). Am Ende des harten Wegs steht die
  **250-€-Weiche**: darunter abschreiben, darüber gerichtliches Mahnverfahren.
- **Der Hub schreibt, das Büro entscheidet.** Automatisch sind nur Fall-Eröffnung, die
  10-€-RLS-Gebühr und Fristen. Jedes Schreiben wird vor dem Versand in echter Optik geprüft
  und kann bearbeitet werden; Fälligstellung, Neustart nach einer weiteren Rücklastschrift,
  Ruhendstellen und Abschreiben sind bewusste Entscheidungen — eine neue Rücklastschrift
  mitten im Prozess eskaliert nie von allein.
- **Jedes Schreiben ist ein Nachweis.** Der versendete Text hängt als Snapshot am
  Verlaufseintrag; Absenderin ist immer die Labrado & Schlüter GmbH, das Institut ist nur der
  Bezug, seine Bankverbindung steht auf jedem Schreiben. E-Mails gehen als Zendesk-Ticket
  raus, Briefe als PDF zum Ausdrucken; beide tragen einen Bezahl-Button bzw. QR-Code zur
  Online-Bezahlseite (Betrag fixiert, kein SEPA).
- **Beträge werden nie doppelt gefordert.** Salden werden an genau einer Stelle gerechnet;
  angehängte, noch im Einzug laufende Raten werden aus Schreiben und Bezahllinks
  herausgerechnet, bis die Restsumme fällig gestellt ist. Zahlungen verrechnen sich nach
  § 367 BGB: erst Kosten, dann Zinsen, zuletzt Hauptforderung.
- **GoCardless wird nur manuell angefasst** — auch beim Anlegen von RZV-Raten oder eines
  Mandats aus dem Fall heraus ist es ein bewusster Klick, nie ein Automatismus.

**Zustände eines Falls in Prosa:** Ein Fall ist *aktiv* und liegt entweder **zur Erledigung**
vor (Schreiben oder Entscheid steht an), **zur Zahlungsprüfung** (RZV-Rate, angehängte
Lastschrift), **wartet** (Frist läuft) oder **ruht** (geparkt, beim Anwalt, wartend — mit
optionaler Wiedervorlage). Mit einer Ratenzahlungsvereinbarung steht er in **„RZV läuft"**; im
**gerichtlichen Bereich** trackt der Hub Mahnbescheid, Vollstreckungsbescheid und
Zwangsvollstreckung. Geschlossen wird ein Fall als *bezahlt*, *RZV erfüllt*, *angehängte Serie
eingezogen* oder *abgeschrieben (WNB)*.

**Wo was erledigt wird** — die Anleitung nennt Felder, Modale und Folgewirkungen:

| Vorgang | Anleitung |
|---|---|
| Arbeitsliste und Prozess-Board lesen, woher Fälle kommen, Fall ohne Vertrag anlegen, gerichtliche Fälle | Forderungen 1 |
| Forderungsaufstellung, Seitenspalte, Anschrift korrigieren, Verlauf und Zahlungen lesen | Forderungen 2 |
| Stufen des Prozesses, nächsten Schritt ausführen, Gesamtsumme fällig stellen, RLS-Entscheid, Schritt extern erledigt nachtragen | Forderungen 3 |
| Zahlungseingang erfassen und stornieren, Sammel-Bezahllink, SEPA pausieren/fortsetzen, Kostenposition | Forderungen 4 |
| Ratenzahlungsvereinbarung festhalten, Zahlungsplan ändern, laufende RZV verfolgen | Forderungen 5 |
| 250-€-Weiche, gerichtliches Mahnverfahren, Fall ruhend stellen, abschreiben und abschließen | Forderungen 6 |
| Geplatzte Rate am Vertrag ausgleichen, Rücklastschrift anhängen | Verträge 4, Verträge 5 |
| Fälle einer Kundin im Profil | Kundenverwaltung 4 |
| Abgabe aus dem Widerruf ans Forderungsmanagement | Widerrufe 4 |
| Bankverbindung des Instituts pflegen | Betrieb 2 |
| Schulden-Listen und Schuldenbericht | Finanzen 1, Berichte 10 |

---

## Für Entwickler

### Fachregeln

Die Regeln, nach denen Fälle entstehen, wandern und enden — die Bedienung dazu steht in der
Serie „Forderungen". Beträge sind in Cents, Fristen in Kalendertagen.

#### Einstiege und Weiche

Vier Einstiege eröffnen Fälle **automatisch** (`DebtCaseIntakeService`):

1. **Rücklastschrift (RLS)**: Platzt eine GoCardless-Lastschrift, entsteht der
   Fall von selbst. Automatisch werden **10 € RLS-Gebühr** gebucht. Hatte der
   Kunde zum Zeitpunkt bereits **über 50 € Altschulden** (über alle Verträge),
   startet der **harte Weg**, sonst der **sanfte Weg**. Solange der Fall noch in
   Stufe „Neu" steht (kein Schreiben raus), wird die Weiche bei jedem
   `nextAction()` neu geprüft (`DebtCaseActionService::refreshPathIfUnstarted()`):
   Sind die Altschulden inzwischen beglichen (Zahlung verbucht, Rate als bezahlt
   vermerkt), rutscht der Fall auf „sanft" und die Timeline bekommt eine Notiz
   (Fall BI006504, 21.10.2026 — vorher blieb er hart und zog die Vorlage „alle
   offenen Schulden / SEPA gestoppt"). Als Altschuld zählt eine geplatzte Rate nur,
   solange ihre Forderung offen ist: Wurde der Fall ihres Vertrags nach der
   Fälligkeit **erledigt geschlossen** (bezahlt, abgeschrieben, angehängt beglichen)
   und läuft dort kein neuer Fall, bleibt sie außen vor
   (`DebtCaseIntakeService::hasOldDebtsAboveThreshold()`, seit 15.11.2026). Die Rate
   selbst behält den Status „failed" — bei H004794 schickte die beim Downgrade
   abgeschriebene Rate des Vorgängervertrags die erste Rücklastschrift des
   Nachfolgers auf den harten Weg. Ausgenommen sind reaktivierte Fälle
   (`case_resumed`) und Fälle ab der zweiten RLS: dort ist „hart" eine bewusste
   Eskalation.
2. **Direktzahler**: Vertrag mit Direktzahlung, Abschluss über 28 Tage her,
   nicht bezahlt → Fall in Stufe „Kontaktaufnahme" (täglicher Prüflauf 07:15).
3. **SEPA-Mandatsentzug**: Entzieht der Kunde (oder seine Bank in seinem Auftrag) das Mandat,
   wird die Restsumme fällig und ein Fall mit Gesamtforderung eröffnet.
   Seit 08/2026 kann dieser Einstieg auch **bewusst aus dem Widerruf-Prozess**
   ausgelöst werden: Beim manuellen Mandats-Storno auf der Widerruf-Detailseite
   entscheidet das Büro per Häkchen, ob zugleich ein Fall über die Restsumme
   entsteht (Stornos über unsere eigene API eröffnen weiterhin **nie**
   automatisch einen Fall); seit 07.09.2026 zusätzlich über den Knopf „Ans
   Forderungsmanagement abgeben" der Widerruf-Seite (siehe [UI](#ui) und
   [WIDERRUFE-MODULE.md](WIDERRUFE-MODULE.md)).
4. **Offenes Kundenkonto (Flex-Zahler)**: Kunden ohne Vertrag — sie buchen
   einzelne Flex-Behandlungen — hinterlassen ihre Schuld auf dem
   **Phorest-Kundenkonto**. Der Hub spiegelt diese Kontostände täglich und
   eröffnet einen Fall, sobald ein Saldo **mindestens 20 €** beträgt und
   **14 Tage** ununterbrochen offen steht (täglicher Prüflauf 07:30).

!!! note "Ein Kunde, ein Fall"
    Läuft für den Kunden bereits ein Fall (z. B. aus einer Rücklastschrift),
    wird **kein zweiter** eröffnet. Der Kontostand erscheint stattdessen als
    Hinweis oben auf der Fall-Detailseite — sonst bekäme der Kunde zwei
    Schreiben über teils dasselbe Geld. Ein Mandatsentzug bei laufendem Fall
    stuft den bestehenden Fall auf die Restsumme hoch (Verlaufseintrag
    „Gesamte Restsumme fällig gestellt").

**Fall zu einer geplatzten Rate von Hand (seit 18.11.2026):** Kam eine Rücklastschrift nie
sauber über den Webhook an, steht die Rate im Zahlplan auf „geplatzt“, aber ohne Fall
(H004635: GoCardless-IDs aus einem Testlauf, die Novemberrate hatte keinen Fall). Der
Zahlungen-Tab des Vertrags zeigt dann an der Zeile **„Forderungsfall eröffnen“** (Recht
`manage_receivables`, `POST /hub/contracts/{contract}/payments/{payment}/open-case`,
`ContractController::openDebtCaseForPayment()`). Der Knopf ruft
`DebtCaseIntakeService::handleBouncedPayment()` auf, also denselben Weg wie der Webhook:
10 € RLS-Gebühr, 50-€-Weiche, laufender Fall wird fortgeschrieben. Angeboten wird er nur bei
geplatzten Raten ohne je RLS gebuchte Gebühr (`debt_cost_items.source_payment_id`, auch
gelöschte); die Menge wird für alle Raten in einer Abfrage bestimmt.

**Kundenkonto-Fall von Hand:** Die 20-€/14-Tage-Regel greift bewusst nicht sofort. Für alles
darunter oder für eilige Fälle gibt es auf der Übersichtsseite den Button
**„Kundenkonto-Fall"** (Recht `manage_receivables`). Das Modal hat seit 28.08.2026 **zwei
Modi**:

- **Offene Kundenkonten:** zeigt **alle** Kunden mit offenem Phorest-Kundenkonto
  mit Betrag, Standort und Beobachtungsdauer; die Zeile übernimmt den Betrag, der
  sich vor dem Anlegen noch korrigieren lässt.
- **Kunde frei wählen:** beliebigen Kunden über die Kundensuche wählen und
  Betrag + Vermerk **frei erfassen** — für Forderungen, die außerhalb von
  Verträgen und Kundenkonto entstehen (z.B. ein in Rechnung gestellter,
  nicht wahrgenommener Termin; Anlass war Fall OS001031). Der Verlauf
  dokumentiert solche Fälle als „Forderung von Hand eingebucht".

**Direktzahler hinter dem Kundenkonto (seit 11.12.2026, BI007587 und BI007592):** Beim
Abschluss eines Direktzahler-Vertrags bucht der Hub die Vertragssumme als Schuld auf das
Phorest-Kundenkonto (`PhorestContractPurchaseService`). Kassiert das Institut danach als
normalen Verkauf statt auf das Kundenkonto, bleibt der Saldo stehen und wird nach 14 Tagen ein
Fall, obwohl bezahlt ist. Die Kassenbuchung sieht der Hub nicht.
`DebtCaseIntakeService::directContractBehindAccount()` findet deshalb einen passenden Vertrag
(Direktzahlung, aktiv oder abgeschlossen, höchstens 90 Tage vor dem Fall, Vertragssumme
zwischen Saldo und doppeltem Saldo); beim automatischen Eröffnen schreibt der Intake einen
Verlaufseintrag „Hinweis: Der Betrag passt zum Direktzahler-Vertrag …", die Fallseite zeigt
bei aktivem Fall die Warnung „Vermutlich schon bezahlt" mit Link zum Vertrag, und die
Fall-Antwort (`/hub/receivables/{case}/data`) trägt `direct_contract_hint`. Der Hub
entscheidet nichts: Das Büro prüft in Phorest, bucht den Saldo aus und schreibt den Fall ab.

Der Betrag wird beim Anlegen **eingefroren** (`account_principal_cents`) — eine Behandlung,
die der Kunde danach bucht, erhöht die laufende Mahnung nicht mehr (sonst stimmte der Betrag
im bereits versendeten Schreiben nicht). Weicht der aktuelle Kontostand später ab, zeigt der
Hinweis oben auf der Fall-Detailseite beide Zahlen.

#### Mahnstufen je Weg

Übersicht der Wege — Kanal und Frist je Stufe (Fristen kommen aus der Vorlage,
`DunningMessageService::TEMPLATE_DEADLINE_DAYS`; Aktions-Katalog in
`DebtCaseActionService::nextAction()`):

| Weg | Einstieg / Bedingung | Stufen (Kanal, Frist) | Nach der letzten Mahnung |
|---|---|---|---|
| **Sanft** | RLS, Altschulden ≤ 50 € | 1. Zahlungserinnerung (E-Mail, 7 T) → 2. Zahlungserinnerung + Androhung Terminabsage (E-Mail, 7 T) → Monitoring (nächster Einzugstermin + 3 + 10 T; nur beim ersten Ausrutscher) → letzte Mahnung per Post `letter_final_soft` (10 T, kündigt das Anhängen an) | Rate ans Planende anhängen (keine Gebühr); Gesamtsumme fällig gestellt oder Nicht-RLS-Einstieg → 250-€-Entscheid |
| **Sanft, Neustart nach 2. RLS** (seit 09.09.2026) | RLS-Entscheid „von vorne" | 1. + 2. Zahlungserinnerung (E-Mail, je 7 T; nur nicht angehängte Forderungen) → **kein** Monitoring → 1. Mahnung (Post, 10 T) → letzte Mahnung (Post, mit/ohne Fälligstellung) | anhängen bzw. 250-€-Entscheid |
| **Hart** | RLS, Altschulden > 50 € (oder harter Neustart) | Zahlungserinnerung über alle offenen Schulden + SEPA pausieren (E-Mail, 7 T) → 1. postalische Mahnung (10 T) → letzte Mahnung `letter_postal_final` über die gesamte Restsumme (Post, 14 T; Fälligstellung Standard ab 2 RLS) | 250-€-Entscheid: ≤ 250 € abschreiben (WNB), > 250 € gerichtliches Mahnverfahren. Ohne Fälligstellung stattdessen `letter_final_soft` (10 T) → Rate anhängen |
| **Mandatsentzug** | Webhook (`origin` bank/customer, **nicht** bei bankseitiger Ursache — siehe unten), Widerruf-Storno mit Häkchen, Abgabe aus dem Widerruf | E-Mail-Anmahnung der Restsumme (7 T; i. d. R. extern durch den Kundenservice → als „extern erledigt" nachtragen) → **direkt** letzte Mahnung per Post über die Restsumme (keine 1. Mahnung dazwischen) | 250-€-Entscheid |
| **Direktzahler** | Direktzahlung, ≥ 28 Tage nach Abschluss unbezahlt | Start in Stufe „Kontaktaufnahme"; Forderungsbasis ist der Vertragsrest, „Rate anhängen" entfällt | 250-€-Entscheid |
| **Kundenkonto (ohne Vertrag)** | Saldo ≥ 20 € seit 14 Tagen, oder manuell | 1. Zahlungserinnerung (E-Mail) → 2. Zahlungserinnerung (E-Mail) → **direkt** 1. postalische Mahnung → letzte Mahnung; kein Monitoring, kein Anhängen (kein Zahlungsplan) | 250-€-Entscheid |
| **Gerichtlich** (eigener Bereich `area = judicial`) | 250-€-Entscheid > 250 € | Mahnbescheid → Widerspruch? → Vollstreckungsbescheid → Einspruch? → Zwangsvollstreckung → PfÜB/Gerichtsvollzieher; Zustelldatum je Bescheid setzt die 14-Tage-Frist als Wiedervorlage | RZV holt den Fall zurück in die außergerichtliche Bearbeitung; geplatzte RZV-Rate zurück ins Verfahren |
| **RZV läuft** | Ratenzahlungsvereinbarung festgehalten | Wiedervorlage je Rate (`monitoring_until`; Karenz GoCardless +13 T, Überweisung +5 T) | alles bezahlt → Ausgang `rzv`; geplatzte GC-Rate → Vorlage „RZV geplatzt", keine Auto-Eskalation |

Beim Eintritt in den postalischen Mahnweg wird der Kunde **in Phorest archiviert** (Button,
Pflicht laut Prozess). Die Regeln im Detail:

- **Sanfter Weg**: 1. Zahlungserinnerung (E-Mail, 7 Tage) → 2. Zahlungserinnerung
  (+ Androhung Terminabsage, 7 Tage) → Monitoring (nächster Einzugstermin
  + 3 + 10 Tage) → letzte Mahnung per Post (10 Tage) → Rate ans Planende anhängen.
  **Seit 07.09.2026:** Sind am Vertrag noch weitere Rücklastschriften offen,
  legt das Anhängen einer Rate den Fall **nicht** in die Beobachtung — der
  Mahnprozess für die übrigen RLS läuft weiter, der neue Einzug wird nur aus
  den Schreiben herausgerechnet. Wird eine beobachtete angehängte Rate durch
  eine Neuberechnung oder ein Neuladen des Zahlplans storniert, verlässt der
  Fall die Beobachtung und liegt sofort wieder vor (Stufe „Neu"), statt bis
  zum hinfälligen Einzugstermin zu warten.
  Die letzte Mahnung **kündigt das Anhängen an** („Zahlen Sie bis X, sonst
  hängen wir die geplatzte Lastschrift zzgl. der bereits angefallenen Gebühren
  ans Planende an" — Vorlage `letter_final_soft`, keine zusätzliche Gebühr
  beim Anhängen). Platzt die angehängte oder die nächste Lastschrift
  (**2. RLS in Folge**), liegt der Fall **zur Entscheidung** vor (siehe
  „Neue Rücklastschrift während laufender Bearbeitung").
  **Seit 09.09.2026 (Fall OS003354):** Startet der Fall nach dieser
  Entscheidung von vorne, folgt auf die 2. Zahlungserinnerung **kein
  Monitoring mehr** — bei der zweiten Rücklastschrift gibt es keinen
  nächsten Einzug abzuwarten. Stattdessen geht es in den **postalischen
  Mahnweg**: 1. Mahnung (10 Tage) → letzte Mahnung (mit oder ohne
  Fälligstellung per Checkbox) → anhängen bzw. 250-€-Entscheid. Das
  Monitoring bleibt dem ersten Ausrutscher vorbehalten (genau eine RLS am
  Fall).
  **Seit 28.08.2026:** Ist im sanften Weg die **Gesamtsumme fällig gestellt**
  oder ist es ein **Nicht-RLS-Einstieg** (Mandatsentzug/Direktzahler), führt
  „Rate anhängen" ins Leere — nach der letzten Mahnung steht dann wie im
  harten Weg der **250-€-Entscheid** an.
- **Mandatsentzug (Abgabe aus dem Kundenservice, seit 28.08.2026)**:
  E-Mail-Anmahnung der Restsumme (macht i.d.R. der Kundenservice — als
  „extern erledigt" nachtragen) → **direkt** letzte Mahnung per Post über die
  Restsumme (keine „1. Mahnung" dazwischen) → 250-€-Entscheid. Läuft am
  Vertrag bereits ein aktiver Fall, eröffnet der Mandatsentzug **keinen
  zweiten** — der bestehende Fall wird auf die **Restsumme hochgestuft**
  (Verlaufseintrag „Gesamte Restsumme fällig gestellt").
- **Sanfter Weg ohne Vertrag** (offenes Kundenkonto): 1. Zahlungserinnerung →
  2. Zahlungserinnerung → **direkt** 1. postalische Mahnung → letzte Mahnung →
  250-€-Entscheid. Monitoring und „Rate anhängen" entfallen: Es gibt keinen
  Zahlungsplan und keine Lastschrift, auf die man warten könnte.
- **Harter Weg**: Zahlungserinnerung über alle offenen Schulden + SEPA-Einzüge
  pausieren (7 Tage) → 1. postalische Mahnung (10 Tage) → letzte Mahnung über die
  **gesamte Restsumme** (14 Tage; Fälligstellung standardmäßig ab 2 RLS) →
  **250-€-Entscheid**: darunter abschreiben (WNB), darüber gerichtliches
  Mahnverfahren (`decide()`: **genau** 250,00 € wird abgeschrieben, erst darüber
  geht es gerichtlich weiter). Ob die Gesamtsumme fällig gestellt wird, ist seit
  08/2026 eine **sichtbare Checkbox im Versand-Modal** (siehe „Versand").
  **Ohne Fälligstellung (seit 24.08.2026):** Wird die letzte Mahnung bewusst
  nur über die einzelne Lastschrift verschickt (Checkbox abgewählt, z. B. eine
  RLS bei sonst laufendem Plan), zieht der Hub die
  **Einzel-Lastschrift-Vorlage** `letter_final_soft` (Frist 10 Tage, normaler
  Bogen statt Eskalations-Leiste) — und als Folgeschritt steht wie im sanften
  Weg **„Rate ans Planende anhängen"** an, nicht der 250-€-Entscheid. Damit
  ist die Angelegenheit erst einmal erledigt; eine weitere RLS reaktiviert den
  Fall über den RLS-Entscheid.
- **Gerichtliches Verfahren** (eigener Bereich): Mahnbescheid → Widerspruch? →
  Vollstreckungsbescheid → Einspruch? → Zwangsvollstreckung → PfÜB/Gerichtsvollzieher.
  Der Hub trackt Status, Aktenzeichen, Daten und Kosten — Anträge laufen außerhalb.
  Seit 28.08.2026 gibt es je Bescheid ein **Zustelldatum** („Mahnbescheid
  zugestellt", „Vollstreckungsbescheid zugestellt"): Mit der Zustellung beginnt
  die 14-tägige Widerspruchs- bzw. Einspruchsfrist — beim Speichern legt der Hub
  das Fristende als Frist (`deadline_at`, Seitenspalte „Frist nach Zustellung")
  auf den Fall. Werden beide Zustelldaten in einem Rutsch geändert, zählt das
  spätere Verfahrensstadium.
  **Wiedervorlage (seit 24.10.2026, Janine 15.10.2026):** Zusätzlich setzt das
  Zustelldatum eine **Wiedervorlage** 21 Tage nach Zustellung
  (`DebtJudicialProceeding::FOLLOW_UP_DAYS` = Frist plus eine Woche Postlauf,
  Spalte `debt_judicial_proceedings.follow_up_on`). Sie ist im Tab „Gerichtliches
  Verfahren" (Feld „Wiedervorlage am", Web und App) frei verschiebbar oder
  löschbar — ein ausdrücklich gesetztes Datum gewinnt immer über den Standard.
  Ist sie erreicht (`DebtCase::isJudicialFollowUpDue()`), wechselt der Fall in der
  Arbeitsliste von `judicial` nach **`todo`** („Wiedervorlage erreicht — nächster
  Schritt im Gerichtsverfahren", Badge „Wiedervorlage Gericht", ganz oben
  sortiert), `days_overdue` zählt ab der Wiedervorlage; die Gerichts-Tabelle der
  Übersicht bekommt die Spalte „Wiedervorlage" (fällige zuerst) und den Schalter
  „Nur fällige Wiedervorlagen", die Kennzahl „Gerichtliches Verfahren" nennt die
  fälligen darunter. **Erledigt** wird die Wiedervorlage automatisch, sobald der
  nächste Schritt eingetragen wird (eines der Felder in
  `DebtJudicialProceeding::NEXT_STEP_FIELDS` neu gesetzt oder Stufe gewechselt),
  oder durch Löschen des Datums; ein neues Zustelldatum setzt sie wieder. Ruhende
  Fälle (beim Anwalt) melden sich nicht. Der Tageslauf
  `receivables:check-judicial-follow-ups` (07:45) meldet jede erreichte
  Wiedervorlage **einmal** als Sammelmeldung an `manage_receivables` (Anlass
  `debt_cases.judicial_follow_ups_due`; `follow_up_notified_on` merkt den Stand,
  ein verschobenes Datum wird erneut gemeldet). Tests `JudicialFollowUpTest`,
  `JudicialServedDeadlineTest`.
  **RZV nach dem Verfahren (07.09.2026, Fall BI005097):** Schließt ein Kunde,
  der bereits im gerichtlichen Verfahren steht (z. B. nach PfÜB), eine
  Ratenzahlungsvereinbarung ab, wird der Fall **wieder außergerichtlich
  geführt** — er steht wie jeder Ratenzahler in der Spalte „RZV", seine Raten
  liegen zur Prüfung vor, das Badge „Gerichtliches Verfahren dokumentiert"
  zeigt die Vorgeschichte. Der Tab „Gerichtliches Verfahren" bleibt sichtbar
  und pflegbar. **Platzt eine RZV-Rate, kehrt der Fall automatisch in den
  gerichtlichen Bereich zurück** (die Vollstreckung wird fortgesetzt); eine
  Plananpassung der geplatzten RZV holt ihn wieder in die Ratenzahlung.
  Vorher blieb so ein Fall dauerhaft im Gerichts-Tab, tauchte in keiner
  Arbeitsliste auf und seine Raten wurden nie zur Prüfung vorgelegt.

#### RLS-Gründe

Der GoCardless-Grund jeder RLS wird gespeichert und in zwei Cluster übersetzt
(`DebtCaseIntakeService::clusterFor()`): **„aktiv widersprochen"** (Chargeback bzw. Bankcodes
MD01/MS02) und **„sonstige"** (keine Deckung, Konto gesperrt …). Für „aktiv widersprochen"
können eigene Vorlagen-Varianten hinterlegt werden (`dunning_templates`, Cluster vor allgemein).

#### Versand, Schreiben und Fälligstellung

- **E-Mails** werden aus Vorlagen gerendert, im Modal geprüft (Vorschau +
  optionaler Freitext) und per Klick als **Zendesk-Ticket** versendet —
  Antworten des Kunden laufen im Ticket auf. Sie gehen im **gestalteten
  Mail-Rahmen** raus (Kopfleiste mit Stufe und Bezug, offener Betrag und Frist,
  Bezahl-Button, Forderungsaufstellung, Bankverbindung) — das Gegenstück zum
  Briefbogen.
- **Postalische Mahnungen** erzeugt der Hub als **PDF** (Druck & Versand manuell).
  Jedes Schreiben nennt automatisch die **Bankverbindung des Instituts, in dem
  der Vertrag geschlossen wurde** (Pflege: Institut öffnen → Tab „Bankverbindung").
  Ohne Bankverbindung des Standorts bricht jeder Versand ab — Brief wie E-Mail.
- Der versendete Text wird als **Snapshot am Fall** gespeichert (Nachweis).
- **Fälligstellung nimmt angehängte Raten voll in die Forderung (09.09.2026,
  Fall H003435)**: Sobald die Gesamtsumme fällig gestellt ist, entfällt im
  Schreiben die Abzugszeile „Bereits im SEPA-Einzug (angehängte Raten)" —
  die Ratenzahlung ist damit beendet, pausierte oder angehängte Raten werden
  nicht mehr eingezogen und gehören in die Restforderung. Ohne
  Fälligstellung (Einzel-Lastschrift-Schreiben) bleibt der Abzug, damit der
  Kunde eine noch laufende angehängte Serie nicht doppelt zahlt.
- **Neustart hebt die Fälligstellung auf (seit 11.12.2026, H004096 und BS000990)**: Startet
  ein RLS-Fall von vorn, forderte die neue 1. Zahlungserinnerung bisher den ganzen
  Vertragsrest, weil `full_balance_due` aus der früheren letzten Mahnung stehen blieb
  (1.779,56 € statt 169,96 €). `DebtCase::liftFullBalanceOnRestart()` setzt das Kennzeichen
  mit Verlaufseintrag zurück — aufgerufen an drei Stellen: RLS-Entscheid „von vorn"
  (`resolveRlsDecision`), neue Rücklastschrift auf einem ruhenden Fall
  (`handleBouncedPayment`) und RZV-Ende mit Wiedereinstieg „Von vorn"
  (`endRzvAndResumeDunning`). „Im aktuellen Schritt weiter" und die späteren Wiedereinstiege
  (letzte Mahnung, Entscheid) lassen sie stehen. Nur Einstieg `rls`: Mandatsentzug,
  Direktzahler und von Hand eröffnete Fälle fordern immer den Rest. Die letzte Mahnung kann
  später erneut fällig stellen.
- **Fälligstellung ist eine sichtbare Wahl (08/2026)**: Bei postalischen
  Mahnungen an RLS-Fällen zeigt das Versand-Modal die Checkbox **„Gesamte
  Restsumme des Vertrags fällig stellen"** — vorbelegt nach der Standard-Regel
  (letzte Mahnung im harten Weg ab der zweiten RLS), aber in beide Richtungen
  übersteuerbar: Auch die letzte Mahnung des sanften Wegs kann die Gesamtsumme
  fordern, und eine bereits (automatisch) gesetzte Fälligstellung lässt sich
  vor dem Erzeugen wieder abwählen. Die Vorschau rechnet die
  Forderungsaufstellung sofort mit dem gewählten Stand; wirksam wird die Wahl
  mit dem Erzeugen des Schreibens (Verlaufseintrag). Kein Wahlrecht gibt es,
  wo die Forderungsbasis fest ist: Mandatsentzug/Direktzahler (immer
  Restsumme) und Kundenkonto (Saldo). **Bestandsimport-Fälle haben die Wahl
  seit 21.08.2026 ebenfalls**: Bei gesetzter Fälligstellung gilt der
  **dokumentierte Vertragsrest**; die geprüfte Import-Summe + neue RLS bleibt
  dabei die **Untergrenze** (`DebtCaseBalanceService::principalFor()`).
- **Dokumentierter Vertragsrest — eine Definition für alle Restsummen
  (09.09.2026, Fälle H004319 und BS000912):** `Contract::documentedRemainingCents()`
  = Vertragswert − verbuchte Geldeingänge − **manuell gepflegte** Altsystem-
  Einzüge (`legacy_collected_cents`, Vertragsseite → „Legacy-Wert") − die
  **Vor-Ort-Rate 1**, sofern sie keine eigene Zeile im Zahlplan hat
  (Bestandsverträge; gilt wie auf der Vertragsseite als bei der ersten
  Sitzung kassiert). Gilt für Mandatsentzug, Direktzahler-Fälle, Abgabe aus
  dem Widerruf (auch im Widerruf-Dialog angezeigt) und jede Fälligstellung —
  Bestandsimport-Fälle behalten die Import-Untergrenze. Der **rechnerische**
  Altsystem-Wert zählt bewusst nicht: Er unterstellt, alles Undokumentierte
  sei per Star Money eingezogen worden, und würde bei einem stornierten Plan
  die Forderung auf null setzen. Vorher fehlten Legacy-Wert und Rate 1: Der
  Hub forderte bei H004319 2.799,30 € statt 1.799,46 € und zeigte bei
  BS000912 nach dem Setzen des Legacy-Werts auf 0 plötzlich 2.159,46 € statt
  2.039,49 €. **Für das Büro:** Stimmt die Restsumme nicht, den Legacy-Wert
  am Vertrag pflegen (Summe der Star-Money-Einzüge ohne Rate 1).
- **Über den Fall bezahlte Raten zählen nur einmal (seit 18.11.2026, Bs000751):** Bei
  Fällen mit Restsumme als Hauptforderung sank beim Bezahlen über den Fall der Vertragsrest
  (Rate am Vertrag „bezahlt“) **und** der Fall bekam einen Eingang. Die Rate wurde doppelt
  abgezogen, bei Bs000751 schloss sich der Fall mit 0 €. Seitdem rechnet
  `DebtCaseBalanceService::settledThroughCaseSums()` diese Raten zur Hauptforderung zurück.
  Erkannt werden sie über die Zahlungsreferenz (Mollie-ID an Fall-Eingang und Rate) oder
  über den Spiegel (`source_contract_payment_id`, Komponente `rate`). Am 18.11.2026 waren in
  Prod vier Fälle betroffen (3021, 3027, 3030, 2949). Die beiden aktiven Fälle 3027 und
  3030 forderten je 119,97 € zu wenig.
- **Falscher Legacy-Wert macht den Rest zu null:** Der Legacy-Wert ist die Summe der
  Star-Money-Einzüge **ohne** Rate 1. Enthält er die Vor-Ort-Rate mit, zieht der Hub sie
  zweimal ab (einmal im Wert, einmal als undokumentierte Rate 1). Bei Bs000751 standen
  am 18.11.2026 neun statt acht Raten im Wert, deshalb galt die offene Novemberrate als
  bezahlt.
- **Vorlagen-Weiche der letzten Mahnung (24.08.2026)**: Die Vorlage folgt dem
  Forderungsumfang. Mit Fälligstellung der Gesamtsumme bleibt es bei
  `letter_postal_final` (Eskalations-Bogen, 14 Tage). **Ohne** Fälligstellung
  (Checkbox abgewählt bzw. Standard-Regel greift nicht) zieht der Hub
  automatisch `letter_final_soft` — der Text fordert dann nur die offenen
  Positionen an, Frist 10 Tage, normaler Bogen. Vorher zog auch die
  Einzel-Lastschrift-Mahnung die Gesamtsummen-Vorlage, deren Text die gesamte
  restliche Vertragsforderung fällig stellte (Bug, Rückmeldung des Büros
  24.08.2026). Umsetzung: `DebtCaseActionService::effectiveTemplateKey()`, greift in
  `generateLetter()`, `markActionDoneExternally()` und der Modal-Vorschau.
- **Anschrift korrigieren (24.08.2026)**: Im Versand-Modal postalischer
  Mahnungen steht neben der Anschrift **„Anschrift korrigieren …"** — Straße,
  Zusatz, PLZ und Ort werden aus Phorest vorbelegt, die Korrektur wird in die
  **Phorest-Stammdaten** zurückgeschrieben (kompletter Datensatz samt
  `version`, wie beim Archivieren) und die Vorschau lädt die Adresse live neu.
  Jede Korrektur steht als Notiz im Fall-Verlauf. Endpoints:
  `GET/POST /hub/receivables/{case}/client-address` (Recht `manage_receivables`).
- **Schreiben verwerfen & Schritt zurücksetzen (24.08.2026)**: Ist ein
  Mahn-PDF erzeugt, aber **nie rausgegangen** (z. B. defekter QR-Code), lässt
  sich das **jüngste** Post-Schreiben im Verlauf verwerfen (Button am
  Schreiben-Eintrag, Pflicht-Grund) — solange der Fall noch auf der Stufe
  dieses Schreibens steht. Das setzt die Stufe auf die Vorstufe zurück
  (sanfter Weg: zurück ins Wartefenster, sofort fällig), storniert den
  Bezahllink des Schreibens (ein doch gedrucktes Exemplar läuft auf „Link
  nicht mehr gültig") und nimmt eine durch genau dieses Schreiben ausgelöste
  Fälligstellung zurück. Der Eintrag bleibt als Nachweis stehen (Status
  „verworfen"). Versendete E-Mails und extern nachgetragene Schritte sind
  beim Kunden und lassen sich **nicht** zurückholen.
  Umsetzung: `DebtCaseActionService::discardGeneratedLetter()` /
  `discardableLetter()`, Route
  `POST /hub/receivables/{case}/messages/{message}/discard`.
- **Schritt extern erledigt nachtragen (08/2026)**: Wurde das anstehende
  Schreiben außerhalb des Hubs erstellt/versendet (z. B. Mahnung von Hand zur
  Post gegeben), trägt „Schritt extern erledigt nachtragen" in der
  Aktionen-Karte den Schritt mit **Datum und Pflicht-Vermerk** nach: Stufe und
  Zahlungsfrist werden ab dem tatsächlichen Versanddatum nachgezogen, es wird
  **kein** Schreiben erzeugt (Message-Eintrag mit Status „extern", ohne PDF).
- Beim Eintritt in den postalischen Mahnweg wird der Kunde **in Phorest
  archiviert** (Button, Pflicht laut Prozess; `archiveInPhorest()`).
- **SEPA-Pause mit der 1. Mahnung (Jan, 15.11.2026)**: Der Versand-Dialog der
  1. postalischen Mahnung (Aktion `letter_postal_1` — derselbe Schlüssel im
  harten Weg, im sanften Weg ab der zweiten RLS und bei Fällen ohne Vertrag)
  zeigt das Häkchen **„SEPA-Einzüge jetzt pausieren (N offene Raten werden bei
  GoCardless storniert)"**, vorbelegt an. Mit Häkchen heißt der Knopf
  „Lastschrift pausieren & 1. Mahnung erzeugen"; abgewählt warnt der Dialog,
  dass die Einzüge weiterlaufen. Der getrennte Knopf „SEPA-Einzüge pausieren"
  in der Aktionen-Karte bleibt.
    - `DebtCaseActionService::sepaPauseOption($case, $action)` liefert
      `{available: true, open_installments: N}` oder `null`. Angeboten wird
      nur, was `ContractPauseService::pauseIndefinite()` auch ausführen kann:
      SEPA-Vertrag, aktiv, nicht pausiert, Mandat mit GoCardless-ID,
      `sepa_paused_at` leer und mindestens eine offene Rate (`scheduled`/
      `pending`, ab `firstSepaInstallmentNumber()`, mit GoCardless-Zahlung —
      dieselbe Auswahl wie `openRates()` der Pause).
    - `GET …/action-preview` und `GET …/{case}/data` geben das als
      `sepa_pause_option` mit (Web und App teilen die Regel).
    - `POST …/action` nimmt `pause_sepa` (boolean, optional). Bei `true` und
      verfügbarer Option läuft **zuerst** `pauseSepa()` (Vertragspause +
      Storno der offenen GoCardless-Raten, Verlaufseintrag mit Nutzer), dann
      der Brief. Schlägt die Pause fehl → 422 „Die SEPA-Einzüge konnten nicht
      pausiert werden — die Mahnung wurde nicht erzeugt. …", der Fall bleibt
      auf seiner Stufe. Fehlt das Feld (ältere App-Builds) oder gibt es die
      Option an der Stufe nicht, wird nichts pausiert. Antwort trägt
      `sepa_paused`.
    - GoCardless wird ausschließlich durch diesen bestätigten Klick angefasst
      (Regel „GoCardless nie automatisch").
    - Fallstrick: Die Pause ist nicht rückrollbar. Scheitert **danach** der
      Brief (z. B. fehlende Anschrift), meldet der Hub „Die SEPA-Einzüge wurden
      pausiert, das Schreiben aber nicht erzeugt: …" — die Vorschau fängt
      solche Fehler aber schon vor dem Ausführen ab.

#### Zahlungen, Kosten und Ratenzahlungsvereinbarung

- **Zahlungseingang erfassen** (Überweisung/vor Ort) — bei vollem Ausgleich
  schließt der Fall automatisch. Verrechnung nach **§ 367 BGB**: erst Kosten,
  dann Zinsen (vorerst 0), zuletzt Hauptforderung.
  **Zuordnung auf geplatzte Raten (08/2026)**: Das Zahlungs-Modal listet die
  offenen Rücklastschriften des Falls (je Rate optional „inkl. RLS-Gebühr")
  zum Ankreuzen — zugeordnete Raten werden **am Vertrag als beglichen
  markiert** (derselbe Weg wie „Rate begleichen" auf der Vertragsseite,
  inklusive Spiegelung über den `SettlementCaseSyncService`), damit
  Zahlungsplan und Fall in einem Schritt übereinstimmen. Der Betrag wird aus
  der Auswahl vorbelegt; ein Mehrbetrag ohne Zuordnung wird als freier
  Eingang am Fall verbucht. Vorher liefen beide Welten auseinander: Die
  Zahlung stand am Fall, die Rate im Zahlungsplan blieb offen.
  **Zahlungseingang stornieren (07.09.2026, Fall BI006547):** Eine
  Fehlbuchung (z. B. beim falschen Kunden verbucht) nimmt das Büro in der
  Übersicht über „Stornieren" in der Tabelle „Zahlungseingänge" zurück —
  mit Pflicht-Grund. Der Eingang verschwindet aus der Aufstellung, der
  Nachweis bleibt als Verlaufseintrag („Zahlungseingang … storniert — Grund:
  …"). War der Fall durch diese Zahlung geschlossen, öffnet er wieder und
  liegt sofort zur Prüfung vor; eine dadurch abgeschlossene RZV läuft weiter.
  **Nicht stornierbar** sind Spiegel-Buchungen einer am Vertrag beglichenen
  Rate („am Vertrag verbucht" — dort im Zahlungen-Tab zurücknehmen, dann
  verschwindet der Spiegel automatisch) und Online-Zahlungen der Bezahlseite
  (Erstattung läuft über Mollie).
- **Kostenposition erfassen**: Gerichtskosten Mahnbescheid/PfÜB, Gerichtsvollzieher,
  Melderegister-Auskunft, Sonstiges — mit Beleg-Upload. Fließt in den offenen Betrag ein.
- **RZV festhalten**: Ratenzahlungsvereinbarung dokumentieren; der Fall
  **bleibt offen** in der Stufe „RZV läuft" (eigene Board-Spalte) und liegt zu
  jeder Rate wieder vor (`monitoring_until`, mit Karenz: GoCardless-Einzug
  +13 Tage, Überweisung +5 Tage). Jeder Zahlungseingang wird aktiv
  am Fall erfasst — die Wiedervorlage rückt dann einen Monat weiter; ist alles
  bezahlt, schließt der Fall automatisch mit Ausgang „RZV" und die Vereinbarung
  wird als abgeschlossen markiert.
  **Individueller Ratenplan (21.08.2026):** Aus Gesamtbetrag, Anzahl und
  erster Fälligkeit erzeugt der Dialog einen Ratenplan, in dem **jede Rate
  einzeln anpassbar** ist (Fälligkeit + Betrag, Raten ergänzen/entfernen) —
  wie beim Zahlungsplan am Vertrag. Gespeichert wird genau dieser Plan
  (`debt_rzv_agreements.installments`); die Summe der Raten ist die
  Vereinbarungs-Summe. Auch „Zahlungsplan ändern" arbeitet mit dem Plan-Editor;
  bei Selbstzahlern zeigt der Tab „Ratenzahlung" die vereinbarten Zeilen.
  **Einzug wahlweise per GoCardless**: Checkbox
  im RZV-Dialog (bei aktivem SEPA-Mandat) legt die Raten sofort als
  GoCardless-Einzelzahlungen am Vertrag an
  (`GoCardlessPaymentPlanService::createRzvInstallmentsFromRows` — exakt die
  Zeilen des Plans; bestehende Einzüge werden bewusst nicht storniert — bei
  parallelen offenen GC-Zahlungen kommt ein Prüfhinweis für den SEPA-Tab).
  **SEPA-Mandat direkt aus dem Fall anlegen (21.08.2026):** Hat
  der Vertrag kein aktiv verknüpftes Mandat (Mandatsentzug, fehlgeschlagene
  Anlage), bietet der RZV-Dialog „Raten per GoCardless einziehen — neues
  SEPA-Mandat anlegen": Kontoinhaber (Vor-/Nachname) + IBAN erfassen, beim
  Festhalten wird das Mandat bei GoCardless angelegt (Customer + BankAccount +
  Mandate, gleicher Weg wie am Vertrag inkl. Referenz-Suffix bei Kollision,
  `ReceivablesController::createMandateForRzv`) und die Raten des Plans werden
  direkt zum Einzug eingestellt. Voraussetzung ist das unterschriebene Mandat.
  Die angelegten Raten werden an der Vereinbarung gemerkt
  (`gocardless_payment_ids`) und auf der Fall-Detailseite im Tab
  **„Ratenzahlung"** mit ihrem GoCardless-Status angezeigt; dort gibt es auch
  **„Zahlungsplan ändern"** (storniert die noch nicht eingereichten GC-Raten
  und legt sie mit den neuen Konditionen neu an — nur als manuelle Aktion),
  „Zahlung verbuchen" und den Verweis auf den SEPA-Tab für IBAN-/Mandatswechsel.
  Ohne Checkbox läuft der Einzug extern (Überweisung/Dauerauftrag); bleibt eine
  Rate aus, taucht der Fall nach der Karenz in „Zahlung prüfen" auf.
  **Bestands-RZVs, deren Raten schon bei GoCardless laufen** (über den SEPA-Tab
  angelegte Einzelzahlungen): Der Dialog bietet die offenen GC-Raten des
  Vertrags zum **Verknüpfen** an (vorausgewählt; Betrag, Anzahl und Start
  werden aus der Auswahl übernommen, der Start darf in der Vergangenheit
  liegen) — bei GoCardless wird dann **nichts Neues** angelegt, die Vereinbarung
  merkt sich nur die IDs (`link_payment_ids` → `gocardless_payment_ids`).
  Die Wiedervorlage richtet sich nach dem nächsten anstehenden Einzug + Karenz.
  Bereits mit einer Vereinbarung verknüpfte Raten erscheinen nicht erneut.
  **Kombinierte Bestands-Pläne** (Einzug = reguläre Vertragsrate + Abstottern,
  z. B. 280 € = 179,99 € Rate + 100,01 € Schuldentilgung): Als Vereinbarungs-
  Summe wird automatisch nur der **Forderungs-Anteil** übernommen (max. offener
  Fall-Saldo — der Dialog belegt das so vor und erklärt es). Die Karte erkennt
  den Kombi-Fall daran, dass die verknüpften Einzüge mehr abdecken als die
  Summe, und zeigt ein Hinweis-Banner mit dem regulären Anteil und dem
  rechnerischen Forderungs-Anteil je Einzug — **am Fall wird nur dieser Anteil
  als Zahlungseingang erfasst**, der Rest ist Vertragserfüllung.
  **Arbeitsregel: Für NEUE RZVs nie kombinieren** — reguläre Raten weiterlaufen
  lassen und die RZV-Raten separat anlegen (genau das macht die Checkbox
  „Raten neu per GoCardless einziehen"); kombinierte Pläne sind ein
  Bestands-Muster aus der SEPA-Tab-Zeit.
  **Eingezogene RZV-Raten schreibt der Hub selbst gut (seit 27.11.2026).** Geht eine Rate der
  Vereinbarung per GoCardless durch, bucht `DebtCaseIntakeService::creditRzvCollection()` (aus
  `handlePaymentSettled()`) einen Eingang mit `source_component = rzv_rate`
  (`DebtCasePayment::COMPONENT_RZV_RATE`, Methode GoCardless, Datum des Einzugs) — idempotent über
  diesen Spiegel. Danach rückt die Wiedervorlage auf den nächsten offenen Einzug + 13 Tage; der
  Fall steht also nicht mehr nach jeder Rate unter „Zahlung prüfen“, sondern nur noch bei einer
  Rücklastschrift. Geschlossen wird mit dem **letzten** Einzug bei 0 € (Ausgang `rzv`) — nicht
  schon, wenn der Fall rechnerisch bei 0 € steht, die Vereinbarung aber über mehr lautet
  (H004645: Vereinbarung über den Flexpreis). Bleibt nach dem letzten Einzug etwas offen, liegt der
  Fall zur Entscheidung vor. Platzt eine schon gutgeschriebene Rate nachträglich (späte
  Rücklastschrift, Chargeback), entfernt `handleBouncedPayment()` die Gutschrift wieder.
  **Kombinierte Pläne bleiben Handarbeit** (verknüpfte Einzüge tragen mehr als die Vereinbarung:
  welcher Teil dem Fall gehört, steht nirgends). Eigener Spiegel-Typ, damit der
  `SettlementCaseSyncService` (Abgleich manueller Begleichungen) die Gutschrift nie anfasst; im
  Fall ist sie wie jeder Spiegel nicht stornierbar.
  Bei **Restsummen-Fällen** (Hauptforderung = Vertragsrest) sind die RZV-Raten die Vertragsraten:
  Jeder Einzug senkte den Rest und damit die Hauptforderung, ein Eingang stand nirgends (OS004130:
  3.199,20 € statt der angemahnten 3.599,10 €). `settledThroughCaseSums()` rechnet die über
  `rzv_rate` gespiegelten Raten deshalb zurück — Hauptforderung bleibt stehen, die Einzüge stehen
  als Zahlungen daneben.
  Bestand: `receivables:credit-rzv-collections [--dry-run] [--case=ID]` bucht eingezogene,
  nie gebuchte RZV-Raten nach — **nur** in Fällen ohne Eingang von Hand seit Beginn der
  Vereinbarung; Fälle mit Handbuchung und kombinierte Pläne listet der Befehl zur Prüfung auf.
  **Platzt eine GoCardless-RZV-Rate, eskaliert der Fall bewusst NICHT
  automatisch**: Die Vereinbarung wird als „geplatzt" markiert, die 10-€-Gebühr
  gebucht und der Fall sofort vorgelegt (Badge „RZV geplatzt") — ob weiter
  gemahnt oder der Plan angepasst wird, entscheidet das Büro.
  **„Vereinbarung nicht eingehalten" (Jan, 15.11.2026, Fall BI006235)**: Knopf
  im Tab „Ratenzahlung" für **laufende und geplatzte** Vereinbarungen — vorher
  gab es „Regulär weitermahnen" nur nach einer GoCardless-Rücklastschrift
  (Status „geplatzt"), eine gebrochene Selbstzahler-Vereinbarung hing ohne
  Aktion in Stufe „RZV läuft". Der Dialog fragt, **wo der Fall wieder
  einsteigt**:

    | Wahl (`reentry`) | Stufe danach | nächster Schritt laut `nextAction()` |
    |---|---|---|
    | `restart` „Von vorn – 1. Zahlungserinnerung" | „Neu", Weg **sanft** | 1. Zahlungserinnerung (Mandatsentzug: Restsumme per E-Mail anmahnen) |
    | `final` „Letzte Mahnung" | „1. Mahnung" (`postal_1`), Weg bleibt | Letzte Mahnung erzeugen |
    | `decision` „250-€-Entscheid" | „Entscheid" (`decision`), Weg bleibt | Entscheid ausführen (250-€-Weiche) |

    Die drei Stufen sind genau die, nach denen alle drei Leitern (hart, sanft,
    ohne Vertrag) den jeweiligen Schritt anbieten. Die Vereinbarung wird auf
    „storniert" gesetzt, Frist und Wiedervorlage geleert (der Fall ist sofort
    fällig) und die Wahl mit Nutzer im Verlauf protokolliert (`stage_changed`,
    Payload `rzv_agreement_id`, `reentry`).

    - **Vorbelegung:** `final`, wenn vor Anlage der Vereinbarung schon eine
      1. oder letzte Mahnung am Fall hing (`debt_case_messages.stage` in
      `postal_1`/`postal_final`, nicht verworfen), sonst `restart`.
    - **Sperre:** Eine **laufende** Vereinbarung mit GoCardless-Einzug, deren
      verknüpfte Raten noch offen sind (`scheduled`/`pending`/`submitted`),
      lässt sich hier nicht beenden — der Hub storniert bei GoCardless nichts
      automatisch, die Einzüge liefen sonst neben der Mahnung weiter. Statt des
      Knopfs steht der Grund da (Raten zuerst im SEPA-Tab stornieren oder Plan
      ändern). Geplatzte GoCardless-Vereinbarungen bleiben wie bisher beendbar,
      ihre übrigen Raten werden nicht angefasst.
    - **Regel an einer Stelle:** `DebtCaseActionService::rzvBreachOptions()`
      (`available`, `blocked_reason`, `default`, `options[key,label,hint]`) —
      `caseContext()` reicht sie als `$rzvBreach` an die Web-Seite und als
      `rzv.breach` an `GET …/{case}/data` (App).
      `endRzvAndResumeDunning()` führt aus.
    - **Endpunkt:** `POST /hub/receivables/{case}/rzv/{agreement}/resume-dunning`
      mit `reentry` (`restart`|`final`|`decision`). **Ohne** `reentry` gilt das
      Verhalten vom 16.10.2026 (Fall BI006547): nur geplatzte Vereinbarung an
      einem Fall mit Vertrag, Neustart im sanften Weg — sonst 422. Falscher
      Zustand → 422 mit deutscher Meldung.
  Bei Selbstzahlern zeigt der Tab „Ratenzahlung" den **Ratenplan mit Stand je Rate**:
  `RzvPlanProgress` nimmt als gezahlt, was vom vereinbarten Betrag laut Fall nicht
  mehr offen ist (`DebtCaseBalanceService::forCase()['open']`, derselbe Saldo wie in
  der Übersicht), und rechnet diesen Betrag der Reihe nach auf die Raten an — eine
  Sonderzahlung über mehrere Raten (Fall OS003717, 15.10.2026) deckt so die ersten
  Raten voll, die nächste teilweise. Bis 09.11.2026 zählten nur Zahlungseingänge ab
  dem Anlagedatum der Vereinbarung; bei BI005725 (Fall 2809) war die September-Rate
  mit dem 01.09. erfasst, die Vereinbarung am 02.09. angelegt — die Rate fiel heraus
  und erst die November-Zahlung „bezahlte" den Oktober (Asana Janine, 04.11.2026).
  Beide Knöpfe („Zahlungseingang erfassen" in der Seitenleiste, „Zahlung verbuchen"
  unter dem Plan) öffnen denselben Dialog; keine Rate wird fest als bezahlt markiert. Die geplatzte RZV-Rate erhöht die Hauptforderung dabei nicht (die Schuld bestand schon —
  `DebtCaseBalanceService::rlsPrincipals()` schließt RZV-Raten aus).

#### Konto erloschen oder gesperrt: Bitte um neue Bankverbindung (seit 09.11.2026)

Gibt die Bank die Lastschrift mit einem **Konto-Code** zurück (AC04 Konto erloschen,
AC06 gesperrt, AC01 Konto existiert nicht, AG01/AG02 Lastschrift nicht zugelassen,
RR01 Bankverbindung fehlerhaft, AC13), hat die Kundin nichts widerrufen — die
Bankverbindung ist nur unbrauchbar. GoCardless kündigt dann auch das Mandat
(`mandates.cancelled`, `origin = bank`, `cause` z. B. `bank_account_closed`). Bis
09.11.2026 wertete der Hub das wie einen Entzug durch die Kundin und stellte die gesamte
Restsumme fällig (Asana Janine, 04.11.2026: OS003724 AC06, OS003350 AC04).

- `GoCardlessFailureReason::indicatesInvalidBankDetails($code)` und
  `mandateEndedByBank($cause, $reasonCode)` entscheiden nach Ursache/Bankcode — die
  Herkunft `origin = bank` allein reicht nicht, denn auch ein Widerruf der Kundin bei
  ihrer Bank kommt mit `origin = bank` (`cause = mandate_cancelled`, MD01).
- `DebtCaseIntakeService::handleBouncedPayment()` setzt bei Konto-Codes
  `debt_cases.bank_details_invalid_at`; der Fall bleibt ein normaler RLS-Fall (sanft/hart
  nach Altschulden). `handleMandateEndedByBank()` (aus dem Webhook) setzt den Vermerk am
  laufenden Fall, stellt **nichts** fällig und eröffnet **keinen** Fall; die Rücklastschrift
  selbst (`payments.failed`) eröffnet ihn. Das Mandat trägt den Grund in `gocardless_error`
  („Von der Bank beendet: Konto erloschen …").
- `DebtCaseActionService::nextAction()`: sanfter Weg, Stufe „Neu" mit Vermerk → Vorlage
  **`reminder_bank_details`** („1. Zahlungserinnerung + neue Bankverbindung", Frist 14 Tage)
  statt `reminder_1_soft`; danach läuft die Kette wie gewohnt weiter. Die Vorlage enthält
  den Platzhalter **`{{mandatslink}}`**: `DunningMessageService` lässt sich dafür über
  `MandateLinkService::linkForDunning()` den Einmal-Link „Neues Mandat anfordern" geben
  (Kanal `dunning`, gültig bis zur Zahlungsfrist; ein noch offener Link wird wiederverwendet
  und verlängert). Ohne Platzhalter im Text entsteht kein Token (Vorschauen).
- Fallseite: Seitenleiste „Fall-Informationen" zeigt „Bankverbindung: Unbrauchbar · neue erbeten".
- **Auch im harten Weg (seit 11.12.2026, H003872):** Stufe „Neu" mit Vermerk bietet
  `reminder_bank_details` statt `reminder_hard` — Knopf „1. Zahlungserinnerung senden (alle
  offenen Schulden + neue Bankverbindung erbitten)". Vorher gab es die Vorlage nur im sanften
  Weg; ein Bestandsfall im harten Weg bekam die normale Erinnerung ohne Mandats-Link.
- **Angehängte Rate nach Mandatsende (seit 11.12.2026):** Beendet die Bank das Mandat,
  storniert der Webhook alle Folgeraten — auch die angehängte. Sie ist damit nicht verloren:
  Mit der neuen Bankverbindung entsteht der Plan neu. `DebtCaseBalanceService::appendedPendingSums()`
  zählt deshalb eine stornierte angehängte Rate weiter als „angehängt", wenn der Fall den
  Vermerk trägt und die Rate ab dem Tag vor `bank_details_invalid_at` storniert wurde
  (früher vom Büro gestrichene Raten zählen nicht). Der Saldo trägt dann
  `appended_awaits_mandate = true`; Schreiben und Fallseite nennen die Zeile „Ans Vertragsende
  angehängte Raten (Einzug mit neuer Bankverbindung)" statt „Bereits im SEPA-Einzug". Die
  Fälligstellung der Gesamtsumme hebt den Abzug wie gewohnt auf.
- Bestand: `receivables:reclassify-bank-ended-mandates --dry-run` stellt Fälle „SEPA-Mandat
  entzogen" mit Konto-Code an der geplatzten Rate auf Rücklastschrift um (nur Stufe „Neu",
  einzelne Fälle per `--case=`).

#### RLS-Gebühr bei angehängter Rate (seit 09.11.2026)

Wird eine geplatzte Rate samt Gebühr ans Planende gehängt, steckt die Gebühr in der
angehängten Rate (`appended_fee_cents`) und kommt mit deren Einzug in den Fall
(`handleAppendedSeriesSettled`). Der Vertrag bot trotzdem „Gebühr bezahlt" an; der Knopf
spiegelte 10 € als Zahlung in den Fall, und die Mahnung zog die Gebühr zweimal ab
(„Bereits gezahlt −10,00 €" neben „Bereits im SEPA-Einzug −169,96 €", Fall H004096).
Jetzt: `ContractPayment::appendedFeeCarrier()` kennt die tragende Rate;
`SettlementCaseSyncService::desiredMirrors()` spiegelt die Gebühr dann nicht,
`settleBouncedPayment()` lehnt „Gebühr bezahlt" mit 422 ab, der Zahlungen-Tab zeigt
„RLS-Gebühr im angehängten Einzug" (`return_fee_in_appended`) ohne Knopf. Bestand:
`receivables:repair-appended-fee-mirrors --dry-run`.

Hängen an einer Rate auch Gebühren **anderer** Fälle (HB000838, 17.11.2026: Oktober- und
Juni-Gebühr an der Oktober-Rate, die Juni-Gebühr gehörte zu einem geschlossenen Fall), zählt
seit 19.11.2026 nur der Teil, den der Fall selbst als Kosten führt (`debt_cost_items` mit
`source_payment_id` = Ursprungsrate). Das gilt für „im Einzug“
(`DebtCaseBalanceService::appendedPendingSums()`) und für die Gutschrift beim Einzug. Läuft ein
Fall mit angehängter Rate nach einer neuen RLS „von vorn“, schreibt
`DebtCaseIntakeService::creditAppendedPayment()` den späteren Einzug gut (idempotent über den
Spiegel `source_contract_payment_id`) und schließt den Fall bei 0 €. Vorher blieb die Rate offen.

#### Ruhend, RLS-Entscheid, Abschreiben, Notizen

- **Fall ruhend stellen (Geparkt / Beim Anwalt / Wartend)**: manuelle
  Einzelfallentscheidung mit Pflicht-Grund und Pflicht-Begründung (landet im
  Verlauf). Der Fall bleibt aktiv, verliert aber Fristen und Arbeitsliste und
  liegt im eigenen Bereich **„Ruhend"** unten im Prozess-Board. **Geparkt**
  ist für Kleinforderungen gedacht (z. B. nicht mitüberwiesene RLS-Gebühren),
  für die nie postalisch gemahnt würde; **Beim Anwalt** für extern abgegebene
  Fälle (sie verlassen auch die Liste des gerichtlichen Tabs); **Wartend
  (08/2026)** für Fälle, die auf eine externe Antwort warten (Melderegister-
  Auskunft, Gericht, Kunde). Beim Ruhendstellen kann optional ein
  **Wiedervorlage-Datum** gesetzt werden (`hold_until`, für jeden Grund):
  Am Stichtag taucht der Fall automatisch wieder in „Zu erledigen" auf
  (Badge „Wiedervorlage erreicht", Aktion „Fall fortsetzen") — ohne Datum
  ruht er, bis er manuell fortgesetzt wird. Eine **neue Rücklastschrift
  reaktiviert den Fall automatisch**: Stufe zurück auf „Neu", die 50-€-Weiche
  wird neu entschieden — der geparkte Altbetrag zählt mit. Manuelles
  Fortsetzen jederzeit über „Fall fortsetzen" (Fall ist sofort wieder fällig).
- **Neue Rücklastschrift während laufender Bearbeitung (08/2026)**: Trifft
  eine neue RLS ein, während der Fall schon mitten im Prozess steht (Schreiben
  verschickt, Wartefenster, Rate angehängt, Restsumme angemahnt …), passiert
  **keine Automatik** mehr. Der Fall erscheint in „Zu erledigen" mit dem
  Hinweis „Neue Rücklastschrift — Entscheidung treffen", und die
  Aktionen-Karte bietet zwei Wege:
  **Neustart** setzt den Fall auf „Neu" zurück — **der Fall behält dabei
  seinen Weg** (präzisiert 21.08.2026): Im **sanften Weg**
  (z.B. Fall mit angehängter Serie) heißt der Button „Prozess von vorne
  starten (nur neue Forderung)" — es folgen wieder 1. und
  2. Zahlungserinnerung und die Mahnung, jeweils **nur über die offenen,
  nicht angehängten Forderungen** (die angehängte Serie läuft unverändert
  weiter und wird per `appended_pending` abgezogen); am Ende steht erneut
  die Wahl „Rate anhängen oder Gesamtforderung fällig stellen". Im **harten
  Weg** heißt er „Zurück zur Zahlungserinnerung (alle offenen Schulden)" —
  die 1. Zahlungserinnerung fordert alte **und** neue Forderung zusammen an,
  danach geht es direkt in den postalischen Mahnweg (der Weg für Fälle wie
  „2. RLS während der 1. Mahnung").
  **„Im aktuellen Schritt weiter"** lässt Stufe und Frist unverändert — die
  neue Forderung läuft im Saldo mit und wird vom nächsten regulären Schreiben
  erfasst. Solange die Entscheidung offen ist, wird bewusst **kein Schreiben
  erzeugt** (es ginge mit veralteter Forderungsaufstellung raus). In den
  frühen Stufen („Neu", „Kontaktaufnahme") braucht es keine Entscheidung —
  dort deckt das erste Schreiben die neue Forderung ohnehin mit ab; die
  RZV behält ihre eigene Vorlage-Logik (Vereinbarung „geplatzt", Büro
  entscheidet), ruhende Fälle werden wie bisher automatisch reaktiviert.
- **WNB (abschreiben)**: eigenes Recht (`write_off_receivables`); der Kunde bleibt
  in Phorest archiviert. **„Abschreibung zurücknehmen"** (Recht
  `manage_receivables`, `POST /hub/receivables/{case}/reopen-write-off`,
  `DebtCaseActionService::reopenWrittenOff()`) öffnet einen abgeschriebenen Fall
  wieder — Stufe bleibt, keine Frist, Vermerk `case_resumed` im Verlauf. Gedacht
  für Zahlungen, die nach der WNB doch noch eingehen (Fall BI005401,
  21.10.2026): Der Eingang wird danach normal verbucht, der Fall schließt sich
  mit Ausgang „bezahlt". Die Archivierung in Phorest wird nicht zurückgenommen.
- **„Fall wieder öffnen“ (seit 18.11.2026)**: Ein als *bezahlt* oder *angehängt beglichen*
  geschlossener Fall, bei dem nach heutiger Rechnung noch etwas offen ist, zeigt in der
  Seitenleiste die Karte „Noch offen“ mit Knopf (Recht `manage_receivables`,
  `POST /hub/receivables/{case}/reopen-settled`, `DebtCaseActionService::canReopenSettled()`
  / `reopenSettled()`). Wie bei der zurückgenommenen Abschreibung bleibt die Stufe, es gibt
  keine Frist, und im Verlauf steht `case_resumed` mit dem offenen Betrag. Anlass war
  Bs000751: Der Fall schloss sich trotz offener Novemberrate (siehe oben).
- **Notiz hinzufügen**: Freitext-Kommentar direkt in der Verlauf-Card der
  Fall-Seite (Recht `manage_receivables`) — mit Autor und Zeitstempel in der
  Timeline, mehrzeilig möglich. Ersetzt die Kommentar-Spalten der alten
  Excel-Liste; auch bei geschlossenen Fällen nutzbar.
- **Zendesk-Verknüpfung**: Ticketnummern in Notizen („#4046", „Ticket 4071")
  werden automatisch erkannt, in der Timeline klickbar zum Zendesk-Agent
  verlinkt und im Fall-Info-Kasten als Ticketliste gesammelt (zusammen mit
  den Tickets der versendeten Mahn-E-Mails). Gilt für importierte
  Alt-Kommentare genauso wie für neue Notizen (`ZendeskTicketRefs`).

#### Seiten und Einstiegspunkte

- **Hauptseite** `/hub/receivables` (Sidebar „Forderungen"): Kennzahlen
  (inkl. „Ruhend"), Arbeitsliste, Pipeline-Board (Spalten je Stufe, bewusst
  ohne Drag & Drop, unten der Ruhend-Bereich), Tab „Gerichtliches Verfahren".
- **Fall-Detailseite mit Tabs** (Muster Vertragsseite, Deep-Links über den
  URL-Hash): **Übersicht** (`#uebersicht` — Forderungsaufstellung, angehängte
  Lastschriften), **Ratenzahlung** (`#ratenzahlung`, nur wenn eine RZV
  existiert), **Gerichtliches Verfahren** (`#gericht`, sobald ein Verfahren
  dokumentiert ist — im gerichtlichen Bereich landet der Fall dort auch als
  Start-Tab; nach einer RZV bleibt der Tab mit Hinweis erhalten) und **Verlauf**
  (`#verlauf` — Timeline mit Notizen und Schreiben-Snapshots). Die Sidebar
  (Fall-Informationen, Verknüpfungen, Aktionen) bleibt auf allen Tabs sichtbar.
- **Kundenseite** → Tab „Forderungsmanagement": alle Fälle des Kunden,
  auch abgeschlossene.
- **Vertragsseite**: rotes Banner, solange ein Fall im harten Weg/gerichtlich
  läuft; die Verlinkung zum Fall bleibt **dauerhaft** in der Sidebar.

#### Rechte

| Recht | Wirkung |
|---|---|
| `view_receivables` | Modul sehen (geerbt von `view_debts`) |
| `manage_receivables` | Aktionen ausführen, Versand, Zahlungen erfassen |
| `write_off_receivables` | Forderungen abschreiben (WNB) |
| `manage_receivable_templates` | Mahnvorlagen pflegen |
| `manage_branch_bank_details` | Instituts-Bankverbindungen pflegen |

### Online-Bezahlseite (`/shared/pay/{token}`)

Jede Zahlungserinnerung und Mahnung enthält automatisch einen **Bezahl-Button**
(E-Mail) bzw. einen **QR-Code** (Brief-PDF), der auf eine öffentliche,
mobil-optimierte Bezahlseite führt (ohne Login, IAP-Bypass, noindex):

- **Betrag fixiert**: Es wird exakt der im Schreiben genannte Betrag gezahlt —
  keine Teilzahlung, keine freie Eingabe. Wächst die Forderung danach, bleibt
  der Rest im Fall offen und wird mit der nächsten Stufe erneut angefordert.
- **Gültigkeit**: zahlbar, solange der Fall aktiv ist und kein neueres
  Schreiben existiert — das jeweils neueste Schreiben ersetzt die alten Links
  (alte QR-Codes zeigen den Kontakthinweis). Vier Zustände: offen / online
  bezahlt / anderweitig beglichen (Doppelzahlungs-Schutz) / nicht mehr aktuell.
- **Methoden**: alle im Mollie-Profil aktiven Bezahlarten **außer
  SEPA-Lastschrift** (sie hat die Forderung meist verursacht).
- **Bezahlt wird auf unserer Seite** (seit 08/2026): Die Zahlarten stehen direkt
  auf der Seite, **Kreditkarte** läuft über Mollie Components (iFrame-Felder im
  glattt-Look, Kartendaten erreichen unseren Server nie) und **Apple Pay** über
  das native Sheet. Mollies Auswahlseite wird nicht mehr betreten. PayPal,
  Klarna & Co. lassen sich technisch nicht einbetten — dort leitet die Seite mit
  **vorgewählter Methode** direkt in den Anbieter-Flow.
- **Jeder Zahlungsversuch wird festgehalten** (`debt_payment_attempts`). Mit
  eingebetteten Feldern ist der zweite Versuch der Normalfall (abgelehnte Karte,
  dann eine andere). Der Abgleich prüft **alle offenen Versuche**, nicht nur den
  jüngsten: Geht eine früher abgebrochene Zahlung verzögert doch noch durch,
  würde sie sonst nie gefunden und das Geld läge unzugeordnet auf dem Konto. Die
  zahlende Zahlungs-ID wandert beim Verbuchen an den Link, damit Buchungs-
  referenz und Beleg zusammenpassen.
- **Verbuchung automatisch & idempotent**: Mollie-Webhook (+ Return-Polling
  + stündlicher Reconcile-Cron als Sicherheitsnetz) verbucht die Zahlung als
  Zahlungseingang je Fall (Sammel-Link wird exakt auf die enthaltenen Fälle
  aufgeteilt), schließt Fälle bei 0 € und benachrichtigt das Büro (In-App,
  Recht `manage_receivables`). Row-Lock in `DebtPaymentLink::markPaid()`
  verhindert Doppelverbuchung.
- **Sammel-Link**: Button „Sammel-Bezahllink erzeugen" am Fall — bewusst
  manuell, das Büro verschickt ihn selbst (z. B. nach einem Telefonat).
- Erstattungen bei versehentlicher Doppelzahlung (Überweisung + online):
  vorerst manuell im Mollie-Dashboard; die Mollie-Referenz steht am Fall.
- **Brief-QR (Fix 08/2026, Asana „QR-Code")**: Neue Link-Tokens sind 32 statt
  64 Zeichen, der QR wird mit **ECC-Level M** (statt H) erzeugt
  (`VoucherQrService::dataUriForUrl()`) und im Brief mit **18 mm** gedruckt —
  vorher war der Code so dicht, dass Handykameras ihn vom Papier oft nicht
  lasen. Der QR der **Modal-Vorschau** trägt das Platzhalter-Token
  `vorschau` (`DebtPaymentLink::PREVIEW_TOKEN`): Er ist in der Vorschau rot
  als „Vorschau-QR — nicht versenden" markiert, und `/shared/pay/vorschau`
  zeigt eine Kontakthinweis-Seite statt 404 — falls doch einmal ein
  Vorschau-Ausdruck statt des erzeugten PDFs verschickt wurde.

Technik: `debt_payment_links` (+ `_items`, `debt_payment_attempts`),
`DebtPaymentLinkService` (Erzeugen/finalize/discard, `startPayment()`,
Sync/Settle), `SharedPaymentController` (inkl. Apple-Pay-Merchant-Session),
Livewire-Kasse `Shared\DebtPaymentPage` + `public/js/debt-checkout.js`,
`ProcessDebtLinkPaymentJob` (Webhook-Folge), Views `shared/debt-payment*.blade.php`.
Cron: `receivables:reconcile-payment-links` (stündlich).

!!! note "Kasse bewusst nicht mit dem Gutschein-Shop geteilt"
    Die Gutschein-Kasse (`Shared\VoucherCheckoutPage`) macht technisch
    dasselbe. Sie wurde **nicht** zur gemeinsamen Komponente umgebaut, weil dort
    ein laufender Bezahlweg hängt, an dem kein Regressionsrisiko entstehen
    sollte — bewusste Entscheidung, in beiden Dateien kommentiert. Wer das
    zusammenlegt, testet beide Wege mit echten Zahlungen gegen.

    Fallstrick beim Nachbau: Die Kartenfelder brauchen den Stapel-Container
    (`voucher-field-stack`), sonst kleben sie aneinander — `.form-glattt-group`
    bringt keinen eigenen Abstand mit. Sieht nach Alpine aus, ist CSS.
    Abgesichert durch `tests/Unit/FloatingLabelStackConventionTest.php`.

### Datenmodell (Migration `2026_08_09_100000_create_receivables_tables`)

| Tabelle | Zweck |
|---|---|
| `debt_cases` | Mahnfall: Einstieg, Weg, Stufe, Frist, Cluster, Status/Ausgang. Kunden-Klammer über `client_id` (Phorest). `contract_id` ist seit 08/2026 **nullable** — Fälle aus dem offenen Kundenkonto haben keinen Vertrag. Ruhend-Status über `held_at`/`hold_reason` (`parked`/`lawyer`/`waiting`)/`held_by` (Migration `2026_08_15_100000`): Der Fall bleibt `status = active` (alle „Ein Kunde, ein Fall"-Guards und die 50-€-Weiche greifen weiter), fällt aber aus `scopeDueForAction()`/`isDueForAction()` heraus; die Stufe bleibt stehen. Seit 08/2026 zusätzlich `hold_until` (optionales Wiedervorlage-Datum — am Stichtag wird der Fall wieder fällig, `isHoldResumeDue()`) und `rls_decision_pending_at` (neue RLS während laufender Bearbeitung — Fall ist fällig, aber `nextAction()` liefert `null`, bis das Büro über `resolveRlsDecision()` entschieden hat; Migration `2026_08_21_100000`) |
| `client_account_balances` | täglicher Spiegel der Phorest-Kundenkonten (`creditAccount.outstandingBalance`): Betrag, Standort, „beobachtet seit", `handled_cents`, letzter Fall |
| `debt_case_events` | Timeline (jede Aktion/Statusänderung) |
| `debt_case_messages` | Schreiben-Snapshots (Kanal, Vorlage, HTML, Freitext, PDF-Pfad, Zendesk-Ticket) |
| `debt_cost_items` | Kostenpositionen; 10-€-RLS-Gebühr automatisch, `source_payment_id` + Unique-Index = Idempotenz |
| `debt_case_payments` | manuell erfasste Zahlungseingänge |
| `debt_judicial_proceedings` | gerichtlicher Teil (1:1 je Fall, harte Trennung); seit 28.08.2026 Zustelldaten `order_served_on`/`enforcement_order_served_on`, seit 24.10.2026 `follow_up_on` (Wiedervorlage, Standard Zustellung + 21 Tage, überschreibbar) und `follow_up_notified_on` (Stand der einmaligen Tagesmeldung) |
| `debt_rzv_agreements` | RZV-Konditionen; seit 08/2026 zusätzlich `collect_via_gocardless` + `gocardless_payment_ids` (IDs der als GC-Einzelzahlungen angelegten Vertragsraten — Grundlage für die Status-Anzeige im Tab „Ratenzahlung" und die Plan-Anpassung) sowie `installments` (individueller Ratenplan als JSON: `due_date` + `amount_cents` je Rate, seit 21.08.2026) |
| `institute_bank_accounts` | IBAN je Standort (encrypted Cast, Muster `institute_colors`) |
| `dunning_templates` | Vorlagen je Stufe × Kanal × Cluster (NULL = alle); Startwerte via Migration `2026_08_09_110000` |

Salden werden **nie gespeichert** und **nur an einer Stelle gerechnet**:
`DebtCaseBalanceService`. `DebtCase::principalCents()`, `costsCents()`,
`paymentsReceivedCents()`, `openCents()` und `allocationCents()` (§ 367) sind
nur noch Durchreichen auf `balance()`.

**Mischfall angehängte Lastschriften (08/2026):** `balance()` liefert
zusätzlich `appended_pending` (Summe der angehängten Raten, die als
scheduled/pending/submitted noch im SEPA-Einzug unterwegs sind — geplatzte
oder stornierte zählen nicht; **Ausnahme seit 21.08.2026:** durch eine
unbefristete SEPA-Pause stornierte Raten, erkennbar an der Notiz „Pausiert –
unbefristet", zählen weiter — sie leben beim Fortsetzen über
`paused_payment_ids` wieder auf) und `open_excl_appended` (= `open` −
`appended_pending`). **Achtung Plan-Reload:** Ein Neuladen des Zahlungsplans
ersetzt Raten-Zeilen (neue IDs, gleiche Ratennummern) — zeigen
`appended_payment_ids` danach auf die alten, gelöschten Zeilen, läuft der
Abzug ins Leere und Schreiben fordern zu viel (21.08.2026, Fall H003435;
einmalig repariert durch Migration `2026_08_21_140000`). **Alle Schreiben, der Platzhalter `{{offener_betrag}}`
und sämtliche Bezahllinks fordern nur `open_excl_appended` an** — sonst
zahlt der Kunde doppelt; Brief- und Mail-Bogen weisen den Einzugs-Anteil als
Abzugszeile aus. Analog zählen geplatzte RZV-Raten nicht zur Hauptforderung
(`rlsPrincipals()` schließt die in `gocardless_payment_ids` verknüpften
Raten aus — nur die 10-€-Gebühr kommt dazu).

Hauptforderung je Einstieg:

| Fall | Hauptforderung |
|---|---|
| Bestandsfall aus dem Import (`legacy_principal_cents` gesetzt) | fester Betrag aus der Liste |
| Offenes Kundenkonto (`account_principal_cents` gesetzt) | bei der Eröffnung eingefrorener Kontostand |
| `full_balance_due` oder Einstieg ≠ RLS | offener Vertrags-Restbetrag |
| RLS-Fall | die geplatzten Raten **dieses** Falls — zugeordnet über `debt_cost_items.source_payment_id` der je RLS gebuchten Gebühr |

!!! warning "Nie eine zweite Saldo-Rechnung aufmachen"
    Übersicht, Kunden-Tab, Fall-Detailseite und die Berichtsseite „Schulden"
    zeigen dieselben Zahlen. Bis 08/2026 rechnete der `ReceivablesController`
    die Hauptforderung selbst und ließ dabei `legacy_principal_cents` weg —
    importierte Bestandsfälle standen in der Übersicht mit 10,00 € (nur der
    RLS-Gebühr), auf der Detailseite mit 160,00 €. Für Listen immer
    `DebtCaseBalanceService::forCases()` verwenden (wenige Queries für alle
    Fälle), nie `openCents()` in einer Schleife.

Die geplatzten Raten des Vertrags dürfen **nicht** pauschal summiert werden:
Nach einem abgeschlossenen Vorgänger-Fall stünden dessen Raten sonst im neuen
Fall noch einmal drin. Aus demselben Grund zählt `wouldDemandFullBalance()`
für die Schwelle „Fälligstellung ab 2 RLS" `max(geplatzte Raten, RLS-Gebühren)`
— addiert man beide, ist die Schwelle schon bei der ersten RLS erreicht.

**Fälligstellung ist seit 08/2026 eine explizite Wahl:**
`DebtCaseActionService::fullBalanceOption()` sagt, ob das Versand-Modal die
Checkbox anbietet (nur Briefe an RLS-Fällen mit Vertrag, ohne
`legacy_principal_cents`/`account_principal_cents` — überall sonst ist die
Forderungsbasis fest), mit Default aus `wouldDemandFullBalance()`.
`generateLetter()` nimmt die Wahl als fünften Parameter und setzt
`full_balance_due` in **beide** Richtungen (auch Aufheben einer gesetzten
Fälligstellung, jeweils mit Verlaufseintrag); `previewAction` simuliert die
Wahl über den Query-Parameter `demand_full_balance` nur im Speicher.

Fälligkeit („Heute fällig") ist ebenfalls einmal definiert:
`DebtCase::isDueForAction()` / `scopeDueForAction()` / `daysOverdue()`.

### Services (`app/Services/Receivables/`)

- **`DebtCaseBalanceService`** — einzige Saldo-Rechnung des Moduls.
  `forCase()` für einen Fall, `forCases()` für Listen (Kosten, Zahlungen,
  RLS-Hauptforderung und Vertrags-Restbeträge in je einer Query). Liefert
  `principal`, `costs`, `interest`, `payments`, `open` und die
  § 367-Verteilung (`costs_open`, `interest_open`, `principal_open`).
- **`DebtCaseIntakeService`** — Einstiege: `handleBouncedPayment()` (aus
  `ProcessGoCardlessWebhookJob` bei failed/charged_back/late_failure_settled/
  chargeback_settled; idempotent über die RLS-Gebühr), `handleMandateRevoked()`
  (nur `origin` bank/customer), `handleRateAppended()` (Hook in
  `ContractController::appendBouncedPayment`), `handlePaymentSettled()`
  (angehängte Rate eingezogen → Fall schließt), `openClientAccountCase()`
  (offenes Kundenkonto; einziger Weg zu einem Fall **ohne** Vertrag — von der
  Erkennung wie vom manuellen Anlegen genutzt). Cluster: `clusterFor()`.
- **`DebtCaseActionService`** — `nextAction()` (Aktions-Katalog je Stufe/Weg;
  liefert für ruhende Fälle **und** Fälle mit offener RLS-Entscheidung `null`),
  `resolveRlsDecision()` (Entscheidung nach neuer RLS: `restart` = zurück auf
  „Neu" **im bisherigen Weg** — sanft durchläuft wieder beide
  Zahlungserinnerungen über die nicht angehängten Forderungen, hart die
  Kompakt-Kette über alle offenen Schulden; `continue` = unverändert
  weiter), `hold()`/`resumeHold()`
  (Ruhend-Status mit Pflicht-Begründung und optionaler Wiedervorlage
  `hold_until`; Events `case_held`/`case_resumed`),
  `markActionDoneExternally()` (extern erledigten Schritt nachtragen:
  Message mit Status `external`, Stufe + Frist ab Versanddatum via
  `DunningMessageService::TEMPLATE_DEADLINE_DAYS`),
  `sendEmail()` (Zendesk `createTicket` mit `html_body`), `generateLetter()`
  (dompdf `pdf.dunning-letter`, Fristen aus der Vorlage: sanft 10 / hart 14 Tage;
  fünfter Parameter = Fälligstellungs-Wahl aus dem Modal),
  `fullBalanceOption()` (Checkbox-Verfügbarkeit + Default),
  `startMonitoring()` (Einzug + 3 + 10 Tage), `recordPayment()`,
  `recordPaymentWithAllocations()` (Zahlung mit Zuordnung auf geplatzte
  Raten: `settleBounced()` am Vertrag + `handlePaymentSettled()` +
  `syncManualSettlement()` je Rate, Rest als freier Eingang), `pauseSepa()`/
  `resumeSepa()` (via `ContractPauseService::pauseIndefinite`/`resume`),
  `archiveInPhorest()` (PUT `archived: true`, Fallback manuell), `decide()`
  (250-€-Weiche; **genau** 250,00 € wird abgeschrieben, erst darüber geht es
  gerichtlich weiter), `writeOff()`, `close()`.
  `recordPayment()` ist der einzige Weg, einen **freien** Eingang zu verbuchen
  — auch die Online-Bezahlseite ruft ihn auf (`DebtPaymentLinkService::settle()`),
  damit RZV-Abschluss (`OUTCOME_RZV` + Vereinbarung auf `completed`) und
  Fall-Ausgang überall gleich gesetzt werden; zugeordnete Eingänge laufen über
  `recordPaymentWithAllocations()` und entstehen am Fall als Spiegel des
  Vertrags-Settles (keine Doppelbuchung).
- **`SettlementCaseSyncService`** (Update 13.08.2026) — Brücke von der
  Vertragsseite: Das manuelle **„Beglichen"** einer geplatzten Rate im
  Zahlungen-Tab führt den zugehörigen Mahnfall automatisch mit. Deklarativer
  Abgleich: Aus dem Ratenzustand werden Soll-Spiegel-Eingänge abgeleitet
  (`debt_case_payments.source_contract_payment_id` + `source_component`
  `rate`/`return_fee`, Migration `2026_08_13_100000_…`) und der Bestand darauf
  gebracht — idempotent über Begleichen, Korrektur, Gebühren-Nachtrag und
  Zurücksetzen hinweg. Bei 0 € offen schließt der Fall (`OUTCOME_PAID`), nach
  einem Revert wird ein so geschlossener Fall **wiedereröffnet**
  (abgeschriebene/RZV-Ausgänge bleiben unangetastet). **Teilzahlungen** buchen
  bewusst keinen Spiegel-Eingang: Der Split reduziert `amount_cents` der
  RLS-Zeile, damit sinkt die Hauptforderung (`rlsPrincipals()` summiert
  statusunabhängig) von selbst — ein Eingang würde doppelt abziehen; die
  Timeline bekommt stattdessen einen `payment_recorded`-Eintrag
  (`notePartialSettlement()`). Aufrufer: `ContractController::
  settleBouncedPayment()`/`correctSettledPayment()`; die angehängte Rate im
  Monitoring schließt weiterhin `DebtCaseIntakeService::handlePaymentSettled()`.
  Tests: `tests/Feature/SettleBouncedPaymentTest.php`.
- **`DunningMessageService`** — Vorlagen-Auflösung (`DunningTemplate::resolve`,
  Cluster vor allgemein), Platzhalter, E-Mail-HTML, PDF-Ablage
  (`receivables/case-{id}/…`, Disk `gcs-private`/`public`).
  Kontoinhaber ist über `ACCOUNT_HOLDER` fest die **Labrado + Schlüter GmbH** (seit 11.12.2026
  mit „+", so führt die Commerzbank das Konto — mit „&" fragten Kundinnen beim Überweisen nach);
  die **IBAN bleibt standortbezogen** (`InstituteBankAccount::forBranch`).
  Ohne Bankverbindung des Standorts bricht jeder Versand ab — Brief wie E-Mail.
  Das E-Mail-HTML kommt aus `emails/dunning-message` (siehe „E-Mail-Rahmen").

#### Der Briefbogen (`resources/views/pdf/dunning-letter.blade.php`)

Absenderin ist immer die GmbH, nicht das Institut — Forderungen stellt die
Gesellschaft. Das Institut steht nur als Bezug im Kopf. Aufbau: Logo ·
Anschriftenfeld + Bezugsblock (Kunden-Nr., Vertrag, Vertragsdatum, Institut,
**Rückfragen-Adresse** `DunningMessageService::CONTACT_EMAIL`, Ort/Datum als
Zeile im Block) · Betreff · **Forderungsaufstellung + Fristfeld** · Text ·
Grußformel mit Unterschriftsfeld und „Labrado & Schlüter GmbH /
Forderungsmanagement" · Zahlungsleiste (QR + IBAN) · Fußzeile.

**Anschriftfeld nach DIN 5008 Form B (seit 20.08.2026, Jans Abnahme):**
Rücksendezeile (ohne Länderangabe — die filtert der Bogen aus
`footer_line_1` heraus) ab 45 mm, Anschrift ab ~50 mm Blattoberkante, 88 mm
breit ab 20 mm links — die klassische Geschäftsbrief-Position, passt ins
Standard-Fensterkuvert (DIN lang) mit gewohnter Drittel-Falzung. Falzmarken
bei 105/210 mm plus Lochmarke bei 148,5 mm stehen als feine Striche am linken
Blattrand.
**Fixe Kopfhöhe (24.08.2026):** Die Anschrift-Zelle hat eine feste Höhe
(26 mm Padding + 41 mm Inhalt), sodass Betreff bzw. schwarze
Eskalations-Leiste **immer erst bei ~97–100 mm** beginnen — sicher unterhalb
des Kuvertfensters, das bis 90 mm Blattoberkante reicht. Vorher hing der
Inhaltsbeginn von der Zeilenzahl im Kopf ab, und bei der letzten Mahnung
ragte die Leiste „Letzte Mahnung vor dem gerichtlichen Mahnverfahren" ins
Fenster (Rückmeldung des Büros, 24.08.2026). dompdf-Eigenheit: `height` auf einer
Tabellenzelle ist die **Content**-Höhe, das Padding kommt obendrauf. Der Bezugsblock rechts ist 64 mm schmal und 6 mm unters Logo
abgesetzt; Forderungsaufstellung + Fälligkeit teilen sich **einen** Kasten in
exakter Banner-Breite, der direkt an die schwarze Eskalations-Leiste andockt.
**dompdf-Eigenheit dabei:** `position: fixed` rechnet relativ zur Margin-Box,
nicht zum Papier — die Marken-Koordinaten im CSS haben die Seitenränder
(20 mm links, 11 mm oben) bereits abgezogen und sind im PDF-Content-Stream
nachgemessen.

Zwei Ausprägungen über `$escalated` (nur `letter_postal_final`): dunkle
Kopfleiste, Summe und Frist in Signalrot. Alle anderen Stufen bekommen den
ruhigen Bogen.

!!! warning "dompdf-Fallstricke, die hier schon zugeschlagen haben"
    - **Kein `* { margin: 0 }` und keine Regel auf `html`.** dompdf legt die
      `@page`-Ränder als Style des **Wurzel-Frames (`<html>`)** ab — jede Regel,
      die `<html>` trifft, setzt sie zurück. Der Universal-Selektor tat genau
      das: Der Brief stand randlos auf dem Blatt (und passte nur deshalb auf
      eine Seite). Der Reset zählt die Elemente deshalb ausdrücklich auf.
    - **Seitenränder gehören zu `@page`, nicht zusätzlich als `body`-Padding.**
      dompdf addiert beides — der Brief lief dadurch auf Seite 2 über, selbst
      ohne Freitext.
    - **Innenabstand nie auf eine Tabelle mit `width: 100%`**, immer in die
      Zellen. Sonst rechnet dompdf Breite + Padding zusammen und schiebt den
      Kasten über den Blattrand — genau so wurde der QR-Kasten abgeschnitten.
    - Kein Flexbox/Grid — der ganze Bogen ist mit Tabellen gebaut.

    Abgesichert über `DebtCaseActionsTest`: Seitenzahl des echten PDFs,
    Prüfung des gerenderten CSS und `test_mahnbrief_hat_echte_seitenraender`,
    das den linken Rand aus dem Content-Stream des fertigen PDFs misst.

**Satzspiegel:** `@page { margin: 11mm 20mm 58mm }`. Der große untere Rand ist
Absicht: **Zahlungsleiste (QR + IBAN) und Fußzeile sind fixe Elemente und
liegen komplett im Seitenrand** — die Zahlungsleiste sitzt dadurch auf jeder
Seite konstant knapp über der Fußzeile (Unterkante 18 mm bzw. 8 mm über der
Blattkante) und kann sich konstruktionsbedingt nie mit dem Fließtext
überschneiden. dompdf reserviert für `position: fixed` keinen Platz im
Textfluss; zwei dabei gefundene Fallen: (1) `bottom` rechnet margin-box-relativ
— wächst der Seitenrand, wandern fixe Elemente mit nach oben in den Inhalt;
(2) **Tabellen** verankert dompdf bei `bottom` an der Oberkante statt der
Unterkante (die Leiste rutschte übers Blattende) — deshalb hängt die Position
am Wrapper-DIV `.paystrip-anchor`, nie an der Tabelle selbst.
**Platz auf dem Blatt:** Alle drei Briefstufen passen inkl. voller
Forderungsaufstellung (Kosten-, Zahlungs- UND Anhänge-Zeile) und zwei Zeilen
Freitext auf eine Seite; erst darüber bricht der Text sauber auf Seite 2 um
(die fixe Zahlungsleiste erscheint dann auf beiden Seiten — laut Jan sind zwei
Seiten ausdrücklich in Ordnung). Wer Elemente ergänzt oder die Vorlagen
verlängert, prüft das mit `test_mahnbriefe_passen_auf_eine_seite` — die
Kontakt- und Datumszeile sitzen aus genau dem Grund im Bezugsblock (neben der
Anschrift, kostet keine Bauhöhe) und nicht unter der Grußformel.
**Zeilenhöhe:** Der Brieftext läuft kompakt auf 1,15 — `paragraphs()` liefert
für den Brief bewusst Absätze **ohne** Inline-Styles (`inlineStyles: false`),
denn die Inline-1,55 der E-Mail wäre per CSS nicht überschreibbar gewesen.

**Der Hinweis an der Zahlungsleiste hängt an `full_balance_due`:** Solange der
Vertrag läuft „Laufende Raten … bleiben unberührt", nach Fälligstellung „Mit
dem Ausgleich ist die gesamte restliche Vertragsforderung erledigt — weitere
Lastschriften ziehen wir nicht ein." Der erste Satz wäre nach Fälligstellung
schlicht falsch.

**In die Vorlage gehört nur das Anschreiben** — für Brief wie E-Mail: Beträge,
Frist, Bankverbindung und Grußformel kommen aus dem Bogen bzw. dem Mail-Rahmen.
Neuer Platzhalter **`{{zahlungen}}`** — ohne ihn ging die Rechnung
„Hauptforderung + Kosten = offener Betrag" nicht auf, sobald Zahlungen eingingen
(Migrationen `2026_08_09_160000` für Briefe, `2026_08_09_180000` für E-Mails;
beide überschreiben nur unbearbeitete Vorlagen).

**Bezugs-Platzhalter `{{bezug}}` und `{{vertragsbezug}}` (seit 19.08.2026):**
`{{vertragsnummer}}` wird bei Fällen ohne Vertrag zu „Kundenkonto" und
`{{vertragsdatum}}` bleibt ohne Unterschriftsdatum leer — Formulierungen wie
„Vertrag {{vertragsnummer}}" oder „am {{vertragsdatum}} geschlossenen
Behandlungsvertrag" ergeben dann kaputte Sätze („Vertrag Kundenkonto", „am
geschlossenen …"). Die neuen Platzhalter liefern ganze Satzteile je Fall:
`{{bezug}}` → „Vertrag 2025.01.01-XY000001" bzw. „Kundenkonto",
`{{vertragsbezug}}` → „auf den am 01.01.2025 geschlossenen Behandlungsvertrag"
/ „auf Ihren Behandlungsvertrag …" (ohne Datum) / „auf den offenen Saldo Ihres
Kundenkontos". Die Standard-Vorlagen nutzen sie seit Migration
`2026_08_19_190000` (gezielte `str_replace`-Ersetzungen — Büro-Bearbeitungen
bleiben erhalten); die Anrede der Briefe ist seither „Guten Tag …" wie in den
E-Mails (vorher stand „Sehr geehrte/r Vorname Nachname" wörtlich im Schreiben).
**Bekannte Grenze:** Der Fälligstellungs-Absatz der 1. postalischen Mahnung
verweist weiter auf den Behandlungsvertrag — bei (bislang nicht vorkommenden)
Kundenkonto-Briefen passt das Büro den Text im Versand-Modal an.

### E-Mail-Rahmen (`emails/dunning-message`)

Digitales Gegenstück zum Briefbogen, gerendert in
`DunningMessageService::emailHtml()`. **Zendesk setzt die Regeln:** Die Mail geht
als `html_body` eines Ticket-Kommentars raus und wird gefiltert — `<style>`-Blöcke,
CSS-Klassen und Media-Queries überleben nicht, Zendesk hängt seine eigene Hülle
darum. Anders als die Mails unter `emails/sepa/*` gilt hier deshalb:

- Layout ausschließlich über Tabellen, **alle Angaben als Inline-Styles**
- keine Klassen, keine Media-Queries, kein Dark-Mode-Block
- Breite über `width="100%"` + `max-width:640px` — ein festes `width="640"`
  zwingt Handy-Clients zum Herauszoomen und macht die Mail unlesbar
- **`font-family` wird von Zendesk restlos entfernt** (im zurückgelesenen
  Kommentar: null Treffer). Die Schrift der Mail bestimmt die Zendesk-Mailvorlage,
  nicht der Hub. Die Angabe bleibt trotzdem im Partial, weil dasselbe HTML als
  Snapshot am Fall gespeichert und im Hub-Verlauf angezeigt wird — dort wirkt sie.
- **Jede Zelle setzt `border:0` und ihr Padding ausdrücklich.** Die Zendesk-
  Mailvorlage bindet über den Platzhalter `{{styles}}` eigenes Tabellen-CSS ein;
  ohne Reset liegt im Postfach ein Gitter aus Linien über dem ganzen Layout
  (Outlook-Test 09.08.2026). Inline schlägt Stylesheet. Abgesichert durch
  `test_jede_zelle_setzt_rahmen_und_padding_selbst`.
- **Beträge mit geschütztem Leerzeichen vor dem €** (`\u{00A0}`) plus
  `white-space:nowrap` — sonst steht der Betrag in der einen und das €-Zeichen
  in der nächsten Zeile.
- **Datumsangaben werden von iOS/Outlook automatisch verlinkt** (blau,
  unterstrichen). Innerhalb eines `<a>` greift die Erkennung nicht, deshalb
  hängt die Frist im Kopf am Bezahllink. Flächendeckend lösen lässt sich das
  nur in der Zendesk-Mailvorlage (`a[x-apple-data-detectors]`), weil ein
  `<style>`-Block im Kommentar nicht überlebt.

Aufbau: Kopf (Logo, Stufe, Vertrag + Kunden-Nr.) → abgesetzter Betrags-Block
(offener Betrag, Frist, Bezahl-Button) → Anschreiben aus der Vorlage →
Forderungsaufstellung mit Bezugszeile → Bankverbindung des Vertrags-Standorts →
Grußformel → Fußzeile.

**Farbflächen sparsam — das ist eine Dunkelmodus-Entscheidung.** Outlook für Mac
rechnet Mails im Dunkelmodus um; je größer die eingefärbte Fläche, desto
schmutziger das Ergebnis. Die erste Fassung hatte eine dunkle Kopfleiste und eine
weiße Kartenfläche: Beides wurde zu grau-braunem Matsch, der dunkle Button
verschwand auf dem dann ebenfalls dunklen Grund (Outlook-Test 09.08.2026).
Deshalb gibt es weder Seiten- noch Kartenhintergrund; Struktur entsteht über
Linien und Typografie. Fläche tragen nur noch der Betrags-Block — bewusst
behalten, damit sich der wichtigste Teil abhebt — und die kleinen Hinweiskästen,
alle in sehr hellen Tönen. Der Button hat zusätzlich eine **goldene Kante**:
Kippt die Füllung im Dunkelmodus weg, bleibt er als Schaltfläche erkennbar.

**Zwei Ausprägungen wie beim Brief.** `ESCALATED_EMAIL_KEYS` steuert den
eskalierenden Bogen: Gold wird Signalrot (Akzentlinie, Stufenzeile, Betrag,
Summenlinie, Wash des Betrags-Blocks), dazu kommt der Konsequenz-Block
(SEPA-Einzüge gestoppt, Fälligstellung möglich), das Gesprächsangebot entfällt.
Derzeit `reminder_hard` und `reminder_bank_details` (Konto erloschen/gesperrt, 14 Tage, mit
`{{mandatslink}}`) — die Anmahnung der Restsumme nach Mandatsentzug
bleibt bewusst im Standard-Bogen, dort hat der Kunde meist selbst gekündigt.
Der Button bleibt in beiden Fällen dunkel: rot auf rotem Grund verliert die
Signalwirkung, die der Betrag darüber aufbaut.

**Absenderin ist immer die Labrado & Schlüter GmbH**, nie das Institut — die
Forderung stellt die Gesellschaft. Das Institut steht nur im Bezug. Abgesichert
durch `DunningEmailFrameTest` (Absender, Eskalation, Zendesk-Tauglichkeit,
Mobilbreite, Pflicht-Bankverbindung).

**Ohne hinterlegte Bankverbindung des Standorts geht auch keine E-Mail mehr
raus** (vorher nur Briefe): Der Rahmen führt die IBAN immer, eine
Zahlungsaufforderung ohne Konto wäre für den Kunden nicht erfüllbar.

#### Was in der Zendesk-Mailvorlage steht (und warum)

Die Mailvorlage (`settings.email.html_mail_template`, Admin Center → Kanäle →
Talk und E-Mail → E-Mail) umschließt jeden Ticket-Kommentar. Sie ist der einzige
Ort mit einem echten `<head>` und `<style>` — alles, was Zendesk aus dem
Kommentar entfernt, lässt sich nur dort setzen. Am 09.08.2026 ergänzt:

- **`@import` für Lato** plus Fallback-Kette im Wrapper-`<div>`. Damit hat die
  Mail die Hausschrift, wo der Client Webfonts lädt (Outlook für Mac ja, Gmail
  und Outlook für Windows nein — dort Segoe UI/Arial). Der Hub kann das nicht
  liefern, weil Zendesk `font-family` aus dem Kommentar streicht.
- **`a[x-apple-data-detectors]`-Reset** gegen die blaue Auto-Verlinkung von
  Datum, IBAN und Adresse. Wirkt in allen Zendesk-Mails, nicht nur den Mahnungen.
- **`<meta name="color-scheme" content="light">` + `:root { color-scheme: light }`**
  — der Versuch, Clients vom Umrechnen abzuhalten. **Outlook für Mac ignoriert
  das** (getestet). Die Zeilen bleiben trotzdem drin, weil andere Clients sie
  respektieren; die Dunkelmodus-Tauglichkeit musste über das Layout kommen
  (siehe oben), nicht über diese Deklaration.

Nicht vergessen: Änderungen an der Vorlage betreffen **alle** Zendesk-Mails.

**Zwei Fremdtexte gehören Zendesk, nicht dem Hub:** Der Vorspann über der
Mahnung („Dieses Ticket wurde in Ihrem Namen erstellt…") kommt aus dem Auslöser
„Anfragenden über neues proaktives Ticket benachrichtigen"; die Kennung am Fuß
(`[XXXXXX-XXXXX]`) ist die Ticket-Referenz für die Antwort-Zuordnung, sichtbar
weil `no_mail_delimiter = true` die Trennzeile abschaltet. Auch der Absendername
kommt von dort: Zendesk schreibt den Kommentar dem API-Konto zu
(`ZENDESK_EMAIL`), der Absender lautet „Agentenname (Account-Name)" — Schalter
dafür ist `personalized_replies`. Offene Punkte dazu im Asana-Subtask
„Zendesk-Konfiguration für die Mahn-E-Mails anpassen".

### UI

- `ReceivablesController` + `resources/views/hub/receivables/` (Index mit
  Arbeitsliste und Prozess-Flow, Show mit Aktionen/Modals, Templates-Seite).
- **Fall-Detailseite in Tabs zerlegt (08/2026, Muster Vertragsseite):**
  `show.blade.php` ist nur noch der Rahmen (Kopf, Banner, Tab-Leiste
  `.contract-v2-tabs`, Layout `.contract-v2-layout`); die Inhalte liegen in
  `partials/tab-overview`, `tab-rzv`, `tab-judicial`, `tab-history`,
  `appended-debits` und `case-sidebar` (Fall-Informationen, Verknüpfungen,
  Aktionen samt aller Modals — auf jedem Tab sichtbar). Tab-Zustand mit
  Hash-Deep-Links in `caseDetail()` (Alpine, analog `contract-detail.js`);
  gerichtliche Fälle starten auf dem Tab „Gerichtliches Verfahren".
  **`area` vs. `stage` (07.09.2026):** Board, Gerichts-Tab, Arbeitsliste
  (`categoryFor()`), Fälligkeit (`isDueForAction()`/`scopeDueForAction()`)
  und `nextAction()` hängen alle am Feld `area`; `stage` ist nur der
  Prozess-Schritt. `createRzv()` und `updateRzv()` setzen deshalb neben
  `stage = rzv` auch `area = extrajudicial` zurück (Verlaufseintrag
  `returned_from_judicial`); der Gerichts-Tab hängt über `$showJudicialTab`
  am Datensatz `debt_judicial_proceedings`, nicht mehr an `area`, und
  `updateJudicial()` bleibt für dokumentierte Verfahren erlaubt.
  `DebtCaseIntakeService` setzt einen ehemals gerichtlichen Fall bei
  geplatzter RZV-Rate zurück auf `area = judicial`/`stage = judicial`.
  Bestandsfälle wurden per Migration
  `2026_09_07_100000_return_rzv_cases_to_extrajudicial_area` nachgezogen.
- **Abgabe aus dem Widerruf (07.09.2026, Fall H004319):** Neben Webhook
  und SEPA-Storno-Modal eröffnet jetzt auch der Knopf „Ans
  Forderungsmanagement abgeben" auf der Widerruf-Seite einen Fall mit
  Einstieg `mandate_revoked` (`DebtCaseIntakeService::handoverFromCancellation()`,
  gemeinsamer Kern `openOrUpgradeMandateRevokedCase()`); optional wird die
  E-Mail-Anmahnung als extern erledigt nachgetragen. Details im Wiki
  `WIDERRUFE-MODULE.md`.
- **Anhängen vs. laufender Mahnprozess (07.09.2026, Fall OS003259):**
  `DebtCaseIntakeService::handleRateAppended()` überschreibt die Stufe nur
  noch, wenn am Vertrag keine weitere Rücklastschrift offen ist
  (`ContractPayment::bounced()`); sonst bleibt der Prozess (z. B. ein
  frisch getroffener RLS-Entscheid „von vorne") stehen und die neue Rate
  kommt nur in `appended_payment_ids` (Verlaufseintrag mit `kept_stage`).
  Ein bereits beobachteter Einzug wandert beim nächsten Anhängen in die
  Serie. **`reconcileAppendedMonitoring(Contract)`** läuft nach
  `ContractController::updatePaymentPlan()` und
  `ContractPaymentRebuildService::rebuild()`: stornierte Serien-Raten
  werden aus `appended_payment_ids` entfernt; ist die beobachtete Rate
  selbst weg (Status nicht mehr scheduled/pending/submitted/confirmed),
  geht der Fall auf `stage = new`, `deadline_at = heute`,
  `appended_payment_id = null` (Verlaufseintrag `dropped_payment_ids`).
  Bestand per Migration `2026_09_07_110000_reconcile_appended_monitoring_cases`.
  Tests: `AppendedMonitoringReconcileTest`, `ContractAppendBouncedTest`.
- **Zahlungseingang stornieren:** `POST /hub/receivables/{case}/payments/{payment}/void`
  (`manage_receivables`, Pflicht-`reason`) → `DebtCaseActionService::voidPayment()`:
  Soft-Delete auf `debt_case_payments`, Verlaufseintrag
  `DebtCaseEvent::TYPE_PAYMENT_VOIDED` (Payload: Betrag, Datum, Art,
  Referenz, Grund), Wiedereröffnung eines durch die Zahlung geschlossenen
  Falls (Ausgang `paid`/`rzv`; bei RZV wird die `completed`-Vereinbarung
  wieder `active`, `monitoring_until = heute`), bei laufender RZV rückt die
  Wiedervorlage für den jüngsten Eingang einen Monat zurück. Abgelehnt
  (422): Spiegel-Buchungen mit `source_contract_payment_id` (sonst legt
  `syncManualSettlement()` sie erneut an) und `method = online`.
  UI-Muster wie „Schreiben verwerfen": Inline-Alpine in `tab-overview`.
  Achtung: Die `use`-Importe aus `show.blade.php` gelten NICHT in den
  Partials — jedes Partial bringt seinen eigenen `@php use …;`-Block mit.
- **Ruhend-Bereich im Prozess-Flow**: Pseudo-Spalte `on_hold` in
  `BOARD_COLUMNS` (Pause-Marker statt Stufennummer); ruhende Fälle erscheinen
  ausschließlich dort (auch gerichtliche), mit Badges „Geparkt"/„Beim Anwalt"/
  „Wartend (bis …)" und „ruht seit … — Stand: <Stufe>". Arbeitslisten filtern
  `is_on_hold` heraus — Ausnahme seit 08/2026: erreichte Wiedervorlage
  (`hold_resume_due`) bringt den Fall zusätzlich in `todo` (Badge
  „Wiedervorlage erreicht"); die Pipeline-Statistik führt „Ruhend" als
  eigenen Posten.
- **Arbeitsliste** ist nach Art der Arbeit getrennt (`work_list` im
  Daten-Endpoint, Kategorie je Fall im Feld `category`):

    | Kategorie | Bedeutung | Kriterium |
    |---|---|---|
    | `todo` | echter To-do, Schreiben oder Entscheid steht an | fällig **und** (`nextAction()` liefert einen Schritt **oder** RLS-Entscheidung offen **oder** Wiedervorlage erreicht) |
    | `check_payment` | nur Zahlungseingang prüfen (RZV-Rate, angehängte Lastschrift) | fällig, aber **kein** Schritt vorgesehen |
    | `waiting` | Frist bzw. Wartefenster läuft — nichts zu tun | nicht fällig |
    | `judicial` | eigener Bereich | `area = judicial` |

    Maßgeblich ist also **nicht die Frist allein**, sondern ob ein Prozess-Schritt
    ansteht. Vorher stand alles Fällige in einer Card „Heute fällig": 127 Zeilen,
    in denen laufende Ratenzahlungen und beobachtete Lastschriften die
    eigentliche Arbeit verdeckten.
- **Prozess-Flow statt Kanban-Board**: Die Stufen liegen untereinander und
  verbunden (`.stage-flow-glattt` in `theme_glattt.css`), je Zeile Anzahl,
  offene Summe und ein Anteilsbalken; die Fälle einer Stufe klappen bei Bedarf
  auf (`x-collapse`). Das frühere horizontale Board (`.pipeline-board-glattt`)
  ist entfallen — neun Spalten nebeneinander zwangen zum Scrollen in zwei
  Richtungen und zeigten nie, wie viel Geld je Stufe offen ist. Die Fall-Karten
  (`.pipeline-card-glattt`) sind geblieben.
- **Standortfilter**: ausschließlich der Sidebar-Filter (`localStorage.selectedBranch`
  + Event `branchChanged`) — die Seite hat bewusst keinen eigenen Standort-Dropdown.
  Beim Wechsel bleibt die Ansicht stehen und wird nur gedimmt
  (`refreshable-glattt`/`is-refreshing`); Ladeplatzhalter nur beim Erstaufruf,
  layoutgetreu (`x-stat-skeleton type="table"` bzw. Skelett-Board mit denselben
  Spalten- und Kartenklassen).
- **Datumsfelder**: flatpickr (`altFormat: 'd.m.Y'`, `locale: 'de'`, `$watch` je
  Feld). Die Skripte werden auf der Detailseite selbst geladen — das Hub-Layout
  bringt sie nicht mit; ohne sie zeigen alle fünf Felder den ISO-Wert. Das
  Kalender-Design kommt aus `theme_glattt.css` (Abschnitt „FLATPICKR"), dort
  liegt auch der z-index, damit der Kalender vor dem Modal-Backdrop steht.
- **Nachweis am Fall**: Das versendete Schreiben hängt **an seinem
  Verlaufseintrag** — der Nachweis steht dort, wo der Vorgang steht (verknüpft
  über `payload.message_id` des Events, Komponente `.timeline-doc-glattt`).
  Aufklappbar zeigt es den **exakten Wortlaut zum Versandzeitpunkt**
  (`debt_case_messages.body_html`), den Download des abgelegten PDFs
  (`pdf_path`/`pdf_disk`) und den Link zum Zendesk-Ticket. Ein Badge „Text
  angepasst" (`text_edited`) zeigt, ob jemand vor dem Versand von Hand
  eingegriffen hat — gesetzt wird es nur bei **echter** Abweichung vom
  Vorlagentext (`render()` liefert `text_edited`), denn das Modal schickt den
  Text immer mit, auch unverändert. Vorlagenänderungen wirken nie rückwirkend —
  der Snapshot bleibt. Eine eigene Card „Versendete Schreiben" gibt es nicht
  mehr; sie hat denselben Vorgang ein zweites Mal aufgelistet.
- **Das Versand-Modal zeigt das komplette Schreiben in echter Optik und der
  Text wird direkt darin bearbeitet (seit 20.08.2026).** Die Vorschau liefert
  das voll gerenderte Schreiben als `frame_html` (E-Mail: echter Mail-Rahmen;
  Brief: `dunning-letter` mit `webPreview`-Flag — fixe Elemente laufen im
  Fluss mit, Logo als Data-URI, keine Falzmarken) in einen iframe
  (`.letter-preview-glattt`). Der Fließtext-Bereich `#editable-body` wird per
  JS `contenteditable` (plaintext-only, Paste immer als Klartext) und gold
  markiert; jede Eingabe fließt als Klartext in `body_text` →
  `render(..., $bodyOverride)`. Abgeschickt wird exakt, was im Blatt steht;
  Platzhalter werden auch im bearbeiteten Text noch ersetzt, „Vorlage
  wiederherstellen" lädt den Frame neu. Bei E-Mails ist zusätzlich der
  **Betreff editierbar** (`subject` → `render(..., $subjectOverride)`).
  Drei Fallstricke: (1) `networkidle` wird auf Hub-Seiten nie erreicht —
  Browser-Tests warten auf `domcontentloaded`; (2) auf schmalen Screens zoomt
  `resizeFrame()` das 210-mm-Blatt passend; (3) die Vorschau **simuliert die
  Fälligstellung** der letzten Mahnung im Speicher
  (`wouldDemandFullBalance()`), sonst zeigte sie eine andere
  Forderungsaufstellung als der später erzeugte Brief. QR-Code und
  Bezahl-Button sind in der Vorschau Platzhalter — der echte Link entsteht
  erst beim Versand; der Vorschau-QR ist deshalb rot als „Vorschau-QR — nicht
  versenden" markiert und führt auf die Hinweis-Seite `/shared/pay/vorschau`.
- **Aktions-Modal ist kanalabhängig**: Symbol, Kopffarbe, Empfänger-Zeile und
  Button-Text kommen aus `nextAction()['channel']`. E-Mail → Papierflieger,
  „Versand per Zendesk an <Adresse>", Button „Jetzt per Zendesk senden". Brief →
  Drucker-Symbol, **Anschrift** statt E-Mail (fehlt sie in Phorest, steht das
  rot da), Button „PDF erzeugen & Fall weiterschalten". Vorher stand über jeder
  Vorschau „Versand per Zendesk an …", auch wenn nur ein PDF zum Ausdrucken
  entstand.
- **Modale** folgen dem Theme-Kopf (`modal-glattt-header-content` →
  `-icon`/`-text`/`-title`/`-close` + Farbvariante). `modal-glattt-title` und
  `modal-glattt-close` gibt es **nicht** — mit ihnen blieb der Titel schwarz auf
  dem farbigen Gradient und das „×" unformatiert. Rückfragen laufen über das
  Bestätigungs-Modal (`askConfirm()`), Rückmeldungen über `window.showToast()`;
  kein `confirm()`/`alert()`/`prompt()`.
- **Fallakte als JSON (seit 27.09.2026, native App):** `GET /hub/receivables/{case}/data`
  (`ReceivablesController::data()`, Recht `view_receivables`). Alles, was die Fallseite neben dem
  Fall braucht, rechnet seither **einmal** `caseContext()` — für `show()` und `data()`; die
  Beschriftungen des Einstiegs, der Verlaufsfarben, Zahlungsarten und Gerichts-Datumsfelder
  liegen in `DebtCase::ENTRY_LABELS`, `DebtCaseEvent::COLORS` und den Controller-Konstanten,
  nicht mehr im Blade. `getForClient()` übergibt den nächsten Schritt, damit die Kundenseite
  dieselbe Kategorie und Beschriftung zeigt wie die Übersicht. Test `ReceivablesAppDataTest`.
- Kunden-Tab: `resources/views/hub/clients/partials/claims.blade.php`
  (Endpoint `/hub/receivables/client/{clientId}`).
- **Kundenkonto-Modal** auf der Übersicht: Liste aus
  `/hub/receivables/account-balances` (Salden + Namen aus `client_statistics`,
  kein Phorest-Aufruf), Anlegen per `POST /hub/receivables`
  (`ReceivablesController::store` → `openClientAccountCase()`). Der Betrag ist
  ein Text-Feld mit Komma und dynamischem €-Overlay, kein `type="number"`.
- **Ohne Vertrag blendet die Oberfläche aus**, was einen Zahlungsplan
  voraussetzt: Vertragslink, SEPA-Zeile und SEPA-Aktionen. Board, Arbeitsliste
  und Kunden-Tab zeigen statt der Vertragsnummer „Kundenkonto"
  (`casePayload()['has_contract']`).
- Vertrags-Banner: `hub/contracts/show.blade.php`; Sidebar-Link:
  `v2/partials/summary-sidebar.blade.php`.
- IBAN-Tab: `hub/institutes/tabs/bank.blade.php`
  (Endpoints in `InstituteController`, `/phorest/institute/{branchId}/bank-account`).

### Cron

- `receivables:detect-direct-unpaid` täglich 07:15 (Route
  `/api/cron/detect-direct-unpaid`). Trifft Verträge mit `source` NULL oder `hub` — in Prod ist
  die Spalte nullable und der Unterschrift-Flow schreibt seit 10/2026 NULL; bis 11.12.2026
  filterte der Lauf nur auf `hub` und fand deshalb keinen einzigen Direktzahler. Verträge der
  Institutsseite (`institute`) und Altverträge bleiben außen vor. Cutoff `signed_at >= 2026-08-01` —
  ältere Bestände über den Excel-Import (offen).
- `receivables:reconcile-payment-links` stündlich (Route
  `/api/cron/reconcile-debt-payment-links`) — Mollie-Sicherheitsnetz.
- `receivables:sync-client-account-balances` täglich 06:45 (Route
  `/api/cron/sync-client-account-balances`) — spiegelt die Phorest-Kundenkonten.
- `receivables:detect-client-account-debts` täglich 07:30 (Route
  `/api/cron/detect-client-account-debts`) — eröffnet reife Fälle. **Muss nach
  dem Sync laufen**, sonst arbeitet die Erkennung mit dem Stand von gestern.
- `receivables:check-judicial-follow-ups` täglich 07:45 (Route
  `/api/cron/check-judicial-follow-ups`, `--dry-run` zeigt nur) — meldet
  erreichte Wiedervorlagen im gerichtlichen Verfahren einmal als
  Sammelmeldung (seit 24.10.2026; Cloud-Scheduler-Job muss angelegt werden,
  `cron:audit` meldet ihn sonst als fehlend).
- Alle Cloud-Scheduler-Jobs mit `--max-retry-attempts=3` anlegen.

#### Kundenkonto-Spiegel im Detail

Der Sync läuft **einmal** über die Kundenliste (`getAllClientsPaginated`,
200 je Seite, ~110 Requests bei 22.000 Kunden) — der Kontostand steckt bereits
in der Listen-Antwort (`creditAccount.outstandingBalance`), es braucht also
keinen Aufruf je Kunde. Archivierte Kunden bleiben außen vor: Wer im
postalischen Mahnweg ist, wurde vom Hub selbst archiviert und hat längst einen
Fall.

- `open_since` = **erste Sichtung**, nicht das echte Alter der Schuld: Phorest
  liefert nur den aktuellen Stand. Die 14-Tage-Regel zählt deshalb ab dem
  ersten Sync — nach dem Rollout entstehen die ersten automatischen Fälle also
  zwei Wochen später. Bestand vorher: über den Button „Kundenkonto-Fall". In
  der Oberfläche heißt das Feld darum bewusst **„beobachtet seit"**.
- `open_since` bleibt bei Teilzahlungen stehen (sonst startete die Reifezeit bei
  jeder Zahlung neu) und wird erst zurückgesetzt, wenn das Konto **ausgeglichen**
  ist.
- `handled_cents` merkt den Betrag, für den bereits ein Fall eröffnet wurde.
  Ohne diese Marke entstünde nach einer Abschreibung (WNB) jede Nacht ein neuer
  Fall — der Saldo bleibt in Phorest ja stehen. Beim Ausgleich des Kontos fällt
  die Marke weg, damit eine spätere neue Schuld wieder greift.
- Salden **ohne Standort** werden übersprungen und geloggt: Ohne Institut gibt
  es keine Bankverbindung und damit kein versendbares Schreiben.

### Statistik

Berichtsseite **„Schulden"** auf `/hub/reports` (Recht `view_report_debts`):
8 KPIs (`KpiRegistry`, Quelle `schulden`) und 4 Statistiken
(`schulden.flow`, `schulden.rls-reasons`, `schulden.pipeline`,
`schulden.outcomes`) — als Registry-Statistiken auch im Eigenen Dashboard
wählbar. CSV-Export-Quellen `debts-flow`, `debts-pipeline`, `debts-outcomes`.
Zeitreihen beginnen mit dem Modulstart 08/2026.

**Bestands-KPIs (`open_total`, `active_cases`) zeitraumgerecht:** Endet der
Zeitraum vor heute, liest `ReceivablesReportService::getKpis()` den letzten
täglichen Snapshot innerhalb des Zeitraums aus `office_kpi_snapshots`
(`receivables_total_cents`/`_cases`, Standortfilter über `visibleBranch`);
ohne Snapshot (vor 09/2026) liefert er `null`. Nur der laufende Zeitraum
rechnet live. Vorher zeigten Monatsverlauf der Berichte-Übersicht, Vorperiode
und „Ø 12 M" immer den heutigen Bestand (Befund 13.10.2026).

### Tests

`tests/Feature/Receivables/`: `DebtCaseIntakeTest` (Weiche, Cluster, Gebühr,
RLS-Entscheidung statt Auto-Eskalation, Mandatsentzug, § 367),
`DebtCaseActionsTest` (Zendesk, PDF, Fristen,
Monitoring, Entscheid), `DebtCaseHoldTest` (Ruhend-Status: Pflicht-Begründung,
Arbeitslisten-Ausschluss, automatische Reaktivierung inkl. neu entschiedener
Weiche), `ReceivablesProcessFlexibilityTest` (Umbau 08/2026: Wartend mit
Wiedervorlage, extern erledigte Schritte, Fälligstellungs-Wahl, Zahlung mit
Raten-Zuordnung), `AppendedMonitoringReconcileTest` (Anhängen bei weiteren
offenen RLS, stornierte beobachtete Rate), `RzvAgreementTest` (GC-Verknüpfung, geplatzte RZV-Rate ohne
Auto-Eskalation, Plan-Anpassung beider Einzugsarten, RZV nach PfÜB: Rückkehr
in die außergerichtliche Bearbeitung und zurück), `DebtCasePaymentVoidTest`
(Storno: Nachweis, Wiedereröffnung, RZV läuft weiter, Ausnahmen, Rechte),
`RzvBreachAndSepaPauseTest` („Vereinbarung nicht eingehalten": alle drei
Wiedereinstiege, Vorbelegung, Sperre bei offenen GoCardless-Einzügen, altes
Verhalten ohne `reentry`; SEPA-Pause mit der 1. Mahnung: Option erscheint/fehlt,
Pause vor dem Brief, kein Brief bei gescheiterter Pause, ohne Feld wie bisher),
`RzvIndividualPlanTest` (individueller Ratenplan inkl. Summen-Prüfung,
Mandats-Neuanlage aus dem Fall mit GC-Ratenanlage, Al-Kaki-Migration), `AppendedDebitsTest`
(Mischfall: zahlbarer Rest in Schreiben und Bezahllinks, Brief-Ankündigung des
Anhängens), `ReceivablesPagesTest` (Seiten, Rechte, Banner),
`ReceivablesManagementTest` (Vorlagen, IBAN, HTTP-Aktionen, Gericht, Kosten, RZV),
`DunningEmailFrameTest` (Mail-Rahmen: Absender, Eskalation, Zendesk-Tauglichkeit,
Mobilbreite), `DetectDirectUnpaidTest`, `ClientAccountDebtsTest` (Kundenkonto:
Spiegel, Reifezeit, Erkennung, Guards, Prozessweg ohne Vertrag, manuelles
Anlegen), `LegacyDebtImportTest` und `LegacyDebtWorksheetTest` (Prüflisten-
Round-Trip: Vorbefüllung, Aussortieren, Korrekturen, neue Zeilen, Zahlenformate).

!!! warning "Http::fake() ersetzt keinen bestehenden Stub"
    Ein zweiter `Http::fake([...])`-Aufruf im selben Test hängt sich **hinter**
    den ersten — beim Matching gewinnt weiterhin der alte. Wer im Testverlauf
    unterschiedliche Antworten braucht (z. B. Kontostand vor und nach einer
    Teilzahlung), registriert **einen** Stub als Closure, die eine
    Test-Eigenschaft ausliest.

### Import der Bestandsliste (Excel/CSV)

Der Alt-Bestand (Google Sheet „Schuldner-Liste und Mahnverfahren", ~3.100
Zeilen, 2021–2026) wird per Command importiert:

```bash
php artisan contracts:resolve-legacy-client-ids            # 1. fehlende Client-IDs der Altverträge via Phorest auflösen
php artisan receivables:legacy-worksheet datei.csv          # 2. Excel-Prüfliste der offenen Fälle erzeugen
#    … Prüfliste vom Büro durchgehen lassen …
php artisan receivables:import-legacy datei.csv --worksheet=pruefliste.xlsx             # 3. Dry-Run mit Report
php artisan receivables:import-legacy datei.csv --worksheet=pruefliste.xlsx --execute   # 4. echter Lauf
```

!!! tip "Ohne Prüfliste geht es auch"
    `--worksheet` ist optional; ohne die Option importiert der Befehl die Liste
    unverändert. Für den echten Bestand ist die Prüfliste aber der vorgesehene
    Weg — siehe nächster Abschnitt.

Umsetzung in `LegacyDebtImportService` (+ Command `ImportLegacyDebtList`):

- **Zuordnung**: Mandatsreferenz → `contracts.legacy_mref`, sonst Kundennummer →
  `contracts.legacy_kundennummer` (bei mehreren Verträgen: Vertrag mit Client-ID
  bevorzugt, dann der zuletzt vor dem Vorfall geschlossene). Fehlende Client-IDs
  werden über `client_statistics.external_id` nachgeschlagen.
- **Fall-Bildung**: alle *offenen* Zeilen eines Vertrags → **ein aktiver Fall**
  (Stufe aus dem weitesten dokumentierten Schritt: Mail → Brief → letzte Mahnung →
  Mahn-/Vollstreckungsbescheid inkl. Gerichtsakte); jede *abgeschlossene* Zeile →
  eigener geschlossener Fall (`paid` bzw. `written_off` mit WNB-Datum/-Grund).
- **Salden**: Hauptforderung als fester Betrag in `debt_cases.legacy_principal_cents`
  (Altverträge haben keine Raten-Zeilen; `principalCents()` bevorzugt diesen Wert),
  10-€-Strafen als `rls_fee`-Kostenpositionen, „Sonstige Kosten" als `other`,
  Zahlungen als `debt_case_payments`. Plausibilitätsprüfung: müsste − bezahlt ≙
  NOCH OFFEN, Abweichungen landen im Warnungs-Report.
- **Kommentare** der Liste (inkl. Bearbeiter-Kürzel und Datum) werden Notiz-
  Ereignisse in der Fall-Timeline; Ereignis-Daten (`created_at`) sind die
  historischen Daten aus der Liste — die Statistik stimmt damit rückwirkend.
- **Idempotenz** über `debt_cases.legacy_source_key` (Zeilen-Fingerprint bzw.
  `legacy-contract:{id}`); ein erneuter Lauf legt nichts doppelt an. Verträge
  mit bereits aktivem Hub-Fall werden übersprungen (Warnung → manuell mergen).
- **Reports**: nicht zuordenbare/übersprungene Zeilen und Warnungen als CSV
  unter `storage/app/legacy-debt-import/{timestamp}/`.
- GoCardless wird beim Import **nicht** angefasst; `sepa_paused_at` ist nur der
  Marker aus der Liste.

### Prüfliste: Excel raus, korrigierte Excel wieder rein

Die Alt-Liste ist über Jahre gewachsen und in Beträgen und Mahnstufen nicht
durchgängig verlässlich. Die **Zuordnung** dagegen sitzt: Von 3.106 Zeilen
finden 3.061 ihren Vertrag (34 nicht zuordenbar, 11 unlesbar/Duplikat). Geprüft
werden muss also nur das, was noch Geld bedeutet — und das sind **150 offene
Fälle über 127.163,99 €** (Median 260 €, 82 davon über 250 €). Genau die stehen
in der Prüfliste.

`LegacyDebtWorksheetService` (+ Command `ExportLegacyDebtWorksheet`) erzeugt eine
`.xlsx` mit zwei Blättern: „Offene Fälle" und „Anleitung". Export- und
Importformat sind **dieselbe Datei**, gelesen wird nach Spaltenüberschrift —
die Spaltenreihenfolge ist also egal, und die Datei kann beliebig oft
überarbeitet und erneut geprüft werden.

#### Eine Zeile je Vorfall

Die Liste ist bewusst **flach**: Jede Rücklastschrift, jede Zahlung, jeder
Verzicht bekommt eine eigene Zeile — 150 Fälle ergeben so **307 Vorfalls-Zeilen**
(39 Spalten). Ein Fall ist die Gruppe zusammenhängender Zeilen, getrennt durch
eine kräftigere Linie. Damit ist der Verlauf im Blatt selbst nachvollziehbar,
statt in einer aggregierten Zeile zu verschwinden.

**Kopfdaten stehen nur in der ersten Zeile eines Falls** (Fall-Schlüssel, Kunde,
Vertrag, Institut) — ebenso die Schritt- und Gerichtsdaten, die den ganzen Fall
betreffen. Tragen mehrere Zeilen desselben Falls widersprüchliche Schritt-Daten
ein, gewinnt das **späteste** und der Import meldet es im Hinweis-Report.

| Spaltengruppe | Wer füllt | Bedeutung |
|---|---|---|
| Fall (nicht ändern), Zeile lt. Liste | Hub | Zuordnungs-Schlüssel — nicht überschreiben |
| Aktion | Büro | `importieren` / `ignorieren` (Auswahlliste) |
| Status | Büro | `offen` / `bezahlt` / `abgeschrieben (WNB)` / `Ratenzahlung läuft` |
| Kunden-Nr., Name lt. Liste, **Name lt. Phorest** | Hub | Gegenprobe der Zuordnung — erst lokaler Kundenspiegel, dann Phorest live |
| Vertrag, Mandatsreferenz, Institut | Hub | aufgelöster Vertrag |
| Datum, Wievielte RLS in Folge, Was | Büro | der Vorfall selbst (Auswahlliste bei „Was") |
| **Betrag dieses Vorfalls €**, Gebühren, Sonstige Kosten | Büro | **der einzelne Vorfall, nicht der Gesamtstand** |
| Zahlung eingegangen am, Zahlbetrag € | Büro | Teilzahlungen zeilengenau |
| Abgeschrieben am, Grund der Abschreibung | Büro | bei Status WNB |
| 1./2. Zahlungserinnerung, 1./letzte Mahnung | Büro | außergerichtliche Schritte als Datum |
| Mahnbescheid, Widerspruch, Vollstreckungsbescheid, Einspruch, Aktenzeichen | Büro | gerichtliches Verfahren |
| Zwangsvollstreckung, PfÜB, Gerichtsvollzieher | Büro | Vollstreckung |
| Wer/Wann/Kommentar 1 + 2 | Büro | werden Notiz-Ereignisse in der Timeline |
| Auffälligkeit | Hub | Saldo unplausibel, Vertrag hat schon einen aktiven Fall … |

**Es gibt keine Spalte „Stufe"**: Der Hub leitet Prozessstufe *und* Wiedervorlage
aus dem letzten ausgefüllten Schritt ab. Wer die Daten pflegt, pflegt damit
automatisch die Stufe — eine Fehlerquelle weniger.

Vorbefüllte Spalten sind grau hinterlegt, Aktion, Status und „Was" haben
Excel-Auswahllisten, Beträge sind als Euro und Daten als `TT.MM.JJJJ` formatiert,
die Kopfzeile ist eingefroren. Sortiert wird **auffällige Fälle zuerst, darunter
nach offenem Betrag absteigend**.

#### Rückimport

Mit `--worksheet=` ist die Prüfliste die **alleinige Quelle der offenen Fälle**;
die CSV liefert dann nur noch die abgeschlossene Historie (bezahlt, WNB). Es gibt
keine Korrekturschicht mehr, die nachträglich Beträge überschreibt — was in der
Excel steht, wird angelegt. Weiter gilt:

- **`ignorieren`** hält die Zeile heraus; bleibt keine Zeile übrig, entsteht kein Fall.
- **Beträge werden je Vorfall gebucht** — 10-€-Gebühren, sonstige Kosten und
  Teilzahlungen bleiben als eigene Positionen sichtbar. Die Hauptforderung ist
  die Summe der Vorfalls-Beträge; weicht sie vom Wert der Alt-Liste ab, ist das
  ein Fund und keine Ungenauigkeit (in der Echtliste betraf das genau einen Fall,
  10 € Differenz).
- **Zeilen ohne Fall-Schlüssel** sind neu erfasste Fälle: Der Vertrag wird über
  die Kundennummer gesucht; findet sich keiner, aber ein Phorest-Kunde, entsteht
  ein **Kundenkonto-Fall ohne Vertrag** (dafür ist `contract_id` nullable). Die
  Vorlage bringt dafür 30 Leerzeilen mit.
- **Unlesbare Zeilen brechen den Lauf ab**, bevor irgendetwas angelegt wird
  (falsche Aktion, unbekannter Status, unlesbares Datum) — ein halb eingelesener
  Bestand wäre schlimmer als gar keiner. Zeilennummer und Kunde stehen im Abbruch.
- **Hinweise** (widersprüchliche Schritt-Daten, Saldo-Abweichungen) landen als
  `pruefliste-hinweise.csv` im Report-Ordner.

#### Konventionen der geprüften Liste (Büro, 08/2026)

Die vom Büro durchgearbeitete Prüfliste nutzt Konventionen, die der Import
versteht (abgestimmte Entscheidungen vom 14.08.2026):

- **Zukünftiges „Zahlung eingegangen am" ohne Zahlbetrag** ist kein
  Zahlungseingang, sondern der **geplante Einzugstermin der ans Planende
  angehängten Rate**. Der Import legt je Termin ein `rate_appended`-Ereignis an,
  verknüpft die geplante Vertragsrate mit passendem Fälligkeitsdatum
  (±5 Tage Toleranz, weil GoCardless auf den nächsten Werktag schiebt —
  IDs in `debt_cases.appended_payment_ids`) und stellt den Fall auf
  „Rate angehängt — Beobachtung" (`monitoring_until` = nächster Einzug + 13
  Tage). Gerichts- und RZV-Fälle behalten ihre Stufe. Termine ohne geplante
  Rate im Hub (GC-seitiger Dauerauftrag) stehen als Hinweis im Ereignis.
  Der GoCardless-Webhook verbucht die Serie dann automatisch
  (`DebtCaseIntakeService::handleAppendedSeriesSettled()`): jeder Einzug wird
  dem Fall gutgeschrieben (Spiegel über `source_contract_payment_id`,
  idempotent), der letzte schließt ihn bei Saldo 0 als `appended_settled` —
  bleibt ein Rest (Gebühren), fällt der Fall in die Arbeitsliste. Eine RLS auf
  eine Rate der Serie legt den Fall zur Entscheidung vor (zurück zur
  Zahlungserinnerung oder weiter — seit 08/2026 keine Auto-Eskalation mehr).
- **Zukünftiges Zahldatum MIT Zahlbetrag**: Der Betrag ist real eingegangen
  (z.B. überwiesene Gebühren), das Datum nur der Anhänge-Termin — gebucht wird
  zum **Vorfallsdatum**.
- **Zusatzspalte „GEPRÜFT"** (nicht Teil des Exports): Der Wert „ANWALT"
  erzeugt eine Notiz „⚖️ Anwalt eingeschaltet" am Fall, verknüpft mit dem
  Widerruf des Vertrags (`ContractCancellation`), wo einer im Hub existiert.
- **Freitext-Gründe** werden auf die Auswahlliste gemappt („Konto gesperrt"/
  „Konto erloschen" → „Konto gesperrt/erloschen", „RUECKGABE MANGELS DECKUNG" →
  „Keine Deckung", „Phorest-Schuld" → „Unbezahlte Behandlung"). Der Sonderwert
  **„direkte Vorauszahlung"** bleibt stehen und startet den Fall als
  **Direktzahler-Einstieg** (`direct_unpaid`).
- **Aus der Prüfliste gestrichene Fälle**: Ein offener Fall der CSV, dessen
  Fall-Schlüssel in der Prüfliste fehlt, wurde vom Büro als erledigt
  aussortiert — er wird als **bezahlter Alt-Fall** importiert (Ausgleichs-
  zahlung auf Saldo 0), damit Historie und Statistik ihn behalten. Einzelne
  gestrichene Zeilen innerhalb bestehender Fälle bleiben dagegen draußen.
- **Kommentar-Kürzel** werden beim Round-Trip nicht doppelt vorangestellt
  („[JaTa] [JaTa] …").

Abgesichert in `LegacyDebtWorksheetTest` (Konventions-Abschnitt am Ende).

### Import der Bestands-RZV-Liste („RATENZAHLUNGEN"-Sheet)

```bash
php artisan receivables:import-rzv datei.csv            # Dry-Run mit Report
php artisan receivables:import-rzv datei.csv --execute  # echter Lauf
```

`LegacyRzvImportService` (+ Command `ImportLegacyRzvList`), **nach** dem
Schulden-Import ausführen:

- Kundennummer → Vertrag (gleiche Auflösung wie beim Schulden-Import) →
  **aktiver Fall des Vertrags** (sonst wird ein neuer Fall angelegt) — die
  RZVs sind damit beim Prod-Einspielen direkt mit den importierten Fällen
  verlinkt.
- Konditionen als `DebtRzvAgreement` (Zahltag 01./15. + Bemerkung in den
  Notizen), Fall in Stufe „RZV läuft" mit Wiedervorlage im Monat nach der
  letzten gezahlten Rate; Restsumme 0 → geschlossen mit Ausgang „RZV".
- Jede gezahlte Monatsspalte (Format „10 25") wird ein Zahlungseingang;
  Marker in Monatszellen („Stundung", „MAHNVERFAHREN", „wird angehängt")
  werden Notizen. Zahlenformat des Sheets ist englisch („1,361.44 €") —
  der Parser kann beide Formate.
- Die Hauptforderung wird so gesetzt, dass der offene Saldo **exakt der
  Restsumme** entspricht; Plausibilitätsprüfung Forderung − Raten = Rest
  (Abweichungen → Warnungs-Report, meist Zahlungen vor Beginn der
  Monatsspalten). Idempotent über einen Import-Marker an der Vereinbarung.
- GoCardless wird nicht angefasst — Alt-RZVs laufen extern.

### Tests (Import)

`LegacyDebtImportTest`: bezahlt/WNB/offen/gerichtlich, Kommentar-Übernahme,
Saldo-Rechnung, Idempotenz, Kollision mit aktivem Hub-Fall.
`LegacyRzvImportTest`: laufende/abbezahlte RZV, Verknüpfung mit bestehendem
Fall, Saldo = Restsumme, Marker als Notizen, Idempotenz.

### Offen / Nachgang

- Import der Bestandsliste auf Prod ausführen (erst
  `contracts:resolve-legacy-client-ids`, dann `receivables:legacy-worksheet`
  und die Prüfliste vom Büro durchgehen lassen, dann Dry-Run mit
  `--worksheet=…`, dann `--execute`)
- Feinkonzept: härtere Eskalation bei Cluster „aktiv widersprochen",
  Bündelung mehrerer Verträge eines Kunden, automatischer Wochenreport

## Changelog

| Datum | Änderung |
|---|---|
| 11.12.2026 | Neustart eines RLS-Falls hebt die Fälligstellung der Gesamtsumme auf (`liftFullBalanceOnRestart()`, H004096/BS000990; Einzelfall-Migration `2026_12_11_100000`); Vorlage „neue Bankverbindung" auch im harten Weg und mit dem Mandatsende stornierte angehängte Raten zählen weiter als angehängt (`appended_awaits_mandate`, H003872); Hinweis „Vermutlich schon bezahlt" an Kundenkonto-Fällen mit passendem Direktzahler-Vertrag (`directContractBehindAccount()`, BI007587); Kontoinhaber der Schreiben „Labrado + Schlüter GmbH"; `receivables:detect-direct-unpaid` trifft auch Verträge ohne Herkunftsangabe; native Fallakte zeigt den Hinweis und die wartende angehängte Rate |
| 27.11.2026 | Per GoCardless eingezogene RZV-Raten werden automatisch gutgeschrieben (`creditRzvCollection()`, Spiegel `rzv_rate`, Wiedervorlage zur nächsten Rate, Schließen mit dem letzten Einzug); Restsummen-Fälle behalten dabei ihre Hauptforderung (OS004130); Befehl `receivables:credit-rzv-collections`; Einstieg `manual`: „Forderungsfall eröffnen“ im Aktionen-Menü des Zahlungen-Reiters ohne geplatzte Rate (OS003395, `openManualCase()`, Route `hub.contracts.open-case`, Rechte `manage_receivables` + `manage_gocardless`); `receivables:repair-appended-fee-mirrors --include-cancelled --contract=…` für Gebühren-Spiegel an stornierten oder gelöschten angehängten Raten (H004645) |
| 19.11.2026 | Mitangehängte fremde Gebühren mindern die Mahnung nicht mehr (HB000838); Einzug einer angehängten Rate wird auch nach Neustart des Falls gutgeschrieben |
| 18.11.2026 | Über den Fall bezahlte Raten zählen bei Restsummen-Fällen nur einmal (`settledThroughCaseSums()`, Bs000751); „Fall wieder öffnen“ für bezahlt geschlossene Fälle mit Rest; „Forderungsfall eröffnen“ an geplatzten Raten ohne Fall (H004635); Befehle `contracts:void-duplicate`, `contracts:complete-paid`, `phorest:archive-client-courses --on=` |
| 15.11.2026 | 50-€-Weiche zählt erledigte Forderungen nicht mehr als Altschuld (H004794) |
| 15.11.2026 | Befehl `receivables:end-rzv {Fall} [--reentry=restart\|final\|decision] [--user=ID] [--dry-run]` — dieselbe Aktion wie der Knopf, für Korrekturen über `scripts/prod-artisan.sh` |
| 15.11.2026 | „Vereinbarung nicht eingehalten": laufende und geplatzte RZV beenden, Wiedereinstieg im Dialog wählen (`reentry`), Sperre bei offenen GoCardless-Einzügen; Häkchen „SEPA-Einzüge jetzt pausieren" im Versand-Dialog der 1. Mahnung (`sepa_pause_option`, `pause_sepa`); beides auch nativ in der App |
