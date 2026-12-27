# Bonus-Board

Das Bonus-Board macht das glattt-Bonussystem für jede Mitarbeiterin sichtbar:
Was gilt für mich, wo stehe ich, was ist schon sicher, was fehlt noch — mit
Hochrechnung, Serien-Anzeige und einer kleinen Celebration, wenn sich seit dem
letzten Besuch etwas verbessert hat. Für die Verwaltung ist jeder Bonus eine
konfigurierbare Regel aus dem **Boni-Baukasten** — nichts ist fest programmiert.
Diese Seite beschreibt **Absicht, Fachregeln (Vorbehalt, Hochrechnung, Ranking,
Parken, Freeze, Sichtstufen), Datenmodell, Engine, Endpunkte und Rechte**; die
Bedienung Schritt für Schritt steht im Nutzerhandbuch.

!!! nutzerhandbuch "Bedienung: Serie „Bonus-Board" 1–5 im Nutzerhandbuch"
    [Bonus-Board 1 – Mein Bonus im Bonus-Board](https://hilfe.hub.glattt.com/bonus-board/1/) ·
    [2 – Challenges verstehen](https://hilfe.hub.glattt.com/bonus-board/2/) ·
    [3 – Bonus-Board für die Leitung](https://hilfe.hub.glattt.com/bonus-board/3/) ·
    [4 – Regeln & Challenges anlegen](https://hilfe.hub.glattt.com/bonus-board/4/) ·
    [5 – Monatsabschluss im Bonus-Board](https://hilfe.hub.glattt.com/bonus-board/5/)

    Angrenzend: [Admin 1 – Benutzer und Rollen](https://hilfe.hub.glattt.com/admin/1/)
    (Bonus-Klasse und askDANTE-Verknüpfung am Benutzer),
    [Admin 7 – Personal und Vergütung](https://hilfe.hub.glattt.com/admin/7/) (Bonus-Auszahlungen),
    [Grundlagen 6 – Die Startseite einrichten](https://hilfe.hub.glattt.com/grundlagen/6/) (Kachel „Mein Bonus"),
    Serie [Widerrufe](https://hilfe.hub.glattt.com/widerrufe/) (Entscheidung, der der Bonus folgt).

## Inhaltsverzeichnis

- [Für Anwender — Überblick](#fur-anwender-uberblick)
- [Für Entwickler](#fur-entwickler)
    - [Fachregeln: Mein Board](#fachregeln-mein-board)
    - [Sichtstufen und Management-Sicht](#sichtstufen-und-management-sicht)
    - [Fachregeln: Boni-Baukasten](#fachregeln-boni-baukasten-regeln-challenges)
    - [glatttolympia: Disziplinen, Medaillen, Jury](#glatttolympia-disziplinen-medaillen-jury)
    - [Minimalziele, Widerrufe, Korrekturen, Monatsabschluss](#minimalziele-widerrufe-korrekturen-monatsabschluss)
    - [Springertage](#springertage)
    - [Google-Bewertungen](#google-bewertungen)
    - [Bonus-Klassen](#bonus-klassen)
    - [Datenmodell](#datenmodell)
    - [Engine](#engine)
    - [HTTP-Schicht](#http-schicht)
    - [Rechte](#rechte-migration-permissioncatalog-gates)
    - [Frontend](#frontend)
    - [Tests](#tests)
    - [Bewusste Entscheidungen](#bewusste-entscheidungen)

---

## Für Anwender — Überblick

**Was das Modul leistet.** Jede Mitarbeiterin sieht auf `/hub/bonus` ihren Monat: was schon
gesichert ist, wo sie gerade steht, was die Hochrechnung bis Monatsende verspricht und wie
viele Abwesenheitstage zählen — je Bonus-Regel als Ziel-Karte mit Fortschrittsbalken, dazu
Ranking-Challenges, Serien und die Team-Zeile des eigenen Instituts. Leitung und Büro
schalten in eine Management-Sicht (Institute vs. Minimalziele, Boni je Mitarbeiterin, offene
Widerrufe, CSV/PDF-Export). Die Verwaltung baut jeden Bonus als Regel: Empfängerinnen,
Kennzahl, Bedingung, Prämie, Serien, Sichtbarkeit — und schließt den Monat mit einem
eingefrorenen, versionierten Stand ab, der die Auszahlungsbasis ist.

**Grundsätze, die überall gelten:**

- **Live-Betrachtung mit Vorbehalt statt stiller Abzüge.** KPZ zählen, bis ein Widerruf
  entschieden oder der Monat eingefroren ist. Ein eingegangener, noch nicht entschiedener
  Widerruf macht die betroffenen KPZ überall sichtbar zu „unter Vorbehalt" (schraffiert) —
  abgezogen wird nichts, solange die Verwaltung nicht entscheidet.
- **Hochrechnung nur für Summen.** Das bisherige Monatstempo wird linear fortgeschrieben —
  Orientierung, keine Garantie. Ein Schnitt oder eine Quote (KPZ je Beratungsgespräch) wird
  nicht hochgerechnet und ist im laufenden Monat nie „erreicht", höchstens „auf Kurs".
- **Stichtag Monatsende.** Wer am Monatsletzten in einer Bonus-Klasse ist, wird für den ganzen
  Monat nach ihr bewertet. Ohne Klasse steht die Person nicht auf dem Board.
- **Abwesenheit mindert den Bonus** (bis 5 Tage voll, 6–10 halbiert, ab 11 entfällt) — nur bei
  Boni mit aktivierter Abwesenheitsregel, Datenquelle Dienstplan askDANTE. Wer im Monat
  keinen Arbeitstag hat, ist nicht bonusberechtigt.
- **Der finale Freeze ist unveränderlich.** Danach sind Korrekturen, Entscheidungen und
  weitere Freezes gesperrt; das Board zeigt für diesen Monat den eingefrorenen Stand.
- **Drei Sichtstufen, drei Rechte:** eigene Zahlen, eigenes Institut (Standortleitung), alle
  Institute (Büro).
- **Springertage verschieben Instituts-KPZ.** Hilft eine Mitarbeiterin einen Tag in einem
  anderen Institut aus, bekommt ihr abgebendes Stamminstitut +3 KPZ (Ausgleich für die
  fehlende Kraft) und das aufnehmende Institut −5 KPZ (es verkauft mit fremder Hilfe). Die Tage kommen aus askDANTE (Abwesenheit
  „Springereinsatz"), weitere ergänzt die Verwaltung von Hand. Persönliche KPZ und der
  Unternehmens-Gesamtwert bleiben echte Verkäufe.
- **Google-Bewertungen werden einzeln von Hand erfasst** (keine API, keine Scraper); der
  Positiv-Saldo je Institut × Monat ist das Google-Mindestziel.

**Wo was erledigt wird:**

| Vorgang | Anleitung |
|---|---|
| Board öffnen, Monat auf einen Blick, Ziel-Karten lesen, Team-Stand des Instituts | Bonus-Board 1 |
| Challenges erkennen, Ranking lesen, Blind-Challenge, Serien und Meilensteine | Bonus-Board 2 |
| Management-Sicht öffnen, Institute vs. Minimalziele, Boni je Mitarbeiterin, offene Widerrufe, Stand herausgeben (CSV/PDF) | Bonus-Board 3 |
| Verwaltung öffnen, Regel-Assistent (Grundlagen & Empfänger, Kennzahl & Bedingung, Prämie & Extras), Challenge für einen Monat, Minimalziele und Sichtbarkeit | Bonus-Board 4 |
| Widerrufe entscheiden (zählt / zählt nicht / parken), Wert-Korrekturen, Springertage, Monat einfrieren, Google-Bewertungen pflegen | Bonus-Board 5 |
| Bonus-Klasse und askDANTE-Verknüpfung am Benutzer setzen | Admin 1 |
| Bonus-Auszahlungen | Admin 7 |
| Kachel „Mein Bonus" auf der Startseite | Grundlagen 6 |

---

## Für Entwickler

### Fachregeln: Mein Board

Was `/hub/bonus` je Nutzerin zeigt und wie die Werte zu lesen sind:

- **Dein Monat auf einen Blick**: Schon gesichert / Aktueller Stand /
  Hochrechnung aufs Monatsende / Abwesenheitstage.
- **Ziel-Karten**: je Bonus-Regel ein Fortschrittsbalken. Der volle Balken ist
  der aktuelle Stand, der schraffierte Teil sind KPZ **unter
  Widerrufs-Vorbehalt** (ein Widerruf ist eingegangen, aber noch nicht
  entschieden — abgezogen wird nichts, solange die Verwaltung nicht entscheidet).
- **Hochrechnung**: das bisherige Monatstempo linear bis zum Monatsende
  fortgeschrieben — Orientierung, keine Garantie. Gilt nur für **Summen**
  (verkaufte KPZ, Bewertungs-Saldo). Ein **Schnitt oder eine Quote** (z.B.
  KPZ je Beratungsgespräch) wird nicht hochgerechnet: Der aktuelle Wert ist
  die Einordnung, und er kann bis zum Monatsende noch kippen.
- **Status je Ziel**: „Erreicht" (ggf. „– unter Vorbehalt"), „Auf Kurs",
  „Offen"; nach Monatsende nur noch „Erreicht"/„Nicht erreicht". Bei
  Schnitten/Quoten gibt es im laufenden Monat **nie „Erreicht"**, höchstens
  „Auf Kurs" — und das nur, wenn der Wert **jetzt schon am Ziel** liegt
  (2,0 bei Ziel 2,6 ist „Offen", nicht „auf Kurs"). Der Bonus daraus zählt bis
  zum Monatsende nur in der Hochrechnung, nicht in „Schon gesichert".
- **Ranking-Challenges**: Die Tabelle zeigt im laufenden Monat einen
  **Zwischenstand** — gewertet wird der Stand am Monatsende, jeder Platz kann
  sich noch ändern. Der Status markiert nur, wenn KPZ unter Widerrufs-Vorbehalt
  den Platz gerade halten („ohne Vorbehalt Platz 3"); nach Monatsende steht
  dort „Endstand".
- **Serien**: Regeln mit Serien-Bonus zeigen die erreichten Monate in Folge als
  Punkte und was beim nächsten Meilenstein extra winkt (z.B. 3 bzw. 6 Monate).
- **Level (seit 29.09.2026, Entscheidung Jan):** Stufen gibt es erst ab Zielerreichung,
  weil es erst ab da Boni gibt — **Bronze 100 %, Silber 120 %, Gold 135 %, Diamant 150 %**
  der Zielerreichung (Ist inkl. Vorbehalt; `secured_level` ohne). Jedes Ziel nennt die nächste
  Stufe und was dafür fehlt („Silber · noch 12 KPZ bis Gold"); Balken haben hinter dem Ziel
  Platz bis Diamant. **Serie** gibt es für alle Regeln (Monate in Folge am Ziel aus den
  eingefrorenen Vormonaten), **Tagesziel** für Summen-Ziele (Rest ÷ verbleibende Arbeitstage
  aus dem Dienstplan, sonst Werktage). **Abzeichen** je Nutzerin: Monatsziel, Bronze, Silber,
  Gold, Diamant (kumulativ), Serie 3/6, Qualität (KPZ je BG erreicht), Ganzkörper (Vertrag mit
  ≥ 6 Zonen im Monat), 10 KPZ an einem Tag. Gezeigt in der App (Startseite groß, Board);
  das Web-Board bekommt die Felder mit, zeigt sie aber noch nicht (offen).
- **Celebration**: Hat die Nutzerin seit ihrem letzten Besuch zu einer Verbesserung
  beigetragen, gibt es Konfetti und eine persönliche Lob-Nachricht.
- **Abwesenheitsregel**: bis 5 Abwesenheitstage im Monat → voller Bonus, 6 bis 10
  Tage → halbiert, ab 11 Tagen → entfällt (Regel gilt nur für Boni mit aktivierter
  Abwesenheitsregel, Entscheidung Jan 09.09.2026). Verkaufs- und Qualitäts-Boni sind ausgenommen.
  Datenquelle ist der Dienstplan (askDANTE); die Verwaltung kann Tage mit
  Begründung korrigieren.
- **Startseite**: Die Kachel „Mein Bonus" lässt sich über „Karte hinzufügen"
  auf der Startseite platzieren (eigener `/tile`-Endpoint, siehe HTTP-Schicht).

### Sichtstufen und Management-Sicht

!!! note "Prod-Rechte der Standortleitung (29.09.2026, TestFlight-Befund 174)"
    Die Rolle „Institute Leitung" hatte in Prod `manage_bonus_rules` (geerbt über `manage_settings`)
    und damit `view_bonus_board_all` — sie sah die Management-Sicht aller Institute. Migration
    `2026_09_29_120000_limit_institute_leitung_bonus_board_to_branch` entzieht beides und gewährt
    `view_bonus_board_branch`; der Umschalter heißt für sie „Mein Institut".

Das Board kennt seit 17.09.2026 **drei Sichtstufen**, jede an ein eigenes Recht
gebunden (Rechteverwaltung → Zweig „Bonus-Board"):

| Stufe | Recht | Wer sieht was |
|---|---|---|
| Eigene Zahlen | `view_bonus_board` | nur die eigene Zeile plus Team-Stand des Instituts (Grundrecht, Voraussetzung für die beiden anderen) |
| Mein Institut | `view_bonus_board_branch` | Umschalter **„Mein Institut"**: Management-Sicht nur mit dem eigenen Institut (Heimat-Institut der Nutzerin) — Standortleitung |
| Alle Institute | `view_bonus_board_all` | Umschalter **„Management"**: alle Institute und Mitarbeiterinnen — Büro. `manage_bonus_rules` schließt diese Stufe ein |

In der Stufe „Mein Institut" enthält die Sicht (und der Export) nur Personen,
Instituts-Zeile und offene Widerrufe des eigenen Instituts; Personen ohne
Institut (Office/Management) fehlen. Ranking-Challenges bleiben vollständig —
ein Ranking ohne die anderen Teams sagt nichts, und jede Teilnehmerin sieht es
in der eigenen Sicht ohnehin komplett. Ohne Heimat-Institut greift die
Instituts-Stufe nicht (die Nutzerin bleibt bei den eigenen Zahlen). Der Knopf
„Verwaltung" erscheint weiterhin nur mit `manage_bonus_rules`.

Wer eine Management-Stufe hat, kann auf dem Board in die nüchterne
Management-Sicht wechseln (Stand 09.09.2026):

- **Institute vs. Minimalziele**: jedes Institut mit farbigem Standort-Symbol
  (Farbe aus dem Institut-Modul, Muster wie im Buchungsstand) in der dort
  konfigurierten Reihenfolge, dazu KPZ Ist / davon Vorbehalt / gesichert /
  Minimalziel mit Zielerreichungs-Balken (voll = gesichert, schraffiert =
  Vorbehalt) und Status. Eine Zeile ist **grün hinterlegt**, sobald das
  Minimalziel erreicht ist („erreicht" bzw. „erreicht – unter Vorbehalt"), und
  **leicht grün**, wenn die Hochrechnung das Ziel erreicht („auf Kurs"). Im
  beendeten Monat entfällt die Spalte Hochrechnung.
- **Boni je Mitarbeiterin**: kompakte, gebänderte Tabelle, nach Institut
  gruppiert (Reihenfolge wie oben, Personen ohne Institut zuletzt), innerhalb
  nach Klasse (Leitung → Beratungsgesprächsspezialistin → glattt Spezialistin)
  und Name. Spalten: Name, Klasse, Abwesenheit, Erreichte Ziele, Hochrechnung
  (nur laufender Monat), **Bonus ganz rechts**. Die Instituts-Zeile trägt die
  Summen und lässt sich zuklappen; eine Person lässt sich aufklappen und zeigt
  jedes Ziel: in der Spalte Klasse Ist/Ziel mit grauer Erklärung daneben
  (Überverkauf „+51 über Ziel, davon 10 unter Vorbehalt (41 gesichert)" bzw.
  Rest bis zum Ziel) und darunter der **Balken mit Zielmarke**: gesichert
  voll, Vorbehalt schraffiert, senkrechter Strich am Ziel — was rechts darüber
  hinausgeht, ist Überschuss; leichte Beschriftung mit Ist-Wert und „Ziel N".
  Derselbe Balken steht in der Instituts-Tabelle unter dem Institutsnamen.
  Arbeitstage stehen neben dem Namen. Ganz unten steht die Gesamtzeile.
  **Ziele und Bonus in der Übersicht zählen ohne KPZ unter Vorbehalt**:
  „Erreichte Ziele" = gesichert erreichte Ziele, „Bonus" = gesicherter Bonus;
  der Anteil unter Vorbehalt steht als grauer Hinweis daneben („+2 Vorbehalt",
  „+120,00 € Vorbehalt"). **Im beendeten Monat** (Monatsende vorbei oder final
  eingefroren) entfällt die Hochrechnung, es bleibt der Endbetrag.
- **Abwesenheit**: Tage aus dem Dienstplan, Hinweis „Bonus halbiert" /
  „Bonus entfällt" in derselben Zeile. Unter dem Namen steht die Zahl der
  Arbeitstage im Monat. **Wer im Monat keinen Arbeitstag hat, ist nicht
  bonusberechtigt** — die Zeile ist durchgestrichen, es werden keine Ziele
  gewertet. Am Monatsanfang gilt das erst, sobald für den Monat überhaupt
  Arbeitszeiten vorliegen (nächtlicher Abgleich) — bis dahin sehen alle ihre
  Ziele. Ist eine Nutzerin nicht mit ihrem askDANTE-Mitarbeiter verknüpft,
  zeigt die Zeile „nicht verknüpft" (die Karte zählt die Fälle im Kopf): Dann
  sind weder Abwesenheit noch Arbeitstage prüfbar, die Person zählt vorerst als
  berechtigt mit 0 Abwesenheitstagen. Verknüpfung: Admin → Benutzer → Feld
  „askDANTE-Mitarbeiter".
- **Export** (Buttons CSV / PDF im Kartenkopf, jede Management-Stufe; enthält
  exakt das, was die Sicht zeigt — die Standortleitung exportiert nur ihr Institut):
  CSV = eine Zeile je Person × Ziel (Institut, Klasse, Arbeits-/Abwesenheitstage,
  Faktor, Ziel, Bezug, Ist, Vorbehalt, Zielwert, Status, Prämie gesichert / inkl.
  Vorbehalt / Hochrechnung, Monatsbonus), Excel-DE-tauglich (BOM, Semikolon,
  Dezimalkomma). PDF (A4 quer) = Institute vs. Minimalziele, Personen je Institut
  mit allen Zielen, Fortschrittsbalken und Status, Gesamtzeile, offene Widerrufe.
- **Offene Widerrufe mit Bonus-Relevanz**: Vertragsnummer (Link zum Vertrag,
  darunter die Widerrufsnummer), Kundenname, Verkäuferin, Institut, Eingang im
  deutschen Datumsformat, KPZ und Entscheidung.

### Fachregeln: Boni-Baukasten (Regeln & Challenges)

Verwaltung unter `/hub/bonus/verwaltung`. Jede Regel besteht aus
Empfängerinnen (Bonus-Klassen — optional **nur bestimmte Institute**, also
Klasse × Standort, z.B. eine Aktion für drei Standorte — oder einzelne
Nutzerinnen), Kennzahl + Bezug
(persönlich / je Institut / alle Institute), Bedingung (Minimalziel erreicht,
fester Schwellenwert, je Einheit über dem Ziel, Prozent des Ziels,
Wettbewerb/Ranking inkl. Gruppen-Duell mit Qualifikations-Minimum, **alle
relevanten Teams erreichen ihr Minimalziel** — relevant sind die in der
Bedingung gewählten Institute, sonst die Empfänger-Institute, sonst alle
Institute mit Minimalziel; optional in Prozent des Ziels, z.B. „25 % Boost,
wenn alle drei Teams 100 % erreichen"), Prämie
(fester Betrag, Betrag je Einheit mit Team-Split & Deckel, %-Aufschlag auf
den Monatsbonus, Sachprämie, Team-Budget), optionalen Serien-Stufen und
Sichtbarkeit.

- **„Prozent des Minimalziels"** zeigt überall das **effektive Ziel**:
  Bei 120 % von 160 steht im Board, im Export und im PDF „Ziel 192", der
  Balken-Strich sitzt bei 192, und „Erreicht – unter Vorbehalt" bedeutet,
  dass die 192 nur mit Vorbehalts-KPZ geschafft sind. Der Hinweis nennt
  das Minimalziel dazu („Ziel = 120 % des Minimalziels (160)").
- **Zielwert für Leitungen** (Schritt 3, bei Bedingungen am Minimalziel):
  Standard ist bei **Challenges das normale Standortziel**, bei regulären
  Regeln das Leitungs-Minimalziel; beides lässt sich je Regel fest
  erzwingen. Ohne eigenes Leitungs-Minimalziel gilt immer das Standortziel.
- **Gutscheinverkäufe (Gutscheinwert, online + Kasse)** — Kennzahl für Instituts-Challenges
  (Challenge „Cozy Christmas“ Dezember 2026, Jan 30.11.2026). Gezählt wird der **Gutscheinwert**
  in Euro inklusive Aktions-Guthaben, nicht der Kaufpreis: Online-Käufe über den Hub-Shop zählen
  sofort für das beim Kauf gewählte Institut, Verkäufe an der Phorest-Kasse kommen aus dem
  nächtlichen Verkaufsspiegel (**Stand Vortag**). Erstattete Online-Käufe zählen nicht, Rückgaben
  an der Kasse mindern. Mit Zählzeitraum wie bei den nachgetragenen KPZ (Ende im Challenge-Monat,
  Start ab Vormonat). Das Ziel ist ein **Schwellenwert je Institut** (z. B. Bielefeld 2.000 €,
  Hannover 1.500 €); ohne eigenen Wert gilt der allgemeine Schwellenwert.
- **Zusatzbedingung „anteiliges KPZ-Minimalziel“** (Challenges mit Bezug „Je Institut“): Die
  Prämie gibt es nur, wenn das Institut bis zum Ende des Zählzeitraums den Tagesanteil seines
  KPZ-Minimalziels verkauft hat — Monatsziel × Tag des Enddatums ÷ Tage des Monats, kaufmännisch
  gerundet (Ende 24.12., Ziel 160 → 124 KPZ). Gezählt werden die Verträge des Challenge-Monats bis
  einschließlich Enddatum, ohne geparkte KPZ und ohne Springertage. Institute ohne Minimalziel
  haben die Bedingung nicht.
- **Nachgetragene KPZ (Papierzettel)** — Kennzahl für Challenges, bei denen ein Team alte
  Behandlungseinstellungen in den Hub überträgt (Büro-Challenge Dezember 2026, Jan 27.11.2026).
  Eine nachgetragene Zone in einer Sitzung zählt als 1 KPZ (5 Zonen in 9 Sitzungen = 45 KPZ).
  Es zählen nur Papier-Nachträge **mit Werten** (Joule oder Millisekunden) und nur Einträge der
  **Teilnehmerinnen aus Schritt 2** — wer die Prämie bekommt, zählt auch. Bezug „Team gemeinsam“
  addiert alle Teilnehmerinnen zu einem Stand, „Jede für sich“ misst einzeln. Bei einer
  Monats-Challenge lässt sich ein **Zählzeitraum** festlegen: Das Ende liegt im Challenge-Monat,
  der Start darf davor liegen (frühestens am Ersten des Vormonats — „Challenge für Dezember,
  gezählt wird ab dem 26.11.“). Maßgeblich ist der Tag der Eingabe, nicht das Behandlungsdatum.
  Die Challenge erscheint erst im Board ihres Monats; Einträge aus den Tagen davor stehen dann
  schon im Stand. In der App kennen Regel-Assistent (`BonusRuleForm`: `periodFrom`/`periodUntil`,
  `metricHasPeriod` aus dem Katalog) und Board (`periodText()`, `ownValueText()`) dieselben
  Felder ab dem nächsten Build; ältere Builds zeigen den Stand ohne die beiden Hinweise. Das Ziel ist ein
  fester Schwellenwert. Auf dem Board sieht jede Teilnehmerin den gemeinsamen Stand und nur ihren
  **eigenen Beitrag**; die Management-Sicht zeigt den Beitrag je Person. Die Hochrechnung läuft
  auf das Ende des Zählzeitraums, nicht auf das Monatsende.
- **Ranking-Challenge** (Bedingung „Ranking-Challenge (Plätze mit
  Preisen)", Prämie „Preise je Platz"): Teams (Institute aus Schritt 2, leer
  = alle mit Minimalziel) oder einzelne Mitarbeiterinnen werden nach der
  Kennzahl sortiert. Team-Ranking wahlweise **in Prozent des Minimalziels**
  (fair bei unterschiedlich großen Teams). Gleichstand = gleicher Platz, der
  nächste entfällt (1, 1, 3). Optionales Qualifikations-Minimum. Preise je
  Platz als Betrag und/oder Sachprämie; beim Team-Ranking je Teammitglied
  oder als Team-Budget (nicht in der €-Summe). **Gesichert** ist der Platz,
  den die Teilnehmerin auch ohne die eigenen Vorbehalts-KPZ gegen die vollen
  Werte der anderen hält — nie besser als der aktuelle Platz.
  **Blind-Challenge** (Häkchen in Schritt 3): Teilnehmerinnen sehen im
  laufenden Monat nur den eigenen Wert, keine Platzierung und keine Prämie;
  die Management-Sicht **aller Institute** sieht alles, nach Monatsende auch die
  Teilnehmerinnen. Die **Instituts-Sicht** der Standortleitung gilt als Teilnehmerin:
  nur die eigene Team-Zeile ohne Platz (`BonusBoardController::blindfoldForBranch`,
  seit 29.09.2026, TestFlight-Befund 182), und die Ziel-Zeilen ihrer Mitarbeiterinnen
  sind wie in der eigenen Sicht entblindet — kein Platz, keine Prämie (Befund 186).
  Jedes Ranking bekommt eine eigene Karte oben auf dem Board (beide Sichten)
  und erscheint zusätzlich als Zeile in der Bonusliste jeder Teilnehmerin
  („Platz 2 von 5 · Preis …"). Im PDF gibt es einen Abschnitt
  „Ranking-Challenges", im CSV steht der Platz im Status.
- **Challenges sind monatsgebunden:** In Schritt 1 wird statt freier Daten
  ein **Challenge-Monat** gewählt (vorbelegt mit dem in der Verwaltung
  gewählten Monat, Auswahl Vormonat bis 12 Monate voraus); die Laufzeit ist
  immer der 1. bis letzte Tag dieses Monats — der Server normalisiert auch
  abweichend geschickte Daten. Die Verwaltung zeigt seit 10.09.2026 zwei
  Karten: **Bonus-Regeln** (dauerhaft) und **Challenges**, gruppiert nach
  Jahr und Monat, der aktuelle Monat aufgeklappt; Challenges ohne Laufzeit
  stehen unter „Laufend". Hintergrund: Bis 10.09.2026 schob der Wizard beim
  Bearbeiten die Laufzeit um einen Tag nach vorn (Datum kam als
  UTC-Zeitstempel an, `substring(0, 10)` ergab den Vortag); die Migration
  `2026_09_10_120000_normalize_bonus_challenge_months` hat bestehende
  Challenges auf den gemeinten Monat gezogen (Starttag ≥ 28. = Folgemonat),
  `valid_from`/`valid_until` sind seither als `date:Y-m-d` gecastet.
- **Basis des %-Aufschlags** (Schritt 4): „nur der reguläre Bonus" (zwei
  Challenges mit je 25 % ergeben zusammen +50 %) oder „gesamter Monatsbonus
  inkl. vorher berechneter Aufschläge" (25 % auf 125 % = +56,25 %; die
  Reihenfolge ist die Anlage-Reihenfolge der Regeln). Regeln von vor dem
  10.09.2026 ohne Angabe rechnen weiter auf den gesamten Monatsbonus; neue
  Regeln starten mit „nur regulärer Bonus".
- **Kennzahlen:** Als Kennzahlen stehen die internen Bonus-Kennzahlen (verkaufte
  KPZ, KPZ je Beratungsgespräch, stattgefundene Beratungsgespräche
  `consultations_held`, Google-Saldo) und **jede Kennzahl der
  KpiRegistry** zur Verfügung (Registry-Kennzahlen nur je Institut oder
  unternehmensweit — mitarbeiterscharf liefert die Registry nicht).
  `consultations_held` (seit 03.11.2026) zählt je Person, Institut oder unternehmensweit
  dieselben Gespräche wie der Nenner von KPZ je BG (Tagesmessung der Staff-Performance,
  `total_consultations`) und ist eine Summe — wird also hochgerechnet.

### Stufenbonus: Leitungsbonus ab Januar 2027

Entscheidung Jan, 27.12.2026. Zwei Regeln der Klasse „Leitung“, gültig ab 01.01.2027 (angelegt von
der Migration `2026_12_27_180100_start_leadership_bonus_2027`); die früheren Leitungsregeln enden am
31.12.2026.

**„Leitungsbonus: Stufenbonus“** (`condition_type = all_goals`, `reward_type = stages`): Der Monat
ist geschafft, wenn das Institut alle vier Ziele erreicht. Mit jedem geschafften Monat in Folge steigt
die Stufe: 500 €, 1.000 €, ab dem dritten Monat 2.000 €.

| Ziel | Zielwert |
|---|---|
| Verkaufte KPZ | Minimalziel je Institut (ab 01/2027: BI 175, H 165, OS 155, HB 105, BS 100) |
| KPZ je Beratungsgespräch im Team | 2,6 für alle, steht in der Regel |
| Geworbene KPZ (Freunde werben) | je Institut (BI 26, H 23, OS 21, HB 11, BS 11) |
| Google | Positiv-Saldo 10 |

**„Leitungsbonus: KPZ-Bonus“**: 10 € je KPZ über dem Minimalziel, immer, auch wenn ein anderes Ziel
fehlt, und ohne Abwesenheitskürzung.

- **Joker:** einer je Person und Kalenderjahr, greift von selbst, wenn es im verfehlten Monat um
  Stufe 2 oder höher ging. Die Stufe bleibt, der Stufenbonus dieses Monats ist 0 €. Ohne Joker geht
  es im Folgemonat wieder um Stufe 1.
- **Start-Goodie:** Im ersten Monat der Regel (Januar 2027) geht es für alle Leitungen um Stufe 3.
  Verfehlt jemand den Januar, schützt der Joker Stufe 3. Wer später Leitung wird, beginnt bei Stufe 1
  mit eigenem Joker.
- **Stufe und Joker hängen an der Person.** Beim Institutswechsel gehen sie mit; gewertet werden die
  Ziele des jeweiligen Instituts.
- **Abwesenheit** kürzt nur den Stufenbonus. Die Stufe läuft weiter, wenn das Institut alle Ziele
  schafft.
- **Laufender Monat:** „geschafft“ steht erst am Monatsende fest, vorher zeigt die Karte nur, worum es
  geht und was fehlt.
- **Ab 01/2027 gibt es ein Minimalziel für Team und Leitung**, das getrennte Leitungsziel ist leer.

### glatttolympia: Disziplinen, Medaillen, Jury

Seit 02.11.2026 (Entscheidungen Jan, Entwurf 1 „Medaillenspiegel zuerst“) treten die Institute
monatlich in **Disziplinen** gegeneinander an. Die Olympiade ist eine **Klammer über
Team-Ranking-Challenges**: jede Disziplin ist eine normale Regel (`ranking_places`, Level Team,
Preis „Gold · Teambudget“ als Team-Budget), die zusätzlich `olympiad_id`/`olympiad_order` trägt.
Regeln bleiben Daten — Disziplinen lassen sich in der Verwaltung wie jede Challenge bearbeiten.

- **Medaillen aus Plätzen:** Platz 1/2/3 = Gold/Silber/Bronze. Gleichstand = gleicher Platz (1, 1, 3):
  beide Gold, beide das volle Teambudget, Silber entfällt. **Medaillenspiegel** in Olympia-Sortierung
  (Gold, Silber, Bronze; gleiche Bilanz = gleicher Platz). Gesamtsieg (`overall.leaders`) für alle Teams
  auf Platz 1, Preis als Text (`overall_prize_label`, Standard „Ein echter Goldbarren (ca. 1 g) …“).
- **Fix vs. Zwischenstand:** Medaillen aus **entschiedenen** Disziplinen (`state = final`) sind fix
  (`gold_fixed` …, `budget_fixed_cents`), alle anderen Zwischenstand. Entschieden ist eine Disziplin
  nach Monatsende, bei vollständiger Jury-Wertung und beim Zeitpunkt-Ranking (Schnellstart), sobald
  jedes Team einen Wert hat — „entschieden ist entschieden“, ein späterer Widerruf nimmt das Gold nicht.
  Beim Zeitpunkt-Ranking ist zudem **jede schon vergebene Medaille sofort fix** (niemand kann noch vor
  dem ersten Verkauf liegen): `entries[].medal_fixed`, `decided_medals` („Gold“, „Gold + Silber“), die
  Kachel zeigt „✓ Gold fix“ mit Podest (offene Stufen leer), der Spiegel zählt sie fett. Sobald **drei
  Medaillen vergeben** sind (drittes Team hat verkauft), gilt die Disziplin als entschieden — Podest,
  Goldrahmen, „✓ Entschieden“ —, auch wenn weitere Teams noch nicht verkauft haben.
- **0 ist keine Leistung:** Bei Olympiade-Disziplinen mit „höher gewinnt“ ist ein Wert von 0 nicht
  qualifiziert („noch keine Daten“) — sonst teilen sich am Monatsanfang alle Teams Gold für 0 KPZ über
  „Freunde werben“. Bei „niedriger gewinnt“ (No-Show-Rate, Widerrufe, Krankheitstage) ist 0 der beste
  Wert und zählt; mehr als zwei Goldträger zeigt die Kachel als „Gold geteilt: N Teams“.
- **Richtung je Ranking:** `condition_config.direction` (`desc` Standard, `asc` = niedriger gewinnt;
  Standard aus `BonusMetricResolver::defaultDirection()`). `assignRanks()` und der gesicherte Platz
  rechnen in dieser Richtung; bei „niedriger gewinnt“ ist `secured_value` der **schlechtere** Fall
  (Widerrufsquote inklusive offener Fälle).
- **Qualifikation nach Anzahl:** `condition_config.qualify_min_count` prüft die Basis-Anzahl der
  Kennzahl (`base_count`: Gespräche, Verkäufe, Termine, Köpfe) — Präzision ab 15 Gesprächen.
- **Jury-Disziplin** (`metric = jury_rank`): Plätze kommen aus `bonus_jury_rankings`, eingetragen
  direkt auf dem Board (Knopf in der aufgeklappten Disziplin, Recht `judge_bonus_olympiad` oder
  `manage_bonus_rules`): eine **Reihenfolge-Liste** (oben = Platz 1, Pfeile zum Verschieben, eine Notiz
  für alle — Jan 02.11.2026: Dropdowns je Institut waren „zu unruhig“), gespeichert als Plätze 1..n ohne
  Doppelung, bis dahin `state = jury`
  („Jury offen“, keine Medaille), gesperrt nach finalem Freeze.
- **Kennzahl-Arten:** neben `sum`/`ratio` gibt es `timestamp` (Schnellstart: Minuten seit Monatsbeginn,
  `display` „02.11. 09:41“, Hub-Verträge mit Uhrzeit, Institutsseiten-Verträge über die Erfassungszeit)
  und `rank` (Jury). Ranking-Einträge tragen `display`, `base_count`, `note`, `medal`, `medal_fixed`.
  Die Jury-Wertung ist ein Modal (`partials/olympiad-jury-modal.blade.php`), einmal je Seite in
  `index.blade.php` eingebunden — nicht im Olympiade-Partial, das in beiden Sichten steht.
- **Teilnehmer:** Olympiade-Disziplinen treten mit **allen sichtbaren Instituten** an (auch ohne
  Minimalziel), ausgeblendete (Magdeburg) nicht; geparkte Widerrufe zählen wie in allen Challenges nie.
  Disziplinen erzeugen **keine Ziel-Zeile je Person** (zehn Zeilen je Nutzerin, Budget statt Auszahlung)
  und stehen nicht in den Challenge-Karten — nur in der Olympiade-Karte (`board['olympiad']`).

**Die zehn Disziplinen des Vorlagen-Katalogs** (`OlympiadDisciplineCatalog`, Entscheidungen Jan 02.11.2026):

| # | Disziplin | Kennzahl | Richtung | Definition |
|---|---|---|---|---|
| 1 | Schnellstart | `first_sale_at` | früher | Zeitpunkt des ersten Vertrags im Monat je Institut |
| 2 | Hochsprung | `kpz_sold` relativ | höher | verkaufte KPZ ÷ Minimalziel × 100 |
| 3 | Präzision | `kpz_per_bg` (Institut) | höher | KPZ je Beratungsgespräch, qualifiziert ab 15 Gesprächen |
| 4 | Zuverlässigkeit | `no_show_rate` | niedriger | nicht erschienen ÷ gebuchte Beratungstermine (online + vor Ort, `active()->settled()`, wie No-Show-Matrix) |
| 5 | Publikumsliebling | `google_review_balance` | höher | Positiv-Saldo der manuell erfassten Bewertungen |
| 6 | Glanzleistung | `jury_rank` | Jury | Reihenfolge 1–5 durch die Jury (Sascha) |
| 7 | Standfestigkeit | `revocation_zone_rate` | niedriger | widerrufene KPZ ÷ KPZ der Monatsverträge (echter Widerruf = akzeptiert oder storniert; offene unter Vorbehalt), Stand beim finalen Freeze |
| 8 | Ausdauer | `treatments_per_100_active` | höher | bezahlte Behandlungen ÷ Kund:innen mit bezahltem Termin in den letzten 12 Monaten × 100 |
| 9 | Teamgeist | `referral_kpz` | höher | KPZ aus Monatsverträgen mit Werbung (`contract_referrals` nicht abgelehnt ODER Werbecode an der Website-Buchung ≤ 180 Tage vor Unterschrift) |
| 10 | Fitness | `sick_days_per_employee` | niedriger | Krankheitstage (`absence_ratio`, DISEASE) ÷ Köpfe des Instituts (KPI-relevant, zeitpunktgenau über `hr_employment_periods`), Langzeit-Episoden ab 43 Tagen ausgenommen, nur Teamwert |

**Startseite (seit 02.11.2026):** Der Kachel-Endpunkt `/hub/bonus/tile` liefert neben `me` den Block
`olympiad` (`BonusOlympiadService::tileSummary()`: `teams` mit `is_own`, `own`, `counts`, `leaders`,
`reach` = Disziplinen, in denen das eigene Team Platz 2 hält, mit Abstandstext). Im Hub rendert ihn die
Startseiten-Karte `olympiad` (`hub/start/_card-olympiad.blade.php`, Kartentyp in `StartPageConfig::CARD_TYPES`,
nur mit `view_bonus_board`; Migration `2026_11_02_121000` legt sie in jeder gespeicherten Startseite oben an),
in der App der Abschnitt `olympiad` (`AppStartLayout::SECTIONS`, Migration `2026_11_02_120000` hängt ihn in
jedes Rollen-Layout hinter den Bonus-Abschnitt; `CockpitOlympiadCard.swift`). Ohne Olympiade im Monat
zeigt die Hub-Karte einen Hinweis, die App lässt den Abschnitt still weg.

Anlegen: Verwaltung → Karte „glatttolympia <Monat>“ (Name, Teambudget je Gold, Gesamtpreis,
Disziplinen abhaken) oder `php artisan bonus:olympiad 2026-11 --apply` (ohne `--apply` Trockenlauf).
Höchstens eine aktive Olympiade je Monat (`BonusOlympiad::forMonth()`). Die Karte auf dem Board
(Entwurf 1): links Medaillenspiegel (fix fett, Zwischenstand „+N“, Budget genauso), rechts die
Disziplin-Kacheln im festen Zeilenraster; ein Klick klappt die Rangliste unter der Kachel-Reihe auf
(Rasterzeile mit `grid-column: 1 / -1`, Spaltenzahl aus dem gerenderten Raster). Entschiedene
Disziplinen tragen Goldrahmen, Pille „Entschieden“ und Podest (Silber links, Gold mittig, Bronze
rechts), laufende einen Live-Punkt, die Jury-Disziplin einen gestrichelten Rahmen. PDF-Export mit
Abschnitt Medaillenspiegel + Disziplinen (`BonusBoardExporter::olympiadForPdf()`).

**Erfassungsschluss und Einfrieren (Jan, 01.12.2026).** Nach Monatsende zählt in den Disziplinen
nur, was bis zum Monatsletzten 23:59:59 **erfasst** war: Die Engine reicht der Kennzahl für
Olympiade-Regeln die Option `entered_until` mit (`resolveForRule()`), der Resolver filtert damit
Google-Bewertungen (`google_reviews.created_at`) und Widerrufe (`contract_cancellations.created_at`;
ein erst danach erfasster Widerruf zählt auch nicht über den inzwischen stornierten Vertrag).
Anlass: Am 01.12.2026 wurden 22 November-Bewertungen nachgetragen, das Gold im Publikumsliebling
wechselte nach der Siegerehrung von Osnabrück zu Bremen. Der **Bonus** rechnet ohne
Erfassungsschluss — dort zählen nachgetragene Bewertungen weiter. Aus Phorest und askDANTE
abgeglichene Werte (No-Show, Behandlungen, Krankheitstage) haben keinen Erfassungszeitpunkt und
bewegen sich bis zum Einfrieren.

Der Endstand wird deshalb **an der Olympiade eingefroren**, unabhängig vom Freeze des Boards
(der erst nach Abwesenheiten und Widerrufen folgt): `bonus_olympiads.frozen_at`,
`frozen_by_user_id`, `frozen_payload` (Migration `2026_12_01_190000`). `BonusOlympiadService::
forBoard()` liefert den Schnappschuss statt des frisch gebauten Stands, `frozen_at` steht in der
Antwort (Web-Untertitel „eingefroren am …“), die Jury-Wertung ist dann gesperrt. Einfrieren:
`php artisan bonus:olympiad-freeze 2026-11 --apply` (ohne `--apply` Trockenlauf mit
Medaillenspiegel, `--unfreeze` hebt auf; nur nach Monatsende) oder `FreezeBonusOlympiadJob`.
November 2026 friert die Migration per verzögertem Job ein. Einen Knopf in der Verwaltung und
einen automatischen Lauf am Monatsersten gibt es noch nicht.

### Minimalziele, Widerrufe, Korrekturen, Monatsabschluss

- **Minimalziele**: KPZ-Minimalziel für das Team, **separates
  KPZ-Minimalziel für Leitungen** (leer = Team-Ziel gilt), geworbene KPZ
  („Freunde werben“, seit 27.12.2026) und Google-Mindestziel (Positiv-Saldo) je Institut × Monat. **Ziele gelten
  weiter, bis sie geändert werden**: Ein Monat ohne eigenen Eintrag erbt den
  jüngsten früheren Monat (Hinweis „übernommen aus …" in der Verwaltung;
  Speichern legt eigene Monats-Werte an). Jede Speicherung wird per Toast
  bestätigt.
- **Stufen der Leitungen** (seit 27.12.2026): je Leitung Stufe und Joker des Monats. Eine Stufe lässt
  sich mit Pflicht-Begründung setzen (z. B. nach einer Elternzeit); die Begründung steht auf dem Board
  der Leitung, die Folgemonate rechnen von dort weiter. Nach dem finalen Einfrieren gesperrt.
- **Offene Widerrufe**: je Fall **getrennt für Team-Bonus und persönlichen
  Bonus** „zählt" / „zählt nicht" / „parken" entscheiden (mit optionaler
  Begründung). Ohne Entscheidung zählen die KPZ weiter, stehen aber überall
  sichtbar „unter Vorbehalt". **Parken** nimmt die KPZ aus diesem Monat heraus
  (kein Vorbehalt mehr) und stellt sie im Folgemonat erneut zur Entscheidung —
  nur für den Bonus, keine andere Statistik ändert sich. Team und persönlich
  sind unabhängig: Das Team kann den Widerruf schon zugerechnet bekommen
  („zählt"), während er persönlich geparkt bleibt. Parken ist beliebig oft
  hintereinander möglich (Kette), solange der Folgemonat nicht final
  eingefroren ist. Wird der Widerruf im Widerrufe-Modul entschieden, folgt der
  Bonus automatisch: abgelehnt → zählt, akzeptiert → zählt nicht — der Fall
  bleibt in der Liste sichtbar („Widerruf abgelehnt · zählt"), die Buttons
  verschwinden. Hereingeparkte Fälle stehen mit Herkunft („aus August
  geparkt"), auf den Zielen erscheint „davon 6 aus dem Vormonat geparkt" bzw.
  „4 in den Folgemonat geparkt". Geparkte KPZ zählen im Folgemonat **nur für
  reguläre Summen-Ziele** (verkaufte KPZ), nicht im Schnitt KPZ je Beratungsgespräch —
  das Gespräch lag im Ursprungsmonat — und **nie in Monats-Challenges**
  (Entscheidung Jan, 20.09.2026): Ranking-, Prozent- und „alle Teams"-Challenges
  rechnen ohne hereingeparkte KPZ, die Challenge-Karte sagt das in der
  Unterzeile („geparkte Widerrufe zählen nicht"). Weil die Instituts-Übersicht
  hereingeparkte KPZ mitzählt, weicht ihr „KPZ Ist" von der Verkaufsstatistik
  (Vertrag zählt immer im Unterschriftsmonat) ab — die Tabelle nennt den
  Anteil unter der Zahl („davon 22 aus Vormonat geparkt"), auch im PDF.
- **Wert-Korrekturen**: jede Kennzahl (auch Abwesenheitstage) manuell
  korrigieren — **Begründung ist Pflicht**, alles landet im Audit-Trail und ist
  auf den betroffenen Board-Karten sichtbar.
- **Monatsabschluss**: den Stand jederzeit **einfrieren** (versioniert, mit
  Notiz). Ein als **final** markierter Stand ist die unveränderliche
  Auszahlungsbasis: weitere Freezes, Korrekturen und Entscheidungen sind dann
  gesperrt, das Board zeigt für diesen Monat den eingefrorenen Stand.
  Ein **Zwischenstand** lässt sich seit 19.11.2026 **neu berechnen** (frischer Stand mit derselben
  Notiz ersetzt den alten, z. B. nach korrigierten Minimalzielen) oder **entfernen**; finale Stände
  nicht. Hintergrund: Das Board zeigt einen Zwischenstand nie an (live gerechnet), aber jedes
  Einfrieren schreibt die Serien-Ergebnisse `bonus_rule_achievements` — ein alter, falscher Stand
  hätte die Serien der Folgemonate verfälscht.
- **Sichtbarkeit je Nutzerin**: Regeln pro Nutzerin gezielt ein-/ausblenden —
  zusätzlich zur Regel-Sichtbarkeit (nur Empfängerinnen / Instituts-Team / alle).

### Springertage

Entscheidung Jan, 18.11.2026. Ein **Springertag** ist ein Tag, an dem eine Mitarbeiterin in
einem anderen als ihrem Stamminstitut aushilft. Im Bonus bekommt das **abgebende
Stamminstitut +3 KPZ** (`kpz_credit`), das **aufnehmende Institut −5 KPZ** (`kpz_debit`) — je Tag,
immer voll (auch bei einem halben Tag in askDANTE).

**Wo es wirkt:** nur in den **Instituts-KPZ** (`kpz_sold`, Scope `branch`) — also Team- und
Leitungsziele, Überverkauf, Instituts-Übersicht und **auch Monats-Challenges** (Rankings,
„alle Teams am Minimalziel", glatttolympia; anders als geparkte Widerrufe). Persönliche KPZ
und der Unternehmens-Gesamtwert (`company`) bleiben echte Verkäufe; unterm Strich würden sonst
2 KPZ je Tag verschwinden. Die Werte liegen **je Eintrag** in der Tabelle; Standard aus
`config/bonus.php` (`springer_day.credit`/`debit`), damit eine spätere Änderung abgeschlossene
Monate nicht umschreibt.

**Quelle askDANTE.** Der askDANTE-Sync (`askdante:sync`) gleicht danach den laufenden und den
Vormonat ab (`App\Services\Bonus\SpringerDaySync::syncMonth()`), die Verwaltung bei jedem Aufruf
der Karte den gewählten Monat. Grundlage sind `hr_daily_times` mit `absence_reason = CUSTOM` und
`absence_name` „Springereinsatz…" (Abwesenheitsart `CUSTOM:Springereinsatz`, dieselbe wie bei den
Reisekosten) für Nutzerinnen mit `hr_employee_id`. Stamminstitut = `home_branch_id` bzw.
`phorest_branch_id` des Hub-Kontos.

**Einsatzort.** askDANTE kennt das Zielinstitut nicht. Reihenfolge:

1. Reisekosten-Abrechnung, deren Zeitraum den Tag abdeckt (`travel_expenses.destination_branch_id`,
   über `askdante_user_id`) → `target_source = travel`;
2. Phorest-Dienstplan (`getStaffWorkTimeTable`, WORKING-Schicht in genau einem anderen Institut,
   Staff → Konto über `ChatDutyService::staffToUser()`, 6 h im Cache) → `roster`;
3. sonst leer: Die Karte zeigt „Institut fehlt", der Tag **zählt erst, wenn die Verwaltung den
   Einsatzort einträgt** (`manual`).

**Was die Verwaltung tun kann** (Karte „Springertage" unter den Wert-Korrekturen, Web und App):
weitere Tage ergänzen (Tag → Person → Stamminstitut, vorbelegt aus dem Konto → Einsatzort),
Einsatzort nachtragen oder ändern, einen askDANTE-Tag **nicht zählen** lassen (`excluded`; Löschen
ginge nicht, der nächste Abgleich brächte ihn zurück) und wieder einschließen. Von Hand gesetzte
Angaben überschreibt der Abgleich nie; askDANTE-Tage, die dort gelöscht wurden, verschwinden nur,
solange niemand sie angefasst hat. Ein Tag je Person. Final eingefrorene Monate sind gesperrt.

**Anzeige:** Instituts-Tabelle und PDF nennen unter „KPZ Ist" „davon +6 aus Springertagen" bzw. „davon −10 aus Springertagen",
die Ziel-Karten „Springertage: −5 KPZ aus Springertagen — nur für den Bonus", der CSV-Export hat
die Spalte „davon Springertage". Darum weicht „KPZ Ist" wie bei geparkten Widerrufen von der
Verkaufsstatistik ab.

### Google-Bewertungen

`/hub/bonus/google-bewertungen`. Die Google-API ist nicht nutzbar (und Scraper verstoßen
gegen die Google-ToS), deshalb wird **jede Bewertung einzeln manuell erfasst**: Institut,
Datum, Sterne, mit/ohne Text. Hat die Bewertung einen Text, wird der **Originaltext
aus Google mitkopiert und gespeichert** (Pflichtfeld bei gesetztem Text-Haken,
Spalte `review_text`); die Tabelle zeigt einen Auszug, der volle Text steht im
Tooltip. Zählweise (seit 05/2026): 4-5 Sterne +1, 1-3 Sterne −1,
ohne Text jeweils die Hälfte (±0,5). Der Positiv-Saldo je Institut × Monat ist
die Kennzahl `google_review_balance` und das Google-Mindestziel der Behandler-
und Leitungs-Boni. Eigenes Recht: `manage_google_reviews`.

### Bonus-Klassen

Jede Nutzerin wird auf der **Admin-User-Seite** einer der fünf Klassen
zugeordnet — **zeitwirksam** über eine Historie (Klasse + „gültig ab"); der
Hub-Konto-Wizard der Personalübersicht setzt die Klasse gleich beim Anlegen
(siehe [Personalverwaltung](STAFF-MODULE.md)):

| Klasse | Standard-Boni (Wiki-System) |
|---|---|
| glattt Spezialistin | 200 € fix bei Team-Minimalziel **und** Google-Mindestziel |
| Beratungsgesprächsspezialistin | 10 €/KPZ über Minimalziel teamweit (Deckel min(10 € × n, 20 €)/KPZ, gleichmäßig geteilt) + 200 € Qualitäts-Bonus bei persönlich ≥ 2,6 KPZ/BG |
| Leitung | Stufenbonus 500 / 1.000 / 2.000 € bei allen vier Monatszielen + 10 € je KPZ über dem Minimalziel (ab 01/2027, siehe „Stufenbonus“; bis 12/2026: 500 € Minimalziel + 500 € Google) |
| Office / Management | keine Standard-Boni — Ziel individueller Baukasten-Regeln und der Management-Sicht |

**Stichtag Monatsende**: Wer am Monatsletzten in einer Klasse ist, wird für den
ganzen Monat nach ihr bewertet. Ohne Klasse erscheint die Person nicht auf dem
Bonus-Board.

### Datenmodell

Migration `2026_08_12_100100_create_bonus_board_tables`:

| Tabelle | Zweck |
|---|---|
| `user_bonus_classes` | Zeitwirksame Klassen-Historie (Muster `hr_salaries`), Resolver `UserBonusClass::forUserInMonth()` |
| `bonus_monthly_targets` | Minimalziele je Institut × Monat (KPZ Team + `leadership_kpz_target` für Leitungen, `referral_kpz_target` „Freunde werben“, Google-Saldo); `mapForMonth()` erbt fehlende Monate aus dem jüngsten früheren Eintrag |
| `google_reviews` | Manuell erfasste Einzelbewertungen, Gewicht via Accessor |
| `bonus_rules` | Der Baukasten (Empfänger, Kennzahl, Bedingung, Prämie, Serien, Sichtbarkeit) — Soft Deletes |
| `bonus_rule_achievements` | Beim Einfrieren persistierte Monatsergebnisse — Serien-Basis |
| `bonus_board_freezes` | Versionierte Monatsstände (kompletter Board-Payload als JSON, `is_final`) |
| `bonus_value_overrides` | Wert-Korrekturen mit Pflicht-Begründung (Audit-Trail) |
| `bonus_springer_days` | Springertage (Migration `2026_11_18_100000`): `day`, `user_id` (eindeutig je Tag), `home_branch_id`, `target_branch_id` (leer = Einsatzort fehlt), `kpz_credit`/`kpz_debit`, `source` (askdante/manual), `target_source` (travel/roster/manual), `excluded`, `note` |
| `bonus_revocation_decisions` | Entscheidung je offenem Widerruf × Monat, getrennt `team_decision` / `personal_decision` (count / exclude / park) |
| `bonus_board_visits` | Letzter Besuch + Snapshot für die Celebration |
| `bonus_visibility_overrides` | Per-User-Feinsteuerung der Regel-Sichtbarkeit |
| `bonus_stage_results` | Stufenstand je Regel × Person × Monat, geschrieben beim **finalen** Einfrieren: `stage` (um die es ging), `met`, `joker_used`, `next_stage`, `jokers_used`, `months_in_row`, `goals` — Migration `2026_12_27_180000` |
| `bonus_stage_corrections` | Von der Verwaltung gesetzte Stufe (`month`, `stage`, `jokers_used`, Pflicht-`reason`) |
| `bonus_olympiads` | glatttolympia je Monat (Name, Preis je Gold, Gesamtpreis, aktiv; eingefrorener Endstand `frozen_at`/`frozen_payload` seit 01.12.2026) — Migration `2026_11_02_100000`; Disziplinen über `bonus_rules.olympiad_id` + `olympiad_order` |
| `bonus_jury_rankings` | Jury-Platz je Disziplin × Institut (Platz, Notiz, wer, wann) |

Das Standard-Bonussystem wird per Migration
`2026_08_12_100200_seed_standard_bonus_rules` als fünf Regeln eingespielt
(idempotent, nur wenn `bonus_rules` leer ist) und ist danach rein redaktionell.

### Engine

- `app/Services/Bonus/BonusMetricResolver.php` — löst Kennzahlen je Monat ×
  Subjekt auf. Interne Kennzahlen: `kpz_sold` (aus `contracts`, `signed_at` +
  `status IN (active, completed)`), `kpz_per_bg` (persönlich über
  `StaffPerformanceService::getStaffRanking()`, je Institut über
  `getBranchComparison()`), `google_review_balance`, `absence_days` (aus
  `hr_daily_times`: DISEASE + DEFAULT_LEAVE + SPECIAL_LEAVE, Summe der
  `absence_ratio`). Beliebige `KpiRegistry`-IDs werden über `KpiValueService`
  aufgelöst (nur branch/company). KPZ-Werte tragen die Vorbehalts-Zerlegung
  `value` / `secured_value` / `at_risk` (offene Widerrufe: Status ≠
  `abgeschlossen` zu im Monat unterschriebenen, noch zählenden Verträgen);
  `BonusRevocationDecision` mit `exclude` zieht die KPZ ab, `count` löst den
  Vorbehalt. Korrekturen (`BonusValueOverride`) werden nach der Auflösung
  angewandt (Schlüssel: Kennzahl + User bzw. Institut). `workedDays($user)`
  zählt Tage mit `worked_minutes > 0` (`null` ohne askDANTE-Verknüpfung);
  `pendingRevocationCases()` liefert je Fall auch `contract_number`,
  `client_id` und `seller_name`.
- **Voraussetzung askDANTE-Verknüpfung**: Abwesenheit und Arbeitstage hängen an
  `users.hr_employee_id`. Die Erstbefüllung übernahm die Migration
  `2026_09_09_150000_backfill_users_hr_employee_id` über
  `App\Services\HrUserLinkService` (E-Mail-Treffer vor Namens-Treffer; Namens-
  Schlüssel aus `HrStaffLinkService::nameKeys()`, damit „Lea Schwab" auch
  „Lea-Sophie Schwab" trifft; nur eindeutige Treffer, jeder Mitarbeiter höchstens
  einmal). Vorher war die Spalte in Prod bei allen Benutzern leer — die
  Abwesenheitsregel rechnete deshalb überall mit 0 Tagen.
- **Archivierte Nutzerinnen** (`users.archived_from`, siehe `USER-ARCHIVIERUNG.md`)
  filtert `recipients()` per `activeForMonth($month)` heraus, bevor Team-Split,
  Ranking oder namentliche Regeln greifen: Der Monat, dessen Beginn am oder nach
  dem Archivierungsdatum liegt, ist der erste ohne die Person.
- **Bonusberechtigung**: `board()` setzt je Nutzerin `hr_linked`, `worked_days`,
  `eligible` und `ineligible_reason` (`no_work_days`). Ohne Arbeitstag im Monat
  bleibt die Zeile im Board, bekommt aber keine Regeln (auch kein Ranking, kein
  Team-Split-Anteil). Ohne Verknüpfung ist die Prüfung nicht möglich → berechtigt.
  Liegt für den Monat noch **keine einzige** Arbeitszeit vor
  (`BonusMetricResolver::hasWorkedTimes()`, Monatsanfang vor dem ersten
  askDANTE-Abgleich), wird niemand ausgeschlossen — sonst wäre das Board am
  Monatsersten leer (01.12.2026). Wer an den ersten Tagen frei hat, bleibt danach
  bis zum ersten eigenen Arbeitstag ohne Regeln (bewusst, Jan 01.12.2026).
- `app/Services/Bonus/BonusCalculationService.php` — `board($month)` berechnet
  den kompletten Stand (Regeln je Empfängerin — `BonusRule::appliesToUser()`
  prüft Klasse **und** `recipient_branch_ids` —, Team-Split mit Deckel,
  Bedingung `all_branches_target` über `allBranchesMetric()`: Wert = Teams am
  Ziel, gesichert = ohne Vorbehalts-KPZ, Ziel = Anzahl relevanter Teams
  (`BonusRule::conditionBranchIds()`), Details je Team im Feld `teams`,
  Ranking/Gruppen-Duell, Hochrechnung = linearer Monats-Pace, Serien aus
  `bonus_rule_achievements` der Vormonate, Abwesenheitsfaktor, %-Aufschlag in
  einer zweiten Runde). `conditionMetric()` liefert bei `percent_of_target`
  bereits das effektive Ziel (`target` = x % des Minimalziels, Minimalziel in
  `base_target`) — `wouldAchieve()`/`progressPct()` rechnen den Prozentsatz
  nicht noch einmal ein. `targetFor()` fragt `BonusRule::usesLeadershipTarget()`
  (`condition_config.target_basis` = `team`/`leadership`, fehlend → Challenge =
  Team-Ziel, sonst Leitungs-Ziel). Für die %-Runde werden die Summen vor allen
  Aufschlägen gesichert; `reward_config.base` = `base_bonus` rechnet darauf,
  `month_bonus` (Standard für Altregeln) auf die laufende Summe.
  **Ranking-Challenges** (`condition_type = ranking_places`, `reward_type =
  ranking_prizes`, `condition_config.level/relative/blind/qualify_min`,
  `reward_config.places[]/team_distribution`) laufen über
  `applyRankingRule()`: Einträge je Team/Person, `assignRanks()` (Platz = 1 +
  Anzahl höherer Werte; `secured_rank` = eigener Wert ohne Vorbehalt gegen
  volle Werte der anderen — im UI als „ohne Vorbehalt Platz X" ausgewiesen,
  nie als „gesichert", weil andere im laufenden Monat noch vorbeiziehen
  können), Preise über `BonusRule::prizeForPlace()`. Das Board
  liefert `challenges[]` mit allen Einträgen; die Personen-Zeile trägt
  `ranking{rank, secured_rank, total, prize, …}`. Blind-Logik sitzt im
  `BonusBoardController` (`challengesForUser()`, `blindfold()`): im laufenden
  Monat bekommt die Teilnehmerin nur ihren Eintrag ohne Platz/Preis, die
  Prämie ist bis zur Auflösung 0. `freeze($month, $user, $final, $note)` persistiert
  Payload + Achievements; ein finaler Freeze sperrt den Monat (RuntimeException
  bei weiteren Versuchen; Controller sperren auch Korrekturen/Entscheidungen).
  **Level-Felder (29.09.2026):** `LEVELS`/`LEVEL_SCALE_PCT`/`BADGES` in der Klasse;
  `levelFields()` je Regel (`level`, `secured_level`, `next_level`, `scale_pct`, `daily_target`,
  `series`, `progress_pct_uncapped`), `badgesFor()` je Nutzerin nach allen Regeln,
  `sellerSales()` (eine Contract-Query je Board für Ganzkörper/Tag-10), `remainingWorkdays()`
  mit Cache je Lauf. Ranking- und %-Aufschlag-Zeilen tragen die Felder mit null (Serie
  gerechnet). `blindfold()` maskiert `series.includes_current` nicht — bei blinden Rankings
  kann es die Platzierung verraten (bewusst offen gelassen).

### HTTP-Schicht

- `BonusBoardController` — `/hub/bonus` (+ `/data`, `/tile`). `view=management`
  nur mit `manage_bonus_rules`. Die Antwort der eigenen Sicht trägt seit 23.09.2026
  zusätzlich `scope`, `can_switch_view`, `can_manage`, `can_manage_reviews` — die native
  iOS-App rendert das Board aus derselben Antwort und braucht die Rechte, die das Blade aus
  dem Controller bekommt (Umschalter, Verwaltungs-Knöpfe). Final eingefrorene Monate werden aus dem
  Freeze-Payload bedient. Die Management-Antwort wird zur Laufzeit angereichert
  (`decorateForManagement()`): `branch_meta` (Name, Farbe aus `InstituteColor`,
  Icon aus `InstituteIcon`, `sort_order`), `class_order`, `is_closed`
  (Monatsende vorbei oder finaler Freeze) und `client_name` je offenem
  Widerruf (`ClientDataResolver::resolveBulk`). So bleiben Freeze-Payloads
  schlank und Farben/Icons/Namen immer aktuell; Alt-Payloads ohne
  `eligible`/`hr_linked` werden im JS als berechtigt behandelt.
  `/hub/bonus/export/{csv|pdf}?month=` (Gate `manage_bonus_rules`) liefert den
  Export über `App\Services\Bonus\BonusBoardExporter` (Zeilen/Spalten fürs
  CSV, `pdfData()` für `resources/views/pdf/bonus-board.blade.php`, dompdf A4
  quer; Schrift-Optionen zentral, siehe `FONT-EINSTELLUNGEN.md`). `/tile` ist der Startseiten-Endpoint **ohne**
  Besuchs-Snapshot (verbraucht die Celebration nicht).
- `BonusAdminController` — Regeln-CRUD (Challenges auch mit
  `manage_challenges`, Standard-Regeln nur mit `manage_bonus_rules`),
  Minimalziele, Freezes (`POST /hub/bonus/freezes/{id}/neu` →
  `BonusCalculationService::refreezeIntermediate()`, `DELETE /hub/bonus/freezes/{id}` →
  `deleteIntermediate()`, das die Serien-Ergebnisse des Monats auf den jüngsten verbleibenden Stand
  zurücksetzt bzw. löscht; beide 422 bei finalem Stand), Korrekturen, Widerruf-Entscheidungen, Sichtbarkeit,
  Springertage: `GET /hub/bonus/springertage?month=` (gleicht vorher askDANTE ab; `rows`,
  `summary` je Institut, `defaults`), `POST` (von Hand, 422 bei gleichem Institut oder schon
  vorhandenem Tag), `PUT /{id}` (Einsatzort/Stamminstitut/`excluded`/Notiz), `DELETE /{id}`
  (von Hand → löschen, askDANTE → `excluded`). Alles unter `manage_bonus_rules`. Die Nutzerliste
  der Verwaltung (Blade und `/hub/bonus/verwaltung/data`) trägt seit 18.11.2026 `branch_id`.
- Stufen: `GET /hub/bonus/stufen?month=`, `POST` (Regel, Person, Monat, Stufe, Joker, Begründung),
  `DELETE /hub/bonus/stufen/{correction}`, Recht `manage_bonus_rules`, 422 bei finalem Monat. Fehlt
  beim Speichern der Minimalziele das Feld `referral_kpz_target` (ältere App-Stände), bleibt der
  bisherige Wert stehen.
- `GoogleReviewController` — Erfassung/Liste/Löschen, Recht `manage_google_reviews`.
- glatttolympia: `GET /hub/bonus/olympiade/data?month=` (Olympiade, Disziplinen mit Jury-Stand,
  Vorlagen-Katalog, Rechte), `POST /hub/bonus/olympiade` (aus dem Katalog anlegen),
  `POST /hub/bonus/olympiade/{rule}/jury` (Reihenfolge je Institut; `judge_bonus_olympiad` oder
  `manage_bonus_rules`, gesperrt nach finalem Freeze). Die Board-Antwort trägt `olympiad` (eigene und
  Management-Sicht) sowie `can_judge`; Disziplinen fehlen in `challenges`.
- `App\Services\Bonus\BonusBoardScope` — löst die Sichtstufe (`own`/`branch`/`all`)
  aus den Rechten auf und schneidet den fertigen Board-Stand (auch eingefrorene
  Payloads) auf das Institut zu; Controller und Export nutzen dieselbe Stelle.

### Rechte (Migration + `PermissionCatalog` + Gates)

| Recht | Referenzrecht | Zweck |
|---|---|---|
| `view_bonus_board` | `access_hub` | Board sehen — nur eigene Zahlen (Grundrecht) |
| `view_bonus_board_branch` | — (von Hand an die Standortleitung) | Management-Sicht auf das eigene Institut |
| `view_bonus_board_all` | `manage_bonus_rules` | Management-Sicht auf alle Institute (ohne Verwaltung) |
| `manage_bonus_rules` | `manage_settings` | Regeln, Ziele, Freeze, Korrekturen, Entscheidungen, Sichtbarkeit — schließt `view_bonus_board_all` ein |
| `manage_challenges` | `manage_settings` | Nur Challenges pflegen |
| `manage_google_reviews` | `manage_settings` | Google-Bewertungen erfassen |
| `judge_bonus_olympiad` | — (von Hand an die Jury, z.B. Sascha) | glatttolympia: Jury-Wertung eintragen (Glanzleistung) |

### Frontend

- `public/js/bonus-board.js` — Board-Alpine (Sichten, Celebration mit
  Konfetti + rotierenden Lob-Texten, `prefers-reduced-motion`-Ausstieg;
  Management-Helfer `userGroups()`/`groupRows()` für die gruppierte
  Personen-Tabelle, `branchStatus()`/`branchRowClass()` für die Instituts-Ampel,
  `branchIcon()`/`branchColor()` aus `branch_meta`, `formatDate()` d.m.Y).
- `public/js/bonus-admin.js` — Verwaltungs-Alpine (Regel-Wizard 4 Schritte,
  Ziele, Freeze, Korrekturen, Entscheidungen, Sichtbarkeit).
- Views unter `resources/views/hub/bonus/` (+ `hub/start/_card-bonus.blade.php`).
- Theme-Klassen `bonus-*` am Ende von `public/css/theme_glattt.css`
  (Zwei-Zonen-Fortschrittsbalken, Serien-Punkte, Konfetti nach `vsa-burst`-Vorbild).
- Bewusst **keine ECharts** auf dem Board (StatisticConventionTest) —
  Fortschrittsbalken statt Chart-Karten.
- **Native iOS/iPadOS-App (seit 23.09.2026):** `ios/glatttHub/Bonus/` — `BonusBoardModel`
  ist der Port von `bonus-board.js` (Status-Badges, Delta-Texte, `barModel` mit Zielmarke bei
  ~77 %, `userGroups`, Celebration mit denselben Lob-Texten, CSV/PDF über die Export-Route +
  Teilen-Blatt), `BonusBoardView` die Mitarbeiterinnen- und Management-Sicht. Die App fängt
  jede Navigation auf genau `/hub/bonus` ab (`NativeMorePage`, Bridge `openPage`) und zeigt die
  Seite im „Mehr"-Bereich: iPad neben der Seitenleiste (Menüpunkt markiert), iPhone im Mehr-Tab.
  Google-Bewertungen sind seit 27.09.2026 nativ, die **Verwaltung seit 28.09.2026**
  (`BonusAdminModel`/`BonusAdminView`/`BonusRulesView`/`BonusRuleWizard`, Entwurf 1 „Monat im
  Griff“): Abschluss-Checkliste, Widerrufs-Entscheidungen, Minimalziele, Korrekturen, Einfrieren
  (final erst ab dem Folgemonat), Regelwerk mit Regel-Akte und nativem Vier-Schritt-Assistenten
  (`BonusRuleForm` = Port von `buildPayload()` aus `bonus-admin.js`). Dafür gibt es den
  Katalog-Endpunkt `GET /hub/bonus/verwaltung/data` (Kennzahlen, Klassen, Institute,
  Nutzerinnen, Rechte, Labels) — dieselben Listen wie `BonusAdminController::index()`. Details:
  `IOS-APP.md`, Abschnitt „Native Bonus-Verwaltung“. Snapshot-/Helfer-Tests:
  `ios/glatttHubTests/BonusBoardSnapshotTests.swift`, `BonusAdminSnapshotTests.swift`. **Änderungen an den Anzeige-Regeln in
  `bonus-board.js` müssen im Swift-Modell nachgezogen werden** — die Daten sind eine Wahrheit,
  die Darstellung zweimal. Die glatttolympia-Karte liegt im Web in `partials/olympiad.blade.php` +
  `olymp*`-Helfern in `bonus-board.js` (Theme `bonus-olymp-*`), nativ in `BonusOlympiadView.swift`
  (`BonusOlympiadCard`, Kacheln als Reihen ohne LazyVGrid — Snapshot-tauglich; Jury als `BonusJurySheet`).

### Tests

`tests/Feature/BonusOlympiadTest.php` (Katalog, Medaillen, Richtung, geteiltes Gold, Widerrufsquote,
Schnellstart entschieden, Jury offen/vergeben, Qualifikation nach Anzahl, No-Show/Ausdauer, eigene
Sicht, Jury-Endpunkt, Befehl), `tests/Feature/BonusEngineTest.php` (Formeln, Team-Split, Vorbehalt,
Korrekturen, Serien, Freeze, %-Aufschlag, Bonusberechtigung ohne Arbeitstag,
Widerrufs-Felder), `tests/Feature/BonusBoardPageTest.php`
(Rechte, Endpoints, Sichtbarkeit, finale Sperre, Management-Anreicherung,
Kundennamen, CSV-/PDF-Export), `tests/Feature/HrUserLinkServiceTest.php` (askDANTE-Verknüpfung),
`tests/Feature/BonusFreezeRefreshTest.php` (Zwischenstand neu berechnen/entfernen, final gesperrt),
`tests/Feature/BonusSpringerDayTest.php` (Springertage: nur Instituts-KPZ, auch in Challenges,
ohne Einsatzort/ausgeschlossen kein Effekt, askDANTE-Abgleich mit Reisekosten, Handarbeit bleibt,
Endpunkte, Sperre bei finalem Freeze),
`tests/Feature/BonusStageRuleTest.php` (Stufen, Joker, Jahreswechsel, neue Leitung, Abwesenheit, finaler
Stand, gesetzte Stufe, Migration, Abfragezahl),
`tests/Unit/UserBonusClassTest.php` (Stichtag Monatsende),
`tests/Unit/GoogleReviewBalanceTest.php` (Zählweise).

### Bewusste Entscheidungen

- **Live-Betrachtung + Vorbehalt** statt Punkt-in-Zeit-Snapshots: KPZ zählen,
  bis ein Widerruf entschieden oder der Monat eingefroren ist — nichts wird
  stillschweigend abgezogen.
- **Parken (10.09.2026):** `BonusMetricResolver` lädt Entscheidungen über
  12 Monate zurück (`mapForRange`) und alle je geparkten Widerrufe (auch
  geschlossene, `parkedCancellationIds()`). `landingMonth()` läuft ab dem
  Unterschriftsmonat über jeden Monat mit „park" hinweg; `revocationZonesFor()`
  liefert je Kennzahl-Scope (`personal` → persönliche Entscheidung, sonst
  Team) `at_risk`/`excluded`/`carried_in`/`carried_at_risk`/`parked_out`.
  Im Ursprungsmonat werden geparkte KPZ aus der Summe genommen (nur wenn der
  Vertrag noch in der Summe steckt), im Landemonat addiert (`carried_in`);
  geschlossener Widerruf im Landemonat: abgelehnt → zählt ohne Vorbehalt,
  akzeptiert (Reaktion oder Vertrag storniert) → nichts. Die Fall-Liste
  (`pendingRevocationCases()`) trägt je Scope `state` (open / count / exclude /
  park / auto_count / auto_exclude / decided_earlier) plus `landing_month`,
  `origin_month`, `carried_in`. Endpoint `POST /hub/bonus/revocation-decisions`
  braucht `scope` (team/personal) und `decision` (count/exclude/park); Parken
  scheitert, wenn der Folgemonat final eingefroren ist. `resolve()` hat seit
  20.09.2026 den Schalter `withParked` (eigener Cache-Schlüssel):
  `BonusCalculationService::resolveForRule()` übergibt `! $rule->is_challenge`,
  damit Challenges ohne `carried_in`/`carried_at_risk` rechnen; die
  Instituts-Übersicht (`branches[].kpz_carried_in`) bleibt mit. Tests:
  `BonusEngineTest::test_geparkter_*`, `test_parken_wirkt_getrennt_*`,
  `test_geparkte_kpz_zaehlen_in_monats_challenges_nie`,
  `BonusBoardPageTest::test_widerruf_entscheidung_je_scope_und_parken`.
- **Hochrechnung linear** (Wert ÷ verstrichener Monatsanteil) — bewusst simpel
  und erklärbar. **Nur für Summen**: `BonusMetricResolver::metricKind()`
  unterscheidet `sum` und `ratio` (intern `kpz_per_bg`; Registry-Kennzahlen
  mit Prozent-/Verhältnis-Format, Dezimalstellen oder IDs wie `avg`, `rate`,
  `per`, `share`). Bei `ratio` ist die Hochrechnung der Wert selbst, und das
  Regelergebnis trägt `provisional = true`, solange der Monat läuft:
  `achieved`/`secured_achieved`/`payout_cents` bleiben false/0, nur
  `projection.achieved` (+ `secured_achieved`) sagt „auf Kurs". Nach
  Monatsende (`monthClosed`) wird normal bewertet. Tests:
  `BonusMetricKindTest`, `BonusEngineTest::test_schnitt_*`.
- **Stufenbonus** (`App\Services\Bonus\BonusStageService`): `statesFor()` läuft je Person vom Startmonat
  der Regel bis zum betrachteten Monat. Basis ist je Monat, in dieser Reihenfolge: gesetzte Stufe
  (`bonus_stage_corrections`), final festgeschriebener Stand (`bonus_stage_results`), sonst live
  gerechnet. `after()` ist die einzige Stelle für „was kommt danach“ (Stufe hoch, Joker, Neustart).
  Kennzahl der Regel ist `goal_bundle`, die Ziele stehen in `condition_config.goals`, Beträge, Joker
  und Start-Stufe in `reward_config`. Die Sätze der Karte kommen fertig vom Server (`stages.texts`),
  Web und App rendern sie nur.
  **Bekannte Grenzen:** Nicht final eingefrorene Vormonate rechnen mit dem heutigen Heimatinstitut und
  der heutigen Regel, deshalb jeden Monat final einfrieren. Wer die Klasse „Leitung“ abgibt und
  zurückkommt, beginnt bei Stufe 1 (Stufe setzen). Challenges mit prozentualem Aufschlag rechnen den
  Stufenbonus mit ein. „Parken“ und „zählt nicht“ wirken auf die verkauften, nicht auf die geworbenen
  KPZ.
- **Abwesenheitstage** = Krankheit + Urlaub + Sonderurlaub (ohne Wochenende,
  Feiertag, Überstundenabbau); Korrektur über Override `absence_days`.
- **Springertage (18.11.2026):** Richtung: Stamminstitut (`home_branch_id`) +`kpz_credit`, aufnehmendes
  Institut (`target_branch_id`) −`kpz_debit` (`BonusSpringerDay::adjustmentsForMonth()`; die erste
  Prod-Fassung vom 18.11.2026 hatte es vertauscht). Ausgleich wirkt in `BonusMetricResolver::computeKpzSold()` nur
  bei Scope `branch` und unabhängig von `withParked` (Jan: Challenges zählen sie mit, den
  Gesamtwert nicht). Das Regelergebnis trägt `springer` (Saldo), die Instituts-Zeile
  `kpz_springer_in/out(_days)`. Wert-Korrekturen behalten die Felder (`applyOverride`).
- **Gutscheinverkäufe** (`voucher_sales_value`, Scopes `branch`/`company`, Zählzeitraum):
  `computeVoucherSalesValue()` summiert `voucher_orders.voucher_value_cents` (Status aus
  `VoucherOrder::PAID_STATUSES`, `paid_at` im Zeitraum, `branch_id`) und die Gutschein-Zeilen des
  Verkaufsspiegels (`phorest_transaction_items`, `item_type = VOUCHER`, `void = 0`,
  `purchased_date`). Kassenwert = `raw.original_price` × Menge, mindestens der kassierte Betrag;
  `REFUND`-Zeilen mindern. Seriennummern, die zu einer Online-Bestellung gehören, zählen nur
  dort. Das Regelergebnis trägt `parts` (`online`, `offline`) und `unit`. Der Spiegel läuft
  nachts (`mirror-phorest-transactions`, 03:20) — fällt er aus, fehlen die Kassen-Verkäufe.
- **Schwellenwert je Institut:** `condition_config.branch_values` (Branch-ID → Wert),
  aufgelöst in `BonusRule::thresholdFor()`; `targetFor()` liefert ihn als `target`, alle
  Schwellen-Prüfungen (`wouldAchieve`, `progressPct`, `goalFor`) rechnen mit `target`. Der
  Controller speichert die Werte nur bei Bedingung `threshold` mit Scope `branch`.
- **Anteiliges Minimalziel:** `condition_config.requires_prorata_target`, berechnet in
  `prorataTarget()` mit `BonusMetricResolver::kpzSoldUntil()`; das Regelergebnis trägt `prorata`
  (`value`, `target`, `month_target`, `until`, `reached`, `due`). Bis zum Stichtag gilt das
  Zwischenziel in der Hochrechnung als machbar, danach ist ein verfehltes endgültig.
- **Rankings mit eigenem Zählzeitraum** (`kpz_sold_period`, 27.12.2026, „Champagne Finish“): Scope nur
  `branch`. `computeKpzSoldPeriod()` summiert die im Zeitraum unterschriebenen Verträge mit dem Stand am
  letzten Tag, 23:59:59: Storno (`cancelled_at`), Downgrade (`sold_body_zones`), Nachtrag (`created_at`)
  und Fernabsatz-Wirksamkeit (`effective_from`) nach dem Stichtag ändern nichts mehr. Springertage und
  geparkte Widerrufe bleiben außen vor. Bei `relative = true` rechnet `applyRankingRule()` gegen
  Minimalziel × Verkaufstage des Zeitraums ÷ Verkaufstage des Monats (`SellingDays::count()`, Mo–Sa ohne
  Feiertage des Bundeslands). Die Challenge trägt `period`, `selling_days` und `state`
  (`upcoming` / `live` / `final`); 0 KPZ bekommt keinen Platz.
- **Kennzahlen mit eigenem Zählzeitraum** (`'period' => true` in `internalMetrics()`:
  `backfill_kpz`, `voucher_sales_value`, `kpz_sold_period`): `resolve()` nimmt dafür `$options` (`from`, `until`, `user_ids`), die
  `BonusCalculationService::metricOptions()` aus der Regel baut — Zeitraum aus
  `condition_config.period_from/period_until` (`BonusRule::metricPeriod()`), Zählende = die
  Empfängerinnen der Regel (`ruleRecipientIds`, in `applyRule()` gesetzt). Der Scope `company`
  bedeutet bei diesen Kennzahlen „alle Teilnehmerinnen zusammen“, nicht „alle Institute“.
  `computeBackfillKpz()` zählt `treatment_settings` mit `source = backfill`, `parent_id IS NULL`
  (roh abgefragt, der globale Scope greift dort nicht), `not_treated = 0`, Werten in `used_jules`
  oder `used_ms` und `created_at` im Zeitraum. Das Regelergebnis trägt `period` und — beim
  gemeinsamen Ziel — `own_value`. Der Controller verwirft den Zeitraum bei anderen Kennzahlen und
  bei Regeln ohne Challenge-Monat und antwortet mit 422, wenn das Ende außerhalb des Monats oder
  der Start vor dem Ersten des Vormonats liegt. Der Board-Stand
  kommt aus dem Statistik-Cache (5 Minuten): neue Nachträge erscheinen mit dieser Verzögerung.
  Neue Schlüssel in `condition_config` brauchen eine eigene Validierungsregel, sonst verwirft
  `validated()` sie still.
- **Sachprämien/Team-Budgets** fließen nicht in die €-Summe ein — sie werden
  als Prämientext angezeigt.
- Die Kachel nutzt einen eigenen `/tile`-Endpoint, damit der Startseiten-Besuch
  die „Seit deinem letzten Besuch"-Celebration des Boards nicht verbraucht.

Verwandt: [Gamification](GAMIFICATION.md) (Feiern auf der Institutsseite, Badges),
[Hub-Nutzer archivieren](USER-ARCHIVIERUNG.md), [Personalverwaltung](STAFF-MODULE.md).
