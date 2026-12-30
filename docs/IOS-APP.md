# iOS/iPadOS-App (Swift)

Native iPhone-/iPad-App für glatttHub — eine Swift/SwiftUI-Hülle um den Hub (`WKWebView`) mit nativem
Login, APNs-Push, Face ID, Kamera, Universal Links, Kontextmenü, MDM-Steuerung und Home-Screen-Widgets.
**Stand 20.09.2026: Bauplan beschlossen; Backend-Vorarbeiten B1–B6 und B10 auf `develop`/Staging;
Xcode-Projekt mit Phase-1-Code unter `ios/` angelegt — die Google/IAP-Anmeldung rendert im WKWebView
(Weg A bewiesen, Simulator); voller Login mit Konto + PIN auf echtem Gerät steht aus.** Der vollständige Bauplan mit
Entscheidungstabellen, Sequenzdiagrammen und Arbeitspaketen liegt als Claude-Doc vor
([glatttHub iOS-App — Bauplan](https://claude.ai/code/artifact/c74ef4a9-112c-4de2-ad61-9546f3612858));
diese Seite ist die technische Kurzreferenz, die mit der Umsetzung wächst.

Im selben Xcode-Projekt liegt seit 24.09.2026 die **Apple-TV-App „glattt Screens"** (Target `glatttHubTV`,
Schema `glatttScreens`) — siehe [Bildschirme](SCREENS-MODULE.md).

---

## Für Endanwender

!!! nutzerhandbuch "Bedienung: Serie „App" 1–7 im Nutzerhandbuch"
    [https://hilfe.hub.glattt.com/app/](https://hilfe.hub.glattt.com/app/) — Anmelden & Face ID, Startseite & Menü,
    Termine & Terminansicht, Kunden, Laser-Wartung, Bonus-Board, Widgets/Siri/Scanner (Stand 23.09.2026).

    Die App ist der glatttHub als eigene App auf iPhone und iPad — auf den Instituts-iPads über die
    Geräteverwaltung installiert (nicht löschbar), auf persönlichen Geräten des Managements per
    Einlösecode aus dem App Store. Alle Abläufe sind dieselben wie im Browser
    ([Serie „Grundlagen"](https://hilfe.hub.glattt.com/grundlagen/)). Zusätzlich: Mitteilungen als echte
    Push-Nachrichten mit Zähler auf dem App-Symbol, Hub-Links aus E-Mail/WhatsApp öffnen direkt die App,
    Kamera für Laser-Fotos, Face ID auf persönlichen Geräten, Kennzahlen als Widget auf dem Home-Bildschirm.
    Seit 1.4.0 gehört eine **Apple-Watch-App** dazu: verkaufte KPZ gegen das Standortziel der Bonus-Seite,
    Standorte, der heutige Tag, Bonus und die nächste Beratung — in der App und als Widgets auf dem
    Ziffernblatt. Seit Oktober 2026 gibt es dazu sechs runde Widgets (KPZ im Monat, Prognose,
    Beratungen heute mit den noch offenen und den No-Shows, Abschlüsse, Ø KPZ je Beratung, nächste
    Beratung). Die Uhr verbindet sich von selbst, sobald man am iPhone angemeldet ist.
    Die Klickanleitung entsteht mit dem Pilot (Abdeckung: `status: "geplant"`).

Seit 25.09.2026 gilt: **Jede neue Funktion des Hubs erscheint in der App als native Seite**, nicht
als eingebettete Web-Seite — Bedienung, Schrift und Farben wie auf den bestehenden App-Seiten.

Warum keine PWA: Eine PWA kann jede Mitarbeiterin löschen, sie lässt sich nicht zentral verwalten und
Push funktioniert nur unter Bedingungen. Die native App wird über Miradore als Pflicht-App verteilt,
fern konfiguriert (Kiosk-Modus für Instituts-iPads) und bei Bedarf fern entfernt.

---

## Für Entwickler

### Entscheidungen (Jan, 20.09.2026)

| Thema | Entscheidung |
|---|---|
| Architektur | Phase 1: `WKWebView`-Hülle (wie die Electron-App); Phase 2: ausgewählte native Prozesse (Tageserfassung, Laser-Wartung) nach Pilot |
| Login | Google-Identität + IAP bleiben; Hub-PIN/Passwort wie heute; kein Blocker für den App-Review |
| Verteilung | Apple Business Manager **Custom App**: Firmengeräte über Miradore (Pflicht-App), BYOD per Einlösecode |
| Umfang | Alle Rollen, ganzer Hub, Institutsseite höchste Priorität, alles online, Kamera + Datei-Upload |
| Push & Links | APNs mit Badge und Aktionen; Universal Links für `hub.glattt.com` (`/hub/*`, `/invitation/*`, `/shared/app/*` für den Freischalt-Link; übriges `/shared/*` bleibt Safari) |
| Sicherheit | Web-Auto-Logout bleibt; Face ID/Touch ID nur auf nicht geteilten Geräten |
| Widgets | WidgetKit-Widgets mit Kennzahlen aus der `KpiRegistry` (Ergänzung Jan, 20.09.2026) |
| Entwicklung | Jan + Claude Code; Projekt unter `ios/` im Hub-Repo (neben `electron/`), Xcode 27, Swift 6, iOS 17+ |

### Was wiederverwendet wird

| Baustein | Bestand | Nutzung |
|---|---|---|
| Apple-Konto | Team `63DQ6FV92R`, App-ID `com.glattt.hub`, APNs-Key `4VXP44Y6GY` | gleiche App-ID; APNs-Topic muss `config('push.apns.bundle_id')` entsprechen |
| Electron-App | `electron/main.cjs` (Whitelist, UA-Bereinigung, APNs), `preload.cjs` (Bridge `window.electronPush`, `HUB_OBJECTS`, Kontextmenü) | Bridge-Vertrag, Kontextmenü und Navigations-Regeln 1:1 portieren — siehe [Desktop-App](DESKTOP-APP.md) |
| Push-Backend | `push_subscriptions` (`provider=apns`, `native_device_id`, `apns_device_token`), `ApplePushNotificationService`, `POST /api/push/subscribe/native` | direkt nutzbar — siehe [Notifications](NOTIFICATIONS.md) |
| IAP-Routing | `/api/*`, `/shared/*`, `/livewire/*`, Assets ohne IAP | Push-Registrierung und Widget-API laufen ohne IAP; `/.well-known/*` kommt dazu — siehe [Cloud-Infrastruktur](CLOUD-INFRASTRUKTUR.md) |
| Mobiles Layout | seit 08/2026 jede Seite mobil, `viewport-fit=cover`, Safe-Area im Theme | fertig — siehe [Mobile Design](MOBILE-DESIGN.md) |
| Institutsseite | `/shared/institut/{token}` ohne IAP/Login + JSON-API | Kiosk-Modus der iPad-App; Basis für nativen Nachbau |
| Kontextmenü-Konvention | `data-ctx*`, `data-href`, `data-ctx-page` | Long-Press-Menü liest dieselben Attribute |

### Die eine Hürde: Google-Login hinter IAP im WebView

Google lehnt OAuth in eingebetteten WebViews ab (`403 disallowed_useragent`, Erkennung über den
User-Agent). `ASWebAuthenticationSession`/`SFSafariViewController` helfen **nicht**: Sie haben ein eigenes
Cookie-Fach, die App bekommt die IAP-Cookies (`GCP_IAAP_AUTH_TOKEN_*`) nie zu sehen.

- **Weg A (Phase 1):** Login im `WKWebView` mit Mobile-Safari-User-Agent
  (`customUserAgent = "<Mobile Safari UA> glatttHub-iOS/<version>"`) — dasselbe Prinzip wie die
  Electron-App, die den `Electron/`-Token entfernt. Login-Popups (`window.open` von
  `accounts.google.com`/`iap.googleapis.com`) über `WKUIDelegate.createWebViewWith` mit **derselben
  `configuration`** in einem Sheet (nur so teilen sie Cookies und `window.opener`).
- **Weg B (Härtung, Phase 3):** eigener Host `app.hub.glattt.com` ohne IAP; Google-Identität nativ per
  Google Sign-In (iOS-OAuth-Client), Laravel-Middleware prüft das ID-Token (`hd=labrado-schlueter.com`)
  und bindet ein Gerätecookie (+ App Attest). Gleiche Sicherheitsaussage wie IAP, policy-konform.
- Die App kapselt beides hinter einem `AuthProvider`-Protokoll; Erfolg von Weg A wird am **ersten
  Arbeitstag** geprüft — scheitert er, startet sofort Weg B.

### Projekt bauen & testen

Das Projekt liegt unter `ios/` im Hub-Repo und wird aus `ios/project.yml` erzeugt
(**XcodeGen**, `brew install xcodegen`). Konfiguration **immer in `project.yml` ändern** und neu
generieren — das eingecheckte `glatttHub.xcodeproj` ist abgeleitet:

```bash
cd ios && xcodegen generate                       # Projekt (neu) erzeugen
open glatttHub.xcodeproj                          # Xcode: Scheme „glatttHub" (Debug = Staging-Hub, APNs-Sandbox)
xcodebuild -project glatttHub.xcodeproj -scheme glatttHub \
  -destination 'platform=iOS Simulator,name=iPhone 17' test CODE_SIGNING_ALLOWED=NO   # Swift-Tests ohne GUI
```

Schemes: `glatttHub` (Debug → Staging, Archiv → Release/Prod) und `glatttHub Staging` (TestFlight
gegen Staging). Basis-URL je Konfiguration in `ios/Config/*.xcconfig` (`HUB_BASE_URL`), Push-Umgebung
über die Compile-Bedingung `APNS_SANDBOX` (nur Debug). Simulator-Runtime einmalig per
`xcodebuild -downloadPlatform iOS`; Push nur auf echtem Gerät.

Dateistruktur: `App/` (Einstieg, `AppContainer` als Composition Root, `AppState`), `Config/`
(`AppConfig`, `ManagedConfig` = MDM, `Keychain`, `DeviceIdentity`), `Web/` (`WebViewStore`,
`WebCoordinator`, `PopupWebViewController`, `AllowedHosts`, `DownloadPresenter`), `Bridge/`
(`NativeBridge`, `BridgeMessage`, `Resources/bridge.js`), `Auth/` (`SessionMonitor`, `HubSession`),
`Push/` (`PushManager`, `NotificationDelegate`), `Lock/` (`BiometricLock`, `PrivacyShield`), `Menu/`
(`HubObject`, `ObjectMenu`), `Screens/`, `glatttHubTests/` (Swift Testing).

### Architektur

```
RootView (SwiftUI)
 ├─ HubWebView (WKWebView, ein Data-Store, Safari-UA + Suffix)
 │    ├─ WebCoordinator: Whitelist (aus electron/main.cjs), _blank, Popups, Downloads (WKDownloadDelegate), Offline
 │    └─ NativeBridge: window.glatttNative (WKUserScript, WKScriptMessageHandlerWithReply)
 ├─ BiometricLock / PrivacyShield (nur sharedDevice=false)
 ├─ PushManager + NotificationDelegate (APNs, Kategorien, Badge, Tap → URL)
 ├─ ObjectMenu (Long-Press auf data-ctx, Port von HUB_OBJECTS)
 ├─ KioskView (MDM: kioskMode + instituteToken → /shared/institut/{token})
 └─ SettingsSheet (Face ID, Push-Status, Umgebung, Version, Abmelden)
glatttHubWidgets (WidgetKit-Extension, App Group, Keychain-Sharing)
```

Konfiguration: `HUB_BASE_URL` per `xcconfig` (Debug/Staging = Staging-URL, Release = Prod), zur Laufzeit
überschreibbar durch Managed App Configuration (`com.apple.configuration.managed`).

### Native Tab-Leiste (Liquid Glass) & Mehr-Sheet

Seit 20.09.2026 ersetzt eine **native Tab-Leiste** die Web-Bottom-Nav in der App (Entscheidung
Jan: Option A). Auf iOS 26 rendert iOS sie als Liquid Glass (schwebend, schrumpft beim Scrollen,
Suche als eigene Pille rechts), auf iOS 17/18 als klassische Leiste — die App zeichnet nichts selbst.

- **Quelle:** `GET /api/app/navigation` (`AppNavigationController`, Session-Auth, `routes/app.php`)
  liefert `tabs` (Start, Termine, Kunden, Berichte), `groups` (Verkauf … System mit Einträgen),
  `utilities` (Mitteilungen, Profil, Admin), `user` (ID, Name, E-Mail, Avatar, `can_ai`), `klick_portal`,
  `unread_count` sowie `branches` (Standorte für die native Standortwahl: erlaubte Institute des
  Nutzers, Reihenfolge/Farbe aus dem Institut-Modul, `hidden` für ausgeblendete) und
  `has_branch_restriction` — nach Rechten gefiltert aus `MobileNavigation::PRIMARY/MORE` +
  `NavigationGroups::GROUPS`; Heroicon → SF Symbol über `MobileNavigation::SYMBOLS`. Dieselbe
  Klasse speist die Web-Bottom-Nav.
- **Die Antwort ist die Lebensader der App — ein einziges Feld legt sie lahm.** Ohne Navigation
  gibt es weder Tab-Leiste noch Seitenleiste, also zeigt die App nur den Ladeschirm. Genau das
  passierte am 22.09.2026 im Pilot: Die meisten Hub-Nutzerinnen melden sich **nur per PIN** an und
  haben **gar keine E-Mail-Adresse** (19 von 21 auf Prod); `"email": null` verletzte ein
  Pflichtfeld des Swift-Modells, `JSONDecoder` verwarf die **ganze** Antwort, und das iPad blieb
  endlos auf „Bereit" stehen — während das Server-Log brav 200 meldete. Daraus drei Regeln:
  der Hub liefert für die E-Mail **nie `null`**, sondern `''`; Nutzerinnen werden über
  `user.id` identifiziert (die App trennt ihre Offline-Stände daran — über die Adresse wären sie
  für alle PIN-Konten stillgelegt); und Felder der App-Modelle bleiben **großzügig optional**.
  Kommt die Navigation trotzdem nicht, zeigt die App `NavigationErrorView` („Erneut versuchen" /
  „Abmelden") statt des Ladeschirms. Abgesichert durch `MobileNavigationTest` und
  `NavigationModelTests`.
- **`UITab`-Objekte werden wiederverwendet, nie neu gebaut (seit 23.09.2026).** `apply(_:)`
  läuft nur bei geändertem Modell — also beim **Nutzerwechsel** auf dem geteilten iPad und
  wenn nach der Offline-Hülle die echte Navigation nachkommt. Dann gaben frisch erzeugte
  `UITab`s über ihren Provider Controller zurück, die noch an den alten UITabs hingen, und
  `setTabs` stürzte mit einer Assertion in `-[UITab viewController]` ab (Absturzbericht Jan,
  23.09.2026). `tabCache` hält die UITabs je Schlüssel; Titel und Symbol dürfen dem Modell
  folgen, der gebundene Controller nie. `resetForLogout()` verwirft beim Abmelden Tabs **und**
  native Container — sonst zeigte die nächste Anmeldung das Cockpit der Vorgängerin weiter.
  Mit **derselben** PIN fällt nichts davon auf; Prüfstand ist
  `testSwitchToAnotherUserWithDifferentPermissions`.
- **App:** `HubTabBarController` (UIKit `UITabBarController`, ab iOS 18 `UITab`). **Jeder Haupttab
  hat sein eigenes WebView** (seit 20.09.2026, Jan: „Instant-Wechsel wie Instagram"): `WebViewStore`
  erzeugt sie lazy beim ersten Tipp, alle teilen `WKWebsiteDataStore.default()` (eine Sitzung, ein
  localStorage), einen `WKProcessPool` und einen `WKUserContentController` (Bridge). Der Tab-Wechsel
  zeigt nur ein anderes View — Scroll-Position und Unterseite bleiben; zweiter Tipp auf den aktiven
  Tab scrollt nach oben bzw. führt von einer Unterseite zur Wurzel; ein Tab, der > 30 Min verborgen
  war, lädt beim Erscheinen neu. `primary` (Tab 1) ist zugleich das WebView für Login, Kiosk und das
  breite iPad. Bereiche aus dem Mehr-Sheet und Push-Ziele wechseln in den passenden Haupttab
  (`tabIndex(for:)`); **alles andere lädt im eigenen WebView des „Mehr"-Tabs** (`selectMore()`,
  „Mehr" ist dann markiert, die vier Haupttabs behalten ihre Seiten — Befund Jan 20.09.2026: vorher
  landete Verträge im Berichte-Tab). Ein Nutzer-Tipp auf „Mehr" öffnet weiter nur das Sheet.
  **Mehr-Pool (seit 20.09.2026):** Statt einem Mehr-WebView ein LRU-Pool (`WebViewStore.moreWebView(forKey:)`,
  iPhone 4, iPad 6) — Schlüssel ist der Navigations-Eintrag (sonst der Pfad). Zuletzt offene Mehr-
  Bereiche sind beim nächsten Antippen sofort da (inkl. Scroll-Position); der älteste fliegt raus,
  wenn der Pool voll ist. Nach dem Login wird der zuletzt genutzte Bereich im Hintergrund vorgewärmt
  (`prewarmMore`). **Bewusst nicht „alle 20 Seiten vorladen":** ~50 MB und ein WebContent-Prozess je
  WebView — iOS beendet die App dann im Hintergrund. Messung 20.09.2026 (lokal, warm, als
  `X-Livewire-Navigate`): alle 20 Navigationsseiten rendern in 0,21–0,28 s — der Rest ist Cloud-Run-
  TTFB und Netz, serverseitig gibt es keine langsame Seite mehr zu beschleunigen.
  **Seitenwechsel per `WebViewStore.navigate`:** sofort eine hub-farbene Ladefläche mit Spinner über
  dem Ziel-WebView (sonst steht 1–2 s die alte Seite), dann `Livewire.navigate(url)` im WebView (kein
  Asset-Neuladen), Fallback `load()`; die Fläche geht bei `didCommit`, beim `ready` der Bridge
  (`livewire:navigated`) oder nach 10 s. URL-Wechsel des **aktiven** WebViews (KVO,
  folgt `wire:navigate`) → `syncSelection`. Badge am Tab „Mehr" = ungelesene Mitteilungen. Nur bei
  kompakter Breite (iPhone, iPad schmal). **Fünf Tabs, kein Such-Tab:** mit sechs Einträgen schiebt
  iOS den sechsten in ein System-„Mehr"; die Suche steckt deshalb im Mehr-Sheet.
  **Tabs synchron halten:** Standort- und Theme-Wechsel passieren im Alpine-Zustand *eines* Tabs;
  bridge.js meldet `branchChanged`/`themeChanged`, die App sendet `glattt:sync-branch` /
  `glattt:sync-theme` an die anderen WebViews (`NativeBridge.emit(_:_:to: .others(source))`), die
  Listener in `bottom-nav.blade.php` rufen `pickBranch()` bzw. `themeManager.setTheme()` nur bei
  abweichendem Wert — so entsteht keine Schleife. `glattt:foreground` und `glattt:set-branch` gehen
  an alle, Rundgang/glatttBert/Sheets nur an das aktive.
- **Liquid-Glass-Details:** `tabBarMinimizeBehavior = .onScrollDown` (iOS 26, Leiste schrumpft beim
  Runterscrollen — braucht `setContentScrollView(webView.scrollView, for: .bottom)` im Platzhalter),
  **Pull-to-Refresh** (`UIRefreshControl` an jeder Scroll-View → `reload()`, Ende bei `didFinish`).
- **Schnellaktionen** (langer Druck aufs Symbol, `UIApplicationShortcutItems` in `project.yml`):
  Termine heute, Kunde suchen (Mehr mit Suchfeld), Mitteilungen (Mehr → Liste), glatttBert. Beim
  Kaltstart merkt `SceneDelegate` (über `configurationForConnecting`) die Aktion, `AppContainer.perform`
  führt sie nach `ready` aus (`state.pendingShortcut`). **Fallstrick:** `UIApplication.shared.delegate`
  ist bei SwiftUI ein Wrapper, kein Cast auf `AppDelegate` — die Instanz merkt sich `AppDelegate.shared`.
  Abgesichert durch den Springboard-UI-Test `QuickActionUITests` (Schema „glatttHub UI", ~2,5 Min).
- **Mehr (`MoreSheet`) = Spiegel des mobilen Web-Sheets:** Suchfeld oben (`.searchable`, erst
  `/hub/search?q=` lokal, dann `sources=remote` für Phorest — Treffer ersetzen das Raster), Raster
  in vier Spalten mit den Überschriften Schnellzugriff/Verkauf/…/System (+ Admin Panel), Werkzeug-
  Kacheln (glatttBert, Rundgang, Anleitung, Standort, Design, App), **Mitteilungen als Glocke links oben
  im Kopf** (`more-notifications`, seit 28.12.2026 — vorher eine Kachel ganz unten), Profil-
  Zeile mit Avatar/Initialen und Abmelden ohne Rückfrage (`POST /logout`, dann **nur die
  Laravel-Cookies** des Hub-Hosts löschen — Google-/IAP-Sitzung bleibt, danach erscheint der
  Hub-Login mit PIN; auf geteilten Geräten (`sharedDevice`) räumt `clearEverything()` auch
  Google/IAP). Das Admin Panel füllt die System-Zeile auf vier Kacheln.
  **Standortwahl und Mitteilungen sind native Unteransichten** im selben `NavigationStack`
  (Zurück-Pfeil wie im Web): `BranchPickerView` (Alle Standorte nur ohne Nutzer-Einschränkung,
  Institute mit Farbkreis und Kürzel, „Ausgeblendet"-Kennzeichen) und `NotificationsView`
  (`GET /phorest/notifications?branch_id=`, Tippen markiert gelesen + öffnet das Ziel, „Alle
  gelesen", Link zur Mitteilungsseite — dieselben Endpunkte wie Glocke und Web-Sheet, aufgerufen
  mit den WebView-Cookies inkl. IAP; seit 17.10.2026 liefert der Feed nur Ungelesene plus die 40
  neuesten Gelesenen statt der ganzen Historie, und die View verwirft Antworten, die vor einem
  „gelesen" losgingen — siehe [Benachrichtigungen](NOTIFICATIONS.md#glocken-feed-get-phorestnotifications)). **Seit 28.09.2026 als Mitteilungszentrale** (TestFlight-Befund
  131, Jan wählte Entwurf 1 „Heute zuerst“ plus Kennzahlen-Zeile und angepinnte dringliche Meldungen
  aus Entwurf 2; Artefakt https://claude.ai/artifact/SobVHJ6aHK1g1AmYteXFMF): Chips Alle / Ungelesen /
  Wichtig, dringliche ungelesene Meldungen als Abschnitt „Dringlich“ oben, Tagesgruppen Heute /
  Gestern / Diese Woche / Früher aus `created_at` (`NotificationDayGroup`), je Meldung ein
  Farb-Symbol nach Anlass (`NotificationLook`, Titel-Schlüsselwörter, sonst `icon_type`), ungelesen
  gold hinterlegt, die tägliche Beratungs-Meldung als Kennzahlen-Zeile (`NotificationKpis` liest
  „Heute … 17 | 7 Tage: 56 | 14 Tage: 75 | 28 Tage: 82“), Wischen markiert gelesen. Dieselbe
  Ansicht im iPad-Popover (`PadNotificationsPopover`). Die Chips stehen als eigene Zeile **über**
  der `List` (`VStack`), nicht als `safeAreaInset(edge: .top)`: In der geschobenen Ansicht des
  Mehr-Blatts lag der Inset unter der Liste — ein leeres Band statt der Filter (TestFlight-Befund
  190, 29.09.2026; `LaunchFlashUITests/testNotificationsSheetScreens` prüft den Abstand zur
  Leiste). Snapshot `NotificationsSnapshotTests` (im
  statischen Zweig ohne `List`, `ScrollView` und `NavigationStack` — `ImageRenderer` rastert die
  leer bzw. als Platzhalter). Die Standort-Kachel zeigt Farbe und Kürzel des gewählten
  Instituts. **Der Hub bleibt die Wahrheit für den Standortfilter:** bridge.js meldet
  `localStorage.selectedBranch` (`branchChanged`), die App schreibt die Wahl per
  `glattt:set-branch` zurück, `bottom-nav.blade.php` ruft daraufhin `pickBranch()` (localStorage +
  `selectedBranchUser` + Event `branchChanged` für alle Karten). Nur Rundgang und Design
  delegieren noch an den Hub (`glattt:start-tour`, `glattt:toggle-theme`); glatttBert ist seit
  08.10.2026 ein natives Blatt (siehe „Natives glatttBert-Blatt") —
  **das Web-Sheet geht in der App nie mehr auf.** Die Lupe im mobilen Scroll-Header (`open-mobile-
  search`) fängt bridge.js ab (Capture + `stopImmediatePropagation`) und öffnet stattdessen das
  native Mehr mit fokussiertem Suchfeld (`openMore { focusSearch }`).
- **Nur angemeldet:** Die Leiste erscheint erst, wenn bridge.js `ready({ loggedIn: true })`
  meldet (Hub-Layout mit `<meta name="glattthub-app">`); auf Google-/IAP-Seiten (fremder Host in
  `didFinish`) und auf der Hub-Login-Seite (`loggedIn: false`) ist sie versteckt
  (`setTabBarHidden`, iOS 18+).
- **Native Login-Seite (`LoginView`, seit 22.09.2026 — Entwurf „Schlüssel", Entscheidung Jan):**
  Meldet bridge.js `/login` ohne Anmeldung (oder nach dem Abmelden), zeigt die App eine
  **ganzseitige native Anmeldung** über der Web-Login-Seite der Hülle: heller bzw. dunkler Verlauf,
  Logo (dort landet nach dem Start die Marke der Animation), „Willkommen zurück" — mit Vornamen, sobald das Gerät
  verknüpft ist (`DeviceCredential.meta`) —, vier Punkte, **eigener Ziffernblock** (`NumberPad`,
  3 × 4 runde Tasten mit Buchstaben, unten links Face ID falls eingerichtet, rechts Löschen;
  keine Systemtastatur, nichts schiebt hoch), Absenden bei der vierten Ziffer, falsche PIN →
  rote Punkte zittern (`ShakeEffect`) + Fehltext. `POST /login/pin` mit `Accept: application/json`
  (422 → `errors.pin`, 429 → Wartehinweis). **Zweitweg E-Mail** als Sheet (`EmailLoginSheet`,
  Fortify `POST /login` JSON, `remember`; 2FA ist im Hub aus). Face-ID-Angebot nach der ersten
  Anmeldung als Sheet (`BiometryOfferSheet`). Nach dem Login übernimmt `finishLogin()` den
  Ladeschirm (`isLoading = true`, kurze Startanimation) bis `ready` → Cockpit — genau einmal,
  auch nach Face ID (die Anmeldeseite ruft ihn über `finish()`, der Container nicht mehr selbst).
  **Die Anmeldeseite hat keine eigene Überblendung** (`transition(.identity)`, seit 29.09.2026,
  Befund 170): Sie kommt und geht immer unter dem Ladeschirm, der weich ausblendet. Mit einer
  Opacity-Überblendung schien im Video-Prüfstand nach dem Abmelden die Web-Login-Seite der Hülle
  und nach der PIN die PIN-Seite als Geist über dem Cockpit durch; zusätzlich bleibt die Hülle
  verborgen, solange `showLogin` gilt (`TabBarHost.setShellVisible`). **Und es gibt nur einen
  Ladeschirm** (`RootView.showsLoading` = erste Seite lädt **oder** Hub bereit ohne Navigation):
  Als zwei Ansichten blendete bei `ready` die eine aus und die andere ein — Jans Video (Build 53)
  zeigte in der Mitte das alte Cockpit; als ein Zustand bleibt der Schirm deckend, bis die
  Navigation geladen ist, und blendet dann weich ins Cockpit. Zahnrad oben
  rechts, Umgebungs-Badge unten außer auf Produktion. Der Google-/IAP-Schritt davor bleibt im
  WebView; `LoginHintView` legt dort einen Kopf „Schritt 1 von 2 · Google-Anmeldung" darüber.
  Reine Ansicht `LoginScreen` (Snapshots `LoginSnapshotTests`), UI-Tests `LaunchFlashUITests`
  (PIN über den Ziffernblock, Fehlerfall, E-Mail-Sheet). **Fallstrick Cookies:** `HubSession` nutzt eine eigene URLSession
  ohne Cookie-Speicher (`httpCookieAcceptPolicy = .never`) — Cookies kommen nur aus dem
  WebView-Store, und die neue Laravel-Sitzung aus dem Set-Cookie der Login-Antwort wird per
  `adoptCookies` in den `WKHTTPCookieStore` übernommen, sonst wäre nur die URLSession
  angemeldet, nicht das WebView. E-Mail-Login: Sheet wegziehen, das Web-Formular liegt darunter.
  Nach erfolgreicher PIN bleibt das Sheet mit „Anmeldung läuft …" stehen, bis der Hub `ready`
  meldet (dann schließt es über der fertigen Startseite; Notausgang nach 20 s).
- **Kaltstart (gemessen 20.09.2026, Simulator/Staging):** erste Anfrage 0,00 s nach Prozessstart
  (`loadStartOrPending()` im Container-Init), erste Antwort nach 1,85 s, Hub bereit nach 2,13 s — die
  Zeit ist Netz + Cloud Run (Staging skaliert auf null, die erste Anfrage nach Ruhe trifft eine kalte
  Instanz). App-seitig bleibt nichts zu holen; Logs `Start: …` (Kategorie `web`/`bridge`) zeigen die
  Schritte. Der Launch-Screen zeigt nur die Farbe `LaunchNight`, aus der der Himmel der Startanimation kommt.
- **App-Switcher & Sperre:** Inhalt bleibt sichtbar; bei aktiver Face-ID-Sperre liegt nur ein Unschärfe-Schleier (`.ultraThinMaterial`) mit Entsperr-Knopf darüber.
- **Bis die erste Seite fertig ist**, liegt die Startanimation über dem WebView (`didFinish`, `ready` oder
  Ladefehler → `isLoading = false`) — sonst bliebe der Bildschirm schwarz, solange Google/IAP laden. Siehe
  [Startanimation „Himmel 2"](#startanimation-himmel-2-seit-30122026-ab-build-167).
- **Safe-Area kommt von der App, nicht von WebKit:** Mit `contentInsetAdjustmentBehavior = .never`
  (nötig, damit der Hub bis unter die Statusleiste zeichnet) liefert WebKit `env(safe-area-inset-*)`
  = 0 (gemessen 20.09.2026: nativ 62/83 pt). `theme_glattt.css` verwendet deshalb ausschließlich
  `var(--safe-area-top|bottom|left|right)` (Standard in `:root` = `env()`), und die App setzt die
  Werte per Inline-Style auf `<html>` — bei jedem `didCommit` und bei `safeAreaInsetsDidChange`
  (`HubWKWebView`). Unten steckt die Höhe der Tab-Leiste drin, damit Body-Polster, Bottom-Sheets,
  glatttBert und Badges darüber liegen. `SafeAreaConventionTest` verbietet direktes `env()`.
- **CSS:** `body.ios-app .mobile-bottom-nav { display: none }` und `--mobile-bottom-nav-space: 0`;
  den Abstand nach unten liefert die native Leiste über die Safe-Area.

### Mitteilungen in der App und mit Bild (seit 23.09.2026)

- **Im Vordergrund zeichnet die App ihr eigenes Banner**, nicht das des Systems: oben,
  Liquid Glass, Symbol oder Bild links, Antippen öffnet das Ziel, Wischen nach oben legt es
  weg. `NotificationDelegate.willPresent` gibt deshalb nur noch `[.sound, .badge]` zurück,
  wenn die App bereit und nicht gesperrt ist. Reihenfolge und Anzeigedauer verwaltet
  `NoticeCenter` (eine Mitteilung zur Zeit, fünf Sekunden), gezeichnet von
  `InAppBannerLayer` über allem außer der Versionssperre.
- **Bilder brauchen eine Notification Service Extension.** iOS lädt Anhänge nicht von
  allein: Der Hub schickt die Adresse im Feld `image` und setzt `mutable-content`
  (`ApplePushNotificationService`), die Erweiterung `glatttHubNotifications` lädt das Bild
  nach und hängt es an. iOS gibt ihr nur wenige Sekunden — `serviceExtensionTimeWillExpire`
  liefert dann den Text **ohne** Bild aus, denn eine Mitteilung ohne Bild ist besser als
  keine. Die Auslieferung ist per Schloss auf genau einen Aufruf begrenzt: Download und
  Zeitablauf können gleichzeitig kommen, und ein zweiter Aufruf des Rückrufs beendet die
  Erweiterung mit einem Fehler.
- **Bild-URLs dürfen relativ kommen** — der Dienst macht sie absolut, APNs und die
  Erweiterung brauchen das. Seit 24.09.2026 schickt der Hub tatsächlich Bilder: festes Bild
  je Anlass-Regel oder individuelles Bild je Meldung, abgelegt im öffentlichen Bucket, damit
  die Erweiterung ohne IAP und ohne Hub-Sitzung laden kann — siehe
  [Notifications](NOTIFICATIONS.md), Abschnitt „Bilder in Benachrichtigungen".
- **Delegate-Rückrufe nur über den MainActor (Befund 48, 25.09.2026):** Die `async`-Fassungen
  von `willPresent`/`didReceive` rufen den Abschluss-Rückruf dort auf, wo die Funktion endet —
  nach `await MainActor.run` ist das der Hintergrund, UIKit bricht mit einer Assertion ab
  (Absturz beim Tippen auf eine Mitteilung). `NotificationDelegate` nutzt deshalb die
  Fassungen mit `withCompletionHandler` und ruft sie aus `Task { @MainActor in … }`.
- **Dringlich:** `PushPayload.urgent` (Hub-Schlüssel `urgent` oder Interruption Level),
  `HubNotice.urgent` → rote Kante, 12 s, Warn-Haptik; Entitlement time-sensitive seit Build 19.
- **`glattt:push-received` löst im WebView einen stummen Abgleich der Glocke aus**
  (`hub-notices.js`) — die Web-Hinweis-Karte bleibt in der App aus, das native Banner
  übernimmt.

### Push-Registrierung: die App meldet ihr Gerät selbst (seit 23.09.2026)

!!! danger "Push funktionierte vom ersten Build an nicht — und es fiel monatelang nicht auf"
    Am 23.09.2026 stand in der Produktions-Datenbank **kein einziges** iOS-Gerät mit
    Push-Abo. Nicht bei einer Person, sondern im ganzen Hub: Alle Einträge in
    `push_subscriptions` mit `provider = 'apns'` gehörten der **macOS**-Desktop-App.
    Die App holte den APNs-Token bei Apple ab, schickte ihn aber nie an
    `/api/push/subscribe/native`.

    Aufgefallen ist es nur, weil Jan genau hingesehen hat: „Es kam nur als Push nicht an,
    **in der App war die Benachrichtigung da**." Genau diese Trennung ist der Beweis — der
    In-App-Feed kommt über die Hub-Sitzung und braucht kein APNs. Solange die App offen
    war, sah alles richtig aus.

**Warum es so kam:** Der einzige Weg zur Registrierung führte über
`push-notifications.js` → `subscribeNative()`, ausgelöst von einem Schalter auf der
**Web-Seite** der Mitteilungen im Hub. Den fand im Betrieb niemand; die nativen
Einstellungen zeigten den Berechtigungsstand nur an (`LabeledContent`), ohne ihn ändern
zu können. Ein Fehler wurde nie gemeldet, weil nie etwas versucht wurde.

**Wie es jetzt läuft** (`ios/glatttHub/Push/PushManager.swift`):

- `syncSubscription(session:managed:)` hinterlegt den Token beim Hub — aufgerufen nach
  **jeder** Anmeldung (`loadNavigation`) und bei jedem Wechsel in den Vordergrund
  (`didBecomeActive`). Beides ist nötig: Apple rotiert den Token, und auf dem geteilten
  iPad muss das Gerät zur angemeldeten Person wandern. Der Hub erkennt es an
  `native_device_id` wieder und legt deshalb keine Karteileichen an.
- `enable(session:managed:)` fragt die Erlaubnis **und** hinterlegt — der Weg aus den
  Einstellungen („Mitteilungen einschalten") und aus der Einführung.
- Die Einführung hat dafür eine eigene Karte. Bewusst dort und nicht beim App-Start: Wer
  die Systemrückfrage ohne Zusammenhang bekommt, tippt „Nicht erlauben", und Push ist
  danach **dauerhaft** aus — die Rückfrage kommt kein zweites Mal.
- Gemeldet wird `device_type: 'ios'`. Ohne das zählt das Gerät als `macos`
  (`PushNotificationService::subscribeNative` fällt auf `'macos'` zurück, wenn der Typ
  nicht in `config('push.device_types')` steht).

#### Mitteilungen wieder einschalten (seit 15.10.2026, Befund 336)

!!! nutzerhandbuch "Bedienung: App 1 – Anmelden und Face ID"
    [https://hilfe.hub.glattt.com/app/1/](https://hilfe.hub.glattt.com/app/1/)

**Befund:** Wer die Apple-Rückfrage einmal mit „Nicht erlauben" beantwortet hatte, kam
nicht mehr zurück. Der einzige Schalter lag unter **Einstellungen → Diese App**, die
Seite hängt an `view_settings` — Institut-Mitarbeiterinnen sehen sie nicht. Dazu
sprang „In den iOS-Einstellungen öffnen" nur auf die allgemeine App-Seite, und der
Stand wurde nach der Rückkehr nicht neu gelesen. (Die Livewire-Komponente
`push-notification-settings` mit dem Text „Browser-Einstellungen" ist nirgends
eingebunden; das Web-Modal in `layouts/hub.blade.php` ist in der App ohnehin aus.)

**Lösung (Jan wählte Variante 1 + 3):**

- `AppState.pushStatus` hält den Stand (`granted`/`denied`/`default`, `…` = ungelesen);
  `AppContainer.refreshPushStatus()` liest ihn nach jeder Anmeldung und bei jeder
  Rückkehr in den Vordergrund — wer in iOS erlaubt hat, ist beim Zurückkommen sofort
  hinterlegt (`syncSubscription`) und sieht „erlaubt".
- `AppContainer.turnOnPush()`: nie gefragt → Apple-Dialog + Hinterlegen (`enable`);
  abgelehnt → `PushManager.openSystemSettings()` mit
  `UIApplication.openNotificationSettingsURLString` (direkt zur Mitteilungs-Seite der App).
- **Hinweis-Karte** `PushOffCard` oben in `NotificationsView` (Mehr-Blatt, iPad-Popover),
  für jede Rolle, solange Push aus ist.
- **Erinnerung** nach der Anmeldung: seit 30.12.2026 `ReminderSheet`, zusammen mit der Bitte um ein
  Profilbild (Abschnitt „Neuigkeiten und Erinnerung“). Für die Mitteilungen gilt weiter: höchstens alle
  7 Tage je Gerät (`PushReminder.lastShown`, gesetzt erst in `onAppear`), nie auf geteilten Geräten
  (`managed.sharedDevice`), im Kiosk oder vor der Einführung.
- Tests: `NotificationsSnapshotTests` (`testPushReminderIsDue`, Snapshot der Karte), `NoticeSnapshotTests`.

**Lehre für jede weitere Gerätefunktion:** Ein Weg, den nur eine versteckte Web-Seite
anbietet, wird in der App nicht benutzt. Was die App können soll, muss sie selbst tun
oder selbst anbieten.

Abgesichert durch `tests/Feature/Push/NativeIosSubscriptionTest.php` (Gerät zählt als
`ios`, rotierter Token legt kein zweites Gerät an, das Gerät folgt der angemeldeten
Person, Sandbox bleibt von Produktion getrennt).

### Gerätetoken & Face-ID-Anmeldung (B7/B9, seit 20.09.2026)

!!! warning "Nutzerwechsel auf dem geteilten Institut-iPad"
    Die nativen Seiten (Cockpit, Termine, Kunden) fragen den Hub mit dem **Gerätetoken**,
    nicht mit der Web-Sitzung. Der Token überlebt das Abmelden — serverseitig wird er nicht
    widerrufen. Bis 23.09.2026 blieb er auch lokal liegen, und nach einem Nutzerwechsel
    arbeitete die App weiter als die **vorherige** Person, inklusive deren Standort-Einschränkung
    (Befund Jan: „Alle Standorte", angezeigt wurde nur Bielefeld). `AppContainer.logout()`
    verwirft deshalb `WidgetShared` und zeichnet die Widgets neu; die nächste Anmeldung holt
    sich über `ensureWidgetToken()` ein eigenes. **Wer einen weiteren nativen Bereich auf die
    Token-Schiene legt, prüft, ob beim Abmelden wirklich alles mitgeht.**
    Im selben Zug stürzte die App beim Wechsel ab, weil `setTabs` UITabs mit bereits
    gebundenen Controllern bekam — siehe „Tab-Leiste" und
    `.github/knowledge/ios-nutzerwechsel-geteiltes-ipad.md`.

**Für Endanwender:** Nach dem ersten PIN-Login fragt die App auf persönlichen Geräten „Künftig mit
Face ID anmelden?". Danach meldet Face ID/Touch ID genau diese Person an — ohne PIN, ohne Google-
Dialog. Im Profil unter **App-Geräte** sieht man seine Geräte und kann jedes entfernen; dann
verlangt die App dort wieder die PIN. Abmelden in der App hebt Face ID **nicht** auf.

**Für Entwickler:**

- **Datenmodell:** `app_devices` (Nutzer × `native_device_id`, Gerätename, Plattform, App-/OS-Version,
  `last_used_at`, FK auf `personal_access_tokens`). Das Token ist ein Sanctum-Token mit den
  Fähigkeiten `app:session` und `app:widgets` (`AppDevice::ABILITIES`) — dasselbe Token speist
  später die Widgets.
- **Service `AppDeviceService`:** `register()` ersetzt ein bestehendes Token desselben Geräts und
  entzieht anderen Nutzern dasselbe Gerät (das Gerät gehört jetzt dieser Person); `revoke()` löscht
  Token + Gerät. `RejectArchivedUsers` widerruft beim ersten Aufruf eines archivierten Nutzers
  alle seine Geräte.
- **Endpunkte (`routes/app.php`, IAP-frei):** `GET/POST /api/app/devices` und
  `DELETE /api/app/devices/{device}` mit Session-Auth (WebView-Cookies, direkt nach der PIN);
  `POST /api/app/session` mit **Bearer-Token** (`auth:sanctum`, CSRF-Ausnahme in `bootstrap/app.php`)
  → `Auth::guard('web')->login()` + `session()->regenerate()`, der Session-Cookie der Antwort geht
  in den WebView. Ungültiges/widerrufenes Token → 401, archiviert → 403 (+ Widerruf).
- **App:** `DeviceCredential` legt das Token im Keychain mit
  `SecAccessControlCreateWithFlags(kSecAttrAccessibleWhenPasscodeSetThisDeviceOnly, .biometryCurrentSet)`
  ab — Lesen löst Face ID aus (`LAContext` in der Query, `SecItemCopyMatching` abseits des Main-
  Threads), ein neu registriertes Gesicht macht den Eintrag ungültig. Unverschlüsselt liegen nur
  Name/E-Mail (Anzeige „Als … anmelden") und die Geräte-ID des Hubs. `LoginView` hat drei
  Phasen: `enter` (PIN, mit Face-ID-Taste falls eingerichtet — beim Erscheinen wird Face ID einmal
  von selbst abgefragt; **nicht** direkt nach einem bewussten Abmelden: `logout()` setzt
  `AppState.skipAutoBiometricsOnce`, die Seite verbraucht den Merker beim Erscheinen, die Taste
  bleibt — Jan, 29.09.2026, Befund 168), `biometric` (Overlay „Anmeldung mit Face ID …"), `offer` (Sheet nach
  PIN/E-Mail: aktivieren / später / nicht mehr fragen); das Laden bis `ready` zeigt der Ladeschirm.
  `AppContainer.loginWithBiometrics()` → Token → `/api/app/session` → Cookies → Hub laden; bei 401/403
  wird der Keychain-Eintrag gelöscht und die PIN angeboten. Einstellungen zeigen, für wen die
  Anmeldung eingerichtet ist, und heben sie auf (`DELETE` + Keychain).
- **Profilseite:** Partial `hub/profile/partials/app-devices.blade.php` (Alpine, `GET/DELETE`).
- **Test:** `tests/Feature/AppDeviceTokenTest.php` (Registrieren/Ersetzen, Sitzung, Widerruf,
  Archivierung, Besitzerwechsel, Sichtbarkeit je Nutzer).

### Bridge `window.glatttNative`

Spiegelt `window.electronPush`; `push-notifications.js` bekommt eine generische Abstraktion
(`getNativeBridge()` = `window.glatttNative ?? window.electronPush`).

| Hub → App | App → Hub (CustomEvent) |
|---|---|
| `registerForApnsNotifications()` → `{ token, environment: 'production'\|'sandbox', nativeDeviceId }` (löst die iOS-Systemabfrage aus) | `glattt:push-received` (Vordergrund-Push) |
| `unregisterForApnsNotifications()`, `getPushStatus()` → `'granted'\|'denied'\|'default'` (Web-Vokabular, weil das WKWebView kein `window.Notification` hat) | `glattt:push-opened` (`url`, `log_id`) |
| `setBadge(n)`, `saveFile({name,mime,base64})`, `openExternal(url)`, `haptic(kind)`, `scanDocument()` → `{ name, mime, base64 }` (VisionKit, wirft bei Abbruch), `scanInto(input)` (legt den Scan in ein `<input type="file">`, löst `input`/`change` aus) | `glattt:foreground`, `glattt-bert-ask` (`question`, Siri-Intent) |
| `getInfo()` → `{ platform: 'ios', appName: 'glatttHub iOS App', appVersion, deviceName, nativeDeviceId, sharedDevice, kioskMode, canScan }`, `reportContext(ctx)` | `glattt:biometric-unlocked` |
| `ready({ path, loggedIn })` (jede Seitenlast; `loggedIn` = Hub-Layout erkannt), `branchChanged({ branchId })` (Standortfilter, von bridge.js selbst gemeldet), `openMore({ focusSearch })` (Lupe im Scroll-Header), `openPage({ path })` (native Mehr-Seite, von bridge.js bei Links auf `/hub/bonus`), `openLaserMaintenance({ laserId })` (Web-Knopf „Wartung durchführen") | `glattt:laser-maintenance-saved` (`laserId`) → Seite lädt neu |
| `sessionExpired({ path })` (von `session-guard.js`, wenn die Hub-Sitzung im WebView abgelaufen ist): die App zeigt statt des Web-Modals „Sitzung abgelaufen" die **native Anmeldeseite** (Face ID läuft von selbst an) und lädt danach dieselbe Seite neu (`pendingURL`). Nur aus dem aktiven WebView; im Kiosk-Modus fehlt die Methode, dort bleibt das Modal (Befund Jan, 23.09.2026, Nr. 43; abgesichert durch `SessionGuardNativeHandoverTest`) | — |
| `autoLogoutConfigure({ timeout })`, `autoLogoutActivity()`, `autoLogoutHold({ key, reason, held })` (seit Build 90, von `auto-logout.js`): die App führt den Zähler der Auto-Abmeldung nativ — Zeit je Nutzerin, Bedienung im WebView, Pausen (Terminansicht, Einstellungszettel, Laser-Wartung). Fehlen die Methoden (älterer Build), zählt `auto-logout.js` selbst. Im Kiosk-Modus nicht vorhanden. Siehe „Auto-Abmeldung in der App" | — |
| — | `glattt:set-branch` (`branchId`), `glattt:toggle-theme`, `glattt:start-tour`, `glattt:open-anleitung`, `glattt-bert-toggle` — Listener am Wurzelelement von `bottom-nav.blade.php` |

`push-notifications.js` lädt `getInfo()` und `getPushStatus()` in `init()` (`loadNativeInfo()`); `device_type`
wird daraus `ios` bzw. `macos`, der Gerätename kommt aus `deviceName`. `platform` ist `ios` für iPhone
**und** iPad (die ENUM-Spalte `device_type` kennt kein `ipados`; der Gerätename unterscheidet).

Erkennung: User-Agent-Suffix `glatttHub-iOS/<version>` (serverseitig `App\Support\NativeApp::isIos()`),
`body.ios-app`, `<meta name="glattthub-app" content="ios">`. Bridge nur für den Hub-Host injizieren.

**`ready` zählt nur von Hub-Seiten (seit 28.12.2026, TestFlight 416/417):** `bridge.js` läuft als Nutzerskript in
jedem Dokument des WebViews, auch in einem PDF oder einer Fehlerseite. Dort fehlt die Hub-Kennung, das Skript meldete
`loggedIn: false`, und die App nahm Tab-Leiste und Inhalt weg. Jetzt schweigt `reportReady` in Nicht-HTML-Dokumenten, und
`NativeBridge` wertet „nicht angemeldet“ nur vom Haupt-WebView oder von einer Anmeldeseite (`AuthPages`). Dateien (PDF,
ZIP, Excel) macht der `WebCoordinator` immer zum Download mit Dateivorschau. Nachweis: `BridgeReadyTests`.

### Managed App Configuration (MDM → App)

Seit 10/2026 läuft die Geräteverwaltung über **Mosyle** statt Miradore (auch für die Apple-TVs); eingetragen wird die Konfiguration unter Install App → Per-App Configuration → „Configure App PLIST“ mit aktivierten Variablen.

| Schlüssel | Typ | Bedeutung |
|---|---|---|
| `baseUrl` | String | Hub-URL, Staging für Testgeräte |
| `sharedDevice` | Bool | geteiltes Gerät: keine Face ID, keine Widgets, Abmelden prominent |
| `kioskMode` / `instituteToken` | Bool / String | direkt auf die Institutsseite; Miradore setzt zusätzlich Single-App-Modus |
| `deviceName` | String | Anzeigename in Push- und App-Geräteliste; in Mosyle `%DeviceName%` (Schema `glattt-BS-iPad-<Seriennummer>`), daraus liest der Hub bei glatttweitem MDM-Schlüssel das Institut |
| `lockAfterSeconds` | Int | Face-ID-Sperre nach Hintergrund (Standard 60) |
| `enrollmentKey` | String | MDM-Schlüssel der Gerätefreischaltung (Hub → App-Geräte → Art „MDM-Schlüssel”, Institut „Alle Institute“ für einen Basis-Satz); die App löst ihn beim Start still ein — [APP-GERAETE-FREISCHALTUNG.md](APP-GERAETE-FREISCHALTUNG.md) |

### Backend-Arbeitspakete im Hub

| # | Paket | Kern |
|---|---|---|
| B1 ✅ | App-Erkennung | `App\Support\NativeApp` (User-Agent-Suffix `glatttHub-iOS/<version>`), `<meta name="glattthub-app">` + `glattthub-app-version`, `body.ios-app`; Push-Init im Layout prüft `isNativeSupported()` statt Electron/PWA-Bedingungen. Test `NativeAppDetectionTest` |
| B2 ✅ | Generische Push-Bridge | `push-notifications.js`: `getNativeBridge()`, `isNativeSupported()`, `loadNativeInfo()`, `subscribeNative()`; `getPermission()` ohne `window.Notification`; Electron-Aliase bleiben |
| B3 ✅ | APNs-Umgebung je Gerät | Migration `2026_09_20_120000_add_apns_environment_to_push_subscriptions_table`, `PushSubscription::usesProductionApns()`, Client je Subscription, Endpunkt nimmt `environment` + `device_type` `ios`. Test `ApplePushEnvironmentTest` |
| B4 ✅ | Push-Payload | `badge` (`Notification::unreadCountFor()`), `category` (`HUB_APPOINTMENT`/`HUB_OBJECT`/`HUB_INFO`, `ApplePushNotificationService::categoryFor()` — seit 23.09.2026 bekommt eine Mitteilung zu `/hub/appointment/{branch}/{id}` die Aktion „Termin öffnen", die die **native Terminansicht** öffnet), `thread-id` (Modul), `apns-collapse-id`; Zusatzdaten aus `HubNotificationDispatcher::pushData()`; `POST /api/push/mark-read` (`log_id` → Klick + In-App gelesen, Antwort `unread_count`). Seit 23.09.2026 verlinkt die Selfservice-Terminbuchung den **gebuchten Termin** (`booking_result.appointment_id`), gescheiterte Terminerinnerungen die **Kundin** (`client_id`) statt der Listen. Tests `ApplePushPayloadTest`, `SelfServiceBookingLinkTest` |
| B5 ✅ | Badge-Sync | Glocke (Sidebar) ruft `window.glatttNative.setBadge(unread)` neben `electronBadge` |
| B6 ✅ | Universal Links | Route `/.well-known/apple-app-site-association` + `/apple-app-site-association` (`AppleAppSiteAssociationController`, Team/Bundle aus `config/push.php`); LB-Regel `/.well-known/*` ohne IAP existiert bereits (geprüft 20.09.2026). Test `AppleAppSiteAssociationTest` |
| B7 ✅ | Geräte-Token | `POST /api/app/devices` (Session-Auth) → Sanctum-Token (`app:session`, `app:widgets`), Tabelle `app_devices`, `POST /api/app/session` für Face ID; Widerruf im Profil/App und bei Archivierung (nicht beim Abmelden). Test `AppDeviceTokenTest` |
| B8 ✅ | Widget-Endpunkt | `GET /api/app/widgets/kpis` + `/catalog` via `KpiValueService` (Rechte, `BranchVisibility`, 5-Min-Cache) |
| B9 ✅ | Geräte im Profil | Abschnitt „App-Geräte" auf der Profilseite (`hub/profile/partials/app-devices`), „Entfernen" widerruft das Token. **Klickanleitung Profil nachziehen** (neuer Abschnitt, Screenshot) |
| B10 ✅ | Kiosk-Anker | Tab „Extern" des Institut-Moduls zeigt unter dem Zugangs-Link den Block „iPad-App (Kiosk-Modus)" mit der Managed App Configuration zum Kopieren (`InstituteAccessTokenController::appConfig()`, `deviceName` = „iPad <Institut>"). Test `InstituteAccessTokenAppConfigTest`. **Klickanleitung Betrieb 2 (Institut-Modul) muss nachgezogen werden** (neuer Block, Screenshot) |
| B11 | Reviewer-Konto | `appreview@labrado-schlueter.com` mit PIN, Rolle Institute MA, Testinstitut Magdeburg |

Konventionen gelten unverändert: Migrationen statt SQL, `BranchVisibility`, Rechte nur über Gates, keine
Rollennamen im Code, Tests je Paket.

### Widgets (WidgetKit, B8 — seit 20.09.2026)

**Für Endanwender:** Vier Widgets — **Kennzahlen** (frei wählbar, mit Trend-Pfeil zur Vorperiode
und Monats-Sparkline), **Tagesübersicht** (Beratungen stattgefunden/im Gange/geplant, **noch offen** = im Gange + geplant
ohne No-Shows (Jan, 23.09.2026, statt Verkäufe), verkaufte KPZ, No-Shows mit Quote — die Karten der Terminübersicht, groß je Standort),
**Beratungsgespräche** (Zeiträume × Standort mit Ø-Vergleich) und **Verkaufte Körperzonen** (Balken
der letzten Monate + laufender Monat + Prognose-Balken, darunter je Tag; gestapelt nach Institut) —
klein bis extra groß, auf iOS 27 auch das seitengroße Hochformat.

!!! info "Auch auf dem Mac (seit Desktop-App 1.2.10)"
    Dieselben vier Widgets laufen auf dem Mac-Schreibtisch, mitgeliefert von der Desktop-App
    (Target `glatttHubMacWidgets`, gemeinsamer Swift-Code). Unterschiede nur per `#if os(macOS)`:
    Token aus `DesktopLink` statt Schlüsselbund, keine Sperrbildschirm-Größen, kein Logo, Links als
    `glattthub://open/…`. Änderungen an den Widgets also immer auch für den Mac bauen — Details in
    [Desktop-App → Mac-Widgets](DESKTOP-APP.md#mac-widgets-seit-1210).

Kennzahlen-Widget im Detail: vier Größen (klein: eine Zahl; mittel:
bis vier Kennzahlen in einer Zeile; groß: Liste oder — bei „Jeder Standort einzeln" — Tabelle je
Standort; Sperrbildschirm: eine Zahl). Langer Druck → „Widget bearbeiten": Kennzahlen, Standort
(Alle / ein Institut / jeder einzeln), Zeitraum (heute, Woche, Monat, 28 Tage, Jahr). Im laufenden
Monat zeigen Zähl- und Summenkennzahlen eine **lineare Prognose bis Monatsende**. Das Widget zeigt
genau die Kennzahlen, die die zuletzt in der App angemeldete Person auch im Hub sehen darf.

**Für Entwickler:**

- **Endpunkte** (`routes/app.php`, Bearer-**Widget-Token** mit `app:widgets`, IAP-frei):
  `GET /api/app/widgets/catalog` (erlaubte Kennzahlen aus `KpiRegistry::forUser`, Standorte aus
  `AppBranchList`, Zeiträume, Vorgaben) und `GET /api/app/widgets/kpis?kpis=a,b&branch=&range=`.
  Werte ausschließlich über `KpiValueService::values()` — je Kennzahl mit Rechteprüfung; nicht
  erlaubte Kennzahlen fehlen still. `WidgetKpiService` bildet Zeiträume auf `date_from/date_to` ab
  (Zukunfts-Kennzahlen ignorieren sie), `branch = 'each'` liefert einen Scope je sichtbarem Standort,
  cached 15 Min. Prognose: `Ist ÷ vergangene Tage × Monatstage` für `WidgetKpiService::FORECAST_KPIS`,
  ausdrücklich als „linear" beschriftet. Tests: `AppWidgetKpiTest`.
- **Zwei Token je Gerät** (`app_devices.personal_access_token_id` = Sitzung/Face ID,
  `widget_token_id` = Widgets): Das Widget-Token liegt in der App **ohne** Biometrie im geteilten
  Keychain (`<Team>.com.glattt.hub`, `AfterFirstUnlockThisDeviceOnly`), weil Widgets unbeaufsichtigt
  laden — dafür kann es keine Sitzung herstellen (`AppSessionController` prüft die Token-ID). Die
  App registriert das Gerät bei jeder Anmeldung (`ensureWidgetToken`, `session_token: keep`), Face-ID-
  Aktivierung mit `session_token: create`. „Gerät entfernen" räumt beide Token; Widgets zeigen dann
  „In der App anmelden".
- **Bericht-Widgets** (`WidgetReportService`, `GET /api/app/widgets/consultations` und `/body-zones`,
  jeweils mit dem Recht der Berichtsseite: `view_report_upcoming_consultations` bzw.
  `view_report_sales_statistics`, sonst 403 → „Kein Zugriff auf den Bericht"): Beratungen aus
  `ReportController::upcomingConsultationsKpi` (`by_branch` + Summen + Ø), Körperzonen aus
  `SalesStatisticsService::getBodyZonesChart/getBodyZonesDailyChart` (Monate mit `projection`, Tage
  des laufenden Monats). Standortnamen/-farben aus `AppBranchList`, ausgeblendete Institute fehlen.
  Charts im Widget mit Swift Charts (gestapelte `BarMark`, Prognose-Rest als blasser Aufsatz).
  Tests mit Fixtures, weil die Charts MySQL-Funktionen brauchen (`AppWidgetKpiTest`).
- **Tagesübersicht** (`WidgetDayService`, `GET /api/app/widgets/today`, Recht `view_appointments`):
  Termine des Tages live aus Phorest (alle sichtbaren Institute oder eines), Beratung = aktiver
  Beratungs-Service, Zustände wie `appointments.js getState()` (Absage-Mitarbeiter = No-Show,
  gebucht + 30 Min nach Ende = No-Show), Verkäufe/KPZ aus `contracts.signed_at` heute, bei jedem Aufruf
  frisch; Termine 2 Min im Cache (Gruppe `widgets-day`, Start und Ende einer Sitzung markieren sie),
  Widget-Takt 15 Min. **Kennzahlen-Historie:** `history=1` liefert die letzten 6 Monatswerte je
  Kennzahl (Sparkline; nicht für `report`-Quellen) — 6 zusätzliche Service-Aufrufe, deshalb nur im
  Monats-Zeitraum und gecacht.
- **Erweiterung `glatttHubWidgets`** (`ios/glatttHubWidgets`, XcodeGen-Target `app-extension`, in die App
  eingebettet, `SWIFT_DEFAULT_ACTOR_ISOLATION = nonisolated`): `KpiWidgetIntent`
  (`WidgetConfigurationIntent`: `kpis: [KpiEntity]`, `branch: BranchEntity?`, `range`), Entitäten aus
  dem Katalog-Cache in der App-Gruppe (`group.com.glattt.hub`, max. 1 Tag alt, sonst frisch),
  `KpiTimelineProvider` (30-Min-Takt, 401/403 → „In der App anmelden"), Ansichten je Familie in
  `KpiWidget.swift`. Geteilter Code in `ios/Shared/WidgetShared.swift` (App-Gruppe, Keychain, Modelle,
  `WidgetFormat` de-DE mit Kompaktform „98,5 T€", `WidgetAPI`) — alles `nonisolated`, weil die App
  mit MainActor-Standard baut, die Erweiterung nicht. Tests: `WidgetFormatTests`.
- **Layout-Regeln (Feinschliff 22.09.2026 nach Gerätetest, Entscheidungen Jan):** Widgets füllen
  ihre Höhe — Listenzeilen wachsen gleichmäßig (`View.fill(max:)` in `WidgetChrome.swift`, gedeckelt,
  damit wenige Zeilen im Hochformat nicht auseinanderlaufen), Charts bekommen die Resthöhe über
  `GeometryReader` statt fester `frame(height:)` (vorher lief das seitengroße KPZ-Widget oben und
  unten über, mittlere Widgets blieben halb leer). In Listen steht die **Sparkline als eigene rechte
  Spalte** (`sparkColumnWidth`, auch leer, damit alle Zahlen bündig stehen) mit der Zahl direkt links
  daneben. **Prognose in der Sparkline nach Hub-Konvention:** gestrichelte Linie ab dem Vorzeitraum zum
  hohlen Punkt senkrecht über dem letzten Ist-Wert. **Institutskürzel** (`code`: BI, H, OS, HB, BS,
  MD — aus `ClientNumberService::PREFIX_SUGGESTIONS`, geliefert von `AppBranchList`) in allen
  Tabellen und engen Kopfzeilen; Legenden behalten den Kurznamen. Prognose im Monats-Chart bleibt ein
  eigener blasser Balken, Wochenend-Tage in voller Farbe (nur die Achsenbeschriftung blasser). Einheitlich
  „Alle Standorte" (nicht „Alle Institute"). Platzhalter: Shapes werden von `redacted` nicht ausgegraut —
  `Sparkline`/`TrendBadge` lesen `redactionReasons` selbst. **Galerie-Vorschau** („Widget hinzufügen",
  `context.isPreview`) zeigt die Beispieldaten (`sample`, `nonisolated`) statt grauer Balken. **Einheit
  entfällt, wenn das Label sie nennt** („Verkaufte Körperzonen" → 261, nicht „261 KPZ";
  `KpiWidgetView.displayUnit`, € und % bleiben) — Test `KpiDisplayUnitTests` im Snapshot-Target.
- **Vergleiche/Tendenzpfeile:** Die Services liefern `comparisons[].value`/`trend`/`unit` (`PP` bei
  Quoten) — genau so liest es das Web-KPI-Dashboard. `WidgetKpiService::comparison()` bildet das auf
  `change`/`unit`/`direction` ab; bis 22.09.2026 las er `change`/`direction` und es gab nie einen Pfeil.
  `UNRANGED_SOURCES` (`glattt`) bekommen keine Sparkline, weil `GlatttKpiService` den Zeitraum
  ignoriert und sonst sechsmal derselbe Wert erschien (flache Linie).
- **Snapshots ohne Gerät:** Target `glatttHubWidgetSnapshots` (Schema „glatttHub Widgets") kompiliert die
  Widget-Quellen ohne `WidgetBundle.swift` und rastert alle Widgets mit Beispieldaten in allen Größen
  hell/dunkel per `ImageRenderer`:
  `TEST_RUNNER_WIDGET_SNAPSHOT_DIR=/tmp/widgets xcodebuild -project ios/glatttHub.xcodeproj -scheme "glatttHub Widgets" -destination 'platform=iOS Simulator,name=iPhone 17' test CODE_SIGNING_ALLOWED=NO`
  (ohne Variable übersprungen; `TEST_RUNNER_`-Präfix reicht die Variable an den Test-Runner durch).
  Dafür gibt es `widgetFamilyOverride` im Environment (`widgetFamily` ist nur lesbar) und
  `WidgetChrome.bundle` (`Bundle(for:)` — `Bundle.main` wäre im Test die Host-App ohne die Farben).
- **Fallstricke:** App-Gruppe und Keychain-Gruppe brauchen die Capability im Developer-Portal
  (Xcode legt sie bei automatischer Signierung selbst an). Widgets bekommen keine Push-Auslöser —
  die App ruft `WidgetCenter.shared.reloadAllTimelines()` nach Login, Katalog-Refresh und
  Gerät-Entfernen.

### Apple Watch (seit 1.4.0, Oktober 2026)

**Absicht (Jan, 03.10.2026):** die wichtigsten Kennzahlen immer am Handgelenk, vor allem als
**Widgets auf dem Ziffernblatt**. Leitkennzahl sind die **verkauften KPZ**, nicht die Zahl der
Verträge (Wissen `kpz-vor-vertragsanzahl`). Ziel ist **immer das KPZ-Ziel des Standorts von der
Bonus-Seite** (`BonusMonthlyTarget::kpz_target`). Gebaut als Kombination der drei Entwürfe vom
03.10.2026: „KPZ-Ring" (A) als Grundgerüst, „Standorte im Blick" (B) für alle mit mehreren
Instituten, „Mein Tag" (C) für die nächste Beratung und den offenen Kassenabschluss.
Reine Anzeige — alles Schreibende bleibt auf dem iPhone.

**Endpunkt:** `GET /api/app/widgets/watch` (`AppWidgetController::watch` → `WatchSummaryService`),
Bearer-Widget-Token wie alle Widget-Endpunkte, je Nutzerin 5 Minuten gecacht. Eine Antwort für App
und Ziffernblatt, weil die Uhr wenig Akku und ein knappes Aktualisierungs-Budget hat. Jeder Block
hängt an seinem Recht und fehlt still (`null`):

| Block | Recht | Quelle |
|---|---|---|
| `kpz` | Recht der Kennzahl `sales.total_body_zones` (KpiRegistry) | heute: `WidgetDayService::dailySales`; Monat: `BonusMetricResolver` (`kpz_sold`, Scope `branch`, geparkte Widerrufe eingerechnet) — dieselbe Stelle wie die Instituts-Zeilen der Bonus-Seite; Hochrechnung linear wie `BonusCalculationService::elapsedFraction`; Tagesziel = Monatsziel / Öffnungstage (Mo–Sa); `daily` = KPZ je Tag (nur Verlaufsform) |
| `branches` | wie `kpz`, nur ab zwei sichtbaren Instituten | je Institut KPZ heute/Monat, Ziel, Hochrechnung, Beratungen des Tages; Reihenfolge/Farben wie im Hub, ausgeblendete Institute nur bei Bindung an genau diese |
| `today` | `view_appointments` | `WidgetDayService::today` (Regeln der Terminübersicht) |
| `bonus` | `view_bonus_board` + eigene Regeln | `AppStartService::bonusFor()` — Leitziel = erste KPZ-Regel, sonst höchster Fortschritt |
| `day` | `view_appointments` + Heimat-Institut, oder offener Kassenabschluss | nächste Beratungen aus `AppAppointmentsService::day` (geteilter Cache), eigene zuerst über `phorest_staff_id(s)`; **ohne Kundennamen** — Uhrzeit, Spalte (Raum/Mitarbeiterin), Institut; `cash_open` aus `AppStartService::cashClosingOpenFor()` |

**Seitenfolge je Rolle** (`pages`, ohne Rollennamen): Steht im Startseiten-Layout der Rolle
(`AppStartLayout`, Admin) ein Bonus-Abschnitt vor den Kennzahl-Abschnitten, beginnt die Uhr mit dem
Bonus-Ring; wer mehrere Standorte sieht, mit dem Standortvergleich; alle anderen mit dem KPZ-Ring.
Die Uhr zeigt unbekannte Seiten-Schlüssel nicht (neuerer Hub, ältere Uhr).

**Kopplung:** Die Uhr ist ein **eigenes Gerät** im Hub (`platform: watchos`,
`native_device_id` = iPhone-ID + `.watch`, sichtbar im Profil unter „App-Geräte"). Das iPhone
registriert sie über die Web-Sitzung (`HubSession.registerWatch`) und übergibt den Widget-Token per
WatchConnectivity (`PhoneWatchBridge` → `updateApplicationContext`, Schlüssel in
`Shared/WatchLink.swift`). Registriert wird nur mit gekoppelter Uhr **und** installierter Watch-App
und nur einmal je Person (jede Registrierung stellt einen neuen Token aus). Abmelden am iPhone
widerruft das Uhr-Gerät und lässt die Uhr Token und Stand vergessen. Lehnt der Hub den Token ab
(401), bittet die Uhr das iPhone um einen neuen. Danach lädt die Uhr **selbst** (WLAN/Mobilfunk)
über `hub.glattt.com/api/…` — dort gilt kein IAP und kein Gerätenachweis, die Prüfung macht
`RequiresAppToken` am Gerät hinter dem Token.

**Uhr-Projekt** (`ios/project.yml`): `glatttHubWatch` (watchOS 10+, in die iPhone-App eingebettet,
`WKCompanionAppBundleIdentifier com.glattt.hub`, Bundle `com.glattt.hub.watchkitapp`, App-Icon aus
derselben Icon-Composer-Datei mit watchOS-Variante), `glatttHubWatchWidgets` (Ziffernblatt-Widgets),
`glatttHubWatchTests`; gemeinsamer Code in `ios/WatchShared/` (Farben, Ring, Zahlenformat) und
`ios/Shared/` (Token-Ablage, `WidgetAPI.watchSummary()`, Modell `WatchSummary` — alle Felder
optional). Schema „glatttHub Watch".

**Watch-App:** senkrecht geblätterte Seiten (Krone): KPZ-Ring (außen heute/Tagesziel, innen
Monat/Monatsziel), Monat (Hochrechnung, KPZ je Tag als Balken), Standorte (Zahl = heute, Balken =
Monat zum Ziel, Antippen → Detail), Heute, Bonus-Ring (voller Ring = 100 %, zweite Runde bis
Diamant), Mein Tag. Schrift Lato, große Zahlen SF Rounded. Lädt beim Öffnen, wenn der Stand älter
als 2 Minuten ist; veraltet → „Kein Netz · Stand HH:mm".

**Ziffernblatt-Widgets** (alle aus einem Zeitstrahl, Takt nach Öffnungszeiten wie die
iPhone-Widgets, Platzhalter = letzter Stand):

| Widget | Größen | Inhalt |
|---|---|---|
| KPZ | rund, Ecke, Rechteck, Textzeile | KPZ heute; Ring/Balken = Monat zum Ziel; Rechteck mit Prognose |
| KPZ je Standort | Rechteck, Textzeile | Balken je Institut in den Hausfarben |
| Bonus | rund, Ecke, Textzeile | Fortschritt mit Level-Verlauf Bronze → Diamant |
| Mein Tag | Rechteck, Ecke, Textzeile | nächste Beratung mit Countdown und Raum; abends offener Kassenabschluss |
| KPZ im Monat | rund | KPZ im Monat, Ring = Stand zum Ziel der Bonus-Seite |
| Prognose | rund | Hochrechnung zum Monatsende; Ring orange bis 100 % des Ziels, dann grün |
| Beratungen heute | rund, Textzeile | Mitte = **wirklich noch offen** (`planned`); Ring in Abschnitten durchgeführt (grün) / laufend (gold) / No-Show (rot) / offen (weiß) |
| Abschlüsse heute | rund | Verkäufe heute wie die Startseite, Ring = Abschlussquote der durchgeführten Beratungen |
| Ø KPZ je Beratung | rund | Bogen mit der Ampel der Staff-Performance (`StaffPerformanceTarget`-Standard: gelb bis 2,0, grün ab 3,0) |
| Nächste Beratung | rund | Uhrzeit und Institut; der Ring läuft in der Stunde davor von selbst ab (`ProgressView(timerInterval:)`) |

Die sechs runden Widgets (Ring-Sammlung, Entwurf A, Jan 04.10.2026, TestFlight 244) liegen in
`glatttHubWatchWidgets/WatchRoundWidgets.swift`; der Abschnitt-Ring wird auch auf der Uhr-Seite
„Heute“ gebraucht und steht deshalb in `WatchShared/ConsultationSegmentRing.swift`. Ein
`WidgetBundle` nimmt höchstens zehn Widgets — mit diesen sechs ist es voll; weitere brauchen ein
zweites Bundle oder eine Konfiguration (Entwurf B, Kennzahl nach Wahl).
**„Offen“** ist `today.planned`: geplante Beratungen, deren Ende noch keine 30 Minuten vorbei ist —
überfällige zählt `WidgetDayService::state()` schon als No-Show. Der Endpunkt liefert dafür seit
04.10.2026 zusätzlich `today.contracts`, `kpz.open_days_left`, `kpz.needed_per_day` (KPZ je
Öffnungstag bis zum Ziel, Uhr-Seite „Monat“) und `kpz.per_consultation_target|green|yellow`.

„Mein Tag" legt je Beratung Einträge an (rückt ohne Netz nach) und setzt
`TimelineEntryRelevance`: 15 Minuten vor Beginn Score 80, offener Kassenabschluss ab 19 Uhr
Score 60 — damit hebt der **Smart Stack** die Karte an. Alle Widgets `privacySensitive`, nie
Kundennamen.

**Prüfen:** `php artisan test --filter=AppWatchSummaryTest` (KPZ gegen Bonus-Ziel, Teilziel,
Seitenfolge, Rechte, Plattform `watchos`); Uhr: `xcodebuild -scheme "glatttHub Watch" test` mit
`TEST_RUNNER_WATCH_SNAPSHOT_DIR=…` rastert alle Widgets als PNG; App-Seiten mit Beispieldaten über
das Startargument `-watchPreview`.

**Fallstricke:** `xcodegen generate` schreibt alle Schemata neu (auch `glatttScreens`). Der
Simulator braucht die watchOS-Plattform (`xcodebuild -downloadPlatform watchOS`). Für die Uhr
braucht es im Developer-Portal die App-IDs `com.glattt.hub.watchkitapp(.widgets)` mit App-Gruppe —
die automatische Signierung legt sie beim ersten Archiv an.

### Phase D — Versionsprüfung, Siri, Scanner, Diagnose, Tastatur (seit 22.09.2026)

**Für Endanwender:** Eine zu alte App sperrt sich mit „Bitte App aktualisieren"; Siri und die
Kurzbefehle-App kennen „Wie läuft der Tag in glatttHub" (gesprochene Tagesübersicht ohne App-Start),
„Termine", „Kunde suchen", „Frag glatttBert", „Mitteilungen"; an Upload-Stellen (Reisekosten-Belege,
Forderungsfall-Beleg, Widerrufs-Dokumente, Unternehmensverträge) gibt es in der App den Knopf
**Scannen** (Kamera mit Kantenerkennung, mehrseitig, PDF); in den Einstellungen **Diagnose anzeigen
und teilen**; am iPad mit Tastatur ⌘1–⌘4 Haupttabs, ⌘5 Mehr, ⌘F Suche, ⌘⇧N Mitteilungen, ⌘[ / ⌘]
zurück/vor, ⌘R neu laden, ⌘, Einstellungen (⌘K glatttBert kommt vom Hub selbst).

!!! nutzerhandbuch "Bedienung: App 7 – Widgets, Siri, Scanner & Hilfe"
    [https://hilfe.hub.glattt.com/app/7/](https://hilfe.hub.glattt.com/app/7/)

**Für Entwickler:**

- **Versionsprüfung:** `config/native_app.php` (`IOS_APP_MIN_VERSION`, `IOS_APP_LATEST_VERSION`,
  `IOS_APP_UPDATE_URL`, `IOS_APP_UPDATE_MESSAGE`; leer = keine Sperre). `GET /api/app/version`
  (ohne Login, `AppVersionController`/`AppVersionPolicy`, Version aus User-Agent oder `?version=`)
  liefert `min_version`, `latest_version`, `outdated`, `update_available`, `update_url`. Die App
  (`VersionGate`, Start + Vordergrund, höchstens stündlich) legt bei `outdated`
  `UpdateRequiredView` über alles — auch über die Face-ID-Sperre; `update_available` ist nur ein
  Hinweis in den Einstellungen. Sicherheitsnetz: Middleware `RejectOutdatedNativeApp` (web-Gruppe)
  antwortet zu alten iOS-User-Agents mit `426` (HTML `app.outdated` bzw. JSON); das WebView meldet
  426 an die `VersionGate` (`WebCoordinator.onUpgradeRequired`), die sofort nachliest. Tests
  `AppVersionPolicyTest`, `VersionGateTests`. Vor dem Setzen einer Mindestversion prüfen, dass die
  Custom App über ABM/Miradore auch wirklich verteilt ist — sonst sperrt man den Pilot aus.
- **Siri / App Intents** (`ios/glatttHub/Intents/HubIntents.swift`): `TodayOverviewIntent`
  antwortet ohne App-Start über das Widget-Token (`/api/app/widgets/today`, Recht
  `view_appointments`; ohne Token „Bitte in der App anmelden"). `OpenAppointmentsIntent`,
  `OpenNotificationsIntent`, `SearchClientIntent(query)` und `AskBertIntent(question)` öffnen die App
  und laufen über dieselbe Schnellaktions-Schiene wie die Home-Screen-Aktionen
  (`AppContainer.perform(shortcut:)`, vor der Anmeldung gemerkt); Suchbegriff → `state.moreSearchQuery`
  (Mehr-Sheet füllt das Suchfeld), Frage → `state.pendingBertQuestion` → CustomEvent `glattt-bert-ask`
  → `ai-assistant.blade.php` ruft `$wire.askPrompt()`. Sätze in `HubShortcuts` (`AppShortcutsProvider`,
  `.applicationName` Pflicht). Nach Änderungen an Sätzen die App einmal starten — iOS registriert sie
  beim Start.
- **Dokumentenscanner:** `DocumentScanner` (VisionKit `VNDocumentCameraViewController`, Seiten als
  JPEG 0,75 in ein PDF mit A4-Breite; das Delegate baut das PDF auf dem Hauptthread, weil
  `VNDocumentCameraScan` nicht Sendable ist). Bridge `scanDocument()`; `scanInto(input)` in
  `bridge.js` setzt `input.files` per `DataTransfer` (bei `multiple` bleiben vorhandene Dateien
  erhalten) und feuert `input` + `change` — Livewire `wire:model` und Alpine `@change` sehen den
  Scan wie eine Auswahl. Hub-Seite: Blade-Komponente `<x-app-scan-button input="$refs.feld"
  label="…" />` rendert **nur** bei `NativeApp::isIos()` (Test `AppScanButtonTest`) und liegt an
  fünf Stellen (Reisekosten Hotel/Bahn, Forderungsfall-Beleg, Widerrufs-Dokumente,
  Unternehmensvertrag-Wizard). Weitere Stellen: Komponente neben das Datei-Feld, `x-ref` am Input.
- **Diagnose:** `DiagnosticsReport.build()` (Version, Gerät, MDM, Zustand, Push, Face-ID/Widget-Token
  nur als Präfix, Versionsregel, Netz per `NWPathMonitor`, letzte 60 Log-Zeilen des Subsystems
  `com.glattt.hub` aus `OSLogStore(scope: .currentProcessIdentifier)`) → `DiagnosticsView` mit
  `ShareLink` (Mail/WhatsApp an die IT). Einstiege: Einstellungen → Hilfe; im Kiosk-Modus ein
  versteckter **Fünffach-Tipp oben links** (88 × 72 pt über dem Logo) — bewusst kein Ausstieg aus dem
  Kiosk, der bleibt Sache des MDM.
- **Tastaturkürzel:** `HubCommands` (`Commands` an der `WindowGroup`) — erscheinen im ⌘-Overlay des
  iPad; Tab-Ziele aus `state.navigation.tabs` (`AppContainer.selectTab`, ohne Tab-Leiste lädt der
  Pfad im aktiven WebView).

### Startanimation „Himmel 2" (seit 30.12.2026, ab Build 167)

Entscheidung Jan, 30.12.2026, nach drei Entwürfen und einer zweiten Runde: Die Marke geht als Sonne auf, fliegt auf
das Schild des Instituts, dort geht das Licht an, und das Foto wird ohne Schnitt zum Kopfbild der Startseite. Der
Anlass war ein Fehler des alten Ladeschirms: Er blendete schon aus, während seine Einblendung noch lief.

| Wann | Fassung | Einblendung | Ausgang |
|---|---|---|---|
| App neu gestartet | lang, mit Foto, Gruß und Schild | 3,1 s | Foto → Kopfbild, 1,05 s |
| Rückkehr, bei der der Hub neu lädt | kurz | 0,5 s | Himmel → Foto → Kopfbild, 0,95 s |
| Nach PIN, Face ID oder E-Mail | aus der Marke der Anmeldeseite wächst der Himmel | 0,75 s | wie kurz |
| Über eine Mitteilung gestartet | kurz, unter der Marke steht, was sich öffnet | 0,6 s | Himmel zieht sich nach oben zurück, 0,6 s |
| Abmelden | Himmel deckt ab dem ersten Bild | 0,35 s | Marke findet ihren Platz auf der Anmeldeseite, 0,55 s |
| App läuft, alles bereit | keine | | |
| „Bewegung reduzieren" | Marke steht | 0,35 s | nur ausblenden |

Braucht der Hub länger, bleibt das letzte Bild stehen: Glanz über dem Schild und nach gut einer Sekunde „Deine Zahlen
kommen gleich.". Tageszeiten: Morgen, Tag, Abend und vom 1. bis 5. Januar Neujahr mit Feuerwerk (`SkyMood`); der Gruß
nutzt dieselben Stunden wie `AppStartService::greeting`.

**Aufbau** (`ios/glatttHub/Launch/`):

- `SkyPose.swift`: reine Funktion „was ist wann wo" (`SkyStage.pose(t:hold:exit:)`), ohne Ansicht. Daran hängen
  die Tests (`LaunchTests`): Der Ausgang beginnt genau dort, wo die Einblendung endet; die Marke springt nie; am Ende
  liegt das Foto deckungsgleich auf dem Kopfbild.
- `SkyStageView.swift`: tastet diese Funktion ab und übergibt die Werte als Bahnen an **Core Animation**. Der Ablauf
  läuft beim System weiter, auch wenn die App beim Start WebView, Tabs und Startseite baut.
- `LaunchDirector.swift` (`container.launch`): wählt Fassung und Ausgang. `RootView` meldet nur, ob der Hub noch gebraucht
  wird. **Der Ausgang beginnt, wenn beides stimmt: Der Hub steht, und Core Animation hat das Ende der Einblendung
  gemeldet.** Zeigt sich während der langen Fassung, dass eine Anmeldung ansteht, wird vor dem Foto (1,35 s) nahtlos
  umgelenkt. Das Ziel einer Mitteilung liest `SceneDelegate.scene(_:willConnectTo:)` schon vor dem ersten Bild
  (`LaunchDirector.cue`); der Rückruf der Mitteilung käme auf einem beschäftigten Gerät erst, wenn das Foto schon läuft.
  Vor dem Ausgang wartet die Regie, bis Kopfbild oder Anmeldemarke zweimal dieselben Maße haben (iPad-Seitenleiste).
- Ziele auf dem Bildschirm messen `launchAnchor(…)` (Kopfbild, Gruß, Leiste, Marke der Anmeldeseite) nur, solange die
  Animation läuft. Die Kennzahlen-Leiste (`HomeStatStrip`) fährt, aus denselben Daten gezeichnet, auf der Fotokante mit, die Karten kommen über `launchRise(n)`.
- Foto, Vorname und Schildlage vom letzten Mal stehen in `UserDefaults` (`launch.memory`), damit der Neustart nicht auf den
  Hub wartet; beim Abmelden werden sie verworfen.

**Schild auf dem Foto:** `GET /api/app/start` liefert neben `home.images` auch `home.signs` (Mitte, Größe, Drehung, Schriftzug
als Anteile des Bildes). Die Werte sind von Hand vermessen und stehen in `App\Support\InstituteSign`, Schlüssel ist der
Dateiname des Fotos. **Wer im Institut-Modul ein neues Foto hochlädt, sollte dort einen Eintrag ergänzen;** ohne ihn löst
sich die Marke in Licht auf, statt auf dem Schild zu landen.

**Prüfen:** Bilder je Zeitpunkt mit `LaunchTests.testRenderLaunch` (`TEST_RUNNER_LAUNCH_PHOTO_DIR` für echte Institutsfotos),
der ganze Ablauf mit `LaunchAnimationUITests` und Bildschirmvideo. UI-Tests bekommen die kurze Fassung (`-glatttSkipOnboarding`);
`-glatttLongLaunch` holt die lange zurück.

### Native Startseite „Kopfbild" (seit 28.12.2026, ab Build 162)

**Für Endanwender:** Der Tab „Start" beginnt mit dem Foto des gewählten Instituts. Darauf stehen die
wichtigste Zahl des Tages oder die eigenen Ziele, darunter die Tageswerte in einer Leiste. Alles Weitere
liegt in wenigen Karten, durch die man seitlich wischt. Es gibt drei Fassungen:

| Fassung | Für | Inhalt |
|---|---|---|
| Überblick (`overview`) | Geschäftsführung, Büro | KPZ heute über alle Institute, Leiste mit Verträgen, Beratungen, No-Shows und morgen, Institute mit Zielerreichung (Monat und heute), Monatszahlen, neueste Mitteilung; am iPad zusätzlich Bewertungen |
| Leitung (`lead`) | Institutsleitung | Leitungsziele im Kopfbild, Leitungsbonus, Mein Team (Verkauf und Behandlungen), Bewertungen, Konversion, Schnellzugriff |
| Mitarbeiterin (`staff`) | Institut | eigene Ziele im Kopfbild, nächste Termine im Institut, Bewertungen, Schnellzugriff |

!!! nutzerhandbuch "Bedienung: App 2 – Startseite, Menü, Standort & Suche"
    [https://hilfe.hub.glattt.com/app/2/](https://hilfe.hub.glattt.com/app/2/)

**Für Entwickler:**

- **Fassung:** `app_start_layouts.variant` am Rollen-Layout, im Admin unter „App-Startseite je Rolle". Leer
  entscheidet `AppHomeService::variantFor()`: Team-Abschnitt mit eigenem Institut = Leitung, Bindung an
  Standorte oder „Nur Laser" = Mitarbeiterin, sonst Überblick. Nie über Rollennamen.
- **Rahmen und Teile getrennt:** `GET /api/app/start` trägt das Feld `home` (Fassung, Fotos, Ziele, Bonus,
  Schnellzugriff, Coach). Die Zahlen holt die App parallel über
  `GET /api/app/start/home/{today|month|team|feedback|next}?branch=`; eine langsame Quelle hält damit nur
  ihre Karte auf. Fremder Standort = 403, fehlendes Recht = der Block fehlt.
- **Immer der Stand von jetzt:** `today` und `month` laufen in `StatisticsCache::live()`. Veraltetes wird in der
  Anfrage gerechnet (rund 0,3 s je Institut, 1 s für alle), nicht erst für den nächsten Aufruf. Antwortet Phorest
  nicht, bleiben die letzten Beratungszahlen stehen, die Verkäufe sind trotzdem aktuell.
- **Keine eigenen Definitionen:** Beratungen und No-Shows aus `WidgetDayService`, Quoten aus
  `ConsultationReviewService`, KPZ aus `Contract::soldZonesSql()`, Ziele von der Bonus-Seite, Bewertungen
  aus `TipStatisticsService`. Gecacht über `StatisticsCache`, im Wärmplan der Statistiken.
- **Wochentagsschnitt:** `weekdayAverageFor()` nimmt die letzten acht gleichen Wochentage, immer den ganzen Tag, ohne
  Tage ohne Vertrag. Der Text nennt ihn als Zahl („Dienstagsschnitt: 24“, darüber „3 über dem Dienstagsschnitt (24)“).
- **Bonuskarte:** `bonus.pct` ist der Weg zum nächsten erreichbaren offenen Ziel, daneben der Rest („noch 15 KPZ bis zum
  Ziel“). Ohne `pct` zeichnet die App `reached/total`.
- **Leitungsbonus:** `bonus.stage` („Stufe 2“) und `bonus.goals` tragen die vier Ziele mit `forecast` („Prognose 207“) und
  `forecast_pct` (heller Bogen im Ring). Stehen dieselben Ziele schon im Kopfbild (Leitung), zeigt `HomeStageCard` nur die
  Zeile mit Stufe und Betrag, sonst wischt man in der Karte. Die Prognose ist die des Bonus-Boards, abgerundet.
- **Text im Ring:** `ring` steht, wo Prozent nichts sagt: ein Schnitt als „2,7“, Ziele bis 30 als „4/5“
  (`AppHomeService::ringText()`). Fehlt das Feld, zeigt die App Prozent.
- **Ziehen zum Aktualisieren:** `StretchingBackground` dehnt das Foto nach oben und zeigt ein eigenes Ladezeichen, weil das
  der Liste hinter dem Foto liegt (`testPhotoStretchesWhenPulled`).
- **iPad-Besonderheiten:** Den Ladebereich beim Aktualisieren meldet SwiftUI am iPad nicht, `ScrollShiftReader` liest die Lage
  deshalb am Rollbereich ab. Standort- und Mitteilungsfenster der Seitenleiste hängen an `AppState.padPopover`; eine
  unsichtbare Fläche fängt den Tipp daneben ab und schließt sie.
- **App:** `Start/HomeView.swift` (`HomeContent`, `HomeSections`), `HomeCards.swift` (Bausteine),
  `HomeModels.swift`, `HomePhoto.swift` (Fotos verkleinert, auf der Platte). iPad ab 620 pt Inhaltsbreite
  zweispaltig, die wischbaren Seiten stehen dort nebeneinander. Bei Barrierefreiheits-Größen brechen
  Zeilen um (`HomeRow`). Der letzte Stand liegt im Offline-Stand.
- **Statuszeile über dem Foto:** Das Foto reicht bis an den oberen Rand. Uhrzeit und Akku setzt
  `App/StatusBarStyle.swift` dort auf Weiß, weil iOS die Farbe über Fotos nicht verlässlich selbst wählt; auf
  jeder anderen Seite gilt wieder die Vorgabe des Systems. Neben der iPad-Seitenleiste bleibt die linke
  untere Ecke gerade.
- **Wischbare Seiten** bekommen ihren Eintrag übergeben, nie nur die Platznummer: Wird die Liste im laufenden
  Bildschirm kürzer, stürzt `liste[index]` ab (`testFewerGoalsDoNotCrash`).
- **Rückfall:** Ohne `home` in der Antwort zeichnet die App das bisherige Cockpit (nächster Abschnitt);
  ältere App-Fassungen lesen weiterhin `layout.sections`.
- **Nachweis:** `HomeSnapshotTests` (drei Fassungen, iPhone und iPad, hell und dunkel, große Schrift),
  `HomeUITests` (Wischen, Punkte, Standortwechsel), `tests/Feature/App/AppHomeTest.php`.

### Native Startseite „Cockpit" (22.09.2026, bis Build 161)

**Für Endanwender:** Der Tab „Start" der App ist nativ: Begrüßung mit Logo und Standort,
„Heute" (Beratungen, Verkäufe, KPZ, No-Shows), ein wischbares Kennzahlen-Karussell mit Verlauf,
Tendenz und Prognose (Zeitraum Heute/Woche/Monat/Jahr), das KPZ-Monatschart, die
Beratungs-Zeiträume, **Mein Bonus** (nur, wenn für die Person ein Bonus-Board existiert), die
letzten drei Mitteilungen und der Schnellzugriff. Jede Karte springt in die passende Hub-Seite;
Ziehen aktualisiert. Welche Abschnitte in welcher Reihenfolge und welche Kennzahlen erscheinen,
legt das Admin-Backend **je Rolle** fest (System → „App-Startseite je Rolle"); was die Rechte nicht
hergeben, fehlt still.

**Seit 29.09.2026 (Jan, TestFlight-Befunde 162–164, Entwurf „Level und Serie"):** Wer einen
persönlichen Bonus hat, sieht ihn **groß** (Abschnitt `bonus_hero`, im Standard-Layout statt der
kleinen Karte): Stufe (**Bronze ab 100 %**, Silber 120 %, Gold 135 %, Diamant 150 % der
Zielerreichung), was bis zur nächsten Stufe fehlt, Serie (Monate in Folge am Ziel), Tagesziel und
Ring — **eine Karte je Ziel** (Befund 172, 29.09.2026): auf dem iPhone wischbar mit Punkten
darunter, auf dem iPad im Raster; offene Ziele zuerst, erreichte dahinter, **nicht mehr erreichbare
Ziele** (ab 11 Fehltagen im Monat, Abwesenheitsfaktor 0) ausgegraut und zuletzt mit „Nicht mehr
erreichbar · Fehltage". Die Abzeichen-Zeile bleibt auf der Startseite vorerst weg, bis Abzeichen
produktiv genutzt werden; seit Befund 185 auch auf dem Bonus-Board ausgeblendet (`BonusEmployeeView.showsBadges`, Code bleibt). Die Rollen **Institute MA** und **Institute Leitung** bekommen per
Migration ein eigenes Layout ohne Kennzahlen-Karussell und KPZ-Chart; die Leitung sieht zusätzlich
**Team · Tagesmessung** (`team_today`: je Mitarbeiterin Beratungen, Abschlussrate, KPZ je BG,
verkaufte KPZ — laufender Monat und Vormonat, nur eigenes Institut) und beide den Schnellzugriff
**nur Laser** (Wartung hervorgehoben, Laser-Fehler daneben, eine Reihe). Alles im Admin änderbar.

**Zeitdiamanten heute** (`time_diamonds`, Recht `view_time_diamonds`, seit 09.12.2026): direkt
nach „Heute" sieht die Leitung die Beratungsgespräche aller Institute — No-Shows als
Zeitdiamant, No-Show-Bingo bei zwei gleichzeitig freien Instituten, mögliche gemeinsame Fenster.
Reine Anzeige ohne Tipp-Ziel. `CockpitTimeDiamondsCard.swift`: iPad als Zeitleiste
(`GeometryReader` je Zeile), iPhone als Liste je Institut mit „frei bis"-Kapsel. Daten aus
**demselben Endpunkt wie die Web-Karte** (`GET /hub/start/time-diamonds`, Modell `TimeDiamonds`),
geladen in der Task-Gruppe des `StartViewModel` und im Offline-Stand gesichert; kein Timer,
Aktualisieren durch Ziehen. Regeln und Fallstricke: `START-PAGE.md`, Abschnitt
„Zeitdiamanten heute". Gespeicherte Rollen-Layouts bekamen den Abschnitt per Migration.

!!! nutzerhandbuch "Bedienung: App 7 – Widgets, Siri, Scanner & Hilfe"
    [https://hilfe.hub.glattt.com/app/7/](https://hilfe.hub.glattt.com/app/7/)

**Für Entwickler:**

- **Layout je Rolle:** Tabelle `app_start_layouts` (`role_id` null = Standard, `sections` =
  Schlüssel in Reihenfolge, `kpis` = IDs der `KpiRegistry`), Modell `AppStartLayout` mit dem
  Abschnitts-Katalog `SECTIONS` (Schlüssel, Beschriftung, Recht) und den Code-Voreinstellungen
  `DEFAULT_SECTIONS`/`DEFAULT_KPIS`. Auflösung `AppStartLayout::forUser()`: Rolle mit den meisten
  Abschnitten gewinnt (wie `StartPageRoleDefault`), sonst Standard, sonst Code. Nur ein
  Standard-Eintrag (Modell-Guard, der DB-Unique lässt mehrere NULLs zu). Admin-Resource
  `AppStartLayouts` (Gruppe System, Recht `manage_start_page_defaults`, Repeater für die
  Reihenfolge, Mehrfachauswahl der Kennzahlen aus der Registry).
- **Endpunkt `GET /api/app/start`** (Session-Auth wie `/api/app/navigation`, `AppStartService`):
  Begrüßung nach Tageszeit (wie die Web-Startseite), Datum, Layout **rechtegefiltert** (Abschnitt
  ohne Recht fehlt; Karussell ohne erlaubte Kennzahl fehlt; `bonus` fehlt ohne
  `view_bonus_board` oder ohne eigenes Board — der Stand kommt aus
  `BonusBoardController::tile()`, dem Kachel-Endpunkt ohne Besuchs-Snapshot), Bonus-Regeln
  (max. 6: Name, Wert, Ziel, Fortschritt, erreicht), Schnellzugriff aus den Haupttabs plus Suche
  und glatttBert. Tests `AppStartTest`, `AppStartLayoutAdminTest`.
- **Level, Serie, Tagesziel, Abzeichen (29.09.2026):** `BonusCalculationService` liefert je Regel
  `level`/`secured_level` (`LEVELS` = bronze 100, silber 120, gold 135, diamant 150 %),
  `next_level{key,pct,missing}`, `scale_pct` 150, `daily_target` (Rest ÷ verbleibende Arbeitstage
  aus `hr_daily_times`, sonst Mo–Fr), `series{months,includes_current}` (für alle Regeln aus
  `bonus_rule_achievements`), `progress_pct_uncapped` (der alte `progress_pct` bleibt bei 100
  gedeckelt); je Nutzerin `level` und `badges[]` (Katalog `BADGES` mit `earned`, `tier`, `hint`;
  Ganzkörper/„10 KPZ an einem Tag" aus einer Contract-Query je Board). `AppStartService::bonus()`
  reicht alles durch (`bonus.level`, `bonus.badges`) und je Regel `absence_factor`, `reachable`
  (Faktor > 0) und `unreachable_reason` (`absence`). Tests `BonusEngineTest`, `AppStartTest`.
- **Rollen-Layouts und Team:** `AppStartLayout::SECTIONS` um `bonus_hero` (Recht
  `view_bonus_board`) und `team_today` (`view_report_sales_statistics`) erweitert, Spalte
  `quicklinks_mode` (`all`|`laser`, Admin-Select) → `layout.quicklinks_mode`; Migration
  `seed_institute_app_start_layouts` legt die Layouts für „Institute MA"/„Institute Leitung" an,
  wenn die Rollen existieren und noch keins haben. **`GET /api/app/start/team`**
  (`AppStartController::team`, Recht `view_report_sales_statistics`, 404 ohne Heimat-Institut) rechnet
  über `StaffPerformanceService::getStaffOverview` (Vormonatsanfang bis heute, Cache 1 h) und liefert
  `months[]` + `staff[].periods{YYYY-MM}` — getrennt vom Rahmen, weil die Tagesmessung Sekunden
  braucht. Seit 29.09.2026 (Befund 184) rechnet `stats:cache-consultations` alle 15 Minuten die
  Übersicht je Institut vor (`AppStartService::warmTeamCache`), damit die Karte aus dem Cache kommt.
  Tests `AppStartTeamTest`. **Ring der Bonus-Karte (Befund 183):** außen das Ziel (100 % =
  geschlossen), innen ein dünner Stufen-Ring von Bronze bis Diamant mit Marken bei Silber und Gold.
- **App:** `Start/CockpitBonusHero.swift` (`BonusLevel`, `BonusHeroCard`, `BonusBadgeRow`,
  `BonusGoalPager`, `TeamTodayCard`, `LaserQuicklinks`), `StartModels` (Level-Felder, `goalRules`,
  `isReachable`, `StartTeam`), `StartViewModel`
  lädt `team` nur bei Abschnitt `team_today` und sichert es im Offline-Stand; `CockpitView`
  Abschnitte `bonus_hero`/`team_today`, Laser-Modus im Schnellzugriff. Bonus-Board:
  `BonusLevelStrip` im Kopf, Level-Chip/Serie/Tagesziel je Ziel, Level-Marken am Balken
  (`targetPosition` = 2/3, Skala bis Diamant), Karte „Abzeichen" (seit 29.09.2026 ausgeblendet, Befund 185). Snapshots `cockpit-ma-*`,
  `cockpit-leitung-*` (`CockpitSnapshotTests`), `bonus-own-*` mit Level-Daten.
- **App:** `Start/StartModels.swift` (Rahmen), `StartViewModel` (lädt Rahmen und Mitteilungen
  über die Session, die Zahlen über `WidgetAPI` mit dem Widget-Token — derselbe 15-Min-Cache wie die
  Widgets; jeder Teil unabhängig **und sichtbar, sobald er da ist** — Task-Gruppe in `load`, die
  Karten ohne Zahlen bleiben Platzhalter, statt dass alles auf den langsamsten Endpunkt wartet
  und dann auf einmal erscheint (Befund 171, 29.09.2026); Standortwechsel/Vordergrund/5 Minuten lösen ein sanftes Neuladen
  aus), `CockpitView`/`CockpitSections` (SwiftUI, Swift Charts für das KPZ-Chart, Sparkline nach
  Hub-Konvention). Das Widget-Token wird vor dem ersten Laden sichergestellt
  (`ensureWidgetToken`).
- **Einhängen (seit 22.09., dritte Fassung — die Architekturregel für alle nativen Seiten):**
  Native Tabs registrieren sich in `HubTabBarController.nativeFactories[key]` (heute `hub.start` →
  `CockpitView`); ihr Platzhalter hat **kein WebView**, die Instanz entsteht einmal und überlebt
  `apply(model)`. Das Start-WebView (`store.primary`) lädt die **leere Hub-Hülle `/hub/app-shell`**
  (Route `hub.app-shell`: Hub-Layout ohne Kacheln — Sitzung, Bridge `ready`, Push, Standort-Sync laufen
  darüber) und hängt **hinter** dem Tab-Inhalt (`attachShell`); nach vorn kommt es ausschließlich, wenn
  eine Anmeldung ansteht (`needsLogin` oder „weder bereit noch ladend" — IAP/Google, Hub-Login, nach dem
  Abmelden). Als Ziel wird die Hülle nie geöffnet (`AppConfig.isShell`): Lief die Sitzung
  auf einer nativen Seite ab, erschien sie sonst nach der Anmeldung leer unter „Mehr“. **Entscheidend:** Der Ladeschirm (`RootView`) endet auf Hub-Seiten erst mit dem `ready` der
  Bridge, nicht mit WebKits `didFinish` (auf fremden Hosts gibt es keine Bridge, dort mit `didFinish`;
  Sicherheitsnetz 8 s). Genau in der Lücke zwischen `didFinish` und `ready` war vorher die Web-Seite
  zu sehen — erst die Web-Startseite, dann die Hülle. Sichtbarkeit hängt damit an **einem** Zustand,
  nicht an Timing. **Und die Factories der nativen Tabs kommen über den Initializer** des
  `HubTabBarController`: UIKit lädt dessen View bereits im `init`, `viewDidLoad` baut den ersten Tab —
  nachträglich gesetzte Factories bedeuteten einen Platzhalter mit dem Hüllen-WebView als Tab-Inhalt,
  bis die Navigation kam (das war das „Durchscheinen beim ersten Laden", per Kaltstart-Prüfstand
  `LaunchFlashUITests` bewiesen; `HubTabBarControllerTests` sichert es). Auf iOS 18+ darf der
  `UITab`-Provider das `tabBarItem` eines bestehenden Tab-Controllers nicht anfassen (Absturz in `setTabs`). `/hub` (Deep-Link, Tab-Tipp) wählt nur den nativen Tab (`AppContainer.open`
  bricht bei nativen Tabs ab). iPad startet weiter mit `/hub` (Querformat ohne Tab-Leiste zeigt die
  Web-Startseite mit Sidebar). glatttBert vom Cockpit aus wechselt auf den ersten Web-Tab und öffnet
  dort (`bridge.onReady` holt die wartende Schnellaktion nach). Zweiter Tipp auf einen nativen Tab →
  `onReselectNative` (Start: `state.startScrollToTop`). Kein Cockpit im Kiosk-Modus.
- **Skeleton der Startseite:** Vor den Daten steht ein Platzhalter: `View.skeleton(_:)` (redacted + grau +
  `Shimmer`-Lauflicht, `SkeletonBlock` für Charts/Listen), vor dem ersten Rahmen die Standardseite. Er
  respektiert „Bewegung reduzieren". Der Ladeschirm davor ist seit Build 167 die
  [Startanimation](#startanimation-himmel-2-seit-30122026-ab-build-167).
- **Schrift:** Lato (Hausschrift) liegt als `Lato-Regular.ttf`/`Lato-Bold.ttf` unter
  `ios/glatttHub/Resources/Fonts` (`UIAppFonts` in `project.yml`, dieselben Dateien wie
  `public/fonts`); native Ansichten nutzen `HubFont` (Rollen wie `title`, `number`, `caption`,
  Dynamic-Type-relativ). Die im Admin wählbare Google-Font gilt nur im Web — die App bleibt bei Lato. Zweiter Tipp auf „Start" → `state.startScrollToTop`
  (nach oben). Kein Cockpit im Kiosk-Modus und im iPad-Querformat ohne Tab-Leiste (dort bleibt die
  Web-Startseite mit Sidebar).
- **Snapshots:** `CockpitSnapshotTests` (Schema „glatttHub", `TEST_RUNNER_WIDGET_SNAPSHOT_DIR`)
  rastert die Abschnitte mit Beispieldaten hell/dunkel; dafür `cockpitStaticLayout` im Environment
  (ImageRenderer rastert weder `ScrollView` noch Menü-Picker) und `Color("AccentColor")` statt
  `Color.accentColor` (greift im Renderer nicht).

### Native Terminseite (Tab „Termine", seit 22.09.2026)

**Für Endanwender:** Der Tab „Termine" ist in der App nativ — Datumsleiste (Tag/Woche vor und
zurück, Tipp aufs Datum öffnet den Kalender, „Heute" erscheint an anderen Tagen), die drei
Kennzahlen-Karten der Web-Seite, Filter „Alle / Beratungen", die Terminkarten mit Status-Kante,
Kontakt-Symbolen und aufklappbaren Behandlungen (bei Beratungen mit Terminnotiz); nach links
wischen ruft an, nach rechts öffnet das Profil. Bei gewähltem Standort gibt es den Tageskalender
je Mitarbeiterin mit roter Jetzt-Linie. Ein Tipp auf einen Termin öffnet die gewohnte
Web-Terminansicht im Tab (Check-in, Formulare, Beenden bleiben dort); „Zurück" der Seite oder die
Wischgeste vom Rand führen in die Liste zurück. Aktualisiert wird beim Wiederkehren und per Ziehen
(Entscheidung Jan: kein Timer).

!!! nutzerhandbuch "Bedienung: App 7 – Widgets, Siri, Scanner & Hilfe"
    [https://hilfe.hub.glattt.com/app/7/](https://hilfe.hub.glattt.com/app/7/)

**Für Entwickler:**

- **Endpunkt `GET /api/app/appointments?date=&branch=&fresh=`** (`AppAppointmentsController`,
  Bearer-Gerätetoken über das Trait `RequiresAppToken`, das auch die Widgets nutzen):
  `AppAppointmentsService` liefert die Termine eines Tages **fertig angereichert** — Kunde mit
  Telefon/E-Mail (`getClientsParallel`), Mitarbeiterin, Institut (Kurzname, Kürzel, Farbe),
  Behandlungen, effektiver Zustand (`PLANNED`/`CHECKED_IN`/`COMPLETED`/`NO_SHOW`/`CANCELLED` nach
  den Regeln von `WidgetDayService::state()`: Absage-Mitarbeiter, 30-Minuten-Überfälligkeit),
  Beratung mit verkauften Zonen, Notizen (`includeNotes`) — plus die drei KPIs, die Mitarbeiter-
  Spalten (Initialen wie `getInitials()` im Web) und die Öffnungszeiten der Zeitachse (Mo–Fr 07–21,
  Sa 09:30–18, So geschlossen). Die Web-Seite baut dasselbe aus sieben Aufrufen. **Eine Quelle für
  Beratung und Verkäufe:** `WidgetDayService::consultationServiceIds()` und
  `WidgetDayService::dailySales()` (Verträge des Tages je Kunde/Institut, `visibleBranch()` —
  Konventionstest `BranchVisibilityConventionTest` führt beide Services). Standort-Beschränkung
  (`allowed_branch_ids`): „Alle" = erlaubte, nicht ausgeblendete Institute; fremder Standort → 403.
  Cache 5 Min je **Tag/Standort/Sichtbarkeit** (nicht je Nutzer — alle im Institut teilen sich den
  Phorest-Aufruf), `can_view_client` wird außerhalb angehängt; `fresh=1` verwirft den Cache höchstens
  alle 15 s. Datum wird exakt validiert (2026-02-31 → 422). Tests `AppAppointmentsTest`.
- **Befund dabei (22.09.2026):** `getAllBranchesAppointments()` dedupliziert bereits — der zweite
  `deduplicateAppointments()`-Durchlauf in `WidgetDayService::appointments()` reduzierte bei „Alle
  Standorte" `allServices`/`allServiceIds`/`allNotes` wieder auf die erste Zeile (Beratung nicht
  erkannt, Notizen weg). Behoben; galt auch für das Tagesübersicht-Widget.
- **Terminnotizen (22.09.2026):** Die Phorest-Listen-API liefert trotz `includeNotes=true` keine
  Notizen — die Web-Seite lädt sie beim ersten Ausklappen je Phorest-Zeile über den Detail-Endpunkt
  nach (`appointments.js ensureAppointmentNotes`). Nativ dasselbe: jeder Termin trägt `phorest_ids`
  (alle zusammengeführten Zeilen), **`GET /api/app/appointments/notes?branch=&ids=a,b`**
  (`AppAppointmentNotesController`, `AppAppointmentsService::notes()`) holt je Zeile
  `getAppointment(includeNotes)`, liest `notes`/`note`/`serviceNote`, trimmt und dedupliziert; Cache
  10 Min je Termin, höchstens 10 Zeilen je Anfrage, fremder Standort → 403. Die App ruft ihn beim
  Ausklappen einer Beratung (`AppointmentsViewModel.loadNotes`, Zustände „wird geladen" / Notizen /
  „Keine Terminnotiz hinterlegt"). Bewusst nicht für den ganzen Tag (12 Beratungen = 12 Aufrufe).
- **Geräteregistrierung ist gesperrt (22.09.2026):** Beim Start fragen Navigation, Cockpit und
  Terminseite gleichzeitig nach dem Widget-Token → zwei parallele `POST /api/app/devices` liefen in
  den Unique-Index (`user_id`, `native_device_id`) und einer bekam 500, die Terminseite blieb ohne
  Token. `AppDeviceService::register()` serialisiert jetzt mit `Cache::lock` je Gerät, die App
  hält die Registrierung single-flight (`AppContainer.ensureWidgetToken`).
- **App:** `Appointments/AppointmentsViewModel` (Tag-Cache im Speicher, laufende Anfrage wird bei
  Tag-/Standortwechsel abgebrochen, statische Formatter), `AppointmentsView` (Kopf, Datumsleiste,
  KPI-Streifen, `List` mit `AppointmentCard` und Swipe-Aktionen, Skeleton), `DayScheduleView`
  (Spalten je Mitarbeiterin, Achse = Öffnungszeiten erweitert um Termine außerhalb, Jetzt-Linie per
  `TimelineView(.everyMinute)`). Modelle in `Shared/WidgetShared.swift` (`AppointmentsDay`).
  Snapshots `AppointmentsSnapshotTests` (Liste, Kalender, Skeleton; statischer Modus
  `appointmentsStaticLayout`).
- **Native Tabs mit Web-Detailseiten (Architektur-Erweiterung):** Jeder native Tab sitzt in einem
  `NativeTabNavigationController` (Leiste immer verborgen, Wischgeste bleibt). Welche
  Web-Detailseiten ein Tab **im Tab** öffnet, sagt die Navigation selbst:
  `MobileNavigation::PRIMARY[…]['detail']` → `detail_prefixes` im Navigationsmodell (Termine:
  `/hub/appointment/`). `HubTabBarController.openDetail(url)` wählt den Tab und pusht
  `HubWebPageController` mit dem Tab-eigenen WebView (`WebViewStore.webView(forTab:)` nach
  **Schlüssel**, nicht Index — ohne Start-Recht wäre „Termine" Index 0 und bekäme sonst das
  Hüllen-WebView); die Seite meldet ihren Titel per KVO, navigiert sie selbst auf die Tab-Wurzel
  (`/hub/appointments`), poppt der Tab; beim Verlassen wird das WebView geleert (`about:blank`) und
  das Bridge-Ziel auf die Hülle gesetzt — hinter der nativen Liste läuft keine Web-Seite weiter.
  `AppContainer.open()` fragt zuerst `openDetail`, dann die Tabs; ein Tab-Pfad poppt eine offene
  Detailseite (`popNativeToRoot`), Abmelden schließt alle (`resetNativeStacks`). Native Tabs an der
  Wurzel aktivieren kein WebView (Pfad-Markierung, Bridge-Ziel). Zweiter Tipp: `nativeScrollToTop[key]`.
  iPad-Drehung ohne Tab-Leiste setzt das aktive WebView auf `primary` zurück.

**Terminbestätigung (seit 15.11.2026).** Termine mit Bestätigungspflicht tragen in `/api/app/appointments` das Feld
`confirmation` (`state`, `deadline_label`, `via_label`, `can_confirm`; im Swift-Modell optional, ältere Hub-Stände
liefern es nicht). Die Karte zeigt darunter eine Zeile: „Bestätigung ausstehend · Frist …“, „Nicht erreicht — bitte
anrufen“ oder „Zugesagt · <Weg>“. Solange `can_confirm` gilt, steht daneben der Knopf „Bestätigen“ (Abkürzung: nach
rechts wischen); nach der Rückfrage speichert `POST /phorest/appointment-confirmation/confirm` über die Web-Sitzung und
die Liste lädt neu. Bild: `AppointmentsSnapshotTests.testRenderConfirmationStates`. Fachregeln:
[Terminerinnerungen](TERMINERINNERUNGEN.md).

**Zeitachse und kompakte Liste (seit 28.12.2026, Befund 415).** Bei genau einem Standort zeigt der Tab die Zeitachse mit den
Phorest-Spalten, bei „Alle Standorte“ kompakte Zeilen mit Vorbei, Jetzt und Als Nächstes; die Kennzahlen stehen in einer
Zeile. Die Regeln stehen in [Terminübersicht](APPOINTMENTS-OVERVIEW.md), Abschnitt „Zeitachse“. In der App:

- `DayScheduleView` rahmt, `DayTimeline.swift` zeichnet Achse, Spalten und freie Zeiten, `AppointmentRow.swift` die Zeile. Quelle ist das Feld
  `schedule` (im Swift-Modell optional, ältere Hub-Stände liefern es nicht).
- Fest stehen nur Titel, Suche und Datum; Kennzahlen, Filter und der Umschalter „Liste/Zeitachse“ laufen mit (`lead`,
  ab Build 162). Die Zeitachse springt beim Öffnen auf „jetzt“, diese Zeilen liegen dann darüber.
- Wer Dienst hat, steht immer als Spalte da, die Arbeitszeit unter dem Namen (Build 165, Befund 472); ohne eigene Termine ist
  die Spalte schmal (92 pt, `DayTimeline.Column.slim`). Passen alle Spalten auf den Bildschirm, entfällt die Zeile mit den
  Schichten darüber. Die Web-Zeitachse zeigt die Schichten weiterhin als Chips.
- Die Raum-Überschriften folgen dem seitlichen Versatz über `onScrollGeometryChange` (iOS 18+); eine Preference blieb in der
  klebenden Überschrift des `LazyVStack` stehen und zeigte den falschen Raum. Rückfall für iOS 17: Preference.
- Langer Druck auf einen Termin zeigt Anrufen, WhatsApp, Verlegen, Absagen; Tipp auf freie Zeit öffnet „Termin buchen“ mit Raum und Zeit.
- Verkaufte Zonen eines Beratungsgesprächs stehen groß rechts in der Zeile (`AppointmentStyle.sold`; 0 nur nach einem beendeten
  Gespräch) und als Marke im Block der Zeitachse. In der Ansicht „Beratungen“ entfällt die Terminart, und die Kennzahlen-Zeile
  beginnt mit den Zonen.
- iPad, Liste: Der Tipp zeigt rechts die Kurzinfo, „Termin öffnen“ führt in die Terminansicht.
- Nachweis: `AppointmentsSnapshotTests`, `TimelineFilterUITests.testTimelineAndBookingIntoFreeTime`.

### Native Kundenseiten (Tab „Kunden", seit 22.09.2026)

**Für Endanwender:** Der Kunden-Tab ist nativ: Suchfeld (Name, Kunden-Nr., Telefon, E-Mail — wie
im Web), Zeilen mit Initialen, Name, Kunden-Nr. und letztem Besuch, Nachladen beim Scrollen, Wischen
nach rechts = Anrufen. Ein Tipp öffnet die **native Kundenübersicht**: Kopf mit Initialen, Name,
Institut, „Kundin seit", Kontakt-Aktionen (Anrufen, WhatsApp, E-Mail, Route), darunter die Karten
der Web-Übersicht — Kontakt, Termine (nächster/letzter, Zähler), Vertrag & Zahlungen (mit Hinweis
auf offene Forderungsfälle), glattt Pakete (Einheiten-Balken), Behandlung, Dokumente, Phorest-Notiz.
Jede Karte hat einen Pfeil zur passenden Registerkarte der Kundenseite; „Alle Bereiche" listet alle
neun. Diese Registerkarten öffnen als Web-Seite **im Kunden-Tab mit Zurück** zur nativen Übersicht.

**Für Entwickler:**

- **Endpunkte** (`AppClientsController`, Bearer-Gerätetoken): `GET /api/app/clients?q=&page=`
  (`AppClientService::search`, Recht `view_clients`) nutzt den **geteilten
  `ClientSearchService`** — die Suchlogik der Web-Übersicht (Telefon/E-Mail/Kunden-Nr./Name über den
  Spiegel `client_statistics`, Live-Fallback in Phorest) wurde dafür aus `ClientSearchController`
  herausgezogen; 30 je Seite. `GET /api/app/clients/{id}` (`AppClientService::overview`, Recht
  `view_client_detail`, `fresh=1` verwirft den Cache) baut die Übersicht aus Phorest-Kunde,
  **`ClientAppointmentHistoryService`** (die Termin-Zusammenführung aus
  `PhorestController::getClientAppointments`, ebenfalls herausgezogen), Phorest-Kursen, `Contract`,
  `DebtCase` + `DebtCaseBalanceService`, `TreatmentSetting` (ohne Phorest-Aufrufe, Datum = Erfassung)
  und `FormSubmission`; Cache 2 Min je Kunde (nutzerunabhängig, `can_view_contracts` wird außerhalb
  angehängt). Zendesk/Superchat der Web-Übersicht sind bewusst nicht dabei (externe Aufrufe).
  Tests `AppClientsTest`.
- **App:** `Clients/ClientsViewModel.swift` (entprellte Suche 300 ms, Generationszähler, Seiten),
  `ClientsView` (Liste, `ClientRow`), `ClientDetailView`/`ClientDetailContent` (Karten), Modelle
  `ClientListPage`/`ClientOverview` in `Shared/WidgetShared.swift`, Formatierung `ClientFormat`
  (ISO-Zeiten ohne Zone gelten als Ortszeit). Snapshots `ClientsSnapshotTests`, UI-Test
  `testClientsScreens`.
- **Native Detailseite im nativen Tab — neues Muster:** `HubTabBarController.nativeDetailFactories[key]`
  liefert für eine URL eine native Ansicht (`/hub/clients/{id}` ohne Anker → `ClientDetailView` als
  `NativeDetailHostingController`, Protokoll `NativeDetailPage` mit `detailPath` gegen doppeltes
  Pushen); liefert sie nil, öffnet `openDetail` wie bisher die Web-Detailseite. Der Kunden-Tab hat
  `detail: ['/hub/clients/']` in `MobileNavigation`; `/hub/clients/{id}#pakete` (Anker) geht als
  Web-Seite. `HubWebPageController.show()` setzt bei gleicher Seite und anderem Anker nur
  `location.hash` (die Kundenseite hört auf `hashchange`). Zurück-Knopf der nativen Übersicht:
  `tabBar.popNative(key:)`. Damit ist der Weg für jede weitere native Detailseite fertig: Factory
  registrieren, Pfad-Präfix in der Navigation, fertig.
- **Web-Push-Angebot im WebView unterdrückt:** `pushPermissionModal.init()` im Hub-Layout bricht bei
  `window.glatttNative` ab — die App nutzt APNs; die Web-Registerkarten zeigten sonst das Modal.
- **Lokaler Prüfstand:** MAMPs php-cgi liefert bei Phorest-lastigen Aufrufen sporadisch
  „incomplete headers" (500) — Cache per `tinker` vorwärmen, dann läuft der UI-Test durch; in CLI
  und auf Staging ist der Endpunkt sauber.

**Filter der Kundenliste (seit 28.12.2026, Befund 422; Web und App).** Der Filter-Knopf neben der Suche öffnet ein Blatt mit acht
Gruppen: Standort, Vertrag, Sitzungen, letzter Besuch, nächster Termin, Körperzonen im Vertrag, Geschlecht, Alter. Der Knopf am
Fuß nennt die Trefferzahl live, danach stehen die gewählten Filter als Marken über der Liste. Innerhalb einer Gruppe gilt „oder“, zwischen
den Gruppen „und“.

- **Eine Beschreibung für beide Oberflächen:** `App\Services\Clients\ClientListFilter` liefert Gruppen, Bezeichnungen, Bedingungen auf
  `client_statistics` und die Angaben je Zeile. Neue Gruppe = nur dort. Web: `hub/clients/partials/list-filter.blade.php`, App:
  `ClientFilterSheet.swift`.
- **Definitionen:** Standort ist das Institut des laufenden Vertrags, sonst des letzten Besuchs. Beim Vertrag steht jede Kundin in genau
  einer Gruppe. „Alle genutzt“ verlangt kein Restguthaben **und** mindestens sieben Behandlungstage, weil Stornos und Upgrades ein Abo in
  Phorest auf 0 setzen.
- **Nächster Termin** kommt aus `upcoming_appointments` (120 Tage voraus, `UpcomingAppointment::HORIZON_DAYS`).
- Nachweis: `ClientListFilterTest`, `AppClientsTest`, `ClientsSnapshotTests`, `TimelineFilterUITests.testClientFilter`.

### Native Registerkarten der Kundenakte (seit 28.09.2026)

**Für Endanwender:** Die neun Registerkarten der Kundenseite sind in der App native Bereiche. Jede
Karte der Kundenübersicht (und „Alle Bereiche“) öffnet ihren Bereich als Unterseite; oben trägt sie
eine **Reiter-Leiste** zum seitlichen Wechseln, der Pfeil links führt zur Übersicht zurück. Auf dem
iPad steht der Bereich rechts neben der Übersicht. **Kundeninfos** zeigt Stammdaten, Kontakt,
Adresse, Einwilligungen und die Phorest-Notiz; „Bearbeiten“ macht alle Felder änderbar, „Speichern“
schreibt nach Phorest. **Termine** listet Extrazeiten (mit Bearbeiten), künftige und vergangene
Termine mit Detailblatt und Sprung in die Terminansicht. **glattt Pakete** zeigt die Kurse mit
Einheiten und Status, archivierte aufklappbar. **Dokumente** listet eingereichte Formulare mit
Status; das Blatt zeigt die Angaben und die PDF-Vorschau. **Behandlung** hat die Zonen als Chips und
je Zone die Sitzungen mit Einstellungen, Notizen und Fotos. **Vertrag & Zahlungen** zeigt die
Vertragskarten (Rate, Laufzeit, Mandat) mit Sprung zur Vertragsseite und „Widerruf erfassen“ im
nativen Ablauf der Widerrufe. **Forderungen** listet die Fälle mit Sprung in die Fallakte,
**Kundenservice** die Zendesk-Tickets mit Verlauf, **Nachrichten** die Chat-Vorschau mit „Chat öffnen“ (derselbe Chat wie der WhatsApp-Knopf, siehe „Superchat-Chat“) und darunter die
Zeitleiste automatischer Nachrichten. **Kundenportal** (zehnter Bereich
seit 11.10.2026, nur mit Recht) zeigt den Stand des Kontos auf my.glattt.com und bietet „Zum Portal
einladen“, „Passwort zurücksetzen“ und „Sperren“; die Kanalwahl (E-Mail, WhatsApp über Superchat,
WhatsApp auf dem Handy, Link kopieren, QR-Code) ist auf dem iPhone ein Blatt, auf dem iPad ein
Popover am Knopf, der QR-Code lässt sich bildschirmfüllend für den Tresen zeigen. Die Übersicht
bekommt dazu die Karte „Kundenportal“.

!!! nutzerhandbuch "Bedienung: App 4 – Kunden finden und die Kundenakte"
    [https://hilfe.hub.glattt.com/app/4/](https://hilfe.hub.glattt.com/app/4/)

**Für Entwickler:**

- **Entscheidung (Jan, 28.09.2026):** Entwurf 3 „Karten öffnen Seiten“ mit der Reiter-Leiste aus
  Entwurf 1 (verworfen: Reiter-Leiste in der Übersicht, „Akte in einem Zug“). Artefakt:
  https://claude.ai/artifact/Ty3LVKrnL1JGQ9ay4bitVm.
- **Endpunkte wie das Web**, über die Web-Sitzung (`HubSession.json`, Cookies + XSRF):
  `GET/PUT /phorest/client/{id}` (Bearbeiten schickt nur geänderte Felder plus `version`),
  `GET/POST /hub/clients/{id}/extra-times`, `GET /phorest/client/{id}/courses`,
  `GET /api/forms/submissions/client/{id}` + `/api/forms/submission/{id}` (PDF über
  `HubSession.download` + QuickLook), `GET /hub/treatment-settings/client/{id}` +
  `/hub/treatment-settings/{id}/photos`, `GET /hub/contracts/client/{id}`,
  `GET /hub/receivables/client/{id}` (dieselben Zeilen wie die Arbeitsliste, `DebtCaseRow`),
  `GET /zendesk/customer-tickets` + `/zendesk/tickets/{id}/comments`,
  `GET /phorest/client/{id}/messages`, `/superchat/client-conversations|channels|templates|send|upload|start-conversation`.

**Superchat-Chat (Entwurf A „Chat zuerst, Vorlagen als Schublade“ + Zeile „Empfohlen für diese Kundin“, 21.10.2026):** ein Muster für alles rund um WhatsApp einer Kundin, ersetzt `ClientTemplateSheet`, die alten Phasen von `ClientWhatsAppSheet` und die Composer-Karte des Reiters. `SuperchatChatView` (`ios/glatttHub/Clients/SuperchatChatView.swift`) + `SuperchatChatModel` (Logik, `SuperchatChatModel.swift`). Einstiege (alle öffnen dieselbe Ansicht über `ClientWhatsAppSheet`): WhatsApp-Knopf der Kundenakte, Terminliste (Knopf + Wisch-Aktion), „Chat öffnen“ im Reiter Nachrichten (dort bleibt die Zeitleiste „Automatisch versendet“); ohne `can_send_messages` bleiben die Knöpfe weg, der Reiter zeigt nur den Verlauf.
- **Kopf:** Name, Kundennummer · Institut (aus dem Präfix) · Kanal; Fensterzeile „Fenster offen bis …“ bzw. „Fenster geschlossen — Vorlage nötig“. Geschlossenes Fenster sperrt freies Schreiben und erklärt den Vorlagen-Weg; neue Unterhaltung (keine Superchat-Verknüpfung) zeigt Mobilnummer + Kanal im selben Muster, erste Nachricht nur per Vorlage (`start-conversation`), fehlende Nummer wird benannt.
- **Eingabe:** Foto (wird als Chip vorgemerkt, HEIC→JPEG), ✦ öffnet die Vorlagen, Senden fragt vor jedem Versand nach. iPad ab 720 pt: Vorlagen als feste Spalte rechts statt Blatt; Kürzel ⌘⇧T (Vorlage öffnen/suchen — ⌘K gehört glatttBert) und ⌘↩ (Senden).
- **Vorlagen-Schublade** (`SuperchatTemplateDrawer`, Blatt mittel/groß): Suche über Titel/Text/Kategorie, Chips Empfohlen · Alle · Kategorien, Instituts-Badge statt Präfix im Titel, Kopien gedimmt mit Badge „Kopie“ ans Ende, eigenes Institut vor fremden, Vorschau mit eingesetztem Vornamen (offene Platzhalter lesbar als „[Uhrzeit]“, nie roh). „Empfohlen für <Vorname>“ steht oben mit Grund (Stern).
- **Entwurfsblase:** gewählte Vorlage im Chat, gestrichelter Rand; Platzhalter-Felder nach Art aus dem Textumfeld abgeleitet (`SuperchatPlaceholderKind`: „am {{2}}“ Datum → Datumsauswahl, „um {{3}} Uhr“ Uhrzeit → Zeitauswahl, „{{4}} €“ Betrag, „Hi {{1}}“ Vorname vorbelegt, sonst Text); die Statuszeile nennt, was noch fehlt; Ändern/Verwerfen möglich.
- **Hub:** `GET superchat/templates?phorest_client_id=…` liefert `title/category/institute_code/is_duplicate` je Vorlage plus `recommended`/`categories` (siehe `SUPERCHAT-WHATSAPP.md`, „Vorlagen-Einteilung und Empfehlung"); alte Hub-Stände ohne die Felder funktionieren (alle Felder optional).
- **Tests:** `SuperchatChatTests` (Logik inkl. Hauptpfad Vorlage → Platzhalter → Senden aktiv ohne Versand; Snapshots hell/dunkel iPhone + iPad, nur als fester VStack), PHP `SuperchatTemplateRecommendationTest`.

**Update 21.10.2026 – Recht, Kanalwahl, Ansichtsleiste:** `/api/app/navigation` liefert `user.can_send_messages` (Recht `send_client_messages`, optionales Feld); ohne Recht blendet die App den WhatsApp-Knopf (Kundenakte, Terminliste inkl. Wisch-Aktion) aus (`AppContainer.canSendMessages`, bei fehlendem Feld älterer Hub-Stände sichtbar). Die Kanalwahl für Zugangsdaten (Personal) und Kundenportal bietet „WhatsApp auf dem Handy öffnen“ (wa.me) nicht mehr an – Versand läuft über Superchat; bewusst extern bleiben nur Link kopieren/QR, Institut-Kontakt (Nummer des Instituts) und Telefonnummern in Wissensseiten. Kundenservice-Ansichtsleiste: „Meine gelösten“ (`mine_solved`) ist bei Leitung ein eigenes Segment; bei fünf Ansichten wird die Leiste eine horizontal scrollbare Chip-Leiste (44 pt, Dynamic Type, iPhone SE).
  **Neu:** `GET /hub/clients/{id}/appointments/data` (`ClientAppointmentsController`, Recht
  `view_client_detail`) bündelt `ClientAppointmentHistoryService::history()` mit den Namen der
  Mitarbeiterinnen aus dem Staff-Cache — statt 1 + N + 1 Aufrufen im Browser; die Web-Registerkarte
  kann darauf umziehen. Rechte prüft nur der Server (wie im Web); die App zeigt bei 403 „Keine
  Berechtigung für diesen Bereich“.
- **App:** `Clients/ClientTabs.swift` (`ClientTab` mit Slug/Symbol, `ClientTabPage` als Unterseite
  mit Zurück, `ClientTabChips`, `ClientTabContent`, `ClientTabFrame` für Laden/Fehler/403),
  `ClientTabModels.swift` (alle Modelle, `JSONHelp` für leere PHP-Arrays statt Objekten,
  `ClientTabFormat`), je Bereich eine View (`ClientInfoTab`, `ClientAppointmentsTab`,
  `ClientRecordsTabs` = Pakete/Dokumente/Behandlung, `ClientFinanceTabs` = Vertrag/Forderungen/Service,
  `ClientMessagesTab` mit `ClientTemplateSheet`). `TabBarHost`: `/hub/clients/{id}#slug` → iPhone
  `ClientTabPage`, iPad `ClientDetailView(initialTab:)`; `ClientDetailView` hält auf dem iPad
  `padTab` und markiert die Karte. Nach „Speichern“ in den Kundeninfos setzt die App
  `AppState.clientOverviewDirty`, die Übersicht lädt mit `fresh=1` neu. „Widerruf erfassen“ nutzt
  `CancellationCreateSheet` mit vorgewähltem Vertrag; Verlegen/Buchungslink laufen in der
  Terminansicht. Kein Web-Fallback mehr für Anker-URLs.
- **Nachweis:** `ClientTabsSnapshotTests` (neun Bereiche + iPad, Bilder der Klickanleitung App 4;
  Bausteine Slug, Änderungs-Body, Paket-Status, Vorlagen-Vorschau), `ClientTabsUITests`
  (Übersicht → Termine → Reiter → Bearbeiten abbrechen → Nachrichten → zurück), PHP
  `ClientAppointmentsDataTest`.

### Native Terminansicht (Stufe 1, seit 22.09.2026)

Die Terminansicht ist die am häufigsten benutzte Seite des Tages — Hauptfokus **iPad im
Querformat** (Jan, 22.09.2026: „Komplett nativ"). Sie entsteht in vier Stufen; Stufe 1 ist auf
`develop`.

**Für Endanwender:** Ein Tipp auf einen Termin (Terminliste, Web-Seiten, Push, Link) öffnet die
native Terminansicht. Der **Einstellungszettel** ist seit Stufe 2 nativ: Körpergrafik zum Antippen,
Zonenliste nach Kategorien mit Zähler und Haken, freie Zonen; das Zonen-Formular zeigt die bisherigen
Sitzungen als Tabelle, darunter Laserkopf, Hauttyp, Haar, empfohlene und genutzte Werte, Notizen und
Fotos (Kamera oder Fotos-App). **Formulare** (Stufe 3): Liste und Reihenfolge nativ, das Ausfüllen
selbst zeigt das bekannte Hub-Formular direkt in der Inhaltsspalte — mit Teilen, Unterschrift,
Vertrag und SEPA wie im Web. Auf dem iPad quer liegt links die Spalte mit Kundin (Initialen, Name,
Kunden-Nr., Geburtstag; Anrufen/E-Mail/Bewertung/Verlegen), Termindaten (Datum, Uhrzeit, Institut,
Mitarbeiterin), den Bereichen (Übersicht, Formulare, Einstellungszettel, Verläufe) und der
Sitzungssteuerung; rechts der Inhalt. Auf dem iPhone ist alles gestapelt mit fester Aktionsleiste
unten. „Termin beginnen" checkt in Phorest ein und startet die Uhr (Restzeit, Fortschritt — seit
02.11.2026 ab dem Ist-Start plus gebuchter Dauer, Plan klein daneben, wenn er abweicht; bei einem
Beratungstermin trägt die Kachel „Einstellungszettel" das Abzeichen „Achseln mitbehandelt?", grün
sobald die Zone erfasst ist — Details `APPOINTMENT-VIEW.md`; seit 02.11.2026 außerdem die
Schnellaktion „Absagen" (`CancelAppointmentSheet`: Absage-Spalte oder Storno, 24-h-Regel, auch per
Wischen in der Terminliste; unten „Stattdessen umbuchen" — TestFlight 369 — schließt das Blatt und
öffnet aus `onDismiss` das Verlegen-Blatt bzw. aus der Liste den Slot-Finder im Verlegen-Modus,
die Liste bietet „Verlegen" zudem als Wischaktion) und in der Notiz-Karte „Notiz zu diesem Termin hinzufügen"
(`can_note`), beides ohne den Termin zu beenden);
„Termin beenden" führt durch Kasse-Hinweis (roter Saldo-Schirm mit Nicht-Kassierungs-Vermerk),
Folgetermin-Buchung und Pflichtnotiz und schließt den Termin in Phorest ab (PAID). Formulare und
Einstellungszettel öffnen in Stufe 1 noch als Web-Blatt über der nativen Seite.

**Für Entwickler:**

- **Eine Quelle der Wahrheit:** Die native Seite ruft **dieselben JSON-Endpunkte wie die
  Web-Terminansicht** (`hub/appointment/{b}/{a}/data`, forms, submissions, notes, packages,
  merged-services, treated-zones, addon-services, review status, balance; POST `checkin`,
  `log-start`, `note`, Addon-Buchung, Bewertungslink) über `HubSession.json()` (Sitzungs-Cookies +
  XSRF, 30 s, Server-`message` bei Fehlern). Keine zweite Backend-Logik, keine App-Endpunkte für
  Termin-Aktionen. `AppointmentDetailModel` spiegelt den Zustand von `appointment-unified.js`
  (Formular-Kette `matchingForms`/`isFormRequired`/`treatmentLocked`, Status `effectiveState`,
  Folgetermin-Eignung, Phorest-Zeiten `07:00:00.000` + `appointmentDate`).
- **Öffnen von überall:** `AppointmentTarget(url:)` erkennt `/hub/appointment/{b}/{a}?view=&start=1`.
  Wege: nativer Termine-Tab (`openDetail` → `nativeDetailFactories["hub.appointments"]`), Web-Seiten
  (`bridge.js` hört auf das **abbrechbare `alpine:navigate`** vor Livewires Weiterleitung — deckt
  `Livewire.navigate`, `wire:navigate`-Links und Redirects ab, `stopImmediatePropagation` hält Skeleton und Fetch-Abbruch des Hubs zurück; kein Monkey-Patch — plus
  Capture-Klick auf `a[href]`; harte Seitenwechsel fängt `WebCoordinator.decidePolicyFor`),
  Push/Universal Link (`AppContainer.open` → `openAppointment`). **iPad regular width** (keine
  Tab-Leiste): `AppState.presentedAppointment` → `RootView.fullScreenCover`; kompakt: Push im Tab.
  Innerhalb der Web-Terminansicht selbst (`[data-appointment-page]`, Blatt der nativen Seite) und
  bei `HubWKWebView.allowsAppointmentPage` wird nicht abgefangen.
- **Web-Blätter (Stufe 1):** `?shell=native` rendert `appointment-unified/index` ohne Kopfzeile,
  Sidebar und Aktionsleiste (`$nativeShell` → `apt-detail--native-shell`, CSS im Theme);
  `AppointmentWebSheet` + `TransientWebView` (`WebViewStore.makeTransientWebView()` teilt Sitzung
  und Bridge, `discardTransient` beim Schließen); nach dem Schließen lädt die native Seite nach.
- **Dateien:** `ios/glatttHub/AppointmentView/` (`AppointmentTarget`, `AppointmentDetailModel`,
  `AppointmentDetailView`, `AppointmentWebSheet`), `HubSession.json`, `WebViewStore`/`WebCoordinator`
  (`onOpenAppointment`), `NativeBridge` (`openAppointment`), `bridge.js`; Hub:
  `AppointmentViewController::showUnified` (`nativeShell`), `appointment-unified/index.blade.php`,
  `theme_glattt.css`. Tests: `AppointmentDetailSnapshotTests` (iPad/iPhone × Ruhe/Sitzung),
  UI-Tests `testAppointmentDetailScreens` (iPhone, Termine-Tab) und `testIpadAppointmentFromList`
  (iPad quer: Seitenleiste → native Terminliste → Karte → Vollbild → Schließen; seit der
  iPad-Seitenleiste gibt es dort kein Web-Menü mehr); Hub
  `AppointmentDetailLayoutTest`.
- **Stufe 2 — Einstellungszettel nativ (seit 22.09.2026):** `TreatmentSettingsModel` +
  `TreatmentSettingsView` (Pane im Inhalt, Zonen-Formular als Blatt) gegen dieselben Endpunkte wie
  `treatment-settings.js`: `GET …/session/treatment-settings/data`, `POST …/session/treatment-settings`
  (`settings: [{…}]`, Antwort `data[0]` wird der Zone zugeordnet), `GET|POST hub/treatment-settings/{id}/photos`
  (multipart über `HubSession.upload`, JPEG ≤ 2000 px), `DELETE hub/treatment-settings/photos/{id}`.
  `BodyZoneCatalog` trägt die 18 Zonen mit Kategorie, Ebenen-Bild (Asset-Katalog `Koerperzonen/zone-<key>`,
  Kopien von `public/images/koerperzonen`) und den **Klickflächen 1:1 aus
  `partials/body-zone-selector-treatment.blade.php`** (0…100-Raster über der quadratischen Grafik;
  bei Überlappung gewinnt die kleinere Fläche — Achsel vor Arm). Namen der Zonen kommen zur Laufzeit
  aus `bodyZones`, freie Zonen bekommen denselben Schlüssel wie im Web (`BodyZoneCatalog.customKey`).
  Regeln wie im Web: Sitzungsnummer je Zone fortlaufend, Skintel **oder** Hauttyp, Red Flags (Joule
  außerhalb der J-Range oder unter der letzten Sitzung) als Bestätigung vor dem Speichern, Fotos erst
  nach dem ersten Speichern, gesperrt bis alle Pflichtformulare da sind (`treatmentLocked`). Nach dem
  Speichern zieht die Terminansicht `treated-zones` nach (Sitzungs-Chips). PHP-Collections kommen
  je nach Inhalt als Objekt oder leeres Array — `TreatmentSettingsModel.entries` fängt beides.
  Tests: `TreatmentSettingsTests` (Treffer-Test, Schlüssel, Red Flags, Payload),
  `TreatmentSettingsSnapshotTests`, UI-Test `testIpadAppointmentFromList` (Folgetag → „Termin beginnen"
  → Kachel → Zonenliste → Formular). Zahlenfelder des Zonen-Formulars nutzen `NumericKeypadField` (eigener Ziffernblock, `max:` weist
  zu große Werte schon bei der Eingabe ab — Skintel 0–100, zusätzlich native Prüfung vor dem
  Speichern; Fallstrick: `UITextField.insertText` umgeht `shouldChangeCharactersIn`, der Ziffernblock
  fragt den Delegate deshalb selbst, bevor er einfügt). Zonenwahl seit 21.09.2026 mit Umschalter **Grafik | Liste** (`treatment-view-picker`):
  Grafik groß (Zone antippen), Liste = Knöpfe nach Kategorie. **Geplante Zonen (seit 22.09.2026):** der
  Daten-Endpunkt liefert `plannedZones` (siehe `TREATMENT-SETTINGS.md`, `PlannedZoneResolver`); die
  Grafik hebt geplante Zonen leicht hervor (Deckkraft 0,22, erfasst 0,45, früher behandelt 0,12), die
  Liste markiert sie mit Kalender-Symbol und Akzentrahmen, der Hinweis nennt sie. Eine nicht geplante,
  noch nicht erfasste Zone öffnet erst nach einem `.alert` „Zone nicht im Termin geplant" (`openForm(key,
  confirmed:)`, `unplannedZonePending`); bei Ganzkörper sind alle Katalog-Zonen geplant, bei `open`
  (Ganzkörper, „2 Kleine Zonen", keine erkannte Zone, alter Hub ohne Feld) gibt es keine Rückfrage.
  **Prüfstand-Schalter:** Startargument `-glatttNoPhorestWrites`
  (`AppointmentDetailModel.phorestWritesDisabled`) lässt Check-in, Beenden und Zusatzbuchung aus —
  Pflicht für UI-Tests gegen den lokalen Hub, der die echte Phorest-API ruft.
- **Stufe 3 — Formulare (seit 22.09.2026, Entscheidung Jan: eingebettet statt nachgebaut; am
  28.09.2026 nach einer Bestandsaufnahme bestätigt — ein nativer Nachbau hätte rund 18 Tage
  gekostet und dauerhaft doppelte Pflege bedeutet, Wissen `formulare-web-engine-bleibt`; stattdessen
  wurde die Web-Engine fürs iPad nachgezogen: Unterschrift über Pointer-Events mit Apple Pencil,
  Fußleiste „Was fehlt noch" mit Sprung zum ersten Fehler, Tastatur je Feld, Tippflächen 44 pt,
  Editor mit „Element hinzufügen" und Touch-Fallback fürs Ziehen — Details `FORM-EDITOR.md`,
  Abschnitt „Ausfüllen am iPad"):**
  Die Formular-Engine `form-fill.js` (3.000 Zeilen, 25 Feldtypen, Preise/Gutscheine/SEPA/
  Rechtsdokumente/Phorest-Abgleich, Validierung bewusst nur in PHP + JS) wird **nicht** in Swift
  dupliziert. Nativ sind Liste und Kette (`formsPane`: Reihenfolge Kundeninformation → Vertrag →
  SEPA, Sperrgründe, Pflicht-/Minderjährig-Badges, „1 von 2 Unterschriften", SEPA-Pflicht-Banner,
  „Weiteres Formular" aus `availableExtraForms`), die Entscheidung beim Tipp (`openForm`: gesperrt →
  Hinweis, Mitunterzeichner offen → natives Blatt mit „Bisherige Angaben" und „Link erneut senden"
  via `POST api/forms/submissions/{id}/cosigner/remind`, eingereicht → Auswahl ansehen/erneut) und
  der Rahmen. Das **Ausfüllen** läuft als `EmbeddedFormView` — ein `TransientWebView` in der
  Inhaltsspalte (iPad) bzw. Vollbild (iPhone) mit `?view=forms&shell=native&form={id}`:
  `showUnified` gibt `openFormId` weiter, `appointment-unified.js` öffnet das Formular nach dem
  Laden direkt (`openSessionForm`, bei Bedarf in `extraFormIds`), die Klasse
  `apt-detail--native-form` blendet Liste, Rücksprünge und „Zur Terminansicht" aus. `bridge.js`
  meldet `form-submitted` (formId, cosignerPending, contractPaymentMethod) und `close-form` als
  `formEvent` an `NativeBridge.onFormEvent`; `AppointmentDetailModel.handleFormEvent` pflegt
  `submittedFormIds`/`lastContractPaymentMethod`, lädt Einreichungen und Kundin nach und schließt
  das eingebettete Formular. **SEPA-Pflicht-Banner:** `contractPaymentMethod` ist nur die Schätzung des
  Formulars (sichtbares `contract_price`-Feld, `display_mode`); verbindlich ist
  `contract_payment_method` aus `GET /api/forms/submissions/client/{id}` (Zahlungsart des aus der
  Einreichung entstandenen Vertrags, `FormSubmission::contract()`), das Web und App beim Nachladen
  übernehmen — so überlebt „Direktzahler" auch ein erneutes Öffnen. Bis 21.09.2026 nahm die
  Schätzung das erste Preisfeld mit Daten, beim Behandlungsvertrag immer das (verborgene) Raten-Feld:
  jeder Direktzahler bekam die SEPA-Aufforderung. Neue Feldtypen des Editors stehen der App damit sofort zur Verfügung.
  **Kundenmodus (seit 21.09.2026):** Sobald ein Formular offen ist, liegt das iPad beim Kunden — die
  linke Spalte wird 200 pt schmal (Initialen, Name, Formularname), Restzeit und „Termin beenden"
  sind ausgeblendet; zurück geht es über „Zur Formularliste". Das Formular liegt ohne Karte direkt
  auf dem nativen Hintergrund (`TransientWebView(transparent: true)`, Theme setzt `html`/`body`/
  `.fullscreen-layout` bei `.apt-detail--native-form` transparent) und **scrollt als Dokument**:
  Hülle, Body und Panel verlieren dort ihre feste Höhe, weil WebKit ein fokussiertes Feld nur im
  Haupt-Scroller vor die Tastatur rückt. flatpickr-Jahresfeld: `bridge.js` setzt beim Tipp
  `inputmode=none` (Pfeile stellen das Jahr, keine Tastatur). **Fallstrick:** `layouts.fullscreen`
  (Terminseite) trägt seitdem ebenfalls `<meta name="glattthub-app">` — ohne den Tag meldete die
  Bridge aus dem Formular-WebView `loggedIn:false`, `isReady` kippte und die Hülle schien durch;
  `NativeBridge` wertet `ready` außerdem nur noch vom aktiven WebView, `WebCoordinator.didFinish`
  ignoriert `about:blank`.
- **Ergebnis nach dem Absenden (seit 21.09.2026, nativ):** `form-fill.js` feuert
  `form-submitting` beim Start von `doSubmitForm()` und `form-submit-failed` bei Fehlern;
  `form-submitted` trägt zusätzlich `submissionId`, `message`, `sepa`, `pdfEnabled`, `emailEnabled`,
  `emailTo`, `emailBodyHtml`. Die App zeigt sofort ein Overlay („Formular wird eingereicht …") über
  dem Web-Formular und danach `FormResultSheet` (Haken, SEPA-Hinweise, „PDF ansehen" =
  `POST api/forms/submission/{id}/pdf` + Download über die Sitzung + QuickLook, „Per E-Mail
  versenden" = `POST api/forms/submission/{id}/email` mit demselben Textbaustein, „Weiteres
  Formular"/„Zur Terminansicht"). Das Web-Modal (`.form-submission-modal`) bleibt im App-Rahmen
  per Theme unsichtbar (`body.ios-app:has(.apt-detail--native-form)`); der Browser ist unverändert.
- **Stufe 4 — Direkt behandeln, Kasse, Minderjährige (seit 22.09.2026):** „Direkt behandeln"
  erscheint als Kachel, sobald im Termin ein Vertrag abgeschlossen ist und der SEPA-Schritt erledigt
  (`directTreatmentAvailable`), und wird im Beenden-Ablauf nach der Kasse als Pflichtwahl
  angeboten (`showDirectOffer`, wie im Web vor der Folgetermin-Frage). Seit 30.10.2026 ist das das
  Blatt `DirectOfferSheet` „Wie geht es weiter?" statt eines Alerts: zwei gleichrangige Kacheln ohne
  Vorauswahl, „Weiter" erst nach der Wahl, Fortsetzung aus `directOfferDismissed()` (onDismiss);
  „Zurück" oder Wischen lässt die Beratung offen. Im Alert stand „Ja, Behandlungstermin jetzt
  buchen" oben — am Hub-Start (29.10.2026) zweimal versehentlich getippt. Die gebuchte Behandlung
  startet seitdem **nicht** mehr selbst (`autoStart: false`), und solange sie offen ist, zeigt die
  Terminansicht den Hinweis „Doch nicht behandeln" (`undoDirectBanner` →
  `DirectTreatmentUndoSheet`, `POST …/direct-treatment/undo`, danach Folgetermin aus
  `undoDirectDismissed()`); bei hängender Übergabe gibt es denselben Knopf im goldenen Balken
  (`undoHandover()`). Details in `APPOINTMENT-VIEW.md`, „Direkt behandeln nach Vertragsabschluss". **Seit 21.09.2026
  nativ:** `DirectTreatmentSheet`/`DirectTreatmentModel` (gleicher Raum, Paket-Services zum
  An-/Abwählen, „Kauf nachholen", „Neu laden") und `FollowUpBookingSheet`/`FollowUpBookingModel`
  (Terminabstand-Schnellwahl + freie Wochen — das freie Feld sucht seit 09.11.2026 erst nach einer
  Tipp-Pause von 600 ms, jede Suche trägt eine Laufnummer und nur die jüngste Antwort zählt, ein
  programmatischer Datumswechsel löscht die Wochenwahl nicht mehr; vorher gewann beim Tippen „12“ die
  Antwort für „1“ und die Slots passten nicht zum Datum, Hub-Feedback 09.11.2026 — darüber seit
  26.10.2026 „Letzte Behandlung vor …“ aus
  `last_interval`, Institut, Datum, Services, Slot-Pillen je Tag mit
  „ohne Lücke" grün, Buchen mit Rückfrage, „Überspringen") in `BookingSheets.swift`. Beide sprechen
  JSON-Endpunkte des `Hub\BookingApiController`: `GET/POST hub/appointment/{b}/{id}/direct-treatment
  [/book|/retry-purchase]` (Recht `view_appointment_detail`) und `hub/booking/api/{services|
  suggestions|book}` (Recht `manage_appointment_booking`). Die Logik von „Direkt behandeln" liegt seitdem in
  `App\Services\Booking\DirectTreatmentService` (Raum/Startzeit aus dem Beratungstermin,
  Optionen, Erklärung fehlender Services, Kauf nachholen, Buchen mit Desinfektion) — das Livewire-
  Modal `DirectTreatmentModal` nutzt denselben Service. **Übergabe ohne eigene Notiz (seit
  09.10.2026):** Nach „Fertig" im Buchungsblatt läuft `directTreatmentDismissed()` → Kasse
  (`beginEndFlow()`) → `endSessionHandover()` (`POST …/note` mit `direct_treatment: true`, Hub
  schreibt die Übergabe-Notiz, keine Bewertungs-Nachricht) → Wechsel in derselben Ansicht. Die
  eine Terminnotiz schreibt die Mitarbeiterin am Ende der Behandlung. Scheitert die Übergabe,
  zeigt die Beratung den goldenen Balken „Behandlungstermin gebucht … Weiter zur Behandlung"
  (`handoverPending`). **Blatt-Kette nur über `onDismiss`:** Die Knöpfe „Fertig"/„Überspringen"
  der Blätter Direkt behandeln und Folgetermin klappen nur zu (`closeDirectTreatment()`,
  `closeFollowUp()`); das nächste Blatt bzw. die Übergabe startet der `onDismiss`-Handler
  (`directTreatmentDismissed()`, `followUpDismissed()`). Vorher öffnete der Knopf das nächste
  Blatt im selben Durchlauf, SwiftUI verwarf es während der Schließ-Animation still — die
  Mitarbeiterin blieb im Beratungstermin und landete beim nächsten Beenden überraschend in der
  Behandlung (Befund 256, 09.10.2026). **Termin verlegen (seit 22.09.2026 nativ):**
  dasselbe Blatt im Modus `FollowUpBookingModel.Mode.reschedule(appointmentId:currentLabel:)` —
  Schnellwahl „ab heute / in 1 / 2 / 4 Wochen", Hinweis auf den bisherigen Termin, Rückfrage
  „Termin verlegen? … wird storniert", Buchung über `POST hub/booking/api/reschedule`
  (`appointment_ids[]` → der Server ergänzt alle Zeilen der Termin-Gruppe via
  `AppointmentGroupResolver`, storniert sie und bucht neu — `BookingService::reschedule`, Notiz
  „Verlegung"); danach wechselt die App zum neuen Termin (`bookedTarget` → `openAppointment`).
  Tests `BookingApiTest`, Snapshots `booking-direct`/`booking-followup`/`booking-reschedule`
  (`BookingSheetsSnapshotTests`). Das frühere Web-Blatt mit
  `?view=session&shell=native&direct=1` (`openDirect`, Klasse `apt-detail--native-direct`) bleibt
  im Hub erhalten, die App nutzt es nicht mehr; `bridge.js` meldet weiterhin
  `direct-treatment-booked`/`-closed` als `directTreatment` an `NativeBridge.onDirectTreatment`.
- **Gesichtskarte (seit 10.10.2026, Entwurf A):** In der Zone „Gesicht" des nativen
  Einstellungszettels zeichnet `FaceMapSection` (`AppointmentView/FaceMap.swift`) auf der
  Vorlage `facemap-face` mit Finger oder Pencil ein (SwiftUI `Canvas` + `DragGesture`, Werkzeuge
  Stift/Marker/Radierer/Rückgängig/Löschen); Striche sind dieselben JSON-Daten wie im Web
  (`GET/POST hub/appointment/{b}/{a}/face-map`), die Karte des vorherigen Termins liegt als
  Vorlage vor. `FaceMapNotice` warnt im Zettel, solange das Gesicht geplant und keine Karte da ist;
  ist die Karte im Admin Pflicht, lehnt der Hub das Beenden mit 422 ab (die App zeigt die Meldung).
  Kundenakte-Reiter Behandlung: `FaceMapHistoryCard` (nur lesen). Snapshots `face-map*`.
- **Behandlungsdaten nachtragen (seit 10.10.2026, Entwurf 2 „Sitzungs-Assistent"):** Papierzettel
  werden als Sitzung erfasst — Datum, Behandlerin, mehrere Zonen. Einstiege: Reiter „Behandlung" der
  Kundenakte (Hinweis „N Behandlungen ohne Einstellungszettel" + „Nachtragen"), Kopf des
  Einstellungszettels („Frühere Sitzungen nachtragen", Zonen des Termins vorgewählt) und Zonen-Blatt
  unter dem Verlauf („Frühere Sitzung nachtragen", nur diese Zone). iPhone: drei Schritte
  (Sitzung · Zonen · Werte je Zone als Seiten), iPad: Split mit Sitzungsliste links und Raster
  rechts (`BackfillValuesGrid`). „Sichern & nächste Sitzung" nimmt die Werte mit. Endpunkte wie das
  Web (`…/client/{id}/sessions`, `…/backfill`, `DELETE …/{id}/backfill`), Modell
  `TreatmentBackfillModel` in `AppointmentView/TreatmentBackfill.swift`; das Blatt aus dem Zonen-Blatt
  öffnet als zweites Blatt über dem offenen (iPad `fullScreenCover`), nicht per `onDismiss`-Kette.
  Verlauf zeigt „Papier" und das Datum (`treated_at`), Löschen nur bei `can_delete` (Swipe + Knopf
  mit Rückfrage). Kein Foto-Upload (Jan). Snapshots `treatment-backfill-*`
  (`TreatmentBackfillSnapshotTests`). Wissen: `behandlungsdaten-nachtragen.md`.
- **Zonen gemeinsam & zweite Einstellung (seit 13.10.2026, wie Web A1 + B1):** gemeinsame Bausteine
  in `AppointmentView/TreatmentLaserSettings.swift` (Laserwerte einer Einstellung mit Pflichtfeldern,
  Joule-Warnung und Payload, Zonen-Gruppen aus `zoneGroups`/`zone_groups`, Kopf „Einstellung 1/2“ mit
  „Bereich“, „+ Zweite Einstellung“, Ansicht „Heute zusammen behandelt?“). Zettel: zweite Einstellung
  auf dem iPhone untereinander, auf dem iPad in zwei Spalten; der Vorschlag nach dem Speichern öffnet
  auf dem iPhone als Blatt erst im `onDismiss` des Zonen-Blatts (Blatt-Kette), auf dem iPad als Popover
  am Speichern-Knopf. Nachtrag: „Gleiche Werte für …“ (Menü bei mehreren Partnern), „+ Zweite
  Einstellung“ je Werteseite bzw. Zeilen „2.“ im iPad-Raster, Behandlerin „Nicht mehr im Team …“ als
  Freitext (`staff_name`). Verläufe (Zonen-Tabelle, Kundenakte, Terminansicht) zeigen die zweite
  Einstellung als Unterzeile „3b“ mit Bereich. Sitzungs-Chips filtern Leistungen nach
  `non_treatment_pattern` aus `treated-zones` (Haaranalyse, QK). Alle neuen Felder optional — ältere
  Hubs bleiben bedienbar. Technik und API: `TREATMENT-SETTINGS.md`, „Zonen gemeinsam behandeln“.
  Snapshots: `treatment-second-*`, `treatment-suggestion-iphone-*`, `treatment-history-second-*`,
  `treatment-backfill-{copy,second,staff-free,ipad-second}-*`.
- **Tageskalender neben den Slots (seit 10.10.2026, Entwurf App 1):** Segment „Vorschläge | Tag"
  im Slot-Finder sowie im Folgetermin- und Verlegen-Blatt (`BookingFinderView.suggestions`,
  `FollowUpBookingContent.suggestionsCard`). `Booking/BookingDayCalendar.swift`: Modell mit dem
  Endpunkt `POST hub/booking/api/day-calendar` und der Tipp-Logik `pick()` (5-Minuten-Raster,
  harte Grenzen Belegung/Arbeitszeit/Vergangenheit, Lückenwarnung), `BookingDayCalendarView` mit
  Datum-Chips, Schichten der Personen, Raum-Spalten und goldenem Block der gewählten Zeit. **Seit
  29.12.2026 (TestFlight 473) sieht das Raster aus wie die Zeitachse der Termine** (`DayScheduleView`):
  92 pt je Stunde, stehende Köpfe „Beratungen“/„Raum BI.02“ mit Arbeitszeit, Schließzeiten als ruhige
  graue Fläche, Pausen hinter den Terminen, Überschneidungen über `Column.lanes` nebeneinander,
  Jetzt-Linie hinter den Blöcken. `BookingDayCalendar.shown` lässt Räume weg, die zu und leer sind; die
  Spaltenbreite richtet sich nach dem Platz. Senkrecht scrollt der äußere, waagerecht ein innerer
  `ScrollView`; `StickyHeader` und `TracksHorizontalOffset` teilen sich beide Ansichten. `suggestions`
  nimmt das **Datum**, nicht den Raum: Bis dahin wurde die Raum-ID übergeben, deshalb fehlten die
  gestrichelten Vorschläge im Tag immer.
  Die Zeit wird zu einem `Slot` (`slot(from:)`) und läuft durch dieselbe Rückfrage wie ein
  Vorschlag. Snapshots
  `booking-day-calendar`/`-ipad` (`BookingDayCalendarSnapshotTests`).
  **Gewählte Zeit = Entwurf (seit 21.10.2026, TestFlight-Rückmeldung):** Antippen einer freien
  Fläche oder eines idealen Slots setzt nur einen Entwurf (`place()`); der goldene Block liegt auf
  einer eigenen Ebene über allen Spalten und lässt sich per Ziehen frei im Raster und zwischen den
  Räumen bewegen (Raster 5 Minuten, Haptik je Schritt, Warnton beim Wechsel in einen Konflikt;
  Konflikte — belegt, außerhalb der Arbeitszeit, Vergangenheit — färben den Block rot, die Zeit
  bleibt sichtbar). Erst „Zeit übernehmen" (`onPick`) gibt sie an die Rückfrage des Blatts weiter,
  bei Konflikt ist der Knopf gesperrt. Ohne Ziehen bedienbar: „Früher/Später" (±5 Min), Menü
  „Raum wechseln", VoiceOver-Einstellbar (`accessibilityAdjustableAction`). Gilt für alle
  Fenster mit `BookingDayCalendarView` (Termin buchen, Folgetermin, Verlegen). **Auto-Scroll
  (21.10.2026):** zieht man den Block in die 60-pt-Randzone oben/unten des sichtbaren Bereichs,
  scrollt der Kalender mit (bis 520 pt/s, je näher am Rand desto schneller; reine Rechenfunktion
  `BookingDayAutoScroll.velocity`, getestet). Die Entwurfsposition wird aus Finger + Scroll-Versatz
  neu gerechnet, der Block bleibt unter dem Finger; Haptik und Konfliktprüfung laufen weiter. Stoppt
  beim Loslassen oder Verlassen der Zone. Mit „Bewegung reduzieren" (`accessibilityReduceMotion`)
  gibt es keinen Auto-Scroll, dann bleiben „Früher/Später". Technik: `BookingDayGridScroller` sucht
  die `UIScrollView` des Rasters (iOS 17, kein `ScrollPosition`) und setzt `contentOffset`.
  Das Web-Fenster (`appointment-booking-panel.js`) hat keinen Tageskalender-Entwurf und bleibt
  unverändert.
- **Termin verlegen — nie halb (seit 21.10.2026):** `BookingService::reschedule()` bucht neu
  **vor** dem Stornieren des alten Termins (ohne Zeitüberschneidung); bei Überschneidung
  (z. B. 15 Minuten früher im selben Raum) wird erst storniert und bei Fehlschlag der alte Termin
  aus dem gelesenen Stand wiederhergestellt. Phorest-Fehler werden zu deutschem Text mit
  Handlungshinweis übersetzt (`friendlyBookingError`), nie roh angezeigt.
- **Extrazeit (Ganzkörper, seit 10.10.2026):** Zwei Pflichtfragen mit denselben Endpunkten wie
  das Web (`hub/booking/api/extra-time/{pending|decide|review|apply}`), `Booking/ExtraTime.swift`:
  `ExtraTimeDecisionSheet` („Ganzkörper abgeschlossen – wie viel Extrazeit?", Stufen-Kacheln,
  kein Abbrechen, `interactiveDismissDisabled`) vor „Direkt behandeln?"/der Kachel „Direkt
  behandeln" und `ExtraTimeReviewSheet` (gebucht/gebraucht/ungenutzt, Vorschlag vorgewählt,
  „Beibehalten"/„Übernehmen") vor dem Folgetermin. `continueAfterBalance()`,
  `continueAfterDirectOffer()` und `offerDirectTreatment()` prüfen asynchron
  (`ensureExtraTimeDecision`/`ensureExtraTimeReview`) und laufen nach `extraTimeDismissed()`
  aus `onDismiss` weiter — dieselbe Blatt-Ketten-Regel wie oben. Der Slot-Finder zeigt die
  Frage als Inline-Karte (`ExtraTimeDecisionContent(inline: true)`) statt der Vorschläge, solange
  `BookingFinderModel.extraTime` gesetzt ist, und lädt nach dem Speichern die Leistungen neu. Die
  Karte „Extrazeiten" der Kundenakte zeigt den Verlauf (`ClientExtraTimeHistoryEntry`).
  Snapshots `extra-time-decision`/`extra-time-review` (iPhone und iPad, `ExtraTimeSnapshotTests`).
  Nach der Buchung beendet die App den Beratungstermin selbst (Kasse → Notiz → PAID, Folgetermin-Frage
  entfällt) und öffnet den neuen Behandlungstermin mit `autoStart` (`container.openAppointment`).
  Kasse: roter Vollbild-Schirm mit Betrag, Zusatz-Service-Hinweis, „wird kassiert" oder
  Nicht-Kassierung mit Pflicht-Begründung (`payment-waiver`, in die Notiz vorbefüllt) — Stand wie
  im Web. Minderjährige: Badges „Minderjährig (Alter)" / „Geburtsdatum fehlt" an der Kundin-Karte,
  `requires_minor`-Formulare in der Kette, Einstellungszettel gesperrt bis zur Erlaubnis.
  Test: `AppointmentDetailLayoutTest::test_native_terminansicht_bekommt_eingebettete_modi`.
- **Lokaler Prüfstand:** MAMPs php-cgi stürzte bei Phorest-Aufrufen mit dem objc-Fork-Safety-Abort
  ab („incomplete headers", 500) — behoben per `-initial-env OBJC_DISABLE_INITIALIZE_FORK_SAFETY=YES`
  an der `FastCgiServer`-Zeile in `/Applications/MAMP/conf/apache/httpd.conf`. Der lokale Hub ruft
  die **echte Phorest-API** — in Tests nie Check-in/Beenden/Buchen auslösen.

### Qualitätskontrolle in der Terminansicht (seit 02.11.2026)

Eigene Session-Kachel „Qualitätskontrolle“ (`tile-quality-check`) bei gebuchter QK-Leistung oder sobald
Befunde da sind (`AppointmentDetailModel.qualityCheckTileVisible`, Muster `quality_check_pattern` aus
`treated-zones`); ohne gebuchte QK über „Qualitätskontrolle erfassen“ im Kopf des nativen Zettels
(`TreatmentSettingsPane(onQualityCheck:)`). Ansicht `.qualityCheck` mit `QualityCheckPane`
(`ios/glatttHub/AppointmentView/QualityCheckView.swift`) — Entwurf 1 „Grafik und Befund-Karten“:
iPhone gestapelt, iPad Grafik links und Karten rechts. Zonen über die Grafik (`QualityCheckGraphic`,
Treffer über `BodyZoneCatalog.hit`), das Menü „Zone wählen“ (auch für VoiceOver) oder frei benannt
(`BodyZoneCatalog.customKey`). `QualityCheckModel` legt beim Antippen sofort den Befund an (Fotos
brauchen die ID), speichert den Kommentar nach 1,2 s Pause oder beim Verlassen des Felds, lädt Fotos
über Kamera oder Mediathek (bis zehn auf einmal, JPEG ≤ 2000 px wie der Zettel). Endpunkte wie im Web
(Wiki `TREATMENT-SETTINGS.md`, Abschnitt „Qualitätskontrolle“). Kundenakte: `QualityCheckHistoryCard`
oben im Reiter „Behandlung“, auch ohne Einstellungszettel. Im Zonen-Formular zeigt ein Hinweis den
letzten QK-Befund der Zone (`qualityFindings`, PHP liefert ein leeres Objekt als `[]`).

**Körperskizze im Dunkelmodus:** Die Skizze ist schwarz gezeichnet — hinter ihr liegt im Dunkelmodus
eine helle Fläche `#efefef` wie im Web (`BodyZoneSurface`), für QK und nativen Zettel
(Rückmeldung Jan, 02.11.2026: Umrandung und Skizze dunkel auf dunkel).

Snapshot-Test `QualityCheckSnapshotTests` (iPhone/iPad hell/dunkel, leerer Stand, Verlaufskarte),
Bilder für App 3.

### Upselling in der Terminansicht (seit 25.10.2026)

Knopf „Upselling“ neben „Verlegen“ (nur mit `can_upsell` = Recht `sell_upselling`) öffnet
`UpsellingSheet` (`AppointmentView/UpsellingSheet.swift`, Entwurf 2 „Vorher/Nachher“, abgestimmt
über die Web-Entwurfsseite mit iPhone- und iPad-Fassung). Dieselben Endpunkte wie das Web
(`hub/upselling/context` + `quote`), die App rechnet nichts selbst. Auf dem iPad stehen „Heute“ und
„Neu“ nebeneinander, auf dem iPhone untereinander; Formblatt-Größe ab iOS 18. Die Weg-Umschaltung
ist bewusst kein `Picker(.segmented)` — der rendert im Snapshot nicht (Klickanleitung).
„Behandlungsvertrag öffnen“ legt die Auswahl ab, das Blatt schließt, und **aus `onDismiss`**
startet der eingebettete Behandlungsvertrag mit `?upselling=<JSON>` (ohne `form=`); die
Web-Terminansicht übernimmt die Auswahl wie aus dem Web-Fenster. Fehlt die Kundeninformation,
führt die Formularliste zuerst dorthin. Snapshot-Test `UpsellingSnapshotTests` (Ersetzen und
Zusatzvertrag, iPhone/iPad, hell/dunkel). Technik: Wiki `UPSELLING.md`.

**Ohne Termin aus der Kundenübersicht (seit 27.12.2026):** Knopf „Upselling“ in der Aktionszeile
(`ClientDetailView`, id `client-upselling`), dasselbe `UpsellingSheet`; aus `onDismiss` öffnet
`UpsellingFormsView` als Vollbild die Schrittfolge des Hubs (`UpsellingModel.signingPath` →
`/hub/upselling/unterlagen?…&shell=native`). „Fertig“ meldet die Bridge als `formEvent` „closed“ —
`bridge.js` reicht die Ereignisse dafür auch auf Seiten mit `[data-form-flow]` durch. Danach lädt die
Übersicht frisch.

### iPad: native Seitenleiste und Start-Raster (seit 22.09.2026)

**Für Endanwender:** Auf dem iPad ersetzt die App das Menü des Hubs. Im Querformat steht die
Leiste fest links (Start · Termine · Kunden · Chat · Berichte in der Reihenfolge der Web-Sidebar,
darunter die Gruppen Verkauf/Finanzen/Team/Betrieb/System — immer nur eine offen; oben Standort,
Suche, Mitteilungen, unten Profil,
Admin, Abmelden). Im Hochformat bleibt eine schmale Symbol-Spalte; Logo, „Mehr" oder Profil
öffnen die volle Leiste als Überlagerung. Die Startseite ist wie am iPhone nativ, auf dem iPad
als Raster: Kennzahlen als Streifen über die volle Breite, die Bausteine der Admin-Reihenfolge
als Kacheln (Chart breit, Karten schmal, Schnellzugriff als Zeile); im Hochformat ein Zweier-Raster.

**Für Entwickler:**

- **Entscheidung (Jan, 22.09.2026, Entwürfe im Browser):** Menü-Konzept 1 „Seitenleiste" (statt
  Symbol-Leiste + Panel oder schwebenden iPadOS-18-Tabs) und Startseiten-Layout A „Raster".
- **Hülle:** `RootView` zeigt auf dem iPad (`userInterfaceIdiom == .pad`, Hub-Modus)
  `PadShellView` statt `TabBarHost`; auf dem iPhone bleibt die Tab-Leiste. `PadShellView` legt
  `PadSidebar` (250 pt quer · 76 pt Symbol-Spalte hoch + 290 pt Überlagerung) neben denselben
  `HubTabBarController` (`TabBarHost(hidesTabBar: true)` → `tabBarAlwaysHidden`): native Tabs,
  WebView je Tab, Mehr-Pool und Detailseiten laufen unverändert; die Leiste ruft `selectTab` bzw.
  `navigate(toPath:)`. Die Leiste erscheint nur bei `isReady && navigation != nil` — davor
  decken Ladeschirm/Login alles ab (Regel „Sichtbarkeit nur aus Zustand").
- **Hauptpunkte der Leiste (seit 11.10.2026):** `GET /api/app/navigation` liefert neben `tabs`
  (höchstens vier, iPhone-Leiste) das Feld `sidebar` — alle erlaubten Hauptpunkte in der
  Reihenfolge der Web-Sidebar (`MobileNavigation::SIDEBAR_ORDER`: Start · Termine · Kunden ·
  Chat · Berichte). `PadSidebar` zeigt `NavigationModel.sidebarItems` und lässt die Gruppe
  „Schnellzugriff" weg, soweit ihre Einträge oben stehen (`sidebarGroups`); ein Hauptpunkt ohne
  Tab (Kunden) öffnet über `navigate(toPath:)` und markiert sich wie ein Mehr-Eintrag. Ältere
  Hub-Stände ohne `sidebar` zeigen die Tabs. Das Mehr-Menü des iPhones behält Kunden im
  Schnellzugriff (`tabs` + Gruppe `quick`). Der Seitenleisten-Snapshot rastert im echten
  Fenster — `ImageRenderer` ließ den `ScrollView` weg, das Bild der Klickanleitung war leer.
- **Markierung aus Zustand:** `HubTabBarController.onSelectedKeyChanged` (Override von
  `selectedViewController`) spiegelt `selectedKey` nach `AppState.activeTabKey`; die Leiste
  markiert Haupttabs daraus und Gruppen-Einträge nur im Mehr-Pool (`activeTabKey == "more"`) über
  `currentPath`. Der Start-Wert wird beim Anlegen des Controllers gesetzt — sonst blieb ein
  alter Web-Pfad markiert.
- **Vollfläche & Ränder (seit 21.09.2026):** Die Terminansicht verlangt auf dem iPad das ganze
  Fenster — `AppointmentDetailView` zählt `AppState.padFullscreenDepth` hoch/runter (Zähler, weil
  „Direkt behandeln" die nächste Ansicht öffnet, bevor die alte verschwindet), `PadShellView`
  blendet die Leiste dann aus. Verschachtelte Scroller (Cockpit im GeometryReader, Listen unter
  einer Kopfzeile) bekommen `scrollsUnderSafeArea()` (`HubComponents.swift`): Inhalt läuft unter
  Statusleiste/Home-Indicator durch statt hart am Safe-Area-Rand zu enden.
- **Weicher Übergang unter dem Seitenkopf (ab Build 162):** `scrollsUnderSafeArea()` blendet den Inhalt auch unter einem
  eigenen Seitenkopf aus (`SoftEdgeUnderBar` + `TopContentFade`, 28 pt in `HubColor.page`), sobald gescrollt ist —
  ab iOS 18, davor bleibt die Kante. `fadeLimit` verschiebt den Beginn, wenn über dem Inhalt noch mitlaufende Zeilen
  stehen. Seiten bauen keinen eigenen Verlauf.
- **Zeilen als Knopf:** `.buttonStyle(.fullRow)` statt `.plain`, sobald die Zeile leere Fläche hat (`Spacer`) — `.plain`
  reagiert nur auf Gezeichnetes. In Listen gehört der Zeilenrand mit `listRowInsets(EdgeInsets())` + eigenem Innenabstand
  dazu. `IosFullRowButtonConventionTest` wacht.
- **Zahlenfelder:** `.numberPad` zeigt auf dem iPad die volle Tastatur im Ziffern-Layout. Der
  Einstellungszettel nutzt deshalb `NumericKeypadField` — ein `UITextField` mit eigener
  `inputView` (0–9, ⌫, Fertig); für Ganzzahl-Felder nativer Seiten immer diese Komponente.
- **Erscheinung (seit 21.09.2026):** hell wie eine iPadOS-Seitenleiste (getöntes Grau, dunkle
  Schrift), dunkel im Blaugrau des Entwurfs — `PadSidebar.background`/`ink`/`rowBg` sind
  adaptive `UIColor`-Farben. Fenstergrund ist der Inhaltsgrund (`systemGroupedBackground`), nur
  die Leiste selbst ist getönt; die getönte Leiste als Fenstergrund legte dunkle Bänder unter
  Statusleiste und Fuß über die volle Breite. Snapshots `pad-sidebar-full`, `-full-dark`, `-rail`.
- **Werkzeuge der Leiste (seit 22.09.2026):** Standort und Mitteilungen sind **Popover am
  jeweiligen Knopf** (`PadBranchPopover`/`PadNotificationsPopover` um `BranchPickerView`/
  `NotificationsView`, auch an der Glocke der Symbol-Spalte), die Lupe (und ⌘F) öffnet die
  **App-interne Spotlight-Suche** `PadSearchOverlay`: schwebendes Fenster über dem Inhalt mit
  großem Suchfeld, Treffer gruppiert (`GET /hub/search`, erst lokal, dann Phorest — Logik in
  `HubSearchModel`, geteilt mit dem Mehr-Sheet), Enter öffnet den ersten Treffer, Esc/Tipp daneben
  schließt (`AppState.showPadSearch`). Das iPhone-Mehr-Sheet erschien vorher für alle drei und
  passte nicht auf das iPad. Die Abmelden-Rückfrage hängt als Popover am Abmelden-Knopf (ein
  `confirmationDialog` an der ganzen Leiste zeigte mitten ins Bild). Profilfoto in Leiste und
  Mehr-Sheet über `HubAvatarView` (`HubSession.imageData`, mit Hub-Cookies — `AsyncImage` hat
  hinter IAP keine und zeigte nie ein Bild), je URL zwischengespeichert. **Fallstrick Material:**
  im Suchfenster (`.regularMaterial`) werden hierarchische Stile (`.secondary`, `.tertiary`)
  vibrant und verschwinden auf dunklem Grund — Gruppen-Überschriften und Untertitel (Kundennummer,
  Kundenname) waren deshalb unsichtbar; dort nur konkrete Farben (`Color(uiColor: .secondaryLabel)`).
- **Flächen im Dunkelmodus (22.09.2026):** native Seiten nutzen `HubColor.page`/`HubColor.card`
  (Assets `HubBackground` #f8fafc/#1e293b, `HubCard` weiß/#151e2e) statt `systemGroupedBackground`
  — Schwarz wirkte fremd neben der Slate-Web-App. Web-Seiten unter `body.ios-native-menu` bekommen
  schmalere Innenabstände (Wrapper 0,5 rem oben, Inhalt 1 rem seitlich, ≥ 1024 px `padding-top`
  0,5 rem) wie die nativen Seiten. Kundenübersicht: Name + Kundennummer kleben in der Kopfzeile,
  sobald die Kopfkarte weggescrollt ist (`HeroBottomKey`). Skeleton-Lauflicht phasenversetzt nach
  Bildschirmposition (`Shimmer`), nicht mehr in allen Zeilen an derselben Stelle.
- **Tab-Wechsel nach einem Web-Haupttab (22.09.2026):** Ein nativer Tab an der Wurzel gibt
  Bridge-Ziel und Pfad an die Hülle zurück (`activateShellForNativeRoot`), und `syncSelection`
  ignoriert Pfade, solange eine native Wurzel sichtbar ist (`nativeRootVisible`). Vorher blieb das
  Berichte-WebView „aktiv": sein Pfad hielt die Markierung auf Berichten, und jede URL-Änderung der
  Seite holte den Tab zurück — von Berichten kam man nicht zu Start/Termine/Kunden, von Forderungen
  (kein Haupttab-Pfad) schon. `HubTabBarControllerTests.testNativeRootTabIsNotStolenByBackgroundWebPath`.
- **Widget-Token abgelehnt (401):** Cockpit, Terminseite und Kundenliste sprechen die
  Bearer-API. Kennt der Hub das Gerät nicht mehr (Staging-DB-Kopie, Gerät im Profil entfernt),
  verwirft `WidgetAPI.onUnauthorized` → `AppContainer.recoverWidgetToken()` den Token, registriert
  das Gerät neu (single-flight, höchstens alle 30 s) und wiederholt die Anfrage einmal — vorher
  blieben die Seiten mit „konnten nicht geladen werden" leer, weil `ensureWidgetToken` den toten
  Token im Schlüsselbund für gültig hielt.
- **Web ohne Hub-Menü:** `bridge.js` bekommt `__NATIVE_MENU__` (iPad, nicht Kiosk) und setzt
  `body.ios-native-menu`; das Theme blendet `#sidebar` aus, setzt `.main-content-area` auf
  `margin-left: 0` und rückt glatttBert-Dock/Begrüßung nach links. Standort-/Mitteilungs-Panels
  der (unsichtbaren) Web-Sidebar bleiben per Bridge nutzbar. Der Start-Tab lädt jetzt auch auf
  dem iPad die Hülle `/hub/app-shell` (vorher der volle Hub).
  Hinweis: Auf dem 11"-iPad bleiben den Web-Seiten quer 960 pt — sie rendern damit ihr
  Tablet-Layout (< 1024 px, wie im Hochformat), nicht das Desktop-Layout.
- **Start-Raster:** `CockpitSections` mit `padGrid`/`sizeClass == .regular` packt die Bausteine
  gierig in Zeilen (`pack(_:columns:)`: 6 Spalten ab 900 pt, sonst 4; Heute-Streifen, Kennzahlen
  und Schnellzugriff volle Breite, Chart 4/6, alle anderen 2/6 bzw. 2/4). Die Breite kommt vom
  äußeren `GeometryReader` in `CockpitContent` — nie aus der eigenen Inhaltsbreite (die
  schrumpft nach dem Einblenden der Leiste nicht mit). Kennzahlen-Kacheln füllen ihre Spalte
  (`KpiTile(flexible:)`), das Logo im Kopf entfällt auf dem iPad (steht in der Leiste).
- **Tests:** `PadShellSnapshotTests` (Leiste voll/Symbol-Spalte, Auswahl → Zustand,
  Tab-Leiste verborgen), `CockpitSnapshotTests` (`cockpit-ipad-land/-port`, `testPadGridPacking`),
  UI-Test `testIpadShell` (Kaltstart-Bildfolge quer, Leiste → Termine → Verkauf/Verträge ohne
  Web-Sidebar → Start, Hochformat: Symbol-Spalte, Überlagerung, Termine). Kaltstart 22.09.2026:
  Ladeschirm → Leiste + Cockpit-Skeleton → Daten, keine Web-Hülle sichtbar.
- **Dateien:** `Navigation/PadShell.swift`, `Navigation/TabBarHost.swift`,
  `Navigation/HubTabBarController.swift`, `Screens/RootView.swift`, `Start/CockpitView.swift`,
  `Bridge/NativeBridge.swift`, `Resources/bridge.js`, Theme `body.ios-app.ios-native-menu`.

### Native Laser-Wartung und Bonus-Board (seit 23.09.2026)

Zwei weitere Bereiche laufen nativ — mit **denselben Endpunkten und Regeln** wie das Web,
keine zweite Logik im Backend:

- **Laser-Wartung** (`ios/glatttHub/Laser/`): `LaserListView` (alle Geräte mit Standort, Status,
  Fälligkeit der Wochenwartung, Entwurfs-Schritt; `GET hub/laser/api/lasers`) und der
  Wartungs-Assistent `LaserMaintenanceView` — vier Schritte wie das Web-Fenster (Countdown, Laser
  mit acht Foto-Kacheln, vier Anbauteile mit Zustand/Impulsen/Skintel-Tests/Fotos, Lager &
  Abschluss). iPad: Schritte als Seitenleiste links, Inhalt rechts; iPhone: Schrittzeile oben.
  Der Countdown zählt lokal, **ob die fünf Minuten um sind, entscheidet der Server**
  (`countdown/complete` antwortet 422 mit Reststand); solange er läuft, bleibt der Bildschirm an
  (`isIdleTimerDisabled`). Fotos: Kamera oder Fotos-Mediathek je Kachel, sofort in die
  Entwurfs-Ablage (`POST …/photos/{slot}`), Vorschau über die Hub-Sitzung. Der Entwurf ist
  derselbe wie im Web (`laser_maintenance_drafts`) — Web begonnen, App fortgesetzt, oder umgekehrt.
  Einstiege: Schnellzugriff „Laser-Wartung" im Cockpit (Recht `perform_laser_maintenance`,
  Aktion `laser`), Web-Knopf „Wartung durchführen" der Geräteseite (Bridge fängt das Alpine-Ereignis
  `open-maintenance-wizard` in der Capture-Phase ab → `openLaserMaintenance`), nach dem Abschluss
  `glattt:laser-maintenance-saved` → die Web-Seite lädt neu. Geräte-Detail, Reparaturen und Reports
  bleiben Web. Details: `LASER-MODUL.md`, Abschnitt „Wartungsassistent".
- **Bonus-Board** (`ios/glatttHub/Bonus/`): `BonusBoardModel` (Port von `bonus-board.js`) +
  `BonusBoardView` — Mitarbeiterinnen-Sicht (Zusammenfassung, Challenges, Ziel-Karten mit Balken
  und Zielmarke, Team-Karte, Celebration-Banner mit Konfetti) und Management-Sicht (Institute vs.
  Minimalziele, Boni je Mitarbeiterin gruppiert nach Institut mit aufklappbaren Zielen, offene
  Widerrufe, CSV/PDF über das Teilen-Blatt), Monatswahl, Umschalter „Mein Board / Management bzw.
  Mein Institut" (Rechte kommen jetzt mit der `data`-Antwort: `can_switch_view`, `can_manage`,
  `can_manage_reviews`, `scope`). Google-Bewertungen sind seit 27.09.2026 nativ, die Verwaltung seit 28.09.2026 (Abschnitt „Native Bonus-Verwaltung“).
  **glatttolympia (seit 02.11.2026):** `BonusOlympiadView.swift` zeigt oben auf dem Board den
  Medaillenspiegel (fix fett, Zwischenstand „+N“) und die Disziplin-Kacheln (iPhone zwei, iPad drei
  Spalten als Reihen — kein LazyVGrid, damit die Snapshots rastern); ein Tipp klappt die Rangliste unter
  der Reihe auf, entschiedene Disziplinen tragen Podest und Pille „Entschieden“. Die Jury-Wertung ist
  ein Blatt (`BonusJurySheet`: Reihenfolge-Liste, oben = Platz 1, Pfeile oder Ziehen, eine Notiz, `POST hub/bonus/olympiade/{rule}/jury`), sichtbar mit
  `can_judge` aus der Board-Antwort. Texte sind der Port der `olymp*`-Helfer aus `bonus-board.js`
  (`BonusBoardSnapshotTests.testHelpers`). Siehe `BONUS-BOARD.md`, Abschnitt „glatttolympia“.
  **Startseite:** Abschnitt `olympiad` (`CockpitOlympiadCard.swift`, volle Breite): Medaillenspiegel mit
  eigenem Team, „Gold in Reichweite“, Gesamtwertung — aus `GET /api/app/start` (`olympiad`, Daten des
  Kachel-Endpunkts); fehlt still ohne Olympiade im Monat. Tipp öffnet das Bonus-Board.
- **Native Mehr-Seiten** (`Bonus/NativeMorePage.swift`): Pfade, die die App selbst rendert statt sie im
  Pool-WebView zu laden — Erkennung an genau dem Pfad (`/hub/bonus`; Unterseiten bleiben Web).
  `AppContainer.open()` und der `WebCoordinator` (harte Navigationen) leiten dorthin,
  `bridge.js` fängt `alpine:navigate` und Link-Klicks (`openPage`). Mit Tab-Leiste hängt
  `HubTabBarController.selectMoreNative()` einen `UIHostingController` über das Pool-WebView des
  Mehr-Tabs (`HubTabPlaceholderController.setMoreNative`); die Hülle wird aktiviert, `currentPath`
  auf den Seitenpfad gesetzt — die iPad-Seitenleiste markiert damit den Menüpunkt, das nächste
  Web-Ziel räumt die Seite über `setWebView()` ab. Ohne Tab-Leiste (Kiosk) als Vollbild
  (`presentedMorePage`). Neue native Mehr-Seite = Fall in `NativeMorePage` + Pfad in
  `NATIVE_PAGES` der Bridge.
- **Nie die Web-Fassung einer nativen Seite (seit 27.12.2026).** Zwei Lücken sind geschlossen:
  (1) `bridge.js` kannte Laser-Akten, Haupttabs, Kundenübersicht, Berichte und den Etikett-Link
  `/i/{code}` nicht und warf bei Inventar und Gutscheinen die Abfrage weg. Listen: `NATIVE_PAGES`,
  `NATIVE_PATTERNS`, `NATIVE_WITH_QUERY`, `NATIVE_TABS`, `NATIVE_TAB_PATTERNS` (die beiden letzten
  gelten nicht in eingebetteten Blättern). (2) Öffnete ein Push oder Link die App, bevor das Menü da
  war, lud `AppContainer.open()` das Ziel ins Hüllen-WebView. Jetzt wartet **jedes** Ziel in
  `pendingURL`, bis die Tab-Leiste steht (`waitsForNavigation`).
  Lädt die App selbst eine Web-Seite, setzt `WebViewStore.navigate` `window.__glatttAppNavigates`,
  damit die Bridge sie nicht zurückgibt (Schleife). `?view=web` und `?shell=native` bleiben Web.
  `NativeLinkCoverageTests` führt `bridge.js` in einem WebView aus und bricht, wenn ein Pfad aus
  `NativeMorePage` oder `ReportPageModel.nativePages` fehlt.
- **Gemeinsame Bausteine:** `HubSession.jsonBody()` liefert Status **und** Körper auch bei 422
  (Feldfehler des Assistenten), `FixedGrid` (Raster ohne Lazy-Stack, damit der ImageRenderer der
  Snapshot-Tests etwas sieht), `NumberField`/`NumericKeypadField` aus dem Einstellungszettel.
- **Tests:** `MaintenanceApiTest` (Hub), `BonusBoardSnapshotTests` (Helfer + Snapshots),
  UI-Tests `testIpadLaserMaintenance` (braucht einen vorbereiteten Entwurf mit abgeschlossenem
  Countdown, Rezept im Test) und `testIpadBonusBoard` im Schema „glatttHub UI".

### Native Laser-Seite: Raum-Sicht, Werkbank, Geräteakte (Mehr-Seite, seit 26.09.2026 — Nachzug 3)

**Entscheidung (Jan, 26.09.2026):** Aus drei Entwürfen (Geräteakte, Raum-Sicht, Werkbank — Artefakt
„Laser im Institut“, erstmals mit iPad-Rahmen je Entwurf) die Empfehlung: **Entwurf 2 „Raum-Sicht“**
als Einstieg, die **Geräteakte aus Entwurf 1** als Detail und die **Werkbank aus Entwurf 3** als Sicht
„Alle“. Begründung: Der Alltag im Institut beginnt beim Raum, nicht bei der Seriennummer; das iPad
kennt seinen Standort; das Büro braucht die Fallliste über alle Institute.

`/hub/laser` ist `NativeMorePage.laser` (`ios/glatttHub/Laser/LaserHomeView.swift`,
`LaserHomeModel.swift`, `LaserAppModels.swift`); Geräte- und Teile-Seiten sind `LaserTarget`
(`/hub/laser/devices/{sn}[#reiter]`, `/hub/laser/components/{sn}`, `/hub/laser/attachments/{sn}`)
und öffnen `LaserDetailView.swift` — aus Raum-Karte, Aufgabe, Web-Link (WebCoordinator fängt sie ab),
Push oder Universal Link (`AppContainer.openLaser`). Die Vectus-Grafik (`VectusGraphic`, Asset
`Vectus`) hat fünf tippbare Bereiche wie die klickbare Grafik der Web-Geräteliste. Tippfläche und
Bedienungshilfen-Kennung (`laser-zone-<bereich>`) werden **vor** dem `.offset` gesetzt — dahinter
nähme `.contentShape` den unversetzten Rahmen, alle Bereiche lägen oben links übereinander und ein
Tipp auf „Handstück“ träfe die Bottom-Unit (TestFlight-Befund 195, 29.09.2026; Wissen
`swiftui-offset-vor-contentshape`, UI-Test `LaserAppUITests/testLaserScreens`). Power Supply zählt
wie im Hub (`KomponentenTyp::parentTyp()`) zur Top-Unit, die Pumpe zur Bottom-Unit.

- **Raum-Sicht:** Institutswahl als Chips (Vorwahl = Standortfilter der App, `AppState.selectedBranch`;
  „Alle“ und Zentrallager dahinter), je Raum eine Karte mit dem Laser (Wartung „KW 39 erledigt/fällig“,
  Handstück-Impulse, Anbauteile beobachten, Fehler offen, Reparatur läuft, nächste STK), Lagerorte mit
  Ersatzteilen und Beständen; Tipp auf die Grafik zeigt die Teile des Bereichs als Popover. **iPad:**
  Räume links (420 pt), rechts „Heute in …“ (Aufgaben mit Knopf: Wartung startet den Assistenten,
  Fehler/STK/Reparatur öffnen die Akte im Reiter, Material die Web-Bestandsseite), „Zuletzt hier“ und
  die Wartungstreue der letzten 13 Wochen — oder die Akte, sobald ein Gerät gewählt ist. **iPhone:**
  Aufgaben oben, Räume darunter, Akte gepusht.
- **Werkbank („Alle“):** vier Kennzahlen (`StatTile`), alle offenen Fälle über alle Institute mit
  Institutskürzel, Kurzberichte (Reparaturkosten je Gerät, Wartungstreue je Institut, Asset-Wert,
  Fehler, Defekte) und die sechs Web-Berichte als Links.
- **Geräteakte:** Kopf mit Grafik, Werkzeugleiste (Wartung starten/fortsetzen → `LaserMaintenanceView`,
  Störung → `LaserErrorView`, Reparatur, STK, Behörde), acht Reiter wie das Web (Übersicht mit
  Kennzahlen-Streifen, Teile mit großer Grafik und Bereichsfilter, Wartungen, Reparaturen mit
  Versenden/Rückkehr, Fehler, Historie, Anschaffung, STK & Behörde). Teile-Akte mit Stammdaten,
  Wartungen, Reparaturen, Verlauf und Standortbewegungen.
- **Schreibblätter** (`LaserActionSheets.swift`, Recht `manage_laser_repairs`): Reparatur anlegen
  (Teil des Lasers + Defekt), versenden (Datum, Dienstleister, Sendung, Kostenvoranschlag), Rückkehr
  verbuchen (Ergebnis, Kosten, **Rechnung Pflicht**), STK (nächste Fälligkeit +1 Jahr vorbelegt,
  Protokoll), Behördenanzeige (Nachweis). Dokumente aus Kamera, Fotos (HEIC → JPEG) oder Datei (PDF);
  Upload über `HubSession.upload(..., fields:)`.
- **Endpunkte** (`LaserAppService`, `LaserAppApiController`): `GET hub/laser/api/app/rooms?institute=`,
  `GET …/lasers/{id|sn}`, `GET …/parts/{sn}`, `POST …/lasers/{id}/repairs`, `POST …/repairs/{id}/ship`,
  `POST …/repairs/{id}/return`, `POST …/lasers/{id}/stk`, `POST …/lasers/{id}/authority`. Institute aus
  `LaserLocation.branch_id` über `AppBranchList`; Standorte ohne Institut = `zentrallager`. Offline:
  letzter Stand je Institut und je Akte im `OfflineStore` („Kein Netz · Stand HH:MM“).
- **Bleibt Web/eingebettet mit Begründung:** Inventarisieren (zwei Assistenten), Stammdaten,
  Verbrauchsmaterial, die sechs Berichte (Büro-Editoren, seltener als monatlich); Fehler-Status setzt
  nur das Web. Der Cockpit-Schnellzugriff „Laser-Wartung“ öffnet weiter die Wartungsliste.
- **Nachweis:** `LaserAppSnapshotTests` (Raum-Sicht, Werkbank, Akte, Teile, iPad-Split hell/dunkel →
  Bilder der Klickanleitung App 5), `LaserAppUITests` (Mehr → Laser → Raum → Akte → Reiter → „Alle“),
  `tests/Feature/Laser/LaserAppApiTest.php` (9 Tests: Räume, Werkbank, Akte, Teile, Reparatur-Kette
  mit Rechnung, STK/Behörde, Rechte).

- **Material & Sendungen (seit 27.12.2026):** iPhone als Zeile auf der Laser-Seite, die `/hub/laser/material`
  aufschiebt; iPad in der rechten Spalte (`LaserInstituteView`, `LaserInstituteModel`). Paket bestätigen
  („Alles angekommen“ / „Etwas fehlt“), Nachschub anfordern, loses Teil in die Zentrale geben. In der
  Geräteakte, Reiter Teile, steht „Ersatz auf Lager“ mit Vormerken. Im Wartungsassistenten fragt der
  Teiletausch „Wohin kommt das ausgebaute Teil?“. Der Paket-Link `/hub/laser?paket=S-…` öffnet das
  richtige Institut (`NativeMorePage.parcelCode`, `AppState.laserParcel`).
- **Prüfungen in der Wartung (seit 27.12.2026):** Seriennummern liest die Kamera vom Etikett, dem Code oder dem
  Display (Texterkennung auf dem Gerät), der Mensch bestätigt; eine andere Nummer führt in den Tausch. Zählerfragen
  erscheinen im Schritt selbst. Die App meldet `checks: 2`, ältere Stände bleiben ohne die neuen Pflichten.
- **Lebensweg** (`LaserPartJourneyCards`): Einbauten, Zustand und Reparaturen in der Teil-Akte des Laser-Moduls
  und in der Akte des Inventars, eine Ansicht für beide.
- **„Noch da?“** (`InventoryNoInfoCard`): im Inventar als eigene Liste, im Institut über „Bei euch im Institut“. „Brett
  prüfen“ meldet gesehene Teile beim Abschluss des Bretts mit (`via: shelf_check`). Der Web-Anker eines Links
  (`/hub/inventory#ungesehen`, `/hub/laser#material`) öffnet über `AppState.inventoryFocus`/`laserMaterial`
  dieselbe Liste (`InventoryDetail(webAnchor:)`).
- **Bauteil am Reparaturfall:** Menü an der Reparatur-Karte und im Blatt „Reparatur anlegen“.
- **Laser-Auswertung nativ** (`LaserReportCards.swift`, Muster „Wie im Hub“): Impulse, Fehlercodes, Reparaturkosten;
  als Dashboard-Kacheln auch Verbrauch, Lagerwert und Reichweite. Bilder: `LaserReportSnapshotTests`.
- **Wartungsprotokoll ansehen (seit 25.11.2026, Entwurf 1 „Protokoll-Blatt“):** Von drei Entwürfen
  (Protokoll-Blatt, Fotos zuerst, Liste und Protokoll nebeneinander — Artefakt „Wartungsprotokoll
  ansehen“) wählte Jan das Blatt. Tippen auf eine Wartung (Geräteakte → Wartungen, Teile-Akte, Kachel
  „letzte Wartung“, in der Raum-Sicht „Protokoll KW … ansehen“ an der Laser-Karte) öffnet
  `LaserProtocolSheet`: die vier Abschnitte des Assistenten, Fotos beim Abschnitt; ab 640 pt Breite
  (iPad, `presentationSizing(.page)` ab iOS 18) Werte links und Fotos rechts. Knöpfe zur Wartung davor
  und danach, PDF über `HubSession.download` + Quick Look. `LaserPhotoViewer` (Vollbild, wischen,
  Zoom) ist ein eigener Baustein. Endpunkt `GET hub/laser/api/app/protocols/{id}` — derselbe wie das
  Web-Modal; Fotos kommen verkleinert über die Hub-Sitzung (`ChatImageCache`, Platte + Speicher),
  nie als Original. Offline: einmal geöffnete Protokolle aus dem `OfflineStore`. Ältere Hubs senden
  `last_maintenance_id` nicht — dann fehlt nur der Direkteinstieg. Nachweis:
  `LaserAppSnapshotTests.testRenderLaserProtocol` (iPhone und iPad, hell/dunkel) und
  `testProtocolParsing`; Bilder `laser-protocol-*` in Klickanleitung App 5.

### Natives Inventar: Aufgaben zuerst (neu gebaut 27.12.2026)

Von drei Entwürfen (Canvas „Inventar in der App – drei Entwürfe“) wählte Jan Entwurf 1 „Aufgaben zuerst“ mit
dem Plus/Minus der Lagerliste aus Entwurf 3. Fachlogik und Endpunkte: [INVENTAR.md](INVENTAR.md).

- **Startseite** (`InventoryHome`): Scannen, „Zu erledigen“ aus `overview` (`InventoryTodo.list` — eine Zeile je
  Aufgabe, nur wenn es etwas zu tun gibt), Bereiche, Abläufe, zuletzt gebucht. Druckliste hinter dem
  Drucker-Symbol.
- **Listen** (`InventoryListScreen`): Lager, Laser-Teile, Einzelteile, Nachbestellen, liegt falsch, ohne Foto.
  Minus/Plus bucht am Stammplatz; `InventoryQuickStepper` sammelt Tipps zu einer Buchung und bietet
  „Rückgängig“. Entnahmen fragen einmal nach dem Institut und merken es sich („Entnahme für“).
- **Regalplan „Vor dem Regal“** (27.12.2026, Entwurf 1): Ein Regal füllt den Bildschirm, Brett 1 unten. Wischen oder die
  kleine Regal-Zeichnung wechselt das Regal, das iPad zeigt zwei nebeneinander. `ScrollViewReader` setzt das Startregal;
  `scrollPosition(id:)` allein ließ Zeichnung und Regal auseinanderlaufen.
- **Lager im Regalplan** (28.12.2026, TestFlight 414): Oben steht immer das Lager, auch wenn es nur eines gibt. Das Menü
  wechselt es und legt ein neues an; der Plan zeigt genau ein Lager.
- **Bauteil-Kacheln** (408): „Einzelteil“ beginnt mit den Bauteilen des Lasers (`InventoryPartGrid`), Endpunkt-Feld
  `part_type`. Ohne `laser_part_types[].item` (älterer Hub) bleibt das Formular wie bisher.
- **Aufteilen** (410): `InventorySplitSheet`, Einstieg in der Karte „Plätze“. „Gehört nach …“ prüft überall
  `InventoryItemRow.liesWrong(at:)`, nie den Stammplatz allein.
- **Artikelbilder** (409): `InventoryPhotoStore` lädt höchstens sechs Bilder zugleich, sichtbare Regale zuerst, bis zu drei
  Versuche, unabhängig von der Ansicht. Vorher fragte der Plan alle (rund 60) auf einen Schlag an; der Hub startete dafür
  weitere Instanzen, und deren erste Bilder kamen nach bis zu 47 Sekunden.
- **iPad:** Liste links, Akte rechts; Tippen in der Akte schiebt dort weiter.
- **Teil-Akte** (`InventoryUnitView`): ein Knopf je Vorgang (Umlagern, Vormerken/Freigeben, Losschicken,
  Defekt), Rest unter „Mehr“.
- **Scanner:** ein Blatt unter der Kamera, dessen Inhalt wechselt. Dazu Serien-Scan (viele Teile an einen
  Platz), Brett prüfen (was fehlt, was gehört nicht hierher) und Seriennummer vom Typenschild lesen
  (`InventoryScanModes.swift`, Texterkennung auf dem Gerät). `InventoryScanCode.serials` sortiert Daten,
  Hub-Codes und Wörter aus.
- **Blätter ohne Mindestgröße:** `.frame(minWidth:minHeight:)` schnitt auf dem iPhone „Abbrechen“ und
  „Sichern“ ab; nur `idealWidth`/`idealHeight` (`IosSheetSizeConventionTest`).
- **Nachweis:** `InventoryLogisticsTests` (Regeln und Bilder), `InventorySnapshotTests`, `InventoryUITests`.
  Kamera-Funktionen lassen sich nur am Gerät prüfen.

### Laser-Störung melden (seit 23.09.2026)

`ios/glatttHub/Laser/LaserErrorView.swift` — Schnellzugriff „Laser-Fehler" im Cockpit
(Recht `view_laser`) und aus der Geräteliste heraus. Dieselbe Wahrheit wie das
Web-Formular: `LaserErrorService` legt Eintrag, Historie und Medien an, die App spricht
`hub/laser/api/error-lasers`, `…/error-codes`, `…/errors` und `…/errors/{id}/media`.

**Die Meldung wird zuerst gespeichert, Anhänge danach einzeln nachgeschoben.** Reißt im
Institut das Netz ab, ist die Störung trotzdem erfasst — das ist wichtiger als ein
vollständiger Anhang. Was nicht durchging, benennt die App.

Drei Fallstricke, alle am 23.09.2026 aufgelaufen:

- **Fotos aus der Galerie sind HEIC.** Unverändert als `fehler-1.jpg` hochgeladen, weist
  `mimes:jpg,jpeg,png,mp4,mov,webm` sie ab — die Regel prüft den Inhalt, nicht den Namen.
  Die Kamera ging, weil `UIImage.jpegData()` echtes JPEG liefert. Bilder werden deshalb in
  `LaserErrorModel.attachment(from:index:)` **umgewandelt**; Videos behalten ihre echte
  Endung und ihren echten MIME-Typ aus `item.supportedContentTypes`. Dieselbe Falle steckt
  in jedem Web-Formular, das vom iPad bedient wird.
- **Kameraerlaubnis vor dem Öffnen einholen.** Beim allerersten Tipp legt iOS seine
  Rückfrage über die schon erscheinende Kamera und verwirft sie dabei: Die Kamera geht auf
  und sofort wieder zu, beim zweiten Mal läuft alles. `AVCaptureDevice.requestAccess`
  vorschalten.
- **Mehrere Anhänge.** `PhotosPicker` mit `maxSelectionCount: 10`; die Auswahl wird nach
  dem Einlesen geleert, sonst feuert `onChange` bei derselben Wahl nicht erneut.

Aufnahme von Foto **oder** Video über `MediaCameraPicker` (`mediaTypes` mit `.image` und
`.movie`, 60 s Obergrenze) — der `CameraPicker` der Einstellungszettel bleibt beim Bild.

### Fehler-Chat am Laserfehler (seit 15.11.2026, Entwurf 2)

Jan wählte am 15.11.2026 aus drei Entwürfen (iPhone + iPad) **Entwurf 2 „Chat-Raum mit angehefteter
Fehlerkarte“**: Das Gespräch ist ein normaler Raum des nativen Chats, kein eigener Bildschirm.

- **Push „Laser-Störung“** verlinkt `/hub/chat/raum/{id}` — öffnet schon mit älteren Builds den Raum
  (ohne Karte). Ohne Raum fällt er auf `/hub/laser/devices/{sn}#errors` zurück, das `LaserTarget(url:)`
  als Geräteakte mit Reiter Fehler öffnet.
- **Karte oben im Raum:** `LaserErrorPinCard` (`Laser/LaserErrorChat.swift`), eingehängt in
  `ChatRoomView`, sobald `room.subject.type == "laser_error"`. Lädt `GET hub/laser/api/errors/{id}/card`,
  neu bei jedem Vermerk `system` = `laser_error_*` (Schlüssel `reloadKey`). Knöpfe umbrechend
  (`FlowLayout`, kein seitliches Scrollen — Dynamic Type), ≥ 44 pt; Bauteil als `Menu`, „Behoben“ mit
  `confirmationDialog`. Im Snapshot ersetzt eine Beschriftung das `Menu` (ImageRenderer zeichnet es nicht).
- **Akten:** `LaserErrorLogRow` in Geräteakte (Reiter Fehler) und Teile-Akte („Fehler an diesem Bauteil“)
  mit Antworten-Zahl und letzter Antwort; Tipp → `POST …/errors/{id}/chat` (anlegen/beitreten) →
  `navigate(toPath:)`.
- **Melden:** `LaserErrorView` bietet „Bauteil (optional)“ aus `parts` der Geräteliste und nach dem
  Speichern „Zum Gespräch“.
- **Nachweis:** `LaserAppSnapshotTests.testRenderLaserErrorChat` (iPhone/iPad, hell/dunkel),
  `testLaserErrorChatParsing`; PHP `tests/Feature/Laser/LaserErrorChatTest.php`.

### Admin-Backend in der App (seit 23.09.2026)

Das Filament-Backend läuft als gewöhnliche Web-Seite, braucht aber drei Sonderregeln:

- **Es muss sich als App zu erkennen geben.** `AdminPanelProvider` hängt über `HEAD_END`
  ein `<meta name="glattthub-app">` ein — ohne das meldet `bridge.js` kein `ready` und die
  Seite blieb auf dem iPad leer.
- **Volle Breite auf dem iPad.** Das Backend bringt sein eigenes Menü mit; daneben noch die
  native Seitenleiste zu zeigen presst die Seite in den Rest der Breite und stellt zwei
  Menüs nebeneinander. `PadShellView.onAdminPage` blendet die Leiste auf Admin-Pfaden aus
  (Pfad aus `navigation.utilities.admin`).
- **Abstand oben und unten.** Die Seite läuft dann über die **volle Höhe**, also liegen
  Statusleiste und Home-Indicator über ihr. Die schwebende Menü-Karte startete bei 1 rem
  und rutschte darunter; die Regeln am Ende von `theme_glattt.css` (`body.ios-app.fi-body`)
  rechnen `var(--safe-area-*)` auf — nie `env()`, das ist in der App immer 0.

**Rückweg in den Hub:** Der Admin verlinkt „Zurück zum Hub" auf `route('hub.start')` — eine
Web-Adresse. Ohne Weiche lud dort die **Web-Fassung** der Startseite statt der nativen. Der
`WebCoordinator` bricht deshalb eine angeklickte Navigation ab, wenn das Ziel ein **nativer**
Tab ist (`opensNatively` → `AppContainer.isNativeTabPath`), und übergibt sie der App. Das
gilt für jeden Link im Hub, nicht nur für den Admin.

### Offline-Stände der nativen Seiten (seit 23.09.2026)

Reißt im Institut das WLAN ab, zeigen **Startseite, Terminliste, Kundenliste und
Kundenübersicht** den zuletzt geladenen Stand mit „Kein Netz · Stand 14:32 Uhr"
(`OfflineNotice`) statt einer Fehlermeldung — auch nach einem Neustart der App.

- **`OfflineStore`** (`ios/glatttHub/Offline/`) legt je Schlüssel eine JSON-Datei in
  `Application Support/offline` (vom iCloud-Backup ausgenommen). Jeder Stand trägt
  `savedAt` **und die E-Mail der Nutzerin**: Auf dem geteilten Institut-iPad sieht die
  Kollegin nie den Stand der Vorgängerin (`OfflineStore.owner`, gesetzt beim Laden der
  Navigation). **Abmelden löscht alles** (`AppContainer.logout()`), ein Nutzerwechsel
  ebenfalls; Stände älter als sieben Tage werden nicht mehr gezeigt.
- **Gesichert wird nur, was gelesen wird:** Cockpit je Standort (`start-<branch>`),
  der **heutige** Tag der Terminliste (`appointments-<branch>`), die erste Seite der
  Kundenliste ohne Suchbegriff (`clients-recent`) und jede geöffnete Kundenübersicht
  (`client-<id>`). Terminansicht, Einstellungszettel, Laser-Wartung und Bonus-Board
  bleiben bewusst live — ein veralteter Stand wäre dort gefährlich bzw. wertlos.
- **Ablauf:** Beim Laden wird zuerst der gesicherte Stand gezeigt (Kaltstart ohne Netz),
  dann die Anfrage gestellt. Erfolg → Stand sichern, Hinweis weg. Fehler → Hinweis mit
  Zeitstempel, Ziehen lädt erneut. Wer einen neuen Tag oder eine Suche ohne Netz öffnet,
  sieht weiter die gewohnte Fehlerkarte — dafür gibt es keinen Stand.
- **Die Hülle muss mit:** Ohne Netz lädt `/hub/app-shell` nicht, damit kommt nie `ready` — die
  App zeigte bis 23.09.2026 nur die Verbindungs-Fehlerseite, auch wenn Stände da waren. Deshalb
  wird die **Navigation** mitgesichert (`navigation`), und `AppContainer.enterOfflineShell()`
  (ausgelöst, sobald `state.isOffline` wird) setzt `isReady`, wenn die Sitzungs-Cookies noch
  stehen (`SessionMonitor.isAuthenticated()` liest nur den Cookie-Store, also offline nutzbar)
  **und** ein Stand vorliegt. `OfflineView` erscheint nur noch ohne Stand. Der `OfflineStore.owner`
  liegt dafür in den UserDefaults — sonst wüsste die App beim Kaltstart nicht, wessen Stände das sind.
- **Prüfstand:** Startargument `-glatttOffline` (`AppProbe.forcedOffline`, auch in
  `WidgetAPI.perform`) lässt jeden Hub-Aufruf scheitern; UI-Test `testOfflineFallback` lädt erst
  mit Netz und startet dann ohne (Bildbeweis `pad-offline-start.png`). Unit-Tests: `OfflineStoreTests`.

### Begleitetes Beratungsgespräch in der Terminansicht (seit 30.09.2026, erster Aufschlag)

Knopf „Begleitetes Beratungsgespräch“ (SF Symbol `tv`) in der nativen Terminansicht, nur wenn
`GET /hub/beratung/begleitet/check` einen Beratungstermin meldet (403 ohne Recht
`run_guided_consultation` → kein Knopf; erneute Prüfung, wenn zusammengeführte Services nachladen).
Raumauswahl als Popover am Knopf (iPhone: Blatt), offline-Räume gesperrt. Nach
`POST /hub/beratung/begleitet` öffnet der Presenter als `fullScreenCover` im kurzlebigen WebView
(`?shell=native`, Web-Sitzung). Navigiert die Seite zurück auf `/hub/appointment/{b}/{a}` („Termin“
oder Ende von „Beenden“), fängt `WebCoordinator` das ab (`HubWKWebView.onAppointmentPage`), schließt
den Rahmen und lädt die Terminansicht neu. Lädt der Presenter nicht (Fehler, HTTP ≥ 400, 15 s),
zeigt der Rahmen „Die Beratung konnte nicht geladen werden.“ mit „Erneut laden“ und „Schließen“.
Status laut `.github/app-abdeckung.json`: die Decks-Seite ist `geplant`, der Presenter ist bewusst
eingebettet (Formular-Engine im iframe). Technik: Wiki `BEGLEITETE-BERATUNG.md`.

### Titelleiste und Knöpfe: nur Apple (seit 29.12.2026, ab Build 164)

**Entscheidung Jan, 29.12.2026 (Referenz: Inventar):** Auf jeder Seite schrumpft die Überschrift beim Runterscrollen in die
Mitte und liegt auf Apples unscharfem Hintergrund; Knöpfe, Chips, Suche und Zurück kommen von Apple. Gilt für die Hub-App,
nicht für My glattt. Bis Build 163 brachte fast jede Seite einen eigenen Kopf, eigene Suchfelder und eigene Kapseln mit.

| Baustein (`Start/HubPage.swift`) | Wofür |
|---|---|
| `.hubPage("Titel") { Aktionen }` | Hauptseite: großer Titel, schrumpft beim Scrollen. `.detail` = von Anfang an klein in der Mitte |
| `HubBack`, `container.openLinked(.seite)` | Zurück, auch wenn eine andere Seite die Seite geöffnet hat |
| `.hubPage(name, .detail, subtitle: nummer)` | Akte: Name immer im Titel, Vertrags- oder Kundennummer klein darunter |
| `.hubSearch(prompt, text:)` | Apples Suchfeld in der Leiste, klappt beim Runterscrollen ein |
| `.hubStickyBar {}` | Zeile, die stehen bleibt: Datumszeile der Termine, Registerleiste einer Akte |
| `.hubButton(.primary / .secondary / .destructive)` | Gold für die eine Hauptaktion, Glas für den Rest, Rot für Löschen und Stornieren |
| `.hubChip(selected:)`, `HubStrip` | Filter-Chips und ihre wischbare Reihe |
| `BranchMenu`, `BranchBadge` | Standortwahl oben rechts; Kürzel weiß auf der Institutsfarbe in allen Listen |
| `HubStats` | Kennzahlen als Raster, nie am Rand abgeschnitten |
| `.hubBottomBar {}`, `HubActionBar`, `HubBarButton`, `HubBarMenu` | Aktionsleiste am unteren Rand, der Inhalt läuft unscharf darunter durch |

**Warum so:**

- Rechts stehen höchstens **zwei** Knöpfe. Mit dreien lässt iOS 26 den kleinen Titel links stehen.
- Filter und Kennzahlen scrollen weg, damit oben nur Titel, Knöpfe und Suche bleiben.
- Den Titel schaltet `hubPage` nach der Scrollposition selbst um: Apples eigenes Schrumpfen blieb nach schnellem Wischen
  auf vielen Seiten aus.
- `PageScrollTracker` entscheidet, wann der Titel wechselt: nur bei stehendem oberen Rand und mit Abstand zwischen Ein (16 pt)
  und Aus (2 pt). Während iOS das Suchfeld öffnet, schwankt der Abstand, ohne dass jemand scrollt.
- `hubStickyBar` nutzt `safeAreaInset`. Mit `safeAreaBar` zitterte die Datumszeile, weil deren Höhe dem Suchfeld ein Bild
  hinterherhinkte.
- **Aktionen einer Akte stehen überall an derselben Stelle:** Schritte am Vorgang unten (höchstens drei, der Rest unter
  „Mehr“), Stammdaten per Stift oben rechts, Öffnen, Kopieren und Löschen im Menü daneben, Anrufen und WhatsApp unter dem
  Namen der Kundin.
- Unter iOS 17 und 18 gibt es kein Glas, dort zeichnen dieselben Bausteine normale Apple-Knöpfe.
- Startseite: Das Foto bleibt. „Start“ erscheint erst beim Scrollen in der Mitte.
- Eigene Knöpfe bleiben nur, wo Apple nichts Passendes hat: PIN-Feld, Ziffernblöcke der Kasse, Anrufbildschirm,
  Körpergrafik, Blöcke der Zeitachse, Zeilen der iPad-Seitenleiste.

**Abgesichert:** `tests/Unit/IosNativeControlsConventionTest.php` (Titel, Zurück, Suche, gezeichnete Knöpfe, jede Mehr-Seite
mit `hubPage`; Ausnahmen mit Grund) und der Klicktest `PageChromeUITests`, der jede Seite öffnet, hochwischt und den Titel in
der Leiste erwartet. Anleitung zum Bauen: `.github/instructions/ios.instructions.md`, Abschnitt 3b.

### Jede neue Seite auch nativ — Bauplan (seit 25.09.2026)

**Entscheidung Jan, 25.09.2026:** Jede **neue Hub-Seite** wird **auch nativ für iPhone und iPad**
gebaut — im Design der bestehenden nativen Seiten und nach Apples Human Interface Guidelines. Eine
Seite, die in der App nur im WebView läuft, ist nicht fertig. Die Regel ist dreistufig:

| Stufe | Bedeutung | Beispiele |
|---|---|---|
| **nativ** (Standard) | Einstieg der Seite ist eine native Ansicht; einzelne Web-Detailseiten im nativen Tab sind erlaubt und werden benannt | Cockpit, Terminseite + Terminansicht, Kundenliste + Kundenübersicht, Laser-Wartung, Bonus-Board, Mitteilungen |
| **eingebettet** (nur mit Begründung) | Web-Blatt `?shell=native` in nativem Rahmen — ausschließlich für Editor-Engines, die es bewusst genau einmal gibt | Formular-Ausfüllen (`form-fill.js`), Livewire-Modal „Direkt behandeln" |
| **bestand** / **entfaellt** | Web-Seiten von vor der Regel (Nachzug offen) bzw. reine Verwaltung am Schreibtisch | seit 28.09.2026 keine Bestandsseite mehr; Formular-Editor, Bildschirme, Report-Mails, Audit, Conversion-Upload (entfaellt) |

**Warum:** Die App ist für die Institute die Hauptoberfläche geworden. Bis zum 25.09.2026 entstand
die native Fassung jeweils *nach* der Web-Seite — doppelte Arbeit mit Nacharbeiten (Terminansicht,
Laser, Bonus). Die Regel zieht die native Seite in den Bauplan jeder Seite, wie es 08/2026 mit den
Statistik-Karten und dem Eigenen Dashboard gemacht wurde: einmal definieren statt nachportieren.

**Abgesichert:** `tests/Unit/NativeAppCoverageTest.php` verlangt für jede Seite aus
`GlobalSearchService::PAGES` und jeden Bericht aus `ReportRegistry` einen Eintrag in
`.github/app-abdeckung.json` (Status, Swift-Dateien, Hinweis). `bestand` ist nur für die im Test
festgeschriebenen Alt-Seiten erlaubt — eine neue Seite kann nicht als Bestand durchrutschen. Die
Antwort auf einen roten Lauf ist nie, den Test zu lockern, sondern die Seite nativ zu bauen oder
bewusst mit `geplant` + Begründung zu vertagen.

**Schritt 0 — drei Varianten im Browser (Jan, 25.09.2026):** Vor dem ersten Swift-Code entstehen
drei Entwürfe als Artefakt (scrollbare Geräterahmen mit Beispieldaten, Plus/Minus, Aufwand,
Empfehlung). Jan wählt aus oder kombiniert, erst dann wird gebaut — für jede native Seite, auch
kleine. Vorbilder: Startseite (sechs Entwürfe), Login und iPad-Seitenleiste (je drei).

**Die fünf Schritte** (verbindlich in `.github/copilot-instructions.md`, ausgeführt mit
Komponentenkatalog in `.github/instructions/ios.instructions.md`):

1. **Endpunkt teilen, nicht doppeln.** Dieselben JSON-Endpunkte wie das Web über
   `HubSession.json()` (Web-Sitzung); ein eigener `/api/app/*`-Endpunkt nur, wenn das Web die Daten
   nicht braucht. Gleiches Recht wie das Routen-Gate, `BranchVisibility` + `allowed_branch_ids`,
   Cache nie je Nutzer außer bei nutzerspezifischen Daten, Swift-Felder optional, wo der Hub
   `null` liefern kann.
2. **Einhängen nach Ort:** Haupttab → `nativeFactories` über den Initializer von
   `HubTabBarController`; Detailseite → `nativeDetailFactories` + `detail_prefixes`; Mehr-Bereich →
   `NativeMorePage`; Ablauf → Sheet/`fullScreenCover` aus `AppState`. Web-Pfad in `bridge.js` und
   `WebCoordinator` abfangen, SF Symbol in `MobileNavigation::SYMBOLS`.
3. **Design aus dem Bestand:** `HubFont` (Lato, Dynamic Type), `HubColor` (Slate im Dunkelmodus),
   `CockpitCard`/`SectionTitle`/`StatTile`, Institutsfarben und Kürzel vom Server, `de_DE`, hell und
   dunkel, iPhone kompakt und iPad regulär, `scrollsUnderSafeArea()`, Skelett statt Spinner, kein
   Refresh-Timer.
4. **Apple-Vorgaben:** 44 pt Tippflächen, Dynamic Type, VoiceOver-Beschriftungen, Reduce Motion,
   Zurück per Wischen, `NumericKeypadField`, Popover am Knopf, Offline-Stand für lesende Seiten.
5. **Nachweis:** Snapshot-Test hell/dunkel für iPhone und iPad (liefert die Bilder der
   Klickanleitung), UI-Test, PHP-Feature-Test, Eintrag in `app-abdeckung.json`, Abschnitt hier +
   Zeile im App-Inventar, Deck in der Serie „App", TestFlight-Build mit Zeile in
   `ios/TESTFLIGHT-BEFUNDE.md`, Abnahme auf dem Gerät.

**Lebenszyklus:** Der Hub wird vor der App ausgeliefert — die Web-Seite bleibt für ältere Builds
lauffähig, Endpunkte rückwärtskompatibel, bis `IOS_APP_MIN_VERSION` steigt. Jedes Layout, das die
App lädt, trägt `<meta name="glattthub-app">`. Kiosk-iPads haben keine nativen Seiten.

### App-Inventar (Stand 27.09.2026)

Quelle ist `.github/app-abdeckung.json` im Hub-Repo (dort führend, hier die Lesefassung).

**Nachzug-Reihenfolge (Jan, 25.09.2026):** 1 Verträge (Liste + Vertragsübersicht nach dem
Kunden-Muster) · 2 Zufriedenheit · 3 Reisekosten (einreichen, dann Freigabe) · 4 App-Geräte
(Code ausstellen) · 5 Termin buchen (Slot-Suche) · 6 Berichte-Tab als eigenes Projekt. Forderungen,
Widerrufe, Gutscheine und Institute bleiben hinten, Google-Bewertungen bleibt Bestand. Die
Kiosk-Tageserfassung wird nicht nativ nachgebaut (läuft zu einem festen Datum aus).

| Seite | Stand | Was nativ ist / warum nicht |
|---|---|---|
| Start | nativ | Cockpit je Rolle, `GET /api/app/start`; iPad als Raster |
| glatttBert | nativ | Chat-Blatt von überall (Schnellzugriff, Mehr, Siri, ⌘K), `/api/app/bert/*`; seit 08.10.2026 |
| Termine | nativ | Terminseite + Terminansicht Stufen 1–4; Formular-Ausfüllen und „Direkt behandeln" eingebettet (Editor-Engine) |
| Kunden | nativ | Liste + Übersicht (`/api/app/clients`); seit 28.09.2026 alle neun Registerkarten nativ als Unterseiten mit Reiter-Leiste (iPad rechts neben der Übersicht), Kundeninfos bearbeiten, Superchat-Chat mit Vorlagen-Schublade |
| Benachrichtigungen | nativ | Mitteilungsliste im Mehr-Sheet / iPad-Popover, In-App-Banner |
| Kasse | nativ | Kassenabschluss (seit 29.09.2026): Monatsliste „Tag für Tag“, Zählen mit Waage und Ziffernblock, Scheine/Münzen als Bilder, iPad Liste + Tag; CSV-Export Web — Details [KASSE.md](KASSE.md) |
| Laser | nativ | Raum-Sicht des Instituts, Werkbank „Alle“, Geräteakte mit acht Reitern, Teile-Akte, Reparatur/STK/Behörde nativ, Wartungsassistent, Störung melden (seit 26.09.2026), Wartungsprotokoll mit Fotos ansehen (seit 25.11.2026), Material & Sendungen, Ersatz vormerken (seit 27.12.2026); Inventarisieren, Stammdaten, Verbrauchsmaterial, Berichte Web |
| Inventar | nativ | „Aufgaben zuerst“ (seit 27.12.2026): Zu erledigen, Lager mit Plus/Minus, Laser-Teile, Regalplan, Sendungen, Listen, Sets, Bestellungen, Inventur, Scanner mit Serien-Scan und Brett prüfen, Etikettendruck; Statistik-Karten Web |
| Bonus-Board | nativ | Mehr-Seite, beide Sichten, Export per Teilen-Blatt |
| Termin buchen | nativ | Slot-Finder als Detailseite im Termine-Tab: Kundin (seit 02.11.2026 mit „Letzte Behandlung vor …" aus `last_interval`, Abstand bis zum gewählten Tag in der Rückfrage), Institut, ab wann, Paket-Leistungen, seit 02.11.2026 Auffrischung neben FLEX (beide eingeklappt), im Verlegen-Modus Leistungen und Art aus `reschedule-context` (Beratung → Website-Slots ohne Tageskalender), Vorschläge je Tag, Rückfrage am Slot, iPad-Raster (seit 26.09.2026); Einstiege Plus in der Terminliste, Kundenübersicht, ⌘N; Folgetermin/Verlegen aus der Terminansicht bleiben im Blatt |
| Verträge | nativ | Liste + Vertragsseite mit vier Reitern (seit 25.09.2026); GoCardless/Ratenplan/Bearbeiten als Web-Blatt; Preislisten, Mappings Web; Freunde werben nativ (27.09.2026) |
| Gutscheine | nativ | Tresen-Suche (Seriennummer, Scan, Kundin), Gutscheinkarte mit Restwert/Gültigkeit/Kundin-Korrektur, neuer Gutschein, Guthaben-Karte in der Kundenübersicht (seit 26.09.2026); Bestand mit Kennzahlen bleibt Web |
| Reisekosten | nativ | Anspruchstage aus askDANTE, Assistent für neue Reisen (auch mehrtägig mit Tagen & Nächten, seit 27.09.2026), Reisekarte mit Live-Summe und fünf Abschnitten, Belege mit Kamera/Scanner, Einreichen/Zurückziehen/Löschen, Register Freigabe mit Berichtigen und Entscheidung (seit 26.09.2026), PDF-Beleg für die Steuerberatung ab genehmigt (seit 18.11.2026); Web-Freigabeseite bleibt Web |
| App-Geräte | nativ | Liste mit Suche, Chips, Kennzahlen, offene Codes und Geräte nach Institut; Code ausstellen in drei Schritten mit QR und Teilen-Blatt (AirDrop), Code zurückziehen, Gerät widerrufen im Steckbrief; iPad-Split, Ausstellen als Popover (seit 26.09.2026); Einlösen bleibt `EnrollmentSheet` |
| Personal + Lohnmonat | nativ | Personen aus dem askDANTE-Abbild mit Hub-Profilbild und Zeile „Was ansteht“ (seit 25.10.2026), Akte (Überblick, Vergütung, Zeit, Konto, Vorsorge — betriebliche Altersvorsorge mit Blatt „Stand ändern“ für das Büro, seit 25.10.2026), Hub-Konto anlegen in fünf Schritten, Lohnmonat mit Abschluss, TXT-Übergabe und Brief an die Steuerberatung, Lohnarten (seit 27.09.2026); Teamliste- und Lohnliste-Import bleiben Web (Datei-Upload im Büro), Checklisten Eintritt/Austritt vorerst ausgeblendet |
| Institute | nativ | Karte zuerst (seit 27.09.2026): Nadeln in Hub-Farbe, Blatt mit Liste/Institut, Unterseiten Kennzahlen, Team, Verwaltung |
| Bewertungen | nativ | Seit 29.12.2026 ohne Trinkgeld (`show_tips`). Rangliste mit meiner Zeile (seit 29.09.2026; seit 30.10.2026 Sterne zuerst + Reiter Bewertungen mit Filter, Kundin antippen → Akte): Kennzahlen, Segment Sterne/Bewertungen/Trinkgeld/Auszahlung, Zeitraum-Chips, Person als Blatt (iPad daneben), Kommentare nur mit Recht; Startseiten-Karte „Meine Bewertungen“, Beenden-Schalter, Kunden-Sperre; seit 27.11.2026 Sitzungsnummer je Bewertung und Karte „Sterne nach Sitzungsnummer“ im Reiter Sterne |
| Überlegt noch | nativ | Anrufliste (seit 17.10.2026, Welle 2 seit 18.10.2026: Termin verpasst, Reiter Reaktivierung mit Sammelversand; seit 14.12.2026 „Alle anschreiben“ und „Nachfassen per WhatsApp“): Reiter Offen/Link/Erledigt, Akte mit Link per WhatsApp, Termin buchen, Nicht erreicht, Ergebnis-Blatt nach dem Anruf; iPad Liste + Akte |
| Wissen (glatttipedia) | nativ | Leseansicht „Wie im Hub“ (seit 19.10.2026): Umschalter Institut · Büro · Leitung, Kapitelliste, Suche, Fließtext mit Sprungliste, Pflichtseite bestätigen, Hilfreich/Veraltet, Lightbox; iPad Seitenleiste · Text · Inhaltsverzeichnis. Seit 24.11.2026 Anleitungen, Tool-Seiten mit Zusatzfilter und Tool-Verzeichnis. Redaktion und Kiosk bleiben Web |
| Zufriedenheit | nativ | Drei Stapel (seit 27.09.2026): Folgeaufgaben mit Anrufen/Termin buchen, Kandidatinnen mit Senden (Rückfrage, Kanal-Hinweis) und Überspringen, Verlauf mit Chips, Detailkarte; Standort-Einstellungen bleiben im Admin |
| Forderungen | nativ | Arbeitsliste und Akte (seit 27.09.2026): Kennzahlen, drei Register, Bestand nach Stufe, gerichtliche Fälle, Fallakte mit nächstem Schritt, Schreiben-Vorschau, alle Aktionen der Seitenspalte; neues SEPA-Mandat eingebettet, Vorlagen Web |
| Freunde werben, Google-Bewertungen | nativ | „Aufgabe zuerst“ (seit 27.09.2026): Überweisungsstapel mit Kopier-Knöpfen; Bewertungen schnell erfassen |
| Widerrufe | nativ | Fallakte mit Reitern (seit 27.09.2026): Liste, Fall, Notiz, Status, Abschließen, Erfassen, Upload, RA-Vorgang, Forderungsübergabe; SEPA-Storno/Fernabsatz/Downgrade im Hub-Blatt |
| Chat | nativ | Haupttab „Chat" (seit 11.10.2026): Liste mit Heute-Karte, Unterhaltung mit Haken gesendet/zugestellt/gelesen, Sprachnachrichten, Umfragen, Hub-Karten, Lesebestätigung bei Ankündigungen; Echtzeit über Reverb, Push mit Direkt-Antwort; iPad drei Spalten |
| Berichte | nativ | Übersicht mit Standort, Zeitraum, Suche, eigenen/geteilten Dashboards und Berichten nach Bereich mit drei Leitkennzahlen (seit 27.09.2026, Nachzug 6 Schritt 1); Dashboard-Assistent eingebettet (Editor-Engine) |
| Verkaufsstatistik | nativ | Berichtsseite „Wie im Hub“ mit KPI-Zeile und allen zwölf Karten nativ (seit 27.09.2026, Build 48) |
| Zukünftige/Vergangene Beratungsgespräche, Stornierte und gelöschte Termine, Terminstatistik | nativ | Berichtsseiten „Wie im Hub“, alle 21 Karten nativ (seit 27.09.2026); seit 15.11.2026 Rückblick-Kalender und Verlauf oben auf „Vergangene Beratungsgespräche“ (`ConsultationReviewCards.swift`, Umschalter wie im Web, Tagesliste als Popover/Blatt); seit 24.11.2026 Kennzahl „Vorher weg“ im Kalender, vorher stornierte/verlegte/gelöschte Termine mit Auslöser in der Tagesliste und die Linien-Sätze Ergebnis / Verbleib / Auslöser im Verlauf |
| Alle 11 weiteren Berichtsseiten (Mitarbeiterperformance bis Office-Teammeeting) | nativ | Berichtsseiten „Wie im Hub“, jede Registry-Karte nativ (seit 27.09.2026) |
| Ereigniskalender | nativ | Diagramm mit Beratungs-Trichter, verkauften KPZ und Ereignis-Punkten, Zeitleiste nach Monaten, Ereignis ansehen/eintragen/ändern/löschen (seit 14.12.2026); Vorschläge, Kategorien und weitere Kennzahlen im Hub |
| Laser-Auswertung | nativ | Impulse je Raum, Fehlercodes, Reparaturkosten „Wie im Hub“ (seit 27.12.2026, `view_laser`) |
| BWA | nativ | Auswertungen des Steuerbüros „Wie im Hub“ (seit 22.12.2026, nur Geschäftsführung): Monat als Seitenfilter, alle sieben Karten nativ, Säulen ab der Nulllinie für negative Ergebnisse |
| Eigene Dashboards | nativ | Kacheln, KPI-Zeile, Zeitraum wie im Web (seit 27.09.2026); Anlegen im eingebetteten Assistenten, Bearbeiten/Teilen in der Hub-Fassung |
| Kundenportal (Büro) | nativ | Posteingang mit Kontext (seit 02.10.2026): Aufträge nach Art, Auftrag mit Restbetrag/nächster Rate/Forderungen, Bankverbindung alt → neu, Unterschrift, Prüfpunkte, Übernehmen/Verteilen mit Rückfrage, Ablehnen mit Grund; Erledigt, Konten mit Suche |
| Unternehmensverträge | nativ | Fristen zuerst (seit 28.09.2026): Kennzahlen, Kosten nach Typ/Standort, Kündigungsfristen mit Ampel, Verträge nach Typ, Vertragsseite mit Dokumenten und Historie; Anlegen/Bearbeiten als eingebettetes Hub-Blatt (Wizard mit KI-Analyse) |
| Bonus-Verwaltung | nativ | Monat im Griff (seit 28.09.2026): Abschluss-Checkliste, offene Widerrufe mit Segmented Control je Fall und Bereich, Minimalziele, Wert-Korrekturen, Springertage (seit 18.11.2026), Zwischenstand/Final einfrieren (final ab Folgemonat, Warnung bei offenen Fällen), Unterseite Regelwerk mit Chips und Regel-Akte, Regel-Assistent in vier Schritten nativ, Sichtbarkeit je Nutzerin; iPad Abschnitte links |
| Formulare | nativ | Liste und Akte (seit 28.09.2026): Suche, Chips, Marken, Erscheint bei, Beim Absenden, Aufbau, letzte Einreichungen mit PDF; Ausfüllen und Editor als eingebettete Hub-Blätter (`?shell=native`), Editor nur am iPad — Entscheidung Jan 28.09.2026: Web-Engine bleibt, kein nativer Nachbau |
| Bildschirme, Report-Mails, Audit, Conversion-Upload | entfällt | Verwaltung am Schreibtisch; in der App als Web-Seite erreichbar |
| Einstellungen | nativ | Eine Seite (seit 27.09.2026): Darstellung, Diese App, Beratungs-Cache, API-Zugänge; iPad Abschnitte links |
| Profil | nativ | Kopfkarte und Abschnitte (seit 25.10.2026): Foto, Zugangsstatus, PIN-Blatt in Schritten, Passkey/Passwort nur mit Admin-Schranke, Sitzungen und App-Geräte, Darstellung, Dank-Text; auch `/user/profile`; iPad Kopfkarte über zwei Spalten |
| glattt Coach | nativ | Beratungsgespräch-Trainer (seit 31.10.2026, nur Super-Admin): Startseite „Plan zuerst“ (Wochenstand, Zuweisungen, Modul, Üben/Prüfung, Video-Schalter, Kundentyp-Karten), Gesprächsraum als Vollbild (Video-Kundin über Simli-WebRTC seit 01.11.2026, Zuhören auf dem Gerät mit Pausenerkennung, Halten, Tippen, Google-Stimme, Souffleur), Ergebnis mit Feier-Karte, Verlauf, Zuweisungen verwalten (Leitung/Büro), Cockpit-Abschnitt „Mein glattt Coach“; iPad Kennzahlen in einer Zeile, Typen dreispaltig |

### Native Verträge (Mehr-Seite, seit 25.09.2026 — Nachzug 1)

**Für Endanwender:** „Verträge" ist in der App nativ: Suchfeld (Vertragsnummer, Kundin, Kunden-Nr.),
Filterchips (Alle, Aktiv, SEPA ausstehend, Geplatzt, Widerruf, Abgeschlossen), Liste nach Monaten der
Unterschrift mit Institutsfarbe, Kundin, Zonen, Zahlungsart, Gesamtwert und Status. Ein Tipp öffnet die
**Vertragsseite** mit vier Reitern wie im Hub — **Übersicht** (Paket, Zahlungsstand, SEPA-Mandat,
Notiz), **Zahlungen** (Raten mit Status, Gebühren, Blöcke für Pausen, Altbestand, Gutscheine, Freunde
werben), **Verlauf** (Zeitleiste, Widerrufe) und **E-Mails** (mit Vorschau). Nativ lassen sich die
Notiz ändern, eine eingegangene Zahlung verbuchen und eine geplatzte Rate als beglichen markieren.
Alles rund um GoCardless, Ratenplan, Pausen und das Bearbeiten öffnet die vertraute Hub-Seite als
Blatt und schließt sich danach wieder. Auf dem iPad steht die Liste links, der Vertrag rechts. Langes
Drücken auf einen Vertrag zeigt Zahlungen, Verlauf, Kundin und Kopieren der Nummern.

!!! nutzerhandbuch "Bedienung: App 8 – Verträge in der App"
    [https://hilfe.hub.glattt.com/app/8/](https://hilfe.hub.glattt.com/app/8/)

**Für Entwickler:**

- **Entscheidung (Jan, 25.09.2026, aus drei Entwürfen):** Entwurf 1 „Kunden-Muster" plus die Chips
  „SEPA ausstehend"/„Geplatzt" (Entwurf 2) und die Kundin-Gruppierung der Suchtreffer (Entwurf 3);
  **alle Detailseiten nativ**, Schreibaktionen dreistufig (einfach nativ, GoCardless eingebettet),
  iPad als Split. Entwürfe: https://claude.ai/artifact/X7fCY7FFTQq67tFjQKEt56
- **Endpunkte — dieselben wie das Web** über `HubSession.json()` (Web-Sitzung): `GET /hub/contracts/list/data`
  (Filter `status`, `mandate_status=pending`, neu `bounced=1`, `search`, `branch_id`, Sortierung Unterschrift,
  50 je Seite, `with_clients=0`) + zweite Runde `GET /hub/contracts/clients?ids=` für Kundennamen —
  exakt wie `contractsList()` im Blade; `GET /hub/contracts/{id}/data` liefert seit 29.12.2026 die `contract_number`
  (für die Titelleiste) und seit 25.09.2026 zusätzlich
  `summary` (`App\Services\Contracts\ContractSummary` — dieselbe Rechnung wie die Summary-Sidebar, die das
  Blade jetzt ebenfalls nutzt), `history` (alle Änderungen mit Label/Farbe/Nutzerin und seit 25.09.2026
  `summary` — ein deutscher Satz je Änderung aus `App\Services\ContractChangeSummary`, denselben zeigt die
  Web-Zeitleiste; die App zeigt nie mehr die rohe JSON-Nutzlast, Grund nur, wenn er nicht schon der Satz
  ist — TestFlight-Befund 52), `cancellations`,
  `email_logs`, `installment_mode(_label)`, `source`, Widerrufsfrist, Vorgänger/Nachfolger und `can`
  (edit_contract_data, manage_gocardless, view_client_detail); `GET /hub/contracts/{id}/payments` für die
  Raten (Statusmodell wie `contract-detail.js`: `paid_out`, `pending_submission`, `failed`, `on_site` …).
  Schreiben: `PATCH …/notes` (Begründung ≥ 10 Zeichen), `POST …/payments/record-external` (Sondertilgung
  von den letzten offenen Raten), `POST …/payments/{payment}/settle`. Test `ContractNativeDetailTest`.
- **Werbe-Bonus anwenden (20.10.2026):** Im Reiter Zahlungen erscheint „Werbe-Bonus anwenden …“, wenn
  `referral_block.discount_pending`, der Plan bearbeitbar ist und `manage_gocardless` da ist (wie der
  Menüpunkt im Web). Der Knopf öffnet ein Blatt (`ContractReferralBonusSheet`) mit der **Server-Vorschau**
  `GET /hub/contracts/{id}/referral/bonus-preview` (`ContractReferralService::previewPendingBonus`, gleiche
  Auswahl und `distributeDiscount` wie die Verrechnung: je Rate bisher → neu, `gocardless_count`), danach
  Toolbar „Anwenden“ → `confirmationDialog` → `POST …/referral/apply-bonus`. Warnhinweis: bereits angelegte
  GoCardless-Einzüge dieser Raten werden storniert und reduziert neu angelegt. Nie automatisch. Tests
  `ContractReferralTest` (Vorschau/Anwenden), Swift `ContractsSnapshotTests.testBonusPreviewParsing`.
- **Eingebettete Web-Fassung:** `GET /hub/contracts/{id}?shell=native#sepa|zahlungen|uebersicht` — die
  Vertragsseite trägt `contract-v2-page--native-shell`; `theme_glattt.css` blendet damit Sidebar,
  Kopf, Menüleiste, glatttBert, Seitenkopf, Reiter und Summary-Spalte aus, der Anker wählt den Reiter.
  Die App zeigt sie als `AppointmentWebSheet` und ruft danach `reloadAfterWeb()`.
- **App:** `Contracts/ContractModels.swift` (`ContractTarget` für `/hub/contracts/{id}[#reiter]` —
  erkennt `?shell=native` bewusst nicht; `ContractTab` mit den Slugs aus `tabSlugs`; Modelle mit
  `init(json:)` über die jetzt `nonisolated` JSON-Helfer), `ContractsViewModel` (entprellte Suche,
  Chips, Monatsgruppen, Offline-Stand der ersten Seite), `ContractDetailViewModel` (Detail, Raten lazy,
  Aktionen mit 422-Feldfehlern über `jsonBody`), `ContractsView` (iPhone: Push, iPad: Split 400 pt),
  `ContractDetailView`/`ContractTabsView`/`ContractSheets`. Einhängung: `NativeMorePage.contracts`
  mit **eigenem `NativeTabNavigationController`** (`makeController`), `AppContainer.openContract`,
  `pushMoreDetail`/`popMoreDetail`, `AppState.contractRoute` (Deep-Link, den die Liste verbraucht),
  `presentedContract` (Rückfall ohne Navigation); Abfangen in `AppContainer.open`, `WebCoordinator`
  und `bridge.js` (`NATIVE_PATTERNS`, Anker wandert mit). Kundenübersicht: Tipp auf den Vertrag öffnet
  die native Seite; Long-Press-Menü (`HubObject`) führt zu Zahlungen/Verlauf/E-Mails. Preislisten,
  Freunde werben und die Mapping-Seiten bleiben Web (Pfade passen nicht auf das Muster).
- **Nachweis:** `ContractsSnapshotTests` (Liste, vier Reiter, iPad-Split, hell/dunkel — im
  Snapshot-Modus ersetzen statische Nachbauten Textfeld, Segment und Menü, die `ImageRenderer` nicht
  rastert), `ContractsUITests` (Mehr → Verträge → Suche → Vertrag → Reiter, gegen den lokalen Hub),
  Hub `ContractNativeDetailTest`. Version 1.2.0 (Build 20).

### Native Gutscheine (Mehr-Seite, seit 26.09.2026 — Nachzug 2)

**Für Endanwender:** „Gutscheine" ist in der App nativ: oben die Suche, darunter seit 29.12.2026 die
vorhandenen Gutscheine, neueste zuerst, mit den Filtern Aktiv, Aufgebraucht, Abgelaufen und Alle. Seriennummer eintippen (acht Ziffern, auch mit Leerzeichen), **Karte scannen**
oder Kundin bzw. Kunden-Nr. suchen — Treffer erscheinen als Gutscheinkarten mit Restguthaben,
Originalwert, Gültigkeit und Status (Aktiv, Aufgebraucht, Abgelaufen, „Läuft bald ab" bei unter
90 Tagen). Die Gutscheinkarte zeigt Restwert groß, Kundin, „zuletzt bebucht" und Notiz; drei
Korrekturen laufen direkt in der App: **Restwert korrigieren** (nie über dem Originalwert),
**Gültigkeit verlängern**, **Kundin zuordnen**. „Neuer Gutschein" legt einen Gutschein mit
Institut, Wert, gewürfelter Seriennummer, optionaler Kundin und Gültigkeit (fünf Jahre) an —
er landet sofort in Phorest. Zuletzt geöffnete Gutscheine bleiben ohne Netz lesbar. In der
**Kundenübersicht** zeigt die Karte „Guthaben" die Gutscheine der Kundin mit Summe. Einlösen
bucht weiterhin die Kasse in Phorest. Auf dem iPad steht die Suche links, die Karte rechts.

!!! nutzerhandbuch "Bedienung: App 9 – Gutscheine in der App"
    [https://hilfe.hub.glattt.com/app/9/](https://hilfe.hub.glattt.com/app/9/)

**Für Entwickler:**

- **Entscheidung (Jan, 26.09.2026, aus drei Entwürfen):** Entwurf 1 „Tresen-Suche" plus die
  Karte „Guthaben" aus Entwurf 3 und die Status-Chips aus Entwurf 2 auf den Treffern. Der Bestand kam
  am 29.12.2026 dazu (TestFlight 449). Entwürfe:
  https://claude.ai/artifact/TVE696eftAjZRAR9om21io
- **Endpunkte:** neu `GET /hub/vouchers/search?q=` und `GET /hub/vouchers/{voucherId}/data`
  (`VoucherController`, Recht `view_vouchers`, JSON über die Web-Sitzung) —
  `App\Services\App\AppVoucherService` sucht acht Ziffern als `serialNumber` in Phorest, sonst
  Kundinnen über `ClientSearchService` (höchstens acht) und deren Gutscheine je `clientId`
  (`getAllVouchers`, 60 s Cache je Filter); `present()` bringt Phorest-Gutscheine ins Bild der
  App: **Cent** statt Euro-Gleitkomma, `status` (`active`/`used`/`expired`), `expires_soon`
  (90 Tage), `last_used_at` (Phorests `updatedAt`, nil innerhalb von fünf Minuten nach der
  Anlage — Regel der Web-Seite), Kundin aus `client_statistics`, Institut mit Kürzel und Farbe.
  Schreiben bleibt beim Phorest-Proxy: `PUT /phorest/voucher/{id}` (`remainingBalance`,
  `expiryDate`, `clientId`; Recht `edit_vouchers`), `POST /phorest/voucher` (Recht
  `create_vouchers`). Die Kundenübersicht (`/api/app/clients/{id}`) liefert `vouchers`
  (`count`, `active_count`, `remaining_cents`, bis zu fünf `items`) und `can_view_vouchers`.
  Tests `AppVouchersTest`, `AppClientsTest`.
- **Bestandsliste (29.12.2026):** `GET /hub/vouchers/list?status=active|used|expired|all&branch_id=&page=` (Recht
  `view_vouchers`), 50 je Seite, dazu `counts` je Status. `AppVoucherService::list()` hält alle Gutscheine zehn Minuten im
  Cache und rechnet danach im Hintergrund neu; Anlegen und Ändern über den Hub leeren ihn (`forgetList()`). Liefert
  Phorest nichts, antwortet der Endpunkt mit 503 statt mit einer leeren Liste.
- **App:** `Vouchers/VouchersView.swift` (Seite + `VouchersContent` für Snapshots, iPad-Split),
  `VoucherDetailView.swift` (Karte, drei Blätter, `VoucherClientPicker` über die Kundensuche
  der App), `NewVoucherSheet.swift`, `VouchersViewModel.swift` (Suche entprellt, „Zuletzt" im
  `OfflineStore`, Scanner → `handleScanned`), `VoucherModels.swift` (`VoucherRow`,
  `VoucherFormat`). Eingehängt als `NativeMorePage.vouchers` (`/hub/vouchers`; Deep-Link
  `?search=` → `AppState.voucherQuery`, Gutschein-ID aus der Guthaben-Karte →
  `AppState.voucherRoute` über `AppContainer.openVoucher`). Scanner: `CodeScannerView` (QR)
  — ein Code mit acht Ziffern oder ein Link mit Nummer wird gesucht, alles andere sagt „Kein
  Gutschein-Code erkannt".
- **Nachweis:** `VouchersTests` (Seriennummer, Modell), `VouchersSnapshotTests` (Start, Suche,
  Karte, iPad — hell/dunkel; liefert die Bilder der Klickanleitung), `VouchersUITests` (Mehr →
  Gutscheine → Suche → Karte → Formular, gegen den lokalen Hub).

### Native App-Geräte (Mehr-Seite, seit 26.09.2026 — Nachzug 4)

**Für Endanwender:** „App-Geräte" (Team, Recht Hub-Konten anlegen) ist in der App nativ: Suche,
Filterchips (Aktiv, Codes, Nicht attestiert, MDM, Widerrufen) mit Zählern, ein Kennzahlen-Streifen
(aktive Geräte, offene Codes, nicht attestiert), darunter die offenen Codes und die Geräte nach
Institut, persönliche iPhones am Ende. Das **+** stellt einen Freischalt-Code in drei Schritten aus —
Art (persönlich, Institut-iPad, MDM-Schlüssel), Angaben (Gültigkeit, Institut, E-Mail, Bezeichnung),
Ergebnis mit **QR-Code**, Code zum Abtippen, **Teilen** (AirDrop auf das Gerät daneben, Mail,
Nachrichten) und „QR groß zeigen" mit voller Helligkeit. Der Code wird genau einmal angezeigt. Offene
Codes lassen sich per Wischen oder langem Druck zurückziehen; der Steckbrief eines Geräts zeigt
Besitzerin, letzte Anmeldung, zuletzt gesehen, App-Version, Freischaltung und Apple-Beglaubigung und
**widerruft** das Gerät mit Rückfrage. Ohne Netz bleibt der letzte Stand lesbar. Auf dem iPad steht
die Liste links, der Steckbrief rechts, das Ausstellen öffnet als Fenster am Plus-Knopf. Das
**Einlösen** eines Codes auf dem neuen Gerät bleibt der bekannte Dialog „Gerät freischalten".

!!! nutzerhandbuch "Bedienung: App 10 – App-Geräte in der App"
    [https://hilfe.hub.glattt.com/app/10/](https://hilfe.hub.glattt.com/app/10/)

**Für Entwickler:**

- **Entscheidung (Jan, 26.09.2026, aus drei Entwürfen):** Entwurf 2 „Geräte-Liste" (Kunden-Muster:
  Suche, Chips, Gruppen je Institut, Steckbrief, iPad-Split) plus die **Art-Kacheln** aus Entwurf 1
  „Werkbank" als erster Schritt des Ausstell-Blatts; Entwurf 3 „Institut-Karten" vertagt, bis
  deutlich mehr Institut-iPads im Umlauf sind. Entwürfe:
  https://claude.ai/artifact/JGzMQqQ9QaF5irgdQ1Dxjc
- **Endpunkte — dieselben wie das Web, keine Hub-Änderung:** `GET /hub/app-devices/data` (Codes,
  Geräte, Institute aus `BranchVisibility::allBranchNames()` **mit** ausgeblendeten Instituten,
  `validity_hours`), `POST /hub/app-devices/tokens` (201 mit `code`, `link`, `token`; 422 mit
  `message` bei fehlendem Institut, unbekanntem Institut oder ungültiger E-Mail),
  `DELETE …/tokens/{id}` und `DELETE …/devices/{id}` (liefern die aktualisierte Zeile). Recht
  `create_users` wie das Routen-Gate. Welche Felder die App liest und welche `null` sein dürfen,
  hält `tests/Feature/AppDevicesNativeTest.php` fest (Feldvertrag).
- **App:** `AppDevices/AppDevicesView.swift` (Seite + `AppDevicesContent` für Snapshots,
  Zeilen `EnrollmentTokenRowView`/`EnrolledDeviceRowView`, iPad-Split), `AppDeviceDetailView.swift`
  (Steckbrief, Widerruf mit `confirmationDialog`), `IssueCodeSheet.swift` (drei Schritte, `QRCodeView`
  aus `CIFilter.qrCodeGenerator` — der Hub liefert SVG, die App zeichnet selbst; `ShareLink` mit dem
  Freischalt-Link; `CodeShowcaseView` setzt die Helligkeit auf 1 und stellt sie zurück),
  `AppDevicesViewModel.swift` (lokale Filter/Suche auf dem geladenen Stand, Gruppierung nach der
  Institutsreihenfolge des Hubs, Offline-Stand `app-devices` im `OfflineStore`), `AppDeviceModels.swift`
  (`EnrollmentTokenRow`, `EnrolledDeviceRow`, `AppDevicesPage`, `EnrollmentKind`, `IssuedCode`,
  `AppDeviceFormat`). Eingehängt als `NativeMorePage.appDevices` (`/hub/app-devices`, exakt — `/data`
  wird nie navigiert); Steckbrief per `pushMoreDetail` (Pfad `/hub/app-devices/geraete/{id}`), iPad
  `.popover` am Plus-Knopf (auf dem iPhone automatisch ein Blatt).
- **Fallstricke:** statische `ISO8601DateFormatter` sind nicht Sendable (Fehler) — `Date(_,
  strategy: .iso8601)`; deutsche Anführungszeichen in Strings als Paar „…“; nach neuen Testdateien
  `xcodegen generate`, sonst führt `-only-testing` still 0 Tests aus.
- **Nachweis:** `AppDevicesSnapshotTests` (Liste, Codes-Chip, Steckbrief, Ergebnis, iPad — hell/dunkel;
  Modelle mit `null`, Gruppierung, Pfad-Erkennung), `AppDevicesUITests` (Mehr → App-Geräte → Chips →
  Code ausstellen bis zum QR → zurückziehen → Steckbrief, gegen den lokalen Hub),
  `AppDevicesNativeTest` (Hub).

### Native Personalseite und Lohnmonat (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Personal" ist in der App nativ: Personen nach Institut mit Suche und Chips
(Aktiv, Probezeit, Ohne Konto, Austritte), die Akte mit den Reitern Überblick, Vergütung, Zeit und
Konto. Das Symbol oben rechts legt ein Hub-Konto an — dieselben fünf Schritte wie im Web. Mit dem
Recht Lohnliste gibt es den Umschalter **Lohnmonat**: Monat wählen, anlegen, Einmalzahlung,
abschließen, übergeben (die TXT-Liste geht über das Teilen-Blatt an die Steuerberatung) und den
Brief an die Steuerberatung lesen, ändern und teilen. **Lohnarten** lassen sich im Lohnmonat anlegen
und mit DATEV-Nummer pflegen.

!!! nutzerhandbuch "Bedienung: App 13 – Personal und Lohnmonat in der App"
    [https://hilfe.hub.glattt.com/app/13/](https://hilfe.hub.glattt.com/app/13/)

**Für Entwickler:**

- **Entscheidung (Jan, 26.09.2026):** Entwurf 2 „Akte und Lohnmonat" aus drei Entwürfen
  (https://claude.ai/artifact/8xfoj28DfkBusmSDRkJKjZ), Stammdaten bleiben in DATEV, eigenes Recht
  `manage_payroll`, Bonus aus dem festgeschriebenen Vormonat, Übergabe als TXT.
- **Einhängen:** `NativeMorePage.staff` (`/hub/staff`); `staffAliases` lässt `/hub/staff/overview` und
  `/hub/staff/payroll` auf dieselbe Seite fallen, `/hub/staff/payroll` setzt
  `AppState.staffOpenPayroll`. `bridge.js` (`NATIVE_PAGES`) fängt die Web-Links ab. Die Web-Akte
  `/hub/staff/{askdanteId}` bleibt Web.
- **Endpunkte:** `GET /hub/staff/api/people[/{id}]` (Abbild, `view_staff_overview`),
  `hub/staff/payroll/api/*` (siehe [Lohnliste](LOHNLISTE.md)), `hub/staff/hub-account/*` (Wizard).
- **App:** `Staff/StaffView.swift` (Umschalter, Liste, iPad-Split), `StaffPersonView.swift` (Akte,
  Blätter für Gehalt/Bezug/Dienstwagen/Beenden mit `NumericKeypadField`), `PayrollMonthView.swift`
  (Lohnmonat, Einmalzahlung, Brief, TXT als Windows-1252-Datei für `ShareLink`),
  `HubAccountWizard.swift`, `StaffViewModel.swift` (Offline-Stand `staff-people`), `StaffModels.swift`,
  `PayrollWageTypesSheet.swift` (Lohnarten), `StaffChecklistSheet.swift` (Checkliste, vorerst ausgeblendet —
  die Karten erscheinen nur, wenn `hub/staff/checklists/api` antwortet; `ChecklistBar`
  statt `ProgressView`, weil der im `ImageRenderer` als Platzhalter erscheint).
- **Überblick der Akte (seit 27.09.2026, Befund 90):** Die Herkunft der Angaben (askDANTE, Teamliste,
  Lohnliste) ist für die Nutzerin unsichtbar — zwei Karten **Kontakt** (Mobil als `tel:`-Link über
  `StaffFormat.phone`, das die in Excel verlorene führende Null ergänzt; E-Mail als `mailto:`; Adresse
  mit `StaffAddressMap`, MapKit-Suche, Tippen öffnet Apple Karten) und **Anstellung** (Vertrag und
  Befristung in einer Zeile über `StaffPersonContent.contract`, „Ende" nur, wenn es nicht schon
  darin steht; Krankenkasse, Elternzeit, Schulungen). Der Teamliste-Import ergänzt die Null seit
  demselben Tag selbst (`TeamSheetImporter::phone`).
- **Nachweis:** `StaffSnapshotTests` (Liste, Akte Überblick/Vergütung, Checkliste, Lohnmonat, iPad —
  hell/dunkel; Pfad-Erkennung, Filter, Beträge, `null`-Felder), `StaffUITests` (nur lesend: Mehr →
  Personal, Filter, alle Reiter der Akte, Lohnmonat, Lohnarten), PHP `tests/Feature/Payroll/*`.

**Reiter „Vorsorge“ (seit 25.10.2026):** betriebliche Altersvorsorge aus `GET hub/staff/api/people/{id}/pension`
(derselbe Stand wie der Web-Reiter „Altersvorsorge“, Beträge nur mit `manage_pension`): Stand-Chip, Zeile mit
Datum/Anbieter, drei `StatTile` (Umwandlung, Zuschuss, Gesamt), Unterlagen (nur Namen — hochgeladen wird im Hub)
und die Posten im Lohnmonat. `PensionSheetView` speichert über `PUT …/pension` (Stand, Daten, Anbieter,
Entgeltumwandlung, Zuschuss in Prozent; Feldfehler des Hubs als Meldung). Die Personenliste trägt den Filter
„baV offen“ und die Kachel „Vorsorge anbieten“ (`pension_due`). Snapshot `staff-person-pension`.

### Native Berichte-Übersicht (Tab „Berichte", seit 27.09.2026 — Nachzug 6, Schritt 1)

**Für Endanwender:** Der Reiter **Berichte** zeigt auf einen Blick, wie es läuft: oben Standort,
Zeitraum (Woche, Monat, Jahr) und eine Suche, darunter die eigenen und geteilten Dashboards mit ihren
Kennzahlen und alle erlaubten Berichte nach Bereich — je Karte drei Kennzahlen mit Vergleich zur
Vorperiode und, wo die Quelle es hergibt, dem Verlauf der letzten sechs Monate. Ein Tipp öffnet den
Bericht bzw. das Dashboard (vorerst in der Hub-Fassung im selben Reiter), **+** baut ein neues
Dashboard mit dem Assistenten des Hubs.

!!! nutzerhandbuch "Bedienung: App 14 – Berichte in der App"
    [https://hilfe.hub.glattt.com/app/14/](https://hilfe.hub.glattt.com/app/14/)

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 2 „Kennzahlen-Übersicht" aus drei Entwürfen
  (https://claude.ai/artifact/44dxmwZ3jU6WsjWUPApQRz). Reihenfolge: erst die Übersicht, dann native
  Registry-Karten für Verkaufsstatistik und Termine & Beratungen; Karten ohne nativen Bauplan zeigen
  im Übergang die Web-Karte.
- **Registry:** `ReportRegistry` hat zwei neue Felder — `area` (Schlüssel aus `ReportRegistry::AREAS`:
  Verkauf, Termine & Beratung, Kunden & Marketing, Finanzen, Team & Büro) und `kpis` (max. drei IDs
  aus der `KpiRegistry`, die erste bekommt den Verlauf). `ReportRegistryTest` prüft beides. Ein
  neuer Bericht ist damit ohne App-Änderung in der Übersicht.
- **Endpunkte (Session, `view_reports`):** `GET /api/app/reports` liefert sofort den Rahmen
  (Bereiche mit Berichten nach Recht inkl. `keywords` für die Suche, Dashboards eigene + geteilte,
  `kpi_count` nur für erlaubte Kennzahlen). `GET /api/app/reports/values?report=<route>|dashboard=<id>
  &branch=&range=week|month|year` liefert die Kennzahlen **einer** Karte über `WidgetKpiService`
  (KpiValueService mit Rechteprüfung, `BranchVisibility`, 15 Minuten Cache) — `AppReportsService`,
  `AppReportsController`, Test `AppReportsTest`.
- **Warum zwei Schritte:** Alles in einem Aufruf dauerte lokal ohne Cache 92 s. Einzelne Quellen sind
  langsam (Mitarbeiterperformance ~10–16 s, HR ~8 s, zukünftige Beratungen ~4–6 s), der Verlauf
  rechnet eine Quelle sechsmal. Jetzt steht der Rahmen nach ~0,04 s, die Karten laden einzeln nach
  (App: höchstens vier gleichzeitig, `AsyncLimiter`), den Verlauf gibt es nur für Quellen aus
  `AppReportsService::HISTORY_SOURCES` (Messung 27.09.2026).
- **App:** `Reports/ReportsView.swift` (Kopf mit `BranchPill`, segmentiertem Zeitraum, Suche;
  Dashboard-Karten zum Blättern bzw. im Raster; Berichtskarten mit `ReportKpiCell` und
  `CockpitSparkline(zeroBased: false)`; iPad zwei/drei Spalten), `ReportsViewModel.swift` (Rahmen, Werte
  je Karte mit Lauf-Zähler gegen veraltete Antworten, sanftes Neuladen, Offline-Stand
  `reports-<standort>`; „Kein Netz · Stand HH:MM" kommt beim Kaltstart aus dem gesicherten Stand
  und verschwindet, sobald der **Rahmen** vom Server ist — nicht erst nach der letzten
  Kennzahlen-Karte, sonst steht der Hinweis bis zu 90 s bei bestehender Verbindung, Befund 156),
  `ReportModels.swift`. Eingehängt als nativer Tab `hub.reports` über den
  Initializer (`TabBarHost`); `MobileNavigation::PRIMARY` meldet `/hub/reports/` als `detail`, damit
  Berichtsseiten und Dashboards als Web-Detailseite im Tab öffnen. **+** öffnet
  `/hub/reports?shell=native` als `AppointmentWebSheet` — die Web-Übersicht rendert dann nur den
  Dashboard-Assistenten und öffnet ihn sofort (`nativeShell` im `ReportController`).
- **Nachbesserung (Build 46, TestFlight-Befunde 92–95):** Diagramme immer mit Achse und Werten —
  die Verkaufsstatistik bringt über `values` `body_zones` mit (KPZ je Monat nach Standort, dieselben
  Daten wie Cockpit/Widget, `ZonesChart`), alle anderen Verläufe als Monatsbalken
  (`ReportHistoryChart`). Kennzahlen, die dem Zeitraum nicht folgen, tragen `period`
  („Bestand", „lfd. Monat"; `AppReportsService::PERIOD_BY_SOURCE`/`PERIOD_BY_KPI`, Mitarbeiterperformance
  rechnet ganze Monate), die Tendenz nennt ihren Vergleich („ggü. VM"). Neue KPI-Quelle
  `termine-cancelled` (Stornierte Termine, Storno-Quote, Gelöschte Termine — laufender Monat).
- **Nachweis:** `ReportsSnapshotTests` (Übersicht, Nachladen, iPad — hell/dunkel; Suche über
  Analysen, `null`-Felder), `ReportsUITests` (Tab, Zeitraum, Suche, Bericht öffnen, zurück), PHP
  `AppReportsTest`, `ReportRegistryTest`.

### Native Berichtsseiten: Verkaufsstatistik (seit 27.09.2026 — Nachzug 6, Schritt 2)

**Für Endanwender:** Die Verkaufsstatistik ist in der App eine eigene Seite, aufgebaut wie im Hub:
oben Standort und Brutto/Netto, darunter die Kennzahlen, dann alle zwölf Auswertungen in derselben
Reihenfolge. Jede Karte zeigt ihr Diagramm mit Achse und Werten und hat dahinter die Tabelle; ein
Tipp auf eine Säule zeigt die Werte je Institut, bei den Körperzonen auch die Verkäuferinnen.

!!! nutzerhandbuch "Bedienung: App 15 – Die Verkaufsstatistik in der App"
    [https://hilfe.hub.glattt.com/app/15/](https://hilfe.hub.glattt.com/app/15/)

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 1 „Wie im Hub" (https://claude.ai/artifact/D3yrRgTP9a1HrUnxKz1G2x)
  — und zwar **für alle Statistikseiten**: keine neuen drei Entwürfe je Berichtsseite, sondern dieses
  Muster (`.github/instructions/ios.instructions.md` 3a, Wissen `statistikseiten-app-muster`).
- **Rahmen:** `GET /api/app/reports/page?route=…&branch=` (`AppReportsService::page`) liefert Kopf,
  KPI-Zeile (Portfolio der Quelle der ersten Leitkennzahl über `WidgetKpiService`) und die Karten in
  der Reihenfolge der Web-Seite. Die Reihenfolge liest `ReportRegistry::statisticsOf()` aus der
  Blade-Datei (`<x-statistic statistic="…">`) — sie wird nur dort gepflegt.
- **Karten:** Registry-Feld `native` (Baustein A–H). Die App zeichnet bekannte Schlüssel nativ und holt
  die Daten über **dieselben Endpunkte wie das Web** (`/hub/reports/sales-statistics/*`, Web-Sitzung).
  Seit Build 48 sind **alle zwölf Karten nativ**: A `body-zones-monthly`, `new-customers`; B `sales-mix`,
  `mrr` (Prognose-Monate als blasse Säulen, Gesamt/Institute); C `chargebacks`, `direct-pay`,
  `monthly-overview` (startet wie im Web mit der Tabelle, Hochrechnung als Zeile und Prognose-Säule);
  D `body-zones-daily` (Ø 7/28 als Linie, Wochenenden blasser); E `branch-opening-comparison` (Linien je
  Institut über Tage seit Eröffnung, wöchentlich ausgedünnt); F `contract-terms`, `payment-failures`;
  G `existing-customer-flex`. Nicht nachgebaut und über ⋯ „Hub-Fassung öffnen" erreichbar: Vergleichsreihe
  und Laufzeit-/KPZ-Filter der Zahlungsausfälle/Laufzeiten, Beratungslinie im Tagesdiagramm.
  Karten einer **künftigen** Seite ohne Baustein erscheinen als **Web-Karte**: `GET
  /hub/reports/statistic/{key}/embed?branch_id=&value_mode=` rendert eine Statistik ohne Hub-Rahmen
  (Vorlage `shared/screen-card`), die App bettet sie in einen `makeTransientWebView()` ohne eigenes
  Scrollen und fragt die Höhe per JavaScript ab (`[data-statistic-embed]`).
- **App:** `Reports/ReportPageView.swift` (Kopf, KPI-Zeile, Karten, ⋯ mit Sprungliste und „Hub-Fassung
  öffnen" = `?view=web`), `ReportPageModel.swift` (Rahmen, Brutto/Netto, `nativePages`,
  `ReportCardLoader` mit sanftem Neuladen), `ReportChartKit.swift` (`StackedColumnsChart` mit Y-Achse,
  Wert über jeder Säule, Wischen durch die Monate, Auswahl per Tipp; `ReportMonthTable` Jahr → Monat;
  `ReportStatFrame` mit Diagramm | Tabelle; `ReportLineChart`; `ReportMonthTable` auch Monat → Tag und flach),
  `SalesStatisticCards.swift` (erste vier Karten, `EmbeddedStatisticCard`), `SalesStatisticCardsMore.swift` (übrige acht). Eingehängt als `nativeDetailFactories["hub.reports"]` für die Pfade aus
  `ReportPageModel.nativePages`; andere Berichte bleiben Web-Detailseite.
- **Nächste Schritte:** Bausteine C (Monatswert + Quote), D (Tage), E (Linien), F (Verteilung) für die
  übrigen acht Karten, dann weitere Berichtsseiten in `nativePages` — ohne neue Entwürfe.
- **Nachweis:** `ReportPageSnapshotTests` (Kopf, vier Karten, iPad — hell/dunkel; Routen, Monatsnamen),
  `ReportsUITests` (Übersicht → Verkaufsstatistik nativ, Web-Karten, zurück), PHP `AppReportsTest`
  (Rahmen, Embed), `ReportRegistryTest` (`statisticsOf`, Bausteine).

### Zeit-Diagramme: Fenster, Zoom, Legende (seit 28.09.2026)

**Für Endanwender:** Jedes Diagramm über Monate, Tage oder ein Datum zeigt zuerst die jüngsten
Werte. Wischen nach links blättert in die Vergangenheit, zwei Finger zoomen, und die **Bereichsleiste**
unter dem Diagramm zeigt, wo das Fenster in der ganzen Historie liegt („Feb – Sep 2026 · 8 von 44");
ihr Griff lässt sich ziehen. Ein Tipp auf einen Legenden-Eintrag blendet die Reihe aus und wieder
ein — wie im Hub. Heatmaps tragen Summen je Zeile und Spalte.

!!! nutzerhandbuch "Bedienung: App 15 – Die Verkaufsstatistik in der App"
    [hilfe.hub.glattt.com/app/15/](https://hilfe.hub.glattt.com/app/15/)

**Für Entwickler** (TestFlight-Befunde 109–123 zu 1.3.0, Entscheidung Jan: „Pinch + Wischen +
Bereichsleiste" für alle nativen Zeit-Diagramme):

- Bausteine in `Reports/ChartWindowKit.swift`: `CategoryWindow` (sichtbare Anzahl + linker Rand als
  Index, `zoom(to:)` hält den rechten Rand, `move(toFraction:)`, `page(_:)`), `CategoryPinch`,
  **Titel in der Leiste** der Berichtsseite (zwischen „‹ Berichte" und ⋯, seit 29.09.2026,
  Befund 189), **Achsenbeschriftung dünnt beim Herauszoomen aus** (`CategoryAxis.labelStep(visible:regular:)`,
  seit 29.09.2026, TestFlight-Befund 188: iPhone ≈ 7 Beschriftungen, iPad 12; dazwischen leere
  Marken, damit Datumsangaben nicht ineinanderlaufen),
  `ChartRangeBar`/`CategoryRangeBar`, `CategoryWindowModifier`/`DateWindowModifier`/`IntWindowModifier`
  (`chartScrollableAxes` + `chartXVisibleDomain` + `chartScrollPosition(x:)`), `ChartPinch`
  (`MagnifyGesture` als `simultaneousGesture`), `hiddenChartSeries` (Umgebung, Zustand im `ReportStatFrame`).
- **Kategorie-Achsen liegen auf einer Zahlen-Achse** (Kategorie i mittig auf dem ganzzahligen Wert i,
  Säulen als `RectangleMark` von i−0,32 bis i+0,32 mit selbst gerechnetem Stapel, Auswahl über
  `Int(x.rounded())`), Wischen rastet mit `valueAligned(unit: 1)` ein. Grund: Swift Charts richtet
  bei String-Achsen die Bandmitte am Rand aus — die Bereichsleiste stand nach dem Ziehen eine
  Kategorie daneben. **Achsenbeschriftung über `CategoryAxis`:** Marken auf den Rubrik-Grenzen
  (−0,5 · 0,5 · 1,5 …) und `AxisValueLabel(centered: true)` — der Anker `anchor: .top` allein hielt im
  wischbaren Diagramm nicht, die Monatsnamen standen rechts neben der Säule (Befunde 149 und 155;
  Prüfstand `testSalesChartsHistory`, Bild `history-before.png`).
- **Tipp wählt die Stelle über `ChartTapSelect`** (`ChartWindowKit.swift`), nicht über
  `chartXSelection`: Im wischbaren Diagramm reagierte die eingebaute Auswahl nur auf ein kurzes
  Halten (≈ 0,25 s), ein normaler Tipp verpuffte — „sehr schwer so genau zu klicken" (Befund 157,
  Prüfstand `testColumnTapShowsValues`). Die `SpatialTapGesture` hängt als `simultaneousGesture` am
  Diagramm (eine Deckschicht würde das Wischen schlucken); Punkt → Wert rechnet der `ChartProxy`,
  den die Deckschicht bei jeder Auswertung festhält. Erneuter Tipp auf dieselbe Rubrik hebt auf.
- Tages-Diagramme sind echte Datumsachsen (`unit: .day`); der Kalendertag wird im Kalender des
  Geräts geparst und beschriftet (Wochentag stimmt auch auf US-Zeit). `AxisMarks(values: [String])`
  greift auf wischbaren Kategorie-Achsen **nicht** — alle Tage wurden beschriftet (Befund 110).
- `StackedColumnsChart.axisLabel` kürzt nur echte Monatsnamen („Rate 10" blieb sonst „Rate", Befund 112).
- Legende (`ReportLegend`) ist im Kartenrahmen antippbar; Stapel und Summe zählen nur sichtbare
  Reihen. „Mögl. Widerruf" wird wie im Web aus dem Institut herausgeschnitten (Teilmenge, Befund 122).
- Typprüfer-Falle: Achsenwerte als `PlottableValue` vorab bauen und das Diagramm in eine eigene
  Funktion legen, sonst „unable to type-check this expression in reasonable time".
- Nachweis: `ChartWindowTests` (Fensterlogik, Zeitraumtext, Achsenkürzung),
  `ReportsUITests.testSalesChartsHistory` (Wischen, Pinch, Leiste, Legende, Tagesachse, Ratenachse),
  `testColumnTapShowsValues` (Tipp auf und neben die Säule zeigt die Werte, Wischen blättert danach weiter) und
  `testStaffAndConsultationCards` (Tagesmessung-Matrix, Ranking, Buchungsstand-Tabelle, Heatmap-Summen,
  gleitender Durchschnitt) gegen den lokalen Hub in der Zeitzone Los Angeles.

### Native Berichtsseiten: Termine & Beratung (seit 27.09.2026)

**Für Endanwender:** Auch „Zukünftige Beratungsgespräche", „Vergangene Beratungsgespräche",
„Stornierte und gelöschte Termine" und die „Terminstatistik" sind in der App eigene Seiten wie im Hub —
jede Auswertung mit Diagramm und Tabelle, Heatmaps mit Zahlen in jeder Zelle, Kalender zum Antippen.

**Für Entwickler:**

- Nach dem Muster „Wie im Hub" ohne neue Entwürfe (Wissen `statistikseiten-app-muster`); die vier
  Pfade stehen in `ReportPageModel.nativePages`.
- **Neue Bausteine** (`ReportChartKit2.swift`): `ReportHeatmap` (Wochentag × Uhrzeit, Wert in jeder
  Zelle), `ReportCalendarGrid` (Mo–So, Tagesraster), `ReportRanking` (waagrechte Balken für Top-Services
  und Kombinationen), `ReportDateLineChart` (lange Zeitreihen über echte Daten, wöchentlich ausgedünnt).
- **Karten** (`UpcomingConsultationCards.swift`, `AppointmentReportCards.swift`): Buchungsstand je
  Zeitfenster und Institut, Kalender der nächsten 28 Tage, freie Slots (alle/Prime Time), Entwicklung
  geplanter BGs (1/3/7/28 Tage), historischer Vergleich mit Stichtag (`date`), Buchungsstand-Verlauf,
  freie Slots und Wochentag × Uhrzeit als Heatmap, Buchungsvorlauf (Verteilung/Heatmap, `period`),
  Buchungseingangsmatrix (aus Tagesblöcken zu Wochentag × 3-Stunden-Block summiert); Beratungen je
  Monat (Anzahl/No-Show-Quote), No-show-Matrix (`granularity`/`offset`), Vorlauf & Termin-Erfolg
  (online/offline), Buchungseingänge (`weeks`); storniert/gelöscht je Monat (`consultation_filter`);
  Termine nach Art, Dauer, behandelte KPZ, Top-Services, Service-Kombinationen.
- **Fallstricke:** Mehrere Termin-Endpunkte antworten **ohne** `{success, data}` oder mit Monaten
  **absteigend** — die Karten sortieren selbst; die Buchungseingänge liefern `days` als Objekt je Datum.
  Die Belegliste „Stornierte Beratungstermine der nächsten 14 Tage" ist eine bewusste Einzelposten-Liste
  ohne Diagramm und bleibt über ⋯ „Hub-Fassung öffnen" erreichbar.
- **Aktualität wie im Web (seit 15.11.2026):** `ReportPageModel.baseItems()` schickt bei „Alle
  Standorte" **keinen** leeren `branch_id` (das Web lässt ihn weg; sonst entsteht am Server ein eigener,
  nie gewärmter Cache-Eintrag — die App zeigte bis zu 48 Stunden alte Buchungszahlen, der Server
  ignoriert leere Parameter inzwischen auch selbst). Ziehen zum Aktualisieren hängt für Karten mit
  `refresh_interval` (liefert `/api/app/reports/page` je Karte) `refresh=1` an — nur für genau diesen
  Ladelauf (`refreshToken == reloadToken`), schwere Karten rechnen dabei nicht neu. Bei der Rückkehr in
  die App (`scenePhase == .active`) lädt die Seite nach, wenn der Stand älter als fünf Minuten ist
  (`reloadIfStale()`); einen Timer gibt es bewusst nicht.
- **Nachweis:** `AppointmentReportsUITests` (alle vier Seiten gegen den lokalen Hub, keine Web-Karte),
  PHP `AppReportsTest` (jede Karte der vier Seiten hat einen Baustein), `BookingLiveCacheTest`
  (leerer Standort-Parameter teilt den Eintrag von „Alle Standorte").
- **„Buchungen am …“** (seit 03.11.2026, Entwurf 2 „Eigene Seite“): Ein Tipp auf einen Tag der Karte
  Buchungseingänge öffnet die native Detailseite `BookingDayView` unter dem App-eigenen Pfad
  `/hub/reports/buchungseingang/{JJJJ-MM-TT}` (`BookingDayTarget`, Fabrik `hub.reports` in `TabBarHost` —
  das Web kennt den Pfad nicht, dort ist es das Fenster über der Karte). Gleicher Endpunkt wie das Web
  (`consultation-booking-day`, Felder siehe [Buchungseingangs-Kalender](BUCHUNGSEINGANGS-KALENDER.md)),
  Kennzahlen, Eingang je Stunde (Swift Charts), Herkunft, Filter, Buchungen nach Eingang; Tipp öffnet die
  Kundenakte. iPhone: Tag per Wischen oder Knopf (auch Pfeiltasten); iPad: links die Tage der letzten vier
  Wochen aus `consultation-booking-calendar`. Nachweis: `BookingDaySnapshotTests` (Bilder + Modell/Filter).

### Native Berichtsseiten: alle übrigen Berichte (seit 27.09.2026)

**Für Endanwender:** Seit 27.09.2026 ist **jeder** feste Bericht in der App eine eigene Seite wie
im Hub: Mitarbeiterperformance, glattt-Pakete, glattt-KPIs, Widerruf-Statistik, Schulden,
Gutschein-Aktion, Der glattt-Kunde, HR-Kennzahlen, Ads-Analyse, Besucher & Buchungs-Funnel und
Office-Teammeeting. Jede Karte hat Diagramm und Tabelle, die Umschalter sitzen wie im Hub in der
Karte. Was die App nicht nachbaut, öffnet ⋯ „Hub-Fassung öffnen".

**Für Entwickler:**

- Muster „Wie im Hub" ohne neue Entwürfe; Pfade in `ReportPageModel.nativePages`. **Achtung:** Drei
  Berichte haben deutsche Pfade (`/hub/reports/schulden`, `/gutscheinaktion`, `/hr-kennzahlen`). Mit
  dem Routennamen als Pfad öffnete die App still die Web-Seite (UI-Test fing es ab).
- **Karten-Dateien:** `MoreReportCards.swift` (Mitarbeiterperformance, Pakete, glattt-KPIs,
  Widerrufe, Schulden, Gutschein-Aktion), `ClientHrReportCards.swift` (Kundenstatistik mit
  `ReportRing`, PLZ-Karte als `MapCircle` und seit 25.10.2026 `ClientChannelBranchesCard` —
  Akquisekanäle je Standort als Säulen je Kanal mit Instituten gestapelt, Kennzahl und Fenster
  Quartal/Halbjahr/Alles als Umschalter statt des Web-Reglers,
  dazu `ClientRefreshShareCard`/`ClientRefreshGapCard`/`ClientRefreshZonesCard` für die Auffrischung
  nach Paketende, HR-Kennzahlen mit `HrMonthlyCard` für Monatsreihen mit
  wählbarer Kennzahl), `MarketingOfficeReportCards.swift` (Ads-Analyse, Besucher-Funnel, eigene
  Office-Karten mit `OfficeMonthlyCard`; seit 11.11.2026 `AdsBookingOutcomesCard` — Buchungsergebnis nach
  Herkunft als gestapelte Säulen je Herkunft mit Umschalter Anzahl | Anteil | Verlauf, Snapshot
  `testRenderAdsBookingOutcomes`; seit 14.12.2026 `AdsBookingFunnelCard` — Buchungstrichter der Website als
  Balken je Stufe mit Wert und Anteil vom Start, Schalter Herkunft und Gerät, Snapshot
  `testRenderAdsBookingFunnel`). Das Office-Teammeeting nutzt die Verkaufs-, Termin-,
  Widerruf- und Ads-Karten wieder; sie laufen über denselben Schalter in `ReportStatisticCard`.
- **Bewusste Abweichungen:** Die Suchbegriff-Wortwolke ist eine Rangliste. Die Besucher-Listen
  (Funnel-Vergleich, Herkunft, Geräte, Top-Unterseiten) teilen sich `VisitorListCard`, deren Tabelle
  alle Zahlenfelder zeigt. „Ads vs. Organisch" ist eine Gegenüberstellung ohne Tabellen-Seite.
- **Mehr-Endpoint-Karten** (`ads.sources` mit `entry`, `besucher.timeseries` mit `series`) bekommen
  die Zusatzdaten über `card.extra` → `_extra.<name>` im `ReportCardLoader`.
- **Nachweis:** `AppointmentReportsUITests` (`testFurtherReportPages`,
  `testMarketingOfficeReportPages`, keine Web-Karte). PHP `AppReportsTest` prüft, dass **jede** Karte
  **jedes** Berichts aus der `ReportRegistry` einen Baustein hat; eine neue Statistik ohne
  `native`-Feld bricht den Lauf.
- **Drilldowns als Sheet:** `DailyCellDetailSheet.swift` (Zelle der Tagesmessung) und seit
  02.11.2026 `StaffTreatmentsSheet.swift` — Antippen einer Mitarbeiterin im Behandlungs-Ranking
  (Rangliste oder Tabelle) zeigt ihre Termine mit geplanter Zeit neben Check-in und „Termin
  beenden“ aus dem Hub (`GET …/staff-performance/treatments/{staffId}`, derselbe Endpunkt wie
  das Web-Modal). `ReportRanking` und `ReportMonthTable` (flache Liste) haben dafür ein
  optionales `onSelect`.

### Native eigene Dashboards (seit 27.09.2026)

**Für Endanwender:** Eigene und geteilte Dashboards öffnen in der App als eigene Seite: oben Name,
„Eigenes Dashboard“ bzw. „Geteilt von …“, Standort und **Zeitraum** (Gesamter Zeitraum, letzter Monat,
3/6/12/24 Monate — je Dashboard gemerkt), darunter die gewählten Kennzahlen und alle Kacheln in der
Reihenfolge des Dashboards; auf dem iPad stehen halbe Kacheln nebeneinander. Bearbeiten und Teilen
gehen über ⋯ in die Hub-Fassung, ein neues Dashboard entsteht wie bisher über den Assistenten.
Seit 18.10.2026 stehen unter dem Kopf die **Links** des Dashboards (Masterplan, Asana — öffnen außerhalb
der App) und der **Notiz-Verlauf** mit Eingabefeld; **Notiz-Kacheln** erscheinen an ihrer Stelle zwischen
den Statistiken. Neu als native Karten: **Nachfass-Ergebnis** und **Google-Bewertungen**, dazu der
Online/Offline-Schalter der No-show-Matrix.

**Für Entwickler:**

- **Endpunkt:** `GET /api/app/reports/page?dashboard=<id>` (`AppReportsService::dashboardPage`) —
  dieselbe Form wie der Berichtsrahmen, gebaut aus `CustomDashboard::visibleTiles()` (Kacheln ohne Recht
  fallen weg), `route` = `dashboard:<id>`, zusätzlich `dashboard {id, shared_by, can_edit}`; nur eigene
  oder mit mir geteilte Dashboards, sonst 404. Karten tragen jetzt `filters` (gemeinsamer Baustein
  `card()` für Bericht und Dashboard).
- **Zeitraum:** wie `_presetDateFrom` im Web (erster Tag des Startmonats inkl. laufendem Monat,
  `ReportPageModel.dateFrom`), als `date_from` **nur** an Endpunkte von Karten mit Filter `range`
  (samt Zusatz-Endpunkten). Freier Zeitraum bleibt in der Hub-Fassung.
- **Navigation:** `ReportPageModel.route(for:)` erkennt `/hub/reports/custom-dashboard/{id}`;
  Unterseiten (`/share`) und `?view=web` bleiben Web.
- **Rankings** `sales.branch-ranking`/`sales.seller-ranking` (nur Dashboard-Kacheln) als
  `SalesRankingCard`. `AppReportsTest` verlangt seitdem für **jede** Statistik der Registry einen Baustein.
- **Fallstrick Swift Charts:** Ein scrollbares Diagramm, dessen Spalten sich ändern (anderer Zeitraum:
  40 → 3 Monate), stürzte mit dem alten Scroll-Zustand ab (`FixedWidthInteger.init` in
  `OnScrollGeometryChangeModifier`). Alle Scroll-Diagramme tragen deshalb `.id(<Spalten>)` und werden
  bei neuen Spalten neu aufgebaut.
- **Links, Notizen, Notiz-Kacheln (18.10.2026):** `dashboard.links`, `dashboard.notes`, `dashboard.notes_path` im
  Rahmen; Karten aus `CustomDashboard::displayTiles()`, Notiz-Kachel als `key = dashboard.note` mit `note`
  (`DashboardNoteCard`, Karten-ID `note-<id>` statt `key` — sonst kollidieren mehrere Notiz-Kacheln im
  `ForEach`). Notiz schreiben/löschen über `ReportPageModel.addNote/deleteNote` → dieselben Hub-Endpunkte wie das
  Web (`hub/reports/custom-dashboard/{id}/notizen`). `DashboardLinksNotesSection` in
  `Reports/DashboardNotesViews.swift`; Karten `FollowUpResultCard`/`GoogleReviewsCard` in
  `Reports/BookingCockpitCards.swift`; Snapshots `BookingCockpitSnapshotTests` (Bilder der Klickanleitung App 14).
- **Kachel ohne Embed-Adresse (20.10.2026):** `EmbeddedStatisticCard` lädt bei leerem `embed` nie eine WebView (sie
  würde die Startseite laden — ältere App-Builds ohne `dashboard.note` zeigten so „Gute Nacht, Jan!“), sondern einen
  Hinweis „neuere App-Version“. Snapshot `testRenderDashboardNotes` (`ReportPageSnapshotTests`).
- **Nachweis:** `AppointmentReportsUITests.testCustomDashboardPage` (lokales „App-Prüfdashboard“ des
  Testnutzers, Zeitraumwechsel, keine Web-Karte), PHP `AppReportsTest::dashboard_page_lists_visible_tiles_in_order_and_width`.

### Native Freunde werben und Google-Bewertungen (seit 27.09.2026)

**Für Endanwender:** **Freunde werben** (Verträge → Geschenk-Symbol) zeigt oben „Jetzt überweisen“:
je auszahlbarer Prämie eine Karte mit IBAN, Inhaber, Betrag und Zweck zum Kopieren und „Überweisung
erfolgt“. Darunter die übrigen Werbungen (Wartet, Ausgezahlt, Blockiert). Ein Tipp öffnet die Einzelheiten
mit Bankdaten, Werber und Vertrag korrigieren und „50 € Rabatt verrechnen“. **Google-Bewertungen**
(Bonus-Board → ⋯) erfasst eine Bewertung mit Institut, Sternen und „Text einfügen“; darunter stehen der
Positiv-Saldo je Institut und die Bewertungen des Monats (Entfernen per langem Druck).

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 2 „Aufgabe zuerst“ für beide Seiten.
- **Endpunkte wie im Web:** `/hub/contracts/referrals/list` und die Korrektur-Endpunkte
  (`bank-details`, `referrer`, `contract`, `contract-options`, `apply-discount`, `confirm-payout`),
  `/hub/contracts/referrers/search`; `/hub/bonus/google-bewertungen/data`, `POST`, `DELETE …/{id}`.
- **Leistung:** Die Liste lädt `contract.payments` vor; `ContractReferralService::firstSepaPayment()`
  filtert dann im Speicher statt je Werbung abzufragen.
- **Verwendungszweck** der Überweisung ohne Namen der Geworbenen (landet beim Konto des Werbers).
- **Web-Brücke:** `bridge.js` `NATIVE_PAGES` war seit dem Laser nicht mehr gepflegt — SPA-Links auf Laser,
  App-Geräte, Institute, Einstellungen und Widerrufe öffneten die Web-Fassung. Seit 27.09.2026 abgeglichen;
  jede neue native Mehr-Seite gehört dort mit hinein.
- **Nachweis:** `ReferralsReviewsUITests`, PHP `ContractReferralTest`, `BonusBoardPageTest`.

### Native Widerrufe (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Widerrufe“ ist in der App eine Liste mit Suche und Chips (Offen, Fällig, Beim RA,
Abgeschlossen); fällige Wiedervorlagen stehen oben. Ein Tipp öffnet die **Fallakte** wie bei den
Verträgen: oben Status, Frist („Fristgerecht · Tag 3“), Wiedervorlage und Liegezeit, darunter die Reiter
**Überblick** (Grund, Behandlungsstand, Fall, Verknüpfungen, Aktionen), **Verlauf** (Notiz schreiben,
Zendesk, Mails, WhatsApp, Systemeinträge), **Dokumente** (Vorschau), **Umsetzung** und – sobald ein
Anwalt beteiligt ist – **Anwalt**. Aktionen: Abschließen mit Ergebnis (bei Down-/Upgrade mit
Folgevertrag), An Rechtsanwalt abgeben bzw. zurück, Fall bearbeiten. „+“ erfasst einen neuen Widerruf in
vier Schritten. Dokumente lassen sich fotografieren, aus Fotos oder Dateien hochladen und löschen; im
Reiter „Anwalt“ werden Ergebnis, Kosten und Schriftwechsel (mit Anhang) festgehalten, in „Umsetzung“ geht
die Restsumme ans Forderungsmanagement. SEPA-Storno, Fernabsatz und Downgrade vor Ort öffnen die
Hub-Fassung als Blatt.

!!! nutzerhandbuch "Bedienung: Widerrufe 1–5"
    [https://hilfe.hub.glattt.com/widerrufe/1/](https://hilfe.hub.glattt.com/widerrufe/1/)

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 2 „Fallakte mit Reitern“ (verworfen: Postfach, Board).
  „Neuer Widerruf“ erscheint im Web seitdem nur mit `manage_revocations` — dem Recht, das das Speichern
  verlangt (vorher mit `create_revocations` → 403).
- **Endpunkte:** neu `GET /hub/cancellations/{id}/data` (Fall als JSON inkl. Frist, Behandlungsstand,
  Vertrag, RA-Summen, Dokumente, `can.manage|gocardless`, Auswahllisten Gründe/Ergebnisse); die Liste
  `GET /hub/cancellations/data` trägt zusätzlich `can.manage` und `reasons`. Sonst dieselben wie das Web
  (`PUT /hub/cancellations/{id}`, `…/notes`, `…/conversation`, `search-contracts`,
  `/hub/contracts/{id}/cancellation-data`, `POST /hub/contracts/{id}/cancellation`).
- **App:** `Cancellations/` — `CancellationsView` (Liste, iPad: Liste + Akte), `CancellationCaseView`
  (Akte, Blätter an der Wurzel), `CancellationSheets` (Bearbeiten, Abschließen, Erfassen),
  `CancellationsModel`, `CancellationModels`. `/hub/cancellations/{id}` öffnet über
  `AppState.cancellationFocus` den Fall (Suche, Push, Kontextmenü, Vertragsseite).
- **GoCardless nie automatisch** (Wissen `kein-automatischer-zahlungsplan`): Abschließen setzt nur den
  Status; das Mandat storniert der Schritt „Umsetzung“ in der Hub-Fassung.
- **Schritt 2 (27.09.2026):** Upload `POST …/documents` (`files[]`, je Datei ein Aufruf; HEIC wird vorher
  JPEG), Löschen `DELETE …/documents/{doc}`, `POST …/costs`, `POST …/correspondence` (multipart mit
  Anhang oder JSON), RA-Ergebnis über `PUT` (`ra_outcome`, `ra_recovered_amount_cents`), Übergabe
  `POST …/receivables`. Auswahllisten (`cost_types`, `ra_parties`, `ra_outcomes`) liefert der Fall-Endpunkt.
  Bei fünf Reitern zeigt die Leiste Symbole mit VoiceOver-Beschriftung.
- **Nachweis:** `CancellationsUITests`, `CancellationsSnapshotTests` (nachgezogen 27.09.2026, Bilder der
  Klickanleitung App 17), PHP `CancellationCasePageTest` (Datenendpunkt, Knopf-Recht).
- **Folgevertrag fehlt (20.10.2026):** `GET /hub/cancellations/{id}/data` trägt `successor_hint`
  (`missing`, `reaction`, `candidates[]` mit `id`, `contract_number`, `body_zone_count`, `signed_at`,
  `total_value_cents`) — nur mit `manage_revocations`, nur bei abgeschlossenem Upgrade/Downgrade ohne
  Folgevertrag, sonst `null` (alte Server: Feld fehlt, alle Felder im Swift-Modell optional). Quelle ist
  `CancellationCaseController::successorHint()` über `SuccessorContractLinker`, dieselbe wie die
  Hinweiskarte der Web-Fallseite. Die Übersicht zeigt oben die Karte „Folgevertrag fehlt“ mit je einem
  Knopf je Kandidat; der Tipp fragt per `confirmationDialog` nach und ruft `POST
  /hub/cancellations/{id}/link-successor` (dieselbe Route wie das Web, antwortet bei `Accept: application/json`
  mit `{success, message}` statt Redirect; Kandidaten-Prüfung serverseitig). GoCardless wird nicht angefasst.
  Test `SuccessorContractLinkerTest`, Swift `CancellationsSnapshotTests.testSuccessorHintParsing`.


### Native Forderungen (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Forderungen“ ist in der App die Arbeitsliste des Büros: oben die Kennzahlen
(offen, zu erledigen, Zahlung prüfen, läuft, ruhend, gerichtlich), darunter Suche und die drei
Register **Zu erledigen**, **Zahlung prüfen** und **Läuft** — Überfälliges steht zuerst. Das ⋯ führt
zum **Bestand nach Stufe** (die Stufenleiter des Webs mit Anzahl, Summe und aufklappbaren Fällen), zu
den **gerichtlichen Fällen**, zum **Kundenkonto-Fall** und zu den Vorlagen (Hub). Ein Tipp öffnet die
**Fallakte**: Name, Fall, Vertrag, Einstieg; Status, Weg und Frist als Marken; Hinweise bei ruhendem
Fall, offener RLS-Entscheidung und offenem Kundenkonto; die Karte **Nächster Schritt** mit genau
einem Knopf; die Reiter **Überblick** (Forderungsaufstellung mit Positionen, Kosten, Zahlungen,
angehängte Lastschriften, Fall, Verknüpfungen), **Ratenzahlung** (seit 15.11.2026 mit „Vereinbarung
nicht eingehalten …“: Blatt mit der Wahl des Wiedereinstiegs, Optionen und Vorbelegung aus `rzv.breach`)
und **Gericht** (nur wenn es sie gibt) und **Verlauf** (Notiz, Zeitleiste, das Schreiben am Eintrag mit Wortlaut, PDF und Zendesk).
Der Schritt öffnet das **Schreiben in echter Optik**: Betreff (E-Mail), „Text anpassen“, „Gesamtsumme
fällig stellen“ (wo das Web es anbietet), bei der 1. Mahnung der Schalter „SEPA-Einzüge jetzt pausieren“
(vorbelegt an, aus `sepa_pause_option`; die App schickt `pause_sepa`), Anschrift korrigieren (Brief) und ein Knopf — E-Mail per
Zendesk oder PDF mit Vorschau zum Drucken und Teilen. Unten die Leiste Zahlung · Notiz · RZV · Mehr
(extern nachtragen, Kosten mit Beleg, Bezahllink, ruhend stellen/fortsetzen, Phorest archivieren,
SEPA pausieren/fortsetzen, Anschrift, abschreiben). Auf dem iPad stehen Liste und Akte nebeneinander.

!!! nutzerhandbuch "Bedienung: App 16 – Forderungen in der App"
    [https://hilfe.hub.glattt.com/app/16/](https://hilfe.hub.glattt.com/app/16/)

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 1 „Arbeitsliste und Akte“ mit dem Schritt-Blatt aus
  Entwurf 3 und der Stufenleiter aus Entwurf 2 als Seite „Bestand“ (verworfen als Einstieg: Stufenleiter,
  Schritt-Stapel). Artefakt: https://claude.ai/artifact/LCx1jowjK9Wwh3jHsyCASn.
- **Endpunkte:** neu `GET /hub/receivables/{case}/data` (Recht `view_receivables`) — die ganze Akte
  aus `ReceivablesController::caseContext()`, den seither auch `show()` nutzt: `casePayload` + `client`,
  `balance` (mit `appended_pending_cents`, `open_excl_appended_cents`), `principal_items`, `costs`,
  `payments` (`can_void`), `appended_payments`, `next_action`, `full_balance_option`,
  `discardable_message_id`, `allocatable`, `rzv` (Vereinbarung, Raten, offene GC-Einzüge, Mandatsstand),
  `judicial`, `events` (Schreiben am Eintrag mit `pdf_url`, `zendesk_url`, `discardable`),
  `zendesk_tickets`, `contract`, `sepa_paused`, `phorest_archived`, `account_balance`, `can`
  (manage/write_off/contracts/clients), `options` (Zahlungsarten, Kostenarten, Ruhegründe,
  Gerichtsstufen, Datumsfelder). Sonst dieselben wie das Web: `data` (jetzt mit `can`), `clients?ids=`,
  `action-preview`, `action`, `mark-external`, `messages/{m}/discard`, `rls-decision`, `payments`,
  `payments/{p}/void`, `costs` (multipart mit Beleg), `payment-link`, `hold`, `resume-hold`, `notes`,
  `sepa-pause`, `sepa-resume`, `archive-phorest`, `judicial`, `rzv`, `rzv/{a}`, `client-address`,
  `write-off`, `account-balances`, `POST /hub/receivables`, `messages/{m}/pdf`.
- **Web gleich mit:** `getForClient()` liefert den nächsten Schritt (Kundenseite zeigte fällige Fälle
  als „Zahlung prüfen“), `casePayload` trägt `entry_label`, `is_hard_path`, `deadline_iso`,
  `appended_pending_cents`; Beschriftungen in `DebtCase::ENTRY_LABELS`, `DebtCaseEvent::COLORS`,
  `PAYMENT_METHOD_LABELS`, `JUDICIAL_DATE_FIELDS`. Objektmenü der App: Anker `uebersicht`,
  `ratenzahlung`, `verlauf` (statt des nie vorhandenen `zahlungen`).
- **App:** `Receivables/` — `ReceivablesView` (Liste, iPad: Liste + Akte; Blätter Bestand, Gericht,
  Kundenkonto-Fall), `ReceivableCaseView` (Akte, Rückfragen und Blätter an der Wurzel),
  seit 11.12.2026 mit dem Banner „Vermutlich schon bezahlt“ samt Knopf zum Direktzahler-Vertrag
  (`direct_contract_hint`) und der Formulierung „angehängt (Einzug wartet auf neue Bankverbindung)“
  (`balance.appended_awaits_mandate`) — beide Felder optional, ein älterer Hub liefert sie nicht,
  `ReceivableActionSheet` (Schritt-Blatt mit `LetterPreviewView` = WKWebView ohne Scrollen, Höhe aus
  `scrollHeight`, Zoom wie `resizeFrame()`; angepasster Text wird per JS in `#editable-body` gesetzt),
  `ReceivableSheets` (extern, Zahlung mit Zuordnung, Grund-Dialog, Kosten mit Kamera/Fotos/Dateien,
  Ruhend, SEPA fortsetzen, Gericht, RZV mit Ratenzeilen, Anschrift, Bezahllink), `ReceivablesModel`,
  `ReceivableModels`. `NativeMorePage.receivables`, `/hub/receivables/{id}` über
  `AppState.receivableFocus` (Suche, Push, Kontextmenü, Vertrag, Widerruf), `bridge.js`
  `NATIVE_PAGES`/`NATIVE_PATTERNS`. Offline: letzter Stand der Übersicht je Standort (`OfflineStore`).
- **GoCardless nie automatisch** (Wissen `kein-automatischer-zahlungsplan`): Pausieren, Fortsetzen,
  Einzug per GoCardless und Verknüpfen sind Rückfragen bzw. Schalter; das **neue SEPA-Mandat** im
  RZV-Dialog bleibt eingebettet (`?shell=native#ratenzahlung`).
- **Nachweis:** `ReceivablesSnapshotTests` (Liste, Stufenleiter, vier Reiter, iPad-Split, dazu Pfad-,
  Format- und Arbeitslisten-Tests), `ReceivablesUITests`, PHP `ReceivablesAppDataTest`
  (Datenendpunkt, Rechte, Schreiben im Verlauf, Kundenseite).

### Native Seite „Überlegt noch“ (Mehr-Seite, seit 17.10.2026)

**Für Endanwender:** Kennzahlen, Suche und die Reiter Offen / Link / Erledigt; heute fällige Kundinnen
stehen oben. Ein Tipp öffnet die Akte mit Beratungsnotiz, „Anrufen“ und den drei Hauptaktionen (Link per
WhatsApp, Termin buchen, Nicht erreicht), der Rest unter „Mehr“. Wer aus der Akte anruft, bekommt beim
Zurückkommen das Blatt „Wie lief der Anruf?“. Auf dem iPad stehen Liste und Akte nebeneinander.
Seit 18.10.2026 steht „Termin verpasst“ als eigener Abschnitt über „Heute fällig“ (Akte mit Termin,
Buchungsweg und automatischer WhatsApp), der vierte Reiter „Reakt.“ listet die Reaktivierung zum Ankreuzen
mit „Link an N senden“ (Rückfrage am Knopf).
Seit 14.12.2026 steht über der offenen Liste „Alle anschreiben (N)“ (Nachfass-WhatsApp ohne Anruf, je
Kundin einmal) und in der Akte „Nachfassen per WhatsApp“ — beides mit Rückfrage am Knopf.

!!! nutzerhandbuch "Bedienung: App 27 – Überlegt noch in der App"
    [https://hilfe.hub.glattt.com/app/27/](https://hilfe.hub.glattt.com/app/27/)

**Für Entwickler:** Entwurf 1 „Anrufliste mit Ergebnis-Blatt“ (Jan, 17.10.2026, Artefakt
https://claude.ai/artifact/TxYeFqQujH4oNe42DQuGmz). Dieselben Endpunkte wie das Web (`hub/ueberlegt-noch/…`),
„Termin buchen“ öffnet den Slot-Finder mit `BookingTarget.stillConsideringCaseId` (Notiz + Abhaken,
„Termin an anderem Gerät bereits gebucht“). Ergebnis-Blatt über `scenePhase` nach `openURL(tel:)`.
Snapshots: `StillConsideringSnapshotTests` (im Snapshot statt `ScrollView`/`Menu` feste Stapel). Welle 2
(Entwurf 1 „Ein Stapel, Grund als Chip“, Artefakt https://claude.ai/artifact/Bp5sTxKhM2xergJTXjdJRr):
`StillConsideringRow.reason`, `missedRows`/`dueRows`/`laterRows`, Reiter `.reactivation` mit
`selected`/`sendSelected()` → `hub/ueberlegt-noch/reaktivierung/senden`; Snapshots `still-considering-missed`
und `still-considering-reactivation-ipad`. Nachfassen (14.12.2026): `StillConsideringNudgeInfo` aus
`data.nudge`, `StillConsideringNudgeBar` über der offenen Liste (nicht offline, nicht während der Suche),
`sendNudges()` → `hub/ueberlegt-noch/nachfassen/senden` (Standort der App), `sendNudge(id)` →
`…/{id}/nachfassen`; die Zeilen-Felder `nudgeable`, `nudgeSentAt`, `nudgeVariantLabel` sind optional
(ältere Hub-Stände, gesicherte Offline-Stände). Wiki [Überlegt noch](UEBERLEGT-NOCH.md).

### Native glatttipedia (Mehr-Seite, seit 19.10.2026)

**Für Endanwender:** „Wissen“ im Mehr-Menü (iPhone) bzw. das Buch-Symbol in der iPad-Seitenleiste öffnet
die glatttipedia zum Lesen: Umschalter Institut · Büro · Leitung, Suche (Tippfehler, ganze Fragen), Kapitel
und Seiten als Fließtext mit Überschriften-Chips und Sprungliste (⋯), Prozesse und BPMN als Schrittfolge mit
Verantwortlicher, Bilder in der Lightbox („In Safari öffnen“ erst dort), Pflichtseiten mit „Gelesen und
verstanden“ am Fuß, „War diese Seite hilfreich?“ und „Veraltet melden“. Auf dem iPad stehen Seitenleiste
(Suche + Kapitelbaum), Text und Inhaltsverzeichnis/Metadaten nebeneinander. Zuletzt gelesene Seiten bleiben
offline lesbar. Schreiben, Struktur, Versionen und Drive bleiben der Redaktion im Browser.

!!! nutzerhandbuch "Bedienung: App 28 – Die glatttipedia in der App"
    [https://hilfe.hub.glattt.com/app/28/](https://hilfe.hub.glattt.com/app/28/)

**Für Entwickler:** Entwurf 2 „Wie im Hub“ (Jan, 19.10.2026, Artefakt
https://claude.ai/artifact/HqtjgeEYwhmEUPy9vKJTcv). `NativeMorePage.wissen` (`/hub/wissen`), Unterpfade
`/hub/wissen/{bereich}[/{seite}]` landen über `isWissenPage()` ebenfalls dort und setzen `AppState.wissenFocus`
(Bereich wechseln, Seite öffnen); reservierte Segmente (`redaktion`, `bearbeiten`, `api`, …) und der Kiosk
`/shared/wissen` bleiben Web. Endpunkte wie das Web: `hub/wissen/api/tree` (Bereiche mit `chapters`/`primary`,
Startseite, Aktionen), `hub/wissen/api/seite/{id}` (seit 19.10.2026 je Block `text` = `KnowledgeBlocks::blockText`,
Institut-Blöcke `facts`, dazu `path`, `children`, `ack`, `feedback`), `hub/wissen/api/suche`,
`POST …/bestaetigen` und `…/rueckmeldung`. Dateien `ios/glatttHub/Wissen/`: `WissenModels` (Baum, Seite, Blöcke,
`WissenInline` HTML→Markdown für `AttributedString`), `WissenModel` (Baum, Seiten-Cache, Suche mit 250 ms
Entprellung, Offline-Snapshot Baum + 40 Seiten als rohes JSON), `WissenView` (iPhone-Liste, gepushte Seite mit
eigenem Kopf, iPad drei Spalten ab 1000 pt), `WissenBlocks` (alle Blocktypen aus `blocks.blade.php`; Prozess und
BPMN aus dem Klartext, Menüs/Picker/TextField im Snapshot als statische Nachbildung). Snapshots
`WissenSnapshotTests` (`wissen-list`, `wissen-page`, `wissen-ipad`), Hub-Test
`seiten_json_traegt_klartext_pfad_unterseiten_bestaetigung_und_rueckmeldung_fuer_die_app`. Wiki [Wissen](WISSEN.md).

**Anleitungen und Tool-Seiten (seit 24.11.2026, ab Build 139).** Jan folgte der Empfehlung: Entwurf 1 „Wie im Hub“
(drei Entwürfe mit iPad: https://claude.ai/artifact/Vvtq9Aj52dTz97nkUfTLAm). `WissenGuides.swift` setzt den Block
`guide` als Karte im Lesefluss (`WissenGuideCard`: Frage, Einleitung, Tool-Kopfzeile mit Logo oder Kürzel-Kachel,
Schritte, Bild, Video-Link, Zusätze, Knopf ins Tool; in regulärer Breite steht das Bild neben den Schritten),
eingeklappte Anleitungen als `WissenDisclosure`. Tool-Seiten (`kind = tool`) bekommen `WissenToolHead` und
`WissenToolGuidesSection` — alle Anleitungen nach Thema mit Zusatzfilter „Leitungsaufgaben / Büroprozesse“
(`@AppStorage("wissen-anleitungen-filter")`, Standard aus, wie im Web); steht der Block `guides` auf der Seite,
erscheint die Liste dort statt am Ende. Das Tool-Verzeichnis (`kind = tools`) zeigt `WissenToolDirectory`. Daten
kommen fertig aufgelöst aus `hub/wissen/api/seite/{id}` (`blocks[].data.guide`, `tool`, `tool_guides`,
`tool_directory`) — die Zielgruppe filtert der Hub, alle neuen Felder sind optional. **Ältere Builds** zeigen an
einem Anleitungs-Block den Hinweis „Dieser Inhalt („guide“) wird in einer neueren Fassung angezeigt“ und auf
Tool-Seiten nur den Text. Snapshots `wissen-anleitung`, `wissen-tool`, `wissen-tools` (+ `-ipad`), Modelltest
`testGuidesAndToolPagesParse`.

### Native Zufriedenheit (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Zufriedenheit“ zeigt oben die Kennzahlen (Folgeaufgaben, Kandidatinnen, versendet,
beantwortet) und drei Stapel. **Aufgaben** listet Rückrufwünsche (Sterne, Text, Nummer, „Anrufen“,
„Erledigt“) und Auffrisch-Wünsche („Termin buchen“ in den Slot-Finder, „Erledigt“). **Kandidatinnen**
zeigt je Kundin Paket, Paketende und Hinweise (Widerruf, verfallen, kein Kanal); der Knopf am Rand nennt
den voraussichtlichen Kanal (WhatsApp, E-Mail) und fragt vor dem Senden nach; Wischen nach links
überspringt mit Grund. **Verlauf** filtert wie im Web (Versendet, Beantwortet, Übersprungen,
Fehlgeschlagen), Zurückholen per Wischen. Ein Tipp öffnet die **Detailkarte** (Paket, Versand mit
Kanal oder Gründen, Sterne, Feedback, Folgeaufgaben, Kundin öffnen). Nach unten ziehen sucht neue
Kandidatinnen. Auf dem iPad stehen die drei Stapel nebeneinander.

!!! nutzerhandbuch "Bedienung: App 18 – Zufriedenheit in der App"
    [https://hilfe.hub.glattt.com/app/18/](https://hilfe.hub.glattt.com/app/18/)

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 1 „Drei Stapel“ mit dem Kanal-Hinweis aus Entwurf 3
  (verworfen: Stimmungsbild, Durchgehen). Artefakt: https://claude.ai/artifact/E7m7xyJsXEp4CxZtXkghD6.
- **Endpunkte wie im Web:** `GET /hub/zufriedenheit/data` — neu `hints=1` (je Kandidatin `channel_hint
  {channel, blockers}` aus `SatisfactionSurveySender::channelPreview()`, dieselbe Kanalwahl wie beim
  Senden, nur lesend) und `can {manage, book}`; `refresh=1` beim Ziehen zum Aktualisieren. Aktionen
  `senden`, `ueberspringen`, `zurueckholen`, `folgeaufgabe-erledigt`. Kein neuer Endpunkt.
- **App:** `Satisfaction/` — `SatisfactionView` (iPhone: `SatisfactionList` mit Segment, iPad:
  `SatisfactionPadView` mit drei Spalten), Stapel-Bausteine, `SatisfactionActions` als ein ViewModifier
  (Rückfragen, Überspringen-Blatt, Detailkarte, Meldungen), `SatisfactionModel`, `SatisfactionModels`.
  `NativeMorePage.satisfaction`, `bridge.js`, Mitteilungen „Rückruf/Auffrischung gewünscht“ führen in
  die native Seite. Offline: letzter Stand je Standort.
- **Senden ist Kundenkontakt:** immer Rückfrage; nennt Kanal oder die Gründe, warum der Versand
  scheitern würde. Kein Wischen zum Senden.
- **Offen (Jan):** Befragung je Standort einschalten (Meta-Vorlage, Admin-Einstellung, Google-Link);
  nächtlicher Lauf, der Kandidatinnen nur anlegt. Bis dahin: Ziehen zum Aktualisieren.
- **Nachweis:** `SatisfactionSnapshotTests`, `SatisfactionUITests`, PHP `SatisfactionSurveyTest`
  (Kanal-Hinweis und Rechte, Gründe ohne Versand).

### Native Trinkgeld (Mehr-Seite, seit 29.09.2026)

**Für Endanwender:** „Bewertungen“ (Team; bis 29.12.2026 „Bewertungen & Trinkgeld“) zeigt oben vier
Kennzahlen — seit 30.10.2026 Sterne zuerst (Ø Behandlung, Ø Ergebnis, Bewertungen, Trinkgeld) —,
darunter das Segment **Sterne | Bewertungen | Trinkgeld | Auszahlung** (Start: Sterne) und
Zeitraum-Chips (Monat, letzter Monat, 3 Monate, Jahr). Die **Rangliste** nennt je Behandlerin
Platz, Initialen oder Foto, Sterne-Zeile und Betrag mit Trend zum Vorzeitraum — die eigene Zeile
ist gold hervorgehoben; wer nur sich sehen darf, sieht seinen Platz im Verhältnis zum Team. Ein
Tipp öffnet die **Person** (Sterne beider Skalen, Trinkgeld, Bewertungen mit Kommentaren — nur
mit Recht). Der Reiter **Bewertungen** listet jede Bewertung als Karte (Kundin, Datum, Behandlerin,
Behandlung in Kurzform, Lob-/Problem-Karten, Kommentar (die eigenen liest jede Behandlerin, die der Kolleginnen nur mit Recht), rechts beide Sterne in Ampelfarbe; Kritik
mit rotem Rand) mit den Filtern Alle · Mit Kommentar · Kritik — ein Tipp öffnet die Kundenakte; hinter den Zonen steht seit 27.11.2026 die Sitzungsnummer („Beine · 7. Sitzung“). Im Reiter **Sterne** zeigt unter der Rangliste die Karte **„Sterne nach Sitzungsnummer“**, wie die Kundinnen je nach Anzahl ihrer Sitzungen bewerten (Säulen nach 1–5 Sternen, Linie Ø, Diagramm oder Tabelle). **Auszahlung** listet je Monat brutto, Gebühr (vorläufig oder endgültig), netto und ob
der Monat über den Lohnmonat ausgezahlt ist. Auf dem iPad stehen Liste und Person nebeneinander.
Die **Startseite** zeigt nach „Mein Bonus“ die Karte „Meine Bewertungen“ (Trinkgeld diesen Monat
mit Abstand zum nächsten Platz, Bewertung diesen Monat, Platz im Team, letzter Kommentar).
Beim **Beenden eines Termins** zeigt das Blatt die geplante Nachricht; den Schalter „Diesmal keine
Nachricht senden“ (nur dieses Mal / dauerhaft) bzw. „Diesmal trotzdem senden“ gibt es seit
29.10.2026 nur noch an Standorten mit „Team darf abwählen“ (`staffCanSkip`). Die **Kundenakte**
(Reiter Info) trägt die Sperre „Nachrichten nach der Behandlung“ — ohne dieses Recht nur zum Aufheben
(`team_can_change`).

!!! nutzerhandbuch "Bedienung: App 22 – Bewertungen in der App"
    [https://hilfe.hub.glattt.com/app/22/](https://hilfe.hub.glattt.com/app/22/)

**Für Entwickler:**

- **Eigene Kommentare (29.12.2026, TestFlight 452):** `TipStatisticsService::ratings()` liefert den Text der eigenen
  Bewertungen immer mit; `view_tip_comments` braucht nur, wer fremde lesen will. Je Eintrag sagt `can_read_comment`, ob der
  Text fehlt oder nur nicht gezeigt wird. Gilt in Web und App.
- **Sitzungsnummer und „Sterne nach Sitzungsnummer“ (27.11.2026):** `TipsRatingRow.sessionNumber`
  (`session_number`, optional) → `serviceLine`. Die Karte lädt `GET /hub/staff/trinkgeld/sitzungen`
  in `TipsModel.load()` als eigenen Versuch (`try?` — ein Hub-Stand ohne den Endpunkt lässt die
  Seite stehen, die Karte fehlt dann) nach `RatingBySessionStats` (alle Felder optional, auch im
  Offline-Stand `TipsSnapshot.sessionStats`). `TipsSessionStatsCard` (Reiter Sterne, iPhone unter
  der Rangliste, iPad in der linken Spalte) nutzt den Kartenrahmen `ReportStatFrame` nach dem Muster
  „Wie im Hub“; `RatingBySessionChart` zeichnet mit Swift Charts gestapelte Säulen (links Anzahl)
  und die Ø-Linie auf dieselbe Achse umgerechnet (rechte Marken 0–5 ★) — feste Rubriken, deshalb
  ohne Wisch-Fenster; Legende blendet Reihen aus, Tipp auf eine Säule zeigt die Werte.
  `RatingBySessionCard` (in `MoreReportCards.swift`, Verteiler `SalesStatisticCards`) ist dieselbe
  Karte als Kachel im Eigenen Dashboard (Registry `native: B`). Snapshots `tips-session-stats*`
  und `report-card-rating-by-session`.
- **Sterne zuerst (Jan, 30.10.2026):** `TipsModel.Segment` = `stars, ratings, tips, payouts`,
  Start `.stars`; `rows` sortiert nur im Reiter `.tips` nach Betrag. Reiter `.ratings`
  (`TipsRatingsSection`): „Alle“ aus dem Seitenabruf, die Filter `comment`/`critical` holt
  `setRatingFilter()` vom Hub (`…/bewertungen?filter=`), Zähler aus `counts`; ohne Netz wird der
  geladene Stand lokal gefiltert (`TipsRatingRow.isCritical` = dieselbe Regel wie der Hub).
  Neue Felder `service_short`, `cards`, `callback_requested` sind im Modell optional, damit alte
  Offline-Stände lesbar bleiben. `TipsRatingCard` ist ein Knopf → `/hub/clients/{id}`.
  Snapshot: das Personen-Blatt wird ohne `NavigationStack` gerastert (`TipsPersonContent`) —
  ImageRenderer stürzt danach sonst mit „no current update to enqueue action to“ ab.
- **Entscheidung (Jan, 29.09.2026):** Entwurf 1 „Rangliste mit meiner Zeile“ mit dem Abstand zum
  nächsten Platz aus Entwurf 2 (verworfen: Podium, Meine Seite zuerst); Startseite erst Bonus,
  dann Bewertungen. Artefakt: https://claude.ai/artifact/1nY15PXvRcRtb6BHNtdMgT.
- **Endpunkte wie im Web:** `GET /hub/staff/trinkgeld/data|bewertungen|auszahlung` mit
  `date_from`/`date_to`/`branch_id`; Startseite über `tips` im Rahmen `GET /api/app/start`
  (`TipStatisticsService::me()`, fehlt ohne je eine Anfrage als Behandlerin);
  Terminansicht `GET /hub/treatment-feedback/appointment/{branch}/{id}/status` und
  `feedback_decision` im Beenden-POST; Kundenakte `GET/POST /hub/treatment-feedback/client/{id}/preference`.
- **App:** `Tips/` — `TipsView` (iPhone `TipsList`, iPad `TipsPadView`), `TipsRankingRows`,
  `TipsPersonSheet`/`TipsPersonContent`, `TipsPayoutRows`, `TipsModel` (Segment, Zeitraum,
  Offline-Stand `TipsSnapshot`), `TipsModels` (`TipsRanking`, `TipsRatingRow`, `TipsPayoutMonth`,
  `TipsSummary`, `TreatmentFeedbackStatus`). `NativeMorePage.tips`, `bridge.js`,
  `CockpitView.tipsSection` (Abschnitt `tips`, `StartFrame.tips`), `TreatmentFeedbackChoice` im
  Beenden-Blatt, `ClientFeedbackPreferenceCard` im Reiter Info.
- **Nachweis:** `TipsSnapshotTests` (Segmente, Person, eigene Sicht, iPad, Modell-Prüfungen),
  Cockpit-Fixture `frameStaff` mit `tips`; PHP `TipsPageTest`, `TreatmentFeedbackTest`.

### Native Büro-Seite „Kundenportal“ (Mehr-Seite, seit 02.10.2026)

Entwurf A „Posteingang mit Kontext“ (Jan, 02.10.2026). `NativeMorePage.customerPortal` für den exakten
Pfad `/hub/kundenportal`. Die Dateien liegen in `glatttHub/CustomerPortal/`: `CustomerPortalModel` (Laden,
Aktionen über `jsonBody`, Offline-Stand), `CustomerPortalModels` (Zeilen aus `[String: Any]`,
`nonisolated` + `Sendable` für den `OfflineStore`) und `CustomerPortalView` (Liste, Auftrag,
Ablehnen-Blatt). Die Unterschrift lädt die App über `session.download` mit der Web-Sitzung und legt sie
nicht ab. Übernehmen und Verteilen fragen per `confirmationDialog` am Knopf nach (Jan: gleiche Rechte
wie im Web, kein Face ID). Snapshots: `CustomerPortalSnapshotTests` (Liste, Auftrag, Konten, iPad).

### Nativer Ereigniskalender (Berichtsseite, seit 14.12.2026)

**Für Endanwender:** Der Bericht „Ereigniskalender“ zeigt in der App das Diagramm mit dem
Beratungs-Trichter, den verkauften KPZ und den Ereignissen als farbige Punkte; ein Tipp auf einen
Punkt nennt das Ereignis. Darunter (iPad: daneben) stehen die Ereignisse als Zeitleiste nach
Monaten mit gebuchten Beratungen, Conversion und KPZ. Mit dem Recht zum Pflegen lassen sich
Ereignisse eintragen, ändern und löschen.

**Für Entwickler:** Gewählt aus drei Entwürfen (Jan, 14.12.2026: Entwurf 1 „Wie im Hub“ + Zeitleiste
aus Entwurf 2, https://claude.ai/artifact/SXbCdsi7At66wi6h1SD8ZK). Die Seite läuft im allgemeinen
Berichts-Rahmen (`ReportPageView`); die Karte `ereignisse.timeline` (Baustein D) ist
`EventCalendarCard` in `glatttHub/Reports/EventCalendarCards.swift`.

- **Endpunkte wie das Web:** Reihen über den Karten-Endpunkt (`…/reihen`, summierbare Bausteine je
  Tag — die App summiert Monate selbst, `EventCalendarMonths`), Ereignisse live über
  `…/ereignisse` (`EventCalendarStore`), Schreiben über `ReportPageModel.send()` (Web-Sitzung);
  422-Meldungen des Hubs erscheinen im Formular.
- **Diagramm:** Datums-Achse statt Rubriken — Monatswerte sitzen in der Monatsmitte, Ereignisse am
  echten Tag. iPhone zeigt 6, iPad 12 Monate. Trichter als gestapelte `AreaMark`, verkaufte KPZ als
  Linie, Hochrechnung des laufenden Monats gestrichelt mit hohlem Punkt. Tipp über `ChartTapSelect`
  wählt das nächste Ereignis; die Zeile darunter öffnet es.
- **Blätter:** Ansehen (`EventCalendarDetailSheet`) → „Bearbeiten“ öffnet das Formular erst im
  `onDismiss` des ersten Blatts. Reihen und Ereignisse laden in zwei `.task`.
- **Nicht nativ:** Vorschläge, Kategorien pflegen, weitere Kennzahlen und das Tage-Panel — über ⋯
  „Hub-Fassung öffnen“.
- **Tests:** `EventCalendarSnapshotTests` (Bilder hell/dunkel für iPhone und iPad, Monatssummen,
  Lesen der Antwort, Formular). Offen: UI-Test des Hauptpfads, Deck in der Serie „App“.

### Native BWA (Berichtsseite, seit 22.12.2026)

**Für Endanwender:** Die Auswertungen des Steuerbüros in der App (nur Geschäftsführung, Recht
`view_bwa`): Monat oben neben dem Standort, Kennzahlen, „Was auffällt“ mit Sprung in die Kosten,
Institute im Vergleich (direkt oder nach Umlage), Verlauf mit Vorjahr und Hochrechnung,
Plan/Ist, Kosten bis zur Einzelbuchung, Kostensuche und die Korrekturen mit den Original-PDFs.
Fachlich: [BWA](BWA.md).

**Für Entwickler:** Muster „Wie im Hub“ (Konzept B, Entwürfe mit iPhone und iPad vom 22.12.2026),
Karten in `glatttHub/Reports/BwaReportCards.swift`, eingehängt in `ReportStatisticCard`.

- **Monat als Seitenfilter:** neues, allgemeines Rahmenfeld `page_filters` von
  `/api/app/reports/page` (`AppReportsService::pageFilters`, bisher nur BWA: Schlüssel, Beschriftung,
  Optionen, erste = Standard). `ReportPageModel.pageFilterValues` hängt die Wahl an jeden
  Karten-Aufruf, ein Wechsel lädt alle Karten neu; im Kopf ein Menü neben dem Standort.
- **Sprung zwischen Karten:** `ReportPageModel.request(card:params:)` — die Zielkarte liest
  `cardRequest`, die Seite scrollt zu ihr (wie `bwa:drill` im Web).
- **Negative Werte:** Ergebnisse von Overhead-Kostenstellen sind negativ; `StackedColumnsChart`
  stapelt nur positive Werte. Deshalb eigene Bausteine `BwaMonthBars` (Säulen ab der Nulllinie,
  Vorjahr gestrichelt, Fenster/Zoom/Tipp wie die übrigen Zeit-Diagramme) und `BwaHorizontalBars`.
- **KPI-Zeile** zeigt immer den neuesten Monat — `WidgetKpiService` kennt keinen Monatsfilter.
- **Original-PDF:** `ReportPageModel.download()` lädt die Datei über die Web-Sitzung, `BwaCorrectionsCard` zeigt sie
  mit `.quickLookPreview` (seit 28.12.2026). Nie als Seite in den Tab laden, siehe „Bridge“.
- **Tests:** `BwaReportSnapshotTests` (hell/dunkel, iPhone und iPad, **nur erfundene Zahlen**;
  Monatsfilter und Route), PHP `BwaReportEndpointsTest::test_app_rahmen_mit_monatsfilter_und_nativen_karten`.
  Offen: UI-Test gegen den lokalen Hub, TestFlight-Build, Deck in der Serie „App“.

### Native Kundenservice (Mehr-Seite, seit 02.10.2026)

Postfach für die Kundenservice-Tickets (`ios/glatttHub/Support/`), dieselben Endpunkte wie das Web.
**iPhone:** Liste → gepushtes Ticket; Kundenkarte, Vorgänge und Zuständigkeit stehen im Verlauf.

**iPad — „Gespräch mit Inspektor“** (TestFlight #240, Jan 02.10.2026, Entwurf 1 aus
https://claude.ai/artifact/G7rW9QTdSoi6rocVBfu8zT): Vorher standen Liste, Gespräch und Details
nebeneinander, dem Gespräch blieben ≈ 280 pt. Jetzt höchstens zwei Inhaltsspalten (Regel aus #223):

- **Liste · Gespräch.** Anliegen, Team und Zuständig sind Menü-Chips im Kopf des Gesprächs
  (`responsibilityChips`), die Kundin steht als einzeilige Leiste darüber (Restbetrag, Forderung,
  nächster Termin — `clientStrip`, Tipp öffnet den Inspektor).
- **Inspektor** (`.inspector`, Knopf ⓘ, ⌘⌥I): Kundenkarte und Vorgänge (`aside`). Der Zustand
  gehört `SupportView`; ist er offen, weicht die Liste, damit das Gespräch breit bleibt.
- **Schmal** (Inhalt < 900 pt — Hochformat, geteilter Bildschirm): Die Liste lässt sich über den
  Knopf links ein- und ausblenden und klappt nach der Auswahl eines Tickets selbst weg.
- Snapshots `support-ipad` (Liste · Gespräch, 920 pt) und `support-ipad-inspector`; der
  ImageRenderer zeichnet keinen Inspektor, im Snapshot steht er deshalb als feste Spalte.

**Neues Ticket als Entwurf** (Jan 16.10.2026, Entwurf 1 „Entwurf im Ticket“ aus
https://claude.ai/artifact/8eXorSzkirzTVc7N1SbWmv — wie im Web): Das Stift-Symbol öffnet
`SupportDraftTicketView` — iPhone als Seite ohne Tab-Leiste (`pushMoreDetail`, Pfad `?neu=1`), iPad im
Detailbereich mit offenem Inspektor (`padDraft`). Betreff im Kopf, Kundin als Zeile (iPhone: Suchblatt
`SupportClientPickerSheet`, iPad: `SupportClientSearch` im Inspektor), Anliegen/Team als Chips, unten die
Antwortzeile mit Textbausteinen, Anhängen und Senden-Menü (Senden / & abschließen / offen lassen).
Nach dem Anlegen tauscht die Ansicht an Ort und Stelle gegen `SupportTicketView` (iPad: Listenauswahl).
Bei jedem Ticket ordnet „Kundin zuordnen/ändern“ (`clientAssignRow`, `.popover` = Blatt auf dem iPhone)
die Kundin über `POST /tickets/{n}/kundin` zu. Snapshots `support-new-ticket`, `support-new-ticket-ipad`,
`support-client-picker`.

### Native Unternehmensverträge (Mehr-Seite, seit 28.09.2026)

**Für Endanwender:** „Unt.-Verträge“ zeigt in der App zuerst, worum es dem Modul geht: die
**Kündigungsfrist**. Oben vier Kennzahlen (monatlich netto mit Jahreswert, nächste Frist mit Vertrag,
Verträge aktiv mit Anteil firmenweit, verstrichene Fristen), darunter die aufklappbare Sektion
**Kosten** (nach Vertragstyp und nach Standort — die Karten der Web-Seite), die Karte
**Kündigungsfristen** mit den drei nächsten Fristen (Datum, Resttage, Ampel: rot verstrichen, orange
binnen 30 Tagen, grün läuft) und dem Blatt „Alle N“, dann die Verträge **nach Typ gruppiert** mit
Monatssumme je Gruppe; Register Aktiv/Gekündigt/Abgelaufen, Suche über Name, Anbieter und
Vertragsnummer. Die **Vertragsseite** hat ein Fristband, Marken für Typ und Standort, dann Laufzeit &
Kündigung, Kosten (Intervall, je Monat, je Jahr, Preisanpassung), Anbieter mit Links, Notizen,
Dokumente (Vorschau mit Teilen) und die Änderungshistorie. Anlegen und Bearbeiten öffnen den
Hub-Assistenten als Blatt. Auf dem iPad stehen Liste und Vertrag nebeneinander.

!!! nutzerhandbuch "Bedienung: App 19 – Unternehmensverträge in der App"
    [https://hilfe.hub.glattt.com/app/19/](https://hilfe.hub.glattt.com/app/19/)

**Für Entwickler:**

- **Entscheidung (Jan, 28.09.2026, TestFlight-Befund 126):** Entwurf 1 „Fristen zuerst“ mit den
  Kostenkarten aus Entwurf 3 unter „Kosten“ (verworfen: Kostenbild mit Diagramm, Spiegel der
  Web-Seite). Artefakt: https://claude.ai/artifact/6EtQeXP7Y6p9ofYcLCnKG9.
- **Endpunkte (neu, Recht `view_company_contracts`, dieselbe Sichtbarkeit wie `index()`/`show()`):**
  `GET /hub/company-contracts/data` — `contracts` (je Vertrag `presentForApp()`: Typ-Labels,
  `branch_name`, `cancellation_deadline`, `days_until_deadline`, `deadline_level`
  none/expired/soon/ok, `monthly_cents`), `costs` (`total_monthly_cents`, `by_type`, `by_branch` je
  mit `monthly_cents` — `buildCostStats()` liefert dafür zusätzlich `by_type_cents`), `types`,
  `branch_names`, `can.manage`, `sees_all`; `GET /hub/company-contracts/{id}/data` — dieselbe
  Zeile plus `vendor`, Verlängerung, `price_increase`, Erinnerung, `notes`, `documents` (mit
  `serveDocument`-URL) und `changes`. Eingeschränkte Sicht (`data_scope_branch`) sieht firmenweite
  plus eigene Standort-Verträge, fremde `{id}` → 403.
- **App:** `CompanyContracts/` — `CompanyContractsView` (iPhone Liste, iPad Split 400 pt + Vertrag),
  `CompanyContractsList` (Kopf, Register, Kennzahlen, Kosten, Fristen, Suche, Gruppen mit
  `collapsed`), `CompanyContractDetailView` (`embedded` für den iPad-Split, Dokumente über
  `HubSession.download` + `QuickLookPreview`), `CompanyContractsModel` (Filter, Suche, `deadlines`,
  `groups`, Offline-Stand `company-contracts`), `CompanyContractModels`. `NativeMorePage.companyContracts`
  (`/hub/company-contracts`, `companyContractId()` für `/hub/company-contracts/{id}` →
  `AppState.companyContractFocus`), `bridge.js` NATIVE_PAGES/NATIVE_PATTERNS, Banner-Symbol
  `briefcase`.
- **Eingebettet bleibt die Editor-Engine:** Anlegen `…?shell=native&wizard=1`, Bearbeiten
  `…/{id}?shell=native&edit=1` als `AppointmentWebSheet`; `company-contract-wizard.js` liest die
  Parameter in `init()` (Bearbeiten klickt den Knopf `data-wizard-edit`). Nach „Fertig“ laden Liste
  und Vertragsseite neu. Dokument-Upload läuft über den Wizard, nicht nativ.
- **Nachweis:** `CompanyContractsSnapshotTests` (Liste, Vertrag, iPad — Bilder der Klickanleitung
  App 19; Fristen-Reihenfolge, Gruppen, Pfade), `CompanyContractsUITests` (Mehr → Unt.-Verträge,
  Kosten, Vertrag, Bearbeiten-Blatt), PHP `CompanyContractAppEndpointTest` (Ampel, Kosten, Detail,
  eingeschränkte Sicht, Recht).

### Zugangsdaten aus der Akte und Selfservice „Zugang einrichten" (seit 29.09.2026)

**Für Endanwender:** Im Konto-Reiter der Personal-Akte steht mit dem Recht „Zugangsdaten setzen
und senden" die Karte **Zugang**: PIN und/oder Passwort setzen und per E-Mail, WhatsApp
(Superchat) oder „WhatsApp auf dem Handy öffnen" senden, oder einen Selfservice-Link schicken.
Der Link öffnet auf einem Gerät mit App den nativen Bildschirm **Zugang einrichten** (PIN mit
Ziffernblock, dann Passwort). Wer Erstzugänge bekommen hat, muss sie nach der Anmeldung sofort
ändern — die App zeigt dafür denselben Bildschirm.

!!! nutzerhandbuch "Bedienung: App 13 – Personal und Lohnmonat"
    [https://hilfe.hub.glattt.com/app/13/](https://hilfe.hub.glattt.com/app/13/)

**Für Entwickler:** Technik im Wiki `USER-INVITATION-SYSTEM.md` (Abschnitt „Zugangsdaten aus der
Akte"). App: `StaffAccessCard.swift` (Modell + Karte + Blätter, Endpunkte
`hub/staff/{id}/access…` über `jsonBody` wegen 422-Feldfehlern), `AccessSetupView.swift`
(`AccessSetupRequest.token(from:)` für `/zugang/{token}`, `AppContainer.open` vor dem Login-Gate,
Sheets in `RootView` und `LoginView`; `CredentialChangeRequest` aus der Login-Antwort in
`HubSession.postCredentials`, Sheet in `RootView` nicht wegwischbar). Snapshots rendern
`AccessSetupContent` ohne NavigationStack.

### Leitungsbonus mit Stufen (Bonus-Board, ab Build 156)

`BonusStageCard` in `BonusBoardView.swift` steht für Leitungen ganz oben auf „Mein Board“: Treppe, vier
Ziele, Joker, KPZ-Bonus. Die Sätze kommen aus `stages.texts` der Board-Antwort, die App rechnet nichts
nach. Bei sehr großer Schrift stehen die Stufen untereinander. Startseite: `CockpitBonusHero` zeigt
Stufe, „2 von 4 Zielen“ und den Joker (`StartFrame.Bonus.Rule.stages`). Verwaltung:
`BonusStagesSection`/`BonusStageSheet` (Stufe setzen), Spalte „Werben“ in den Minimalzielen, Zielbündel
und Stufen im `BonusRuleWizard`. Ältere Builds zeigen die Regel ohne Treppe; das Speichern der
Stufen-Regel dort lehnt der Hub mit 422 ab. Snapshots `bonus-stages-*`, `bonus-admin-stages-*`; UI-Test
`BonusAdminUITests` gegen den lokalen Hub. Fachregeln: [Bonus-Board](BONUS-BOARD.md).

### Native Bonus-Verwaltung (Mehr-Seite, seit 28.09.2026)

**Für Endanwender:** Die Bonus-Verwaltung (Bonus-Board → ⋯ → Verwaltung) stellt in der App den
**Monat** in den Mittelpunkt. Oben der Monat mit Pfeilen, darunter die Karte **Monatsabschluss** als
Checkliste: offene Widerrufe, Minimalziele, Wert-Korrekturen und „Final einfrieren“ mit dem Hinweis,
ab wann das geht. Ein Tipp auf eine Zeile springt zum Abschnitt. Die **offenen Widerrufe** stehen
direkt darunter: je Fall Vertrag, Kundin, BG-Person und KPZ, dazu zwei Zeilen **Team** und
**Persönlich** mit den Knöpfen zählt / zählt nicht / parken (langer Druck: Begründung, Vertrag oder
Widerruf öffnen). **Minimalziele** zeigen Team, Leitung und Google je Institut (grau = aus dem
Vormonat übernommen) und werden über „Bearbeiten“ im Blatt geändert. **Wert-Korrekturen** listen
Kennzahl, Bezug, alt → neu und Begründung; „Neue“ öffnet das Blatt, langer Druck entfernt.
**Springertage** (seit 18.11.2026, iPad eigener Reiter) zeigen den KPZ-Ausgleich je Institut und jeden
Tag mit Quelle (askDANTE / von Hand / zählt nicht); fehlt der Einsatzort, steht der Tag als offener Punkt
in der Checkliste. Antippen öffnet das Blatt (Einsatzort nachtragen), „Ergänzen“ legt einen Tag an,
langer Druck schließt aus bzw. entfernt — dieselben Endpunkte `hub/bonus/springertage` wie im Web
(`BonusSpringerSection`, `BonusSpringerSheet`, Snapshot `bonus-admin-springer`).
**Zwischenstand einfrieren** geht jederzeit, **Final einfrieren** erst ab dem Folgemonat und mit
Warnung, wenn noch Fälle offen sind. Am Zwischenstand öffnet „⋯“ **Neu berechnen** bzw. **Entfernen** (seit 19.11.2026,
`refreshFreeze`/`deleteFreeze`, dieselben Endpunkte wie im Web). Unter **Regelwerk** liegen Bonus-Regeln, Challenges und die
Sichtbarkeit je Nutzerin: eine Liste mit Suche und Chips (Alle, Aktiv, Regeln, Challenges, Serie,
Ranking, Inaktiv), Challenges nach Monat; ein Tipp öffnet die **Regel-Akte** mit den Abschnitten des
Assistenten und Bearbeiten / Deaktivieren / Löschen; „+“ startet den **Assistenten** in vier Schritten
(Grundlagen, Empfängerinnen, Kennzahl & Bedingung, Prämie & Extras). Auf dem iPad stehen die
Abschnitte links, der Inhalt rechts.

!!! nutzerhandbuch "Bedienung: App 20 – Bonus-Verwaltung in der App"
    https://hilfe.hub.glattt.com/app/20/

**Für Entwickler:**

- **Entscheidung (Jan, 28.09.2026):** Entwurf 1 „Monat im Griff“ mit der Regel-Liste und Regel-Akte
  aus Entwurf 3 als Unterseite „Regelwerk“ (Entwürfe:
  https://claude.ai/artifact/CqJi9swiuCv4N36VwXVqaj). „Final einfrieren“ ist erst ab dem Folgemonat
  freigegeben (`monthEnded`), bei offenen Widerrufen mit Warnung und Rückfrage statt Sperre. Der
  Regel-Assistent ist nativ, weil er ein Formular ist und kein Editor.
- **Dateien:** `ios/glatttHub/Bonus/BonusAdminModel.swift` (Katalog, Regeln, Ziele, Stände,
  Korrekturen, offene Fälle, Sichtbarkeit; Aktionen; Checkliste; Kurzfassungen als Port von
  `bonus-admin.js`), `BonusAdminView.swift` (iPhone-Seite, iPad mit Seitenleiste, Karten,
  Blätter Einfrieren/Ziele/Korrektur), `BonusRulesView.swift` (Regelwerk mit Chips, Regel-Akte,
  Sichtbarkeit), `BonusRuleWizard.swift` (`BonusRuleForm` + vier Schritte), `NativeMorePage.bonusAdmin`
  (`/hub/bonus/verwaltung`), `bridge.js` `NATIVE_PAGES`.
- **Endpunkte wie im Web** plus ein neuer Katalog: `GET /hub/bonus/verwaltung/data` liefert
  Kennzahlen (`metricCatalog()`), Bonus-Klassen, Institute, aktive Nutzerinnen, `can.manage_rules` /
  `can.manage_challenges` und die Labels der Bedingungs-/Prämientypen — dieselben Listen, die
  `BonusAdminController::index()` in die Blade-Seite schreibt. Danach `hub/bonus/rules/data`,
  `targets`, `freezes`, `overrides`, `visibility` und `hub/bonus/data?view=management` (offene
  Widerrufe, Timeout 90 s); schreibend `POST/PUT/DELETE hub/bonus/rules`, `POST targets`, `POST
  freeze`, `POST/DELETE overrides`, `POST revocation-decisions`, `POST visibility`.
- **Rechte:** Seite mit `manage_bonus_rules` oder `manage_challenges`; ohne `manage_bonus_rules`
  lädt das Modell nur die Regeln und zeigt das Regelwerk mit Challenges (der Board-Endpunkt gäbe sonst
  keine Management-Sicht). Nach einem finalen Stand sind Ziele, Entscheidungen, Korrekturen und
  Einfrieren gesperrt (Banner).
- **Navigation:** Einstieg über das ⋯-Menü des Bonus-Boards (`container.navigate(toPath:)` →
  `NativeMorePage(url:)`). Regelwerk und Sichtbarkeit sind App-Pfade (`/hub/bonus/verwaltung/regeln`,
  `…/sichtbarkeit`) über `pushMoreDetail`; Regel-Akte, Assistent, Ziele und Korrektur sind Blätter,
  Einfrieren ein `.popover` am Knopf (iPhone: Blatt).
- **Swift-6-Falle:** `async let` mit `[String: Any]`-Antworten kompiliert nicht (non-Sendable) — die
  Endpunkte werden nacheinander geladen, `loaded` wird vor der langsamen Board-Antwort gesetzt.
- **Nachweis:** `BonusAdminSnapshotTests` (Bilder hell/dunkel iPhone und iPad, Checkliste, Gruppen,
  Kurzfassungen, Payload-Rundreise des Assistenten), `BonusAdminUITests` (Board → ⋯ → Verwaltung,
  Blatt Einfrieren, Regelwerk, Regel-Akte, Assistent), PHP `BonusBoardPageTest`
  (`test_verwaltungs_katalog_fuer_die_app`), Klickanleitung App 20.


### Native Formulare (Mehr-Seite, seit 28.09.2026)

**Für Endanwender:** **Mehr → Formulare** zeigt alle Formulare mit Suche und Chips (Alle,
Veröffentlicht, Entwürfe, Pflicht). Die **Akte** eines Formulars sagt, was es auslöst (Marken
„erzeugt Vertrag", „SEPA-Mandat", „Mitunterzeichner", „nur unter 18"), wo es erscheint, wie es
aufgebaut ist (Felder unter ihren Überschriften mit Pflicht und ½) und wer es zuletzt eingereicht
hat (mit PDF). **Ausfüllen** öffnet das Hub-Formular als Blatt mit „Fertig", **Bearbeiten** den
Editor bildschirmfüllend — nur am iPad; am iPhone steht dort der Hinweis auf iPad und Schreibtisch.

!!! nutzerhandbuch "Bedienung: App 21 – Formulare in der App"
    https://hilfe.hub.glattt.com/app/21/

**Für Entwickler:**

- **Entscheidung (Jan, 28.09.2026):** kein nativer Nachbau von Ausfüllen und Editor (Bestandsaufnahme:
  rund 18 Tage plus dauerhaft doppelte Pflege; Entwürfe https://claude.ai/artifact/E6PGyBHM12ywzrmXeWLKNJ).
  Nativ ist nur die Liste mit Akte (Entwurf A2); die Web-Engine wurde stattdessen fürs iPad nachgezogen
  (`FORM-EDITOR.md`, „Ausfüllen am iPad"). Wissen `formulare-web-engine-bleibt`.
- **Dateien:** `ios/glatttHub/Forms/FormModels.swift` (Codable, alle Felder optional; `FormSettings`
  akzeptiert `{}` und `[]`), `FormsModel.swift` (Laden, Chips, Suche, Duplizieren, Löschen,
  PDF: `POST api/forms/submission/{id}/pdf`, dann `session.download`), `FormsView.swift` (iPad
  Liste 400 pt | Akte, iPhone Push), `FormDetailView.swift` (Akte), `NativeMorePage.forms`
  (`/hub/forms`, exakter Pfad — `/hub/forms/editor|fill|submission/…` und `?shell=native` bleiben
  Web), `bridge.js` `NATIVE_PAGES`.
- **Endpunkte wie im Web:** `GET api/forms` (Liste mit `submissions_count`, `fields_count`,
  `creator`), `GET api/forms/{id}` (Felder), `GET api/forms/{id}/submissions` (Recht
  `view_form_submissions`, 403 blendet die Karte still aus), `POST api/forms/{id}/duplicate`,
  `DELETE api/forms/{id}`. Ausfüllen `/hub/forms/fill/{id}?shell=native`, Editor
  `/hub/forms/editor/{id}?shell=native` (fullScreenCover, iPad), Einreichung
  `/hub/forms/submission/{id}?shell=native` — `FormController` reicht `nativeShell` an die Views,
  die Rücksprünge verschwinden (`FormsNativeShellTest`).
- **Nachweis:** `FormsSnapshotTests` (iPhone Liste und Akte, iPad Split, hell/dunkel — Bilder der
  Klickanleitung App 21; Pfad-Erkennung, bridge.js-Abgleich, Modell-Toleranz),
  `.github/app-abdeckung.json` `hub.forms` auf „nativ".

### Natives Profil (Mehr-Seite, seit 25.10.2026)

Jan wählte Entwurf 1 „Kopfkarte und Abschnitte“ (drei Entwürfe als Canvas, zusammen mit der
Personal-Seite). `ProfileView` (`ios/glatttHub/Profile/`) ist die Mehr-Seite `NativeMorePage.profile`
für `/hub/profile` — die Jetstream-Adresse `/user/profile`, die die iPad-Seitenleiste und das
Mehr-Menü nennen, landet ebenfalls dort (`bridge.js` kennt beide Pfade).

- **Daten:** `GET /hub/profile/data` — dieselbe Antwort, die die Web-Seite serverseitig rendert
  (`ProfileController::payload()`): Kopfkarte, Zugang, Sitzungen, App-Geräte, Dank-Text, Rundgang.
- **Kopfkarte:** `ProfileAvatar` (AsyncImage mit Initialen-Rückfall, auch in der Personalseite),
  Name, Position · Institut, Zugangs-Chips, Knöpfe „PIN ändern“ und „Foto“ (`PhotosPicker`,
  Galerie-Bilder werden zu JPEG mit höchstens 1.200 px und über `HubSession.upload` an
  `POST /hub/profile/photo` geschickt; Entfernen per `DELETE`).
- **PIN-Blatt** `ProfilePinSheet`: aktuelle PIN → neue PIN → wiederholen → fertig, mit `PinDots`
  und `NumberPad` der Anmeldeseite; speichert über `POST /hub/profile/credentials` mit
  `current_pin`, Feldfehler des Hubs springen zum passenden Schritt. Beim Erstzugang
  (`must_change_pin`) öffnet das Blatt von selbst und lässt sich erst nach dem Speichern schließen.
- **Sicherheit:** Sitzungen mit „Dieses Gerät“, App-Geräte mit „Entfernen“
  (`DELETE /api/app/devices/{id}`), „Andere Sitzungen beenden“ als sensible Aktion —
  `HubSession.json` bestätigt die 423-Antwort per Passkey/PIN und wiederholt den Aufruf.
- **Zugang** zeigt Passkey und Passwort nur mit `access_admin` (Passwort wird am Rechner
  geändert), sonst den Stand von Face ID. **Darstellung** verweist auf die Einstellungen,
  **Persönliches** öffnet den Dank-Text (`ThankYouTextSection`) als Detailseite.
- **iPad:** Kopfkarte über zwei Spalten (Zugang/Darstellung links, Sicherheit/Persönliches rechts).
- **Nachweis:** `ProfileSnapshotTests` (Profil, Admin-Variante, PIN-Blatt, iPad; Modell- und
  Pfad-Tests), PHP `ProfilePageTest`. Klickanleitung App 29.

### Native glattt Coach (Mehr-Seite, seit 31.10.2026)

**Für Endanwender:** Oben der Wochenstand (Prüfungen, Bestscore, gemeisterte Typen, freie Einheiten),
darunter Zuweisungen, das Modul, der Modus Üben oder Prüfung und die Kundentypen als Karten. Ein Tipp auf
eine Karte öffnet den Gesprächsraum im Vollbild: die Kundin spricht, die App hört zu und schickt das
Gesagte nach 1,5 Sekunden Pause an die Kundin. Halten-Modus, Stummschalten und Tippen als Rückfall; im
Übungsmodus zeigt der Souffleur Phase, Bereitschaft, offene Pflichtschritte (antippen zeigt den Satz) und
Tabus. Nach dem Ende erscheint das Ergebnis mit Score, Dimensionen, Phasen-Ampel, Stärken, Verbesserungen,
Pflichtsätzen und Transkript; „Verlauf“ listet die eigenen Einheiten, mit Recht auch das Team. Seit 01.11.2026
antwortet die Kundin als **Video** (Schalter „Video-Kundin“ auf der Startseite, Knopf im Raum; bei Störung
weiter mit Ton), eine bestandene Prüfung erscheint als **goldene Feier-Karte** über dem Ergebnis, Leitung und
Büro verwalten **Zuweisungen** über „Zuweisen“ (Liste, Löschen per Wischen, Formular „Neue Zuweisung“), und
das Cockpit zeigt den Abschnitt **„Mein glattt Coach“** mit Wochenstand und nächster Zuweisung.

!!! nutzerhandbuch "Bedienung: App 30 – glattt Coach in der App"
    [https://hilfe.hub.glattt.com/app/30/](https://hilfe.hub.glattt.com/app/30/)

**Für Entwickler:** Jan wählte am 31.10.2026 Startseite Entwurf 3 „Plan zuerst“ und Gespräch Entwurf 4
„Video-Vollbild“ (Artefakt https://claude.ai/artifact/5dcZ5wmXJYTFWhd4HhESgP). `ios/glatttHub/Coach/`:
`CoachModels` (JSON → Strukturen, Ampel `CoachTone`, `CoachFormat`), `CoachModel` (Startseite, Start,
Fortsetzen, Ergebnis mit Nachfragen alle 3 s bis `review_status = done`, Verlauf), `CoachStageModel`
(Gesprächsraum: Listener, Player, Pausenerkennung, Halten, Zeit, Beenden), `CoachSpeechListener`
(`AVAudioEngine` + `SFSpeechRecognizer` de-DE auf dem Gerät), `CoachVoicePlayer` (WAV oder Systemstimme),
Views `CoachView`/`CoachStartView`, `CoachStageView` (`fullScreenCover(item:)`), `CoachResultView`
(Ergebnis- und Verlaufs-Blatt). Dieselben Endpunkte wie das Web (`hub/coach/…`), `data` liefert
`can_view_results`/`can_manage`. **Etappe 2b:** `CoachVideoClient` baut die Simli-Sitzung ohne SDK
(WebSocket für Signalisierung und PCM-Audio, WebRTC nur empfangend, `@preconcurrency import WebRTC`, Delegate
`nonisolated`), `CoachStageModel.setupVideo()` holt Token/ICE/WS-Adresse vom Hub und fällt bei jedem Fehler auf
Ton zurück; `ChatVideoView` rendert die Spur. **Etappe 3:** `CoachAssignmentsSheet` (Liste + `CoachNewAssignmentSheet`,
Endpunkte `hub/coach/zuweisungen`), `CoachCelebrationBanner` aus `CoachResult.celebrations`, Cockpit-Abschnitt
`coach` (`StartFrame.coach: CoachTile`, `CockpitView.coachSection`). Nachweis: `CoachSnapshotTests` (Bilder der
Klickanleitung; im Snapshot statt Picker/ScrollView Chips in einer Zeile; WAV→PCM), PHP `tests/Feature/Coach`.
Technik des Hubs: [glattt Coach](GLATTT-COACH.md).

### Native Einstellungen (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Einstellungen“ ist in App und Hub eine Seite mit Abschnitten. **Darstellung**:
Farbschema Hell/Dunkel/System (gilt für dieses Gerät — in der App für native und Web-Seiten zugleich) und
das Standort-Hintergrundbild (im Profil, auf allen Geräten). In der App folgt **Diese App** (Face ID,
Mitteilungen, Gerätefreischaltung, Umgebung, Hilfe, Abmelden). Wer das Recht hat, sieht den
**Beratungs-Cache** (Status, „Jetzt aktualisieren“ im Hintergrund, Leeren) und die **API-Zugänge**
(Liste inkl. widerrufener, Bearbeiten, Rate-Limit, Anlegen mit einmalig angezeigtem Schlüssel).
„Phorest API“ und „Webhooks“ sind entfallen.

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026):** Entwurf 1 „Eine Seite“ (verworfen: Übersicht + Unterseiten,
  Status-Kacheln). Farbschema bleibt je Gerät; Rate-Limit-Standard 180/Minute, je Zugang wirksam.
- **Web:** `resources/views/hub/settings.blade.php` + `partials/{appearance,cache,api}`,
  `public/js/settings-page.js`, CSS-Block „EINSTELLUNGEN“ in `theme_glattt.css`. Alte Routen
  `hub.settings.general|cache|api` (GET) leiten auf `#darstellung|#cache|#api` um.
- **Endpunkte (Web und App):** `GET /hub/settings/data` (Hintergrundbild + `can.edit|cache|api`),
  `POST /hub/settings/general`, `/hub/settings/cache/status|start|clear|clear-all|reset-status`,
  `GET /hub/settings/api/data`, `POST|PUT|DELETE /hub/settings/api[/{id}]`.
- **Cache im Hintergrund:** `start` legt `consultation_cache_meta.status = queued` an und stellt
  `stats:cache-consultations` per `Artisan::queue` ein (202); `queued` zählt als laufend, nach 10 Minuten
  ohne Start wird daraus ein verständlicher Fehler. Vorher blockierte der Aufruf 60–90 s.
- **App:** `Settings/HubSettingsView.swift` (iPhone eine `Form`, iPad Abschnitte links),
  `HubSettingsModel.swift`; die App-Abschnitte stecken seit 27.09.2026 in `AppSettingsSections`
  (`Screens/SettingsSheet.swift`) und werden vom Blatt und von der Seite genutzt. Farbschema:
  `AppTheme` setzt `overrideUserInterfaceStyle` aller Fenster und schickt `glattt:sync-theme` an alle
  WebViews; ein Wechsel per Mond-Knopf im Web kommt über `themeChanged` zurück.
- **Fallstrick:** `.sheet`, `.confirmationDialog` und `.task` an einem `Section` innerhalb einer `Form`
  verteilt SwiftUI auf die Zeilen — das Blatt „Neuer Zugang“ öffnete nie. Solche Modifier gehören an die
  `Form` (`HubSettingsModifiers`).
- **Nachweis:** PHP `SettingsPageTest` (Abschnitte je Recht, Umleitungen, Datenendpunkt, Hintergrund-Lauf,
  widerrufene Zugänge, Rate-Limit 180/je Zugang), `SettingsUITests`, `HubSettingsTests`.

### Anrufen: Telefon-App oder Cloud PBX (seit 28.12.2026, Befund 423 — ab Build 162)

Die Institute telefonieren über **Cloud PBX 2.0** der Telekom. iOS bietet diese App nicht als Standard-App
für Anrufe an, `tel:` landet also immer bei der Telefon-App. Cloud PBX ist aber ein Webex unter
Telekom-Namen und nimmt dessen Aufruf an: `webextel://login?telephone=01512345678` (am iPhone geprüft,
Cisco beschreibt ihn unter „Make calls in Webex App“; von der Telekom ist er nicht dokumentiert).

`App/PhoneDialer.swift` ist die **einzige** Stelle, die `tel:`-Adressen baut und öffnet:

- `telURL(_:)` bringt jede Nummer auf `+49…`. Phorest liefert `49151…` ohne Plus, die Teamliste verliert die
  führende Null, getippt wird `0151 …`. Durchwahlen und Kurzwahlen bleiben unverändert.
- `open(_:onDial:)` öffnet jede Adresse; nur `tel:` geht den gewählten Weg. Beim ersten Anruf fragt die App
  „Womit anrufen?“ und merkt sich die Antwort je Gerät (`glattt.dial-method`). Ändern: Einstellungen → Diese
  App → **Anrufe** (Telefon-App, Cloud PBX, Jedes Mal fragen).
- Ist Cloud PBX nicht installiert (`canOpenURL`, dafür `LSApplicationQueriesSchemes: [webextel]`), gibt es weder
  Rückfrage noch Einstellung. Scheitert der Aufruf, wählt die Telefon-App.
- Cloud PBX bekommt nur Ziffern (`0151…`, Ausland `0043…`), weil ein `+` in Anfrage-Parametern zum Leerzeichen
  werden kann.
- Auch `tel:`-Links aus Web-Seiten laufen darüber (`WebCoordinator`). **CarPlay** bleibt bei `tel:` — im Auto darf
  die App keine andere App öffnen.

`Link(destination:)` mit einer Nummer braucht `.dialsWithChosenApp()`. `IosPhoneDialerConventionTest` bricht bei
selbst gebauten `tel:`-Adressen. Prüfen im Simulator: Startargument `-glatttProbeCloudPBX`
(`TimelineFilterUITests/testDialMethodChoice`).

### Native Ruhezeiten (Einstellungen › Mitteilungen, seit 14.10.2026 — Build 1.4.5 (99))

Eine Ruhezeit für alle Push-Mitteilungen, der Chat eingeschlossen — Entwurf 1 „Schlafenszeit-Uhr“ mit
dem Urlaubsstreifen aus Entwurf 3 (Jan, 14.10.2026). `QuietHoursView` (iPhone gestapelt, iPad Uhr
links / Urlaub und Ausnahmen rechts), `QuietHoursDial` (Mond/Sonne ziehen, Bogen verschiebt beides,
15-Minuten-Raster, VoiceOver „Anpassen“, Haptik je Stunde), `QuietHoursExceptionsView` (Bereiche als
Unterseiten, Chat-Gruppen, Personen mit Suche). Daten über `GET/PUT /hub/ruhezeiten` wie das Web.
Einstiege: Blatt aus Einstellungen › Mitteilungen (`AppSettingsModifiers.showQuietHours`) und Link in
den Chat-Einstellungen, die selbst nur noch die Push-Vorschau speichern. Snapshot-Test
`QuietHoursSnapshotTests` (hell/dunkel, iPhone/iPad) mit gezeichneten Schaltern im Snapshot-Modus.
Ältere Builds sehen über die `dnd_*`-Felder der Chat-Einstellungen den ersten Plan. Technik:
[Ruhezeiten](RUHEZEITEN.md).

### Native Seite „Institute" (Mehr-Seite, seit 27.09.2026)

**Für Endanwender:** „Institute“ öffnet in der App eine Karte mit allen Standorten als farbige Nadeln
(BI, H, OS, HB, BS; ausgeblendete wie Magdeburg blasser). Unten liegt ein Blatt wie in Apple Karten:
ohne Auswahl die Liste mit „Geöffnet bis …“ bzw. „Geschlossen · öffnet …“, nach einem Tipp auf Nadel
oder Zeile das Institut mit **Anrufen**, **Mobil**, **WhatsApp** und **Route**, den Beratungen von
heute, den Verträgen im Monat, Ø KPZ und den Öffnungszeiten. Das Blatt lässt sich hochziehen.
**Kennzahlen**, **Team** und **Verwaltung** (Kontakt, Google-Wertung, Öffnungszeiten, Bild und Icon,
Steckbrief, Bank, Tablet-Link, je nach Recht) sind eigene Seiten. Auf dem iPad schwebt das Blatt
links über der Karte. Seit 14.10.2026 trägt jede Zeile der Seite **Team** für Leitung, Admin und
Super-Admin einen Schlüssel-Knopf **„Neue PIN"**: vier Kästchen und ein Ziffernblock, „frei" oder
„nicht verfügbar" nach der vierten Ziffer, ✦ schlägt eine freie PIN vor. Die PIN gilt sofort.

**Für Entwickler:**

- **Entscheidung (Jan, 27.09.2026, aus drei Entwürfen):** Entwurf 3 „Karte zuerst“. Verworfen:
  Entwurf 1 „Wie im Hub“ (Menüband 1:1) und Entwurf 2 „Lagebild“ (eine Seite mit Kennzahlen zuerst).
- **Endpunkte wie im Web:** `/phorest/branches` (Liste mit Koordinaten, Reihenfolge, ausgeblendet),
  `/phorest/institute/{id}/contact|kpis|staff|color|image|icon|bank-account|access-token` samt
  Schreib-Endpunkten. Die Kontakt-Antwort trägt seit 27.09.2026 `can.edit|bank|access` (dieselben
  Rechte wie die Routen-Gates), danach blendet die App Verwaltung und Abschnitte ein.
- **Kennzahlen-Karten** mit festem Standort über `GET /api/app/reports/page?keys=termine.booking-status,sales.body-zones-daily`
  und `ReportPageModel.fixedBranch` — dieselben nativen Bausteine wie in den Berichten.
- **Neue PIN fürs Team (14.10.2026, Entwurf 1):** `TeamPinSheet` — dieselben Endpunkte wie das Web
  (`POST /hub/team-pin/{user}/check|suggest`, `POST /hub/team-pin/{user}`) über
  `HubSession.jsonBody` (422-Meldungen der Bremse und Prüfung landen in der Statuszeile). Sichtbar nur
  bei `can_set_pin` aus `/phorest/institute/{id}/staff` (`InstituteStaff.canSetPin`, optional). iPhone:
  Blatt `.medium`; iPad: Popover am Schlüssel-Knopf (`presentationCompactAdaptation(.sheet)`), Ziffern,
  ⌫ und ⏎ über die Hardware-Tastatur (`onKeyPress`). Eigener Ziffernblock statt `NumericKeypadField`,
  weil Kästchen-Anzeige und „Vorschlag"-Taste Teil des Blocks sind. Ziffernblock als `Grid`, nicht
  `LazyVGrid` — der Snapshot-Renderer zeichnet Lazy-Container nicht zuverlässig. Rechte und Regeln
  ausschließlich serverseitig (`TeamPinService`, Wiki [INSTITUTE-MODULE](INSTITUTE-MODULE.md)).
- **Navigation:** `NativeMorePage.institutes` (`/hub/branches`); `/hub/branches/{id}` wählt das
  Institut über `AppState.instituteFocus`. Unterseiten per `pushMoreDetail`.
- **Blatt (iPhone)** ist ein eigenes Overlay mit drei Stufen statt eines System-Sheets — ein Sheet
  läge über der Tab-Leiste und bliebe beim Tab-Wechsel stehen. Inhalt endet 110 pt über dem unteren
  Rand, weil die schwebende Tab-Leiste darüberliegt. Den Zug misst es im **globalen** Koordinatensystem;
  im eigenen wächst der Maßstab mit dem Blatt mit, und es springt (behoben 28.12.2026).
- **„Geöffnet“** rechnet in Europe/Berlin aus den Öffnungszeiten (ISO-Wochentag 1–7).
- **Fallstricke (gefunden beim Bau):** `upcoming-consultations-data` antwortet mit gewähltem Standort
  nur mit `branch_stats` — Buchungsstand und Beratungskalender blieben dann leer, auch in den
  Berichten (`upcomingNormalized`). „Körperzonen pro Tag“ beschriftete bei unter 31 Tagen jeden Tag,
  solange die Scroll-Einstellung aktiv war.
- **Nachweis:** `InstitutesUITests` (iPhone gegen den lokalen Hub), `InstitutesSnapshotTests`
  (Liste, Institut, iPad-Blatt, Team-PIN iPhone/iPad; Öffnungsstatus, WhatsApp-Link, Pfade,
  `can_set_pin`), PHP `TeamPinTest`,
  `InstituteDetailPageTest::test_contact_endpoint_reports_edit_rights`,
  `AppReportsTest::statistics_page_returns_requested_cards_the_user_may_see`. Ein iPad-UI-Test ist
  vorerst zurückgestellt (Jan, 27.09.2026): Die Anmeldehilfe kann einen frischen iPad-Simulator noch
  nicht zuverlässig freischalten.

### Native Seite „Termin buchen" (Detailseite im Termine-Tab, seit 26.09.2026)

**Für Endanwender:** „Termin buchen" ist in der App nativ. Man öffnet die Seite über das goldene **+**
oben in der Terminliste, über **Termin** in der Kundenübersicht (die Kundin ist dann schon
eingetragen) oder auf dem iPad mit **⌘N**. Oben stehen Kundin, Institut und „ab wann“ (nächste
Woche, in 6/8/10 Wochen oder ein eigenes Datum), darunter die Leistungen aus ihren Paketen mit
Dauer und Resteinheiten. Jede Änderung sucht sofort neu; die Vorschläge stehen je Tag als Kacheln
mit Uhrzeit und Raum, **grün** heißt ohne Lücke. Ein Tipp auf eine Kachel fragt mit Tag, Uhrzeit,
Raum, Kundin und Leistungen nach und bucht in Phorest. Danach geht es **zum Termin** oder zum
**nächsten Termin** für dieselbe Kundin. Auf dem iPad stehen die Eingaben links und alle
Vorschlagstage nebeneinander rechts. Folgetermin und Verlegen aus einem laufenden Termin bleiben
wie bisher in der Terminansicht.

**Seit 07.10.2026 (Entwurf 1 „Slot-Finder mit ‚Wer?' davor"):** Oben steht **Bestandskunde |
Neukunde**. Für einen Neukunden genügen Vor- und Nachname (Mobilnummer, E-Mail, Geburtsdatum,
Geschlecht freiwillig); passt jemand Bestehendes, schlägt die Karte „Gibt es den Kunden schon?" ihn
zum Übernehmen vor. Neukunden bekommen ein **Beratungsgespräch**, Bestandskunden wählen **Beratung**
oder **Behandlung aus Paket**. Steht die App auf „Alle Standorte", ist das Institut leer und muss
gewählt werden. Technik, Endpunkte und Fallstricke: `TERMIN-BUCHUNG-IDEAL-SLOT.md`, Abschnitt
„Termin buchen aus der Terminübersicht".

!!! nutzerhandbuch "Bedienung: App 12 – Termin buchen in der App"
    [https://hilfe.hub.glattt.com/app/12/](https://hilfe.hub.glattt.com/app/12/)

**Für Entwickler:**

- **Entscheidung (Jan, 26.09.2026, aus drei Entwürfen):** Entwurf 2 „Slot-Finder" — eigene Seite
  ohne Blatt, Sofort-Suche, iPad-Raster aller Tage. Verworfen: Entwurf 1 „Aus der Kundin" (nur das
  Folgetermin-Blatt ohne alten Termin; zu eng für acht Tage) und Entwurf 3 „Raum-Kalender"
  (Tagesplan je Raum; kann später als zweite Ansicht dazukommen, dann braucht `suggestions` den
  `calendar` aus `BookingService::findSuggestions`). Entwürfe:
  https://claude.ai/artifact/JpCBYHMLnbNkp9qWEXdcqS
- **Einhängen:** Die Web-Seite hat keinen Menüpunkt, deshalb ist die native Seite eine
  **Detailseite des Termine-Tabs**: `MobileNavigation::PRIMARY['hub.appointments']['detail']`
  enthält `/hub/booking`, `nativeDetailFactories["hub.appointments"]` baut `BookingFinderView` aus
  `BookingTarget(url:)`. `detailPath` ist Pfad **samt Abfrage** (`BookingTarget.path`) —
  `openDetail` vergleicht seit 26.09.2026 mit der Kennung der neuen Seite statt nur mit dem Pfad,
  damit zweimal Plus nicht zwei Seiten stapelt, eine andere Kundin aber eine neue Seite ist.
  Ohne nativen Termine-Tab (Recht fehlt, Kiosk) öffnet `AppState.presentedBooking` ein Vollbild.
  Web-Links fangen `bridge.js` (`NATIVE_WITH_QUERY`, die Abfrage wandert mit) und der
  `WebCoordinator` ab; `AppContainer.open()` erkennt `BookingTarget` vor den Mehr-Seiten.
- **Abfrage wie im Web:** `branchId`, `clientId`, `clientName`, dazu `clientNumber` (nur App) und
  `appointmentIds` (kommagetrennt → Verlegen über `booking/api/reschedule`, Schnellwahl ab heute).
- **Endpunkte — dieselben wie Web und Folgetermin-Blatt:** `GET booking/api/services`,
  `POST booking/api/suggestions`, `POST booking/api/book`, `POST booking/api/reschedule`, Recht
  `manage_appointment_booking`. **Hub-Änderung:** `book` nimmt optional `kind: new` → Phorest-Vermerk
  „Über glatttHub gebucht (Neubuchung)." und Meldung „Termin am … gebucht."; ohne Angabe bleibt es
  der Folgetermin (ältere Builds). `GET /api/app/navigation` liefert `user.can_book` — das Plus und
  der Kunden-Knopf erscheinen nur damit. Die Institutsauswahl nutzt `navigation.branches`
  (Reihenfolge, Kürzel, Farbe aus dem Institut-Modul; ausgeblendete nur, wenn gerade gewählt).
- **„Andere Uhrzeit …" (Befund 84, 26.09.2026):** Die Vorschläge zeigen je Tag höchstens
  `booking.max_per_day` Zeiten und bevorzugen Anschlüsse — auf freien Tagen fehlte der Nachmittag.
  Unter jedem Tag öffnet `DaySlotsSheet` alle freien Startzeiten (`POST booking/api/day-slots`,
  `BookingService::freeSlotsForDay`: Raster `booking.free_start_step_minutes` plus Anschlusszeiten,
  dieselben Lückenregeln, je Uhrzeit ein Raum), gruppiert nach Vormittag/Mittag/Nachmittag/Abend.
  Gilt auch im Folgetermin- und Verlegen-Blatt. Die Rückfrage kommt erst nach dem Schließen des
  Blatts (`onDismiss`), sonst überlagern sich Blatt und Dialog. Web: Trait `HasOtherTimes` in
  `AppointmentBookingForm`, `FollowUpBookingModal`, `RescheduleSlotModal` — die gewählte Zeit wird an
  `$suggestions` angehängt und über `book($index)` gebucht, der Buchungsweg bleibt je einmal.
- **Verlegen (Befund 82):** Das Blatt wählt die Leistungen des Termins vor (plus Extrazeit), nicht
  mehr das ganze Paket (`Mode.reschedule(serviceIds:)`); liegt keine davon im Paket, bleibt es bei allen.
- **Nie in der Vergangenheit (Befund 83):** Die Suche beginnt frühestens jetzt + `booking.min_lead_minutes`
  (15), ein Startdatum vor heute rückt auf heute — `SlotFinderService(notBefore:)`.
- **Suche:** Vorgewählt sind wie im Web nur die Zusatzzeiten (`preselected`, Extrazeit); gesucht
  wird erst, wenn eine echte Behandlung dabei ist (`hasTreatment`). Leistungen tippen entprellt
  450 ms, Zeitraum/Datum sofort; ein Generationszähler verwirft veraltete Antworten, die alten
  Vorschläge bleiben gedimmt stehen (sanftes Neuladen).
- **App:** `Booking/BookingTarget.swift`, `Booking/BookingFinderModel.swift` (Slot/Day vom
  `FollowUpBookingModel`), `Booking/BookingFinderView.swift` (`BookingFinderContent` mit `wide`
  für Snapshots, `SlotTile` mit `confirmationDialog` am Knopf → auf dem iPad Popover an der
  Kachel, Raster ohne Lazy-Grid, weil `ImageRenderer` es nicht rastert). Wiederverwendet:
  `ServiceRow`, `flashBox`, `infoBox` aus `BookingSheets.swift` (nicht mehr `private`),
  `VoucherClientPicker` als Kundensuche. Einstiege: `AppointmentsView` (Plus), `ClientDetailView`
  (Aktion „Termin", Institut = gewählter Standort, sonst Stamm-Institut der Kundin), `HubCommands` (⌘N).
- **Nachweis:** `BookingFinderSnapshotTests` (Seite, leer, gebucht, iPad — hell/dunkel; Adresse
  erkennen, Suche erst mit Behandlung, Beschriftungen), `BookingApiTest::…neubuchung…`,
  `MobileNavigationTest::booking_page_is_a_native_detail_of_the_appointments_tab`.

### Native Reisekosten (Mehr-Seite, seit 26.09.2026 — Nachzug 5)

**Für Endanwender:** „Reisekosten" (Team) ist in der App nativ und beginnt mit den eigenen
**Anspruchstagen** aus dem Dienstplan: offene Tage stehen gerahmt mit „Anlegen" oben, laufende
Reisen als Karten mit Zustandsverlauf (Entwurf → Eingereicht → Genehmigt/Abgelehnt, mit Grund),
Genehmigtes kompakt darunter; das Jahr lässt sich wechseln. Die **Reisekarte** zeigt die Summe
oben und rechnet bei jeder Änderung live; darunter fünf aufklappbare Abschnitte mit Einzeiler
und Häkchen bzw. Warnung: Reise & Zeiten (Ende, Beginn/Ende je Tag über das Zeitrad, Pause
automatisch), Fahrt (Auto mit Adresse, Institut oder anderem Ziel und Streckenberechnung, oder
Bahn mit Ticket), Übernachtung & Verpflegung (Hotel, gestellte Mahlzeiten als Raster),
Belege & zusätzliche Kosten (**Foto zuerst**: Kamera, Dokumentenscanner als PDF, Mediathek,
Datei; Pflichtbelege werden angezeigt) und Notizen. Unten Sichern und Einreichen — gesperrt,
solange etwas fehlt; eingereichte Abrechnungen lassen sich zurückziehen, abgelehnte
überarbeiten und erneut einreichen, Entwürfe löschen. Wer freigeben darf, sieht das Register
**Freigabe**: zu prüfende Abrechnungen mit Betrag, dieselbe Reisekarte zum Berichtigen
(Strecke, Hin und Rück, Zeiten, Mahlzeiten, Hotel, Zusatzkosten) und die Entscheidung
Freigeben (mit Anmerkung) oder Ablehnen (mit Grund); die eigene Abrechnung gibt niemand selbst
frei. Ohne Netz bleiben Liste und zuletzt geöffnete Karten lesbar. Auf dem iPad steht die
Liste links, die Reisekarte rechts.

**PDF-Beleg für die Steuerberatung (seit 18.11.2026):** Genehmigte und ausgezahlte Abrechnungen
zeigen in der Freigabe unten den Knopf **PDF-Beleg für die Steuerberatung**. Er lädt über
`HubSession.download` denselben Endpunkt wie das Web (`travel-expenses/approval/{id}/pdf`:
Deckblatt + Belege) und öffnet ihn per `quickLookPreview` mit Teilen/Sichern
(`TravelCardViewModel.canExportPdf`/`loadPdf()`). Das Sammel-PDF zur Auszahlung bleibt Web.
Snapshot `travel-review-approved` in `TravelExpensesSnapshotTests`. Fachlich:
[Reisekosten-Freigabe](REISEKOSTEN-FREIGABE.md#pdf-beleg-fur-die-steuerberatung).

**Neue Reise per Assistent (seit 27.09.2026, TestFlight-Befund 68):** Ein offener Anspruchstag
öffnet `TravelAssistantView` statt der leeren Karte — Tage & Ort (mit der Frage „ist das eine
Dienstreise zu ein und demselben Ort?“ bei aufeinanderfolgenden Tagen), Nächte, Fahrten & Belege,
Zeiten & Übersicht; auf dem iPad mit Schrittliste und Zwischensumme links. Nach dem Speichern
wechselt `TravelCardView` auf die Reisekarte mit dem Abschnitt **Tage & Nächte**
(`TravelDaysView`: Tageskarten, Nacht-Schalter, Start je Tag). Rechenspiegel `TravelExpense.plan`;
Snapshot-Test `TravelTripSnapshotTests` (Assistent 4 Schritte, Karte übernachtet/heimgefahren,
iPad). Snapshot-feste Bausteine `TravelSegmented`, `TravelSwitch`, `TravelTextField` — der
`ImageRenderer` rastert weder segmentierte Picker noch Toggles oder Textfelder. Fachlich:
[Reisekosten-Modul](REISEKOSTEN-MODULE.md#mehrtagige-dienstreise-tage-nachte-seit-27092026).

!!! nutzerhandbuch "Bedienung: App 11 – Reisekosten in der App"
    [https://hilfe.hub.glattt.com/app/11/](https://hilfe.hub.glattt.com/app/11/)

**Für Entwickler:**

- **Entscheidung (Jan, 26.09.2026, aus drei Entwürfen):** Entwurf C „Reisekarte" plus der
  Belege-Abschnitt aus Entwurf B (Kamera zuerst, Scanner); Entwürfe und Befunde am Web-Modul:
  https://claude.ai/artifact/5EgnPnbSoKDnsfbxUZdEqW. Vorher lief Stufe 1 der
  Web-Überarbeitung (siehe [Reisekosten-Modul](REISEKOSTEN-MODULE.md)), weil die App sonst die
  tote Freigabe-Route, das fehlende Eigentum und die Status-Sackgasse geerbt hätte.
- **Endpunkte — dieselben wie das Web:** `GET /travel-expenses/me` (askDANTE-ID des Kontos,
  `can_pick_others`, `can_approve`), `GET /travel-expenses/qualifying/{id}?year=`,
  `GET /travel-expenses/institutes`, `GET|POST|PUT|DELETE /travel-expenses[/{id}]`,
  `POST …/submit|withdraw`, `POST …/receipts` (multipart, `type`/`amount`/`description` als
  Felder — `HubSession.upload(fields:)`), `DELETE /travel-expenses/receipts/{id}`,
  `GET /travel-expenses/approval[/{id}]`, `POST …/approve|reject`, für die Personenwahl
  `GET /askdante/staff`. Streckenberechnung wie im Web direkt gegen Nominatim und OSRM
  (bis Stufe 2 sie in den Hub holt). Keine App-eigenen Endpunkte.
- **App:** `TravelExpenses/TravelExpensesView.swift` (Seite + `TravelExpensesContent` für
  Snapshots, iPad-Split, Zeilen/Karten/Zustandsverlauf), `TravelCardView.swift` (Reisekarte mit
  `TravelSummaryCard` und den fünf Abschnitten, Entscheidung als Alert), `ReceiptCaptureSheet.swift`
  (Belegart, Betrag, Quelle: `MediaCameraPicker`, `DocumentScanner`, `PhotosPicker`,
  `fileImporter`; Fotos als JPEG), `TravelExpensesViewModel.swift` (`TravelExpensesViewModel`
  Liste/Freigabe mit `OfflineStore`, `TravelCardViewModel` Laden/Sichern/Belege/Entscheiden),
  `TravelExpenseModels.swift` (`TravelExpense` mit `body()` und Live-Rechnung `TravelCalc` als
  Spiegel von `recalculate()`, `TravelFormat`). Eingehängt als `NativeMorePage.travelExpenses`
  (`/hub/staff/reisekosten`; `/freigabe` bleibt Web), Push/Link `/hub/staff/reisekosten/{id}`
  und `/freigabe/{id}` → `AppState.travelRoute` über `AppContainer.openTravel`. Menüpunkt
  `hub.staff.reisekosten` in `MobileNavigation::MORE` (Team, Symbol `car`) und Sidebar.
- **Fallstricke:** deutsche Anführungszeichen in Swift-Strings (`„Belege"` beendet den
  String — immer `“`); `TravelDay`/`TravelClaimSummary` müssen `Hashable` sein, weil
  `TravelTarget` als `.id()` des Splits dient; Zeitfelder als `DatePicker(.hourAndMinute)`
  mit `de_DE`, sonst AM/PM.
- **Nachweis:** `TravelExpensesSnapshotTests` (Liste, Freigabe, Karte, Freigabe-Karte, iPad —
  hell/dunkel; Modell- und Rechenregeln), `TravelExpensesUITests` (Mehr → Reisekosten → Freigabe →
  Karte, gegen den lokalen Hub, ohne Schreiben), PHP `TravelExpenseApiTest` und
  `TravelExpenseCalculationTest`.

### Natives glatttBert-Blatt (seit 08.10.2026 — TestFlight 252)

**Befund:** Der glatttBert-Knopf (Schnellzugriff, Mehr-Kachel, Siri) tat nichts mehr. Der Chat lebt im
Hub-Layout jeder Web-Seite; die App suchte deshalb einen **Web**-Tab, schaltete dorthin und sandte
`glattt-bert-toggle`. Seit alle vier Tabs nativ sind, gab es keinen — das Ereignis landete im
unsichtbaren Hüllen-WebView. Jan wählte den nativen Chat, Entwurf 1 „Blatt von überall"
(https://claude.ai/artifact/2cEyQ6YdhgXzbj6Hh2rrgu).

- **Für Anwender:** glatttBert öffnet von jeder Seite als Blatt über der App — aus dem Schnellzugriff
  der Startseite, der Kachel im Mehr-Menü, per Siri („Frag glatttBert …") und auf dem iPad mit ⌘K.
  Beim Öffnen stehen Fragen bereit, die zur Seite passen, von der man kommt. Antworten mit Tabellen,
  Quellen aus der Wissensbasis, Karten zu Kundin/Vertrag/Klickanleitung (öffnen die native Seite bzw.
  das Nutzerhandbuch), Daumen hoch/runter, Kopieren. Verlauf als Menü (iPhone) bzw. Spalte (iPad):
  öffnen, umbenennen, anpinnen, löschen.

!!! nutzerhandbuch "Bedienung: App 24 – glatttBert in der App"
    [hilfe.hub.glattt.com/app/24/](https://hilfe.hub.glattt.com/app/24/)

- **Hub:** `App\Services\Ai\BertConversations` ist die gemeinsame Schicht hinter Web-Chat (Livewire
  `hub.ai-assistant` nutzt sie für Verlauf und Nachrichten) und App: Verlauf gruppiert (Angepinnt,
  Heute, Gestern, Diese Woche, Älter), Nachrichten-Form (`id, role, content, sources, embeds,
  feedback`), Senden mit Auto-Titel (`GenerateConversationTitleJob`), Feedback, Vorschläge je
  Seitenpfad (`suggestions()`). Endpunkte (`routes/app.php`, Web-Sitzung, Recht `use_ai_assistant`,
  `AppBertController`):

  | Endpunkt | Zweck |
  |---|---|
  | `GET /api/app/bert/conversations?search=&page=` | Verlauf + Vorschläge zur Seite + Begrüßung |
  | `GET /api/app/bert/conversations/{id}` | Nachrichten einer Unterhaltung |
  | `POST /api/app/bert/conversations/messages` · `…/{id}/messages` | Frage senden (neu bzw. Folgefrage); Antwort als Ganzes — auch der Web-Chat streamt nicht, der Tipp-Effekt ist dort nur Optik; 502 mit `message` bei Fehler |
  | `PATCH /api/app/bert/conversations/{id}` | `title` (setzt `title_manually_set`), `pinned` |
  | `DELETE /api/app/bert/conversations/{id}` | Löschen |
  | `POST /api/app/bert/messages/{id}/feedback` | `type` up/down/leer (zurücknehmen), `comment` |

- **App:** `ios/glatttHub/Bert/` — `BertModels` (Codable, `Embed.id` ist je Karte Zahl oder Text),
  `BertChatModel` (@Observable, Senden mit 180 s Timeout, Siri-Frage aus `pendingBertQuestion`),
  `BertMarkdown` (Absätze, Listen, Pipe-Tabellen als `Grid`; Inline-Markdown über
  `AttributedString`), `BertChatSheet`/`BertChatContent` (iPhone: Verlauf-Menü, iPad:
  Verlaufsspalte 260 pt, `presentationSizing(.page)`). Einstiege: `AppState.showBert`,
  `AppContainer.perform(shortcut: "com.glattt.hub.bert")`, Mehr-Kachel, ⌘K in `KeyboardCommands`,
  `.sheet` in `RootView`. Hub-Links in Karten öffnen über `navigate(toPath:)` die native Seite,
  externe (Nutzerhandbuch) den Browser. Die Bridge-Ereignisse `glattt-bert-toggle`/`-ask` sendet die
  App nicht mehr; die Web-Listener bleiben für den Browser.
- **Fallstricke:** `store.active.url` braucht `import WebKit` in der Datei (MemberImportVisibility);
  Hilfs-Enums, die Tests synchron aufrufen, müssen `nonisolated` sein (Voreinstellung MainActor).
- **Nachweis:** `BertSnapshotTests` (Begrüßung, Unterhaltung mit Tabelle/Karten/Quellen, Antwort
  läuft, iPad — hell/dunkel; Markdown-Blöcke, Embed-IDs), PHP `AppBertTest` (Verlauf, Senden,
  Fehler, Umbenennen/Anpinnen/Löschen/Feedback, Recht).

### Nativer Team-Chat (Haupttab „Chat", seit 11.10.2026)

Der Team-Chat (Wiki [TEAM-CHAT](TEAM-CHAT.md)) ist der fünfte native Tab: `MobileNavigation::PRIMARY`
führt ihn vor „Berichte", `MAX_TABS` = 4 — wer den Chat darf, bekommt ihn in die Leiste, Berichte
wandert in den Mehr-Bereich (Gruppe „Schnellzugriff"). Jan folgte der Empfehlung: Entwurf 1
„Vertraut" plus Heute-Karte und Kontextspalte aus Entwurf 2
(https://claude.ai/artifact/Urf1o9ojcXQyJDtWNeeEx3).

- **`ios/glatttHub/Chat/`**: `ChatView` (Liste mit Filtern, Heute-Karte, Wischen für Stumm/Archiv,
  Halten für mehr; iPad drei Spalten Liste · Unterhaltung · Infos), `ChatRoomView` (Unterhaltung mit
  Blasen, Haken gesendet/zugestellt/gelesen, Antworten per Wischen, Reaktionen/Weiterleiten/
  Anheften/Bearbeiten/Löschen per Halten, Fotos/Kamera/Dateien/Videos, Sprachnachricht per Halten,
  Umfragen, Hub-Karten, Lesebestätigung), `ChatSheets` (neuer Chat/Gruppe, Mitglieder,
  Weiterleiten, Umfrage, Suche, Einstellungen, Nachricht-Info, Raum-Infos), `ChatModel`
  (Räume, Verlauf, optimistisches Senden mit Client-UUID, Warteschlange, Offline-Stand
  `OfflineStore` „chat"), `ChatLiveClient` (Reverb, Port des Fernseher-Clients: Kanal je
  Nutzerin plus offener Raum, Backoff 1…60 s, nach Reconnect „alles ab Stand"), `ChatAudio`
  (AAC-Aufnahme mit Pegel-Wellenform, Player mit 1×/1,5×/2×).
- **Einhängen**: `TabBarHost` registriert `hub.chat` als nativen Tab und
  `nativeDetailFactories["hub.chat"]` für `/hub/chat/raum/{id}` (Detailseite ohne Tab-Leiste,
  `detail_prefixes` aus der Navigation); `AppContainer.open` kennt `chatRoomId()` (iPad: Raum
  rechts über `state.chatRoomFocus`, `?seq=` → `chatRoomSeqFocus`); `bridge.js` fängt `/hub/chat`
  und `/hub/chat/raum/…` ab. Ein Modell je Sitzung: `container.chat` (lazy, `@ObservationIgnored`),
  `logout()` ruft `chat.reset()`, `didBecomeActive()` lädt nach.
- **Zähler und Push**: `state.chatUnread` → Badge am Chat-Tab (`setTabBadge`), iPad-Seitenleiste,
  App-Symbol (Mitteilungen + Chat). Kategorie `HUB_CHAT` mit `UNTextInputNotificationAction`
  „Antworten" (derselbe Sende-Endpunkt, `PushManager.actionReply`); im offenen Raum zeigt der
  Delegate kein Banner, sondern lädt nach. `module` = `chat-room-{id}` gruppiert je Raum.
- **Schwebender Rahmen** (seit 28.12.2026, Befund 419): Kopf und Eingabe sind Glas-Kapseln über dem Verlauf
  (`ChatGlass.swift`, `chatGlass(in:)`: Glas ab iOS 26, sonst Material, bei „Transparenz reduzieren“ und in Snapshots deckend). Aufbau über
  `safeAreaInset`, das Ende des Verlaufs wird global gegen die Oberkante der Eingabe gemessen. Tipp auf den Namen öffnet die Infos,
  dort liegt im Einzelchat auch die Suche; im Kopf stehen Video und Hörer, in Gruppen die Suche. Glas nie an Blasen.
- **Zurück oder Antworten** (seit 28.12.2026): Die linken 64 pt gehören dem Zurückwischen
  (`ChatRoomView.backZone`, eigene Geste `leaveSwipe`), „Antworten“ beginnt erst rechts davon. Der Zugweg wird global gemessen.
- **Snapshot-Fallen**: `List`, `ScrollView` und `Menu` rastern nicht — in
  `appointmentsStaticLayout` zeigen Liste, Verlauf (Overlay am unteren Rand, geclippt) und
  Raum-Infos feste Stapel. Dynamische Blasenbreite braucht `fixedSize(horizontal: false,
  vertical: true)`, sonst kürzt SwiftUI den Text auf eine Zeile.
- **Nachweis**: `ChatSnapshotTests` (hell/dunkel, iPhone Liste/Raum/Ankündigung, iPad drei Spalten
  — liefert die Bilder der Klickanleitung), `ChatUITests` (Tab, „Alle glattt", senden, Haken,
  Infos), PHP `tests/Feature/Chat/`.

### Anrufe im Team-Chat (seit 16.10.2026, Build 106)

Freigegebener Entwurf D1 („klingelt wie FaceTime, auch gesperrt, über VoIP-Push“). 1:1 Sprach- und
Videoanruf aus dem Einzelchat (Hörer/Kamera im Raumkopf, „Zurückrufen“ an der Spur im Verlauf). Technik
und Hub-Seite: Wiki [TEAM-CHAT](TEAM-CHAT.md), Abschnitt „Anrufe“.

- **`ios/glatttHub/Chat/Call/`**: `ChatCallRules` (Epochen, Spur, Endtexte — dieselben Regeln wie
  `public/js/chat-call.js`, `ChatCallRulesTests`), `ChatCallEngine` (WebRTC über das Paket
  `stasel/WebRTC` 150.0.0, Perfect Negotiation, Signale „ab ID X“, Ping alle 10 s, ICE-Neustart),
  `ChatCallKit` (CallKit + PushKit), `ChatCallView` + `ChatCallWindow` (eigenes `UIWindow` auf
  Alert-Ebene, damit der Anruf über offenen Blättern und Vollbild-Ansichten liegt).
- **VoIP-Push**: `PKPushRegistry` liefert den Token, `POST /api/push/subscribe/voip` legt ihn am Push-Abo
  des Geräts ab (`push_subscriptions.voip_token`). Der Hub schickt `chat_call` (klingeln) und
  `chat_call_end` (abgebrochen, verpasst, anderswo angenommen) über `ChatCallVoipJob`. **Apple-Pflicht:**
  Jeder VoIP-Push meldet sofort einen Anruf an CallKit — `chat_call_end` ohne bekannten Anruf meldet einen
  und beendet ihn im selben Atemzug, sonst stellt iOS die VoIP-Pushes ein.
- **Audio**: `RTCAudioSession.useManualAudio`; WebRTC bekommt den Ton erst in `provider(_:didActivate:)`.
  Videoanrufe starten mit Lautsprecher.
- **Gerät**: Die Engine meldet sich mit `DeviceIdentity.id` — dieselbe Kennung wie `native_device_id` am
  Push-Abo; daran erkennt der Hub, welches Gerät angenommen hat, und beendet das Klingeln auf den anderen.
- **Grenzen**: Bildschirm teilen kann die App empfangen (groß, Kamera klein), selbst teilen nur Browser und
  Mac-App (ReplayKit-Erweiterung bewusst nicht gebaut). Geteilte Geräte und Kiosk haben keine Anrufe.
- **Abmelden** beendet ein laufendes Gespräch und verwirft den VoIP-Token beim Hub.

### Team-Chat Etappe C und D in der App (seit 16.10.2026, Builds 107/108)

Dieselben Funktionen wie im Web, dieselben Endpunkte (Wiki [TEAM-CHAT](TEAM-CHAT.md), Abschnitte „Etappe C“ und
„Etappe D“). Nativ dazu:

- **Antwortstränge (D2)**: Knopf „N Antworten · zuletzt …“ unter jedem Ankündigungs-Beitrag, `ChatThreadSheet`
  als Blatt (iPad: große Stufe). Die Antworten liegen in `ChatModel.messages` unter der **Strang-Raum-ID** — Senden
  (`send(roomId:)`, Warteschlange), Echtzeit und Abgleich laufen damit ohne eigenen Weg. Ereignisse mit `thread_of`
  gehen nur dorthin, nie in die Liste (`onLiveEvent`). Halten-Menü: „Im Strang antworten“ bzw. „Antworten anzeigen“
  (`ChatRepliesSheet`, Tippen springt hin).
- **Umfrage-Arten (D8)**: `ChatPollSheet` mit Art-Auswahl (Umfrage · Terminfindung · Quiz); Terminfindung mit
  `DatePicker` je Zeit (Beschriftung „Mi, 04.11. · 19:00“ wie im Web), Quiz mit Kreis an der richtigen Antwort.
  In der Blase drei Knöpfe Ja/Vielleicht/Nein je Zeit (Namen im Kontextmenü), beim Quiz grün/rot nach der eigenen
  Antwort, „Auswertung“ (`ChatQuizResultsSheet`) nur für die Erstellerin. Echtzeit-Anstöße mit `personal: false`
  behalten die eigene Sicht und laden `GET /umfragen/{id}` nach.
- **Sticker (D7)**: zweiter Reiter im GIF-Blatt, Plus-Menü „Sticker“; Anzeige 140 pt frei ohne Blase und ohne
  grauen Platzhalter (`ChatAnimatedImage(placeholder:)`).
- **Aufgaben, Später senden, Erinnern, Übersetzen, Karten (D3–D6, D9)**: siehe Build-Notizen 107/108.
- **Apple Watch (D12)**: Seite „Chats“ (`ChatPages.swift`) aus `summary.chats` — höchstens fünf ungelesene Räume
  mit Kürzel, Zahl, @ bei Erwähnung und letzter Nachricht; bei Ungelesenem direkt hinter der ersten Seite.
- Tests: `ChatPollKindsSnapshotTests` (Bilder `chat-polls-*`, Decodierung), `ChatSnapshotTests` (Strang unter der
  Ankündigung), `WatchSummaryTests.testUnreadChatsDecode`.

### CarPlay, Siri im Team-Chat und Widgets im Auto (seit 26.10.2026, wartet auf Apples Freigabe)

**Absicht (Jan, 26.10.2026):** Im Auto sollen Team-Chat, Hub-Anrufe und der Weg zum Institut ohne Blick aufs
iPhone gehen. Gewählt: **Entwurf 1 „Drei Reiter“** (Entwürfe: Artefakt „CarPlay-Entwürfe glatttHub“) —
Reiter **Gespräche · Team · Institute**, dazu Siri-Antworten zum Vorlesen und alle vier Widgets im
CarPlay-Widget-Bereich. Kein Nachrichtentext und keine Kundendaten auf dem Auto-Bildschirm.

**Was Apple zulässt:** CarPlay-Apps brauchen eine Kategorie mit Berechtigung. Wir laufen als
**Kommunikations-App** (`com.apple.developer.carplay-communication`, beantragt über
developer.apple.com/contact/carplay, Bundle `com.glattt.hub`). Damit gibt es nur Apples Vorlagen
(Reiter, Listen, Kontaktkarte); Statistiken, Termine, Kunden oder WebViews sind in CarPlay nicht möglich.
Die Route ist der „Route“-Knopf der Kontaktkarte (`CPContactDirectionsButton`) — eine Institutsliste mit
Navigationsknopf würde nicht zur Kategorie passen.

**Aufbau**

| Teil | Datei | Was es tut |
|---|---|---|
| Szene | `ios/glatttHub/CarPlay/CarPlaySceneDelegate.swift` | `CPTabBarTemplate` mit drei `CPListTemplate`s; Gespräche als `CPMessageListItem` (Antippen startet Siri), Team und Institute öffnen `CPContactTemplate` |
| Inhalt | `ios/glatttHub/CarPlay/CarPlayCatalog.swift` | Reine Zusammenstellung: Ungelesenes zuerst, ohne Archiv, Team = aktive Einzelchats, Institute ohne ausgeblendete, Siri-Kennung `chat-room-<id>`, Karten-Link `maps://?daddr=…&dirflg=d` |
| Siri im Chat | `ios/glatttHub/Intents/ChatSiriHandler.swift` | `INSendMessageIntent`, `INSearchForMessagesIntent`, `INSetMessageAttributeIntent` im App-Prozess (`AppDelegate.application(_:handlerFor:)`); dieselben Endpunkte wie die Direkt-Antwort (`hub/chat/raeume/{id}/nachrichten`, `…/gelesen`) |
| Siri-Anrufe | `ChatSiriHandler.swift` + `ChatCallKit.swift` | `INStartCallIntent` („Ruf Sarah mit glatttHub an“) startet den Hub-Anruf über CallKit; `INSearchCallHistoryIntent` („Habe ich verpasste Anrufe?“) liest `GET hub/chat/anrufe/verlauf` (`ChatCallService::history`, letzte 20 beendete Anrufe, `missed` = an mich und nie angenommen) |
| Mitteilungen im Auto | `ios/glatttHub/Push/PushManager.swift` | Erlaubnis mit `.carPlay`, nur die Chat-Kategorie mit `.allowInCarPlay` und `INSearchForMessagesIntentIdentifier` — im Auto Absender/Gruppe, nie der Text; Antippen lässt Siri vorlesen |
| Siri-Sätze | `ios/glatttHub/Intents/SiriSpeech.swift`, `HubIntents.swift` | Tagesüberblick mit **KPZ zuerst**, neu „Körperzonen im Monat“ und „Neue Nachrichten“ |
| Widgets | `ios/glatttHubWidgets/WidgetChrome.swift` | `.systemSmall` erscheint seit iOS 26 in CarPlay — alle vier bleiben sichtbar, nie `disfavoredLocations([.carPlay])` |

- **Kontaktkarte Kollegin:** Anrufen = Hub-Anruf über CallKit (`ChatCallKit.startCall`, derselbe Weg wie in der
  App), Nachricht = Siri diktiert in den Einzelchat. **Institut:** Anrufen = Institutstelefon (`tel:`),
  Nachricht = Team-Gruppe des Standorts (`CarPlayCatalog.instituteRoomId`, nie die Ankündigungsgruppe),
  Route = Apple Karten. Geöffnet wird über `CPTemplateApplicationScene.open(_:)`.
- **Start ohne iPhone-Fenster:** Tippt man das Symbol in CarPlay bei gesperrtem iPhone, verbindet sich nur die
  CarPlay-Szene. `AppDelegate.container` setzt aber erst das `onAppear` des iPhone-Fensters — deshalb
  `AppContainer.current`, gesetzt am Ende von `AppContainer.init`. Bis die Sitzung bereit ist (`isReady`),
  zeigt die Liste den gesicherten Stand des Chats; neu gezeichnet wird nur aus Zustand
  (`withObservationTracking`), nie per Timer, und nur bei sichtbarer Änderung (sonst springt die Liste nach oben).
- **Geteilte Geräte und Institut-iPads** zeigen in CarPlay nur einen Hinweis (personenbezogene Gespräche).
- **Hinweistexte nennen nur den Zustand** („Du bist in glatttHub nicht angemeldet.“) — Apples Regel 2 für alle
  CarPlay-Apps verbietet jede Aufforderung, das iPhone zu bedienen.
- **Apple-Pflichten für Kommunikations-Apps** (Leitfaden Stand 13.10.2026, Zusatzvereinbarung Rev. 06-08-2026,
  geprüft 26.10.2026): Nachrichten → Senden, Suchen, Attribut setzen; VoIP → CallKit + Anruf starten + Anrufliste
  durchsuchen. Alle fünf Intents stehen in `INIntentsSupported` und `ChatSiriHandler.supported`.
- **Siri-Kennungen:** Unterhaltung `chat-room-<id>` (dieselbe wie in den Kommunikations-Mitteilungen, damit
  „Antworten“ nach einer Ansage den Raum trifft), Nachricht `chat-msg-<raum>-<seq>` → Lesestand. Vorgelesen
  werden höchstens fünf Räume mit je zehn Nachrichten, stummgeschaltete Räume nicht.

**Berechtigungen — bis zur Freigabe nur im Simulator:** `glatttHub-CarPlay.entitlements` (= normale
Berechtigungen + CarPlay Communication + SiriKit) gilt über `CODE_SIGN_ENTITLEMENTS[sdk=iphonesimulator*]`.
Geräte-Builds (TestFlight, Xcode Cloud) bleiben unverändert signierbar. **Nach Apples Zusage:**
„CarPlay Communication“ und „SiriKit“ am App-ID `com.glattt.hub` einschalten, beide Schlüssel in
`entitlements.properties` von `project.yml` übernehmen, die Simulator-Zeile und die Datei löschen,
`xcodegen generate`, Projektdatei mitcommitten.

**Prüfen:** Simulator → *I/O › External Displays › CarPlay*. Unit-Test `CarPlayCatalogTests` (Zusammenstellung,
Kennungen, Sätze). CarPlay-Vorlagen lassen sich nicht als Snapshot rendern; die Klickanleitung (Serie
„App“) entsteht mit der Freigabe aus Bildern des CarPlay-Simulators.

**Fallstricke:** Ein Siri-Befehl „Route zum Institut“ war geplant, braucht aber `OpenURLIntent` (iOS 18) und
lässt sich in `AppShortcutsProvider` erst ab iOS 17.4 bedingt registrieren — bei Mindestversion 17.0 nicht
möglich. „Navigiere zu glattt Hannover“ kann Apple Karten ohnehin selbst.

### Neuigkeiten und Erinnerung (seit 30.12.2026, Jan)

!!! nutzerhandbuch "Bedienung: App 2 – Startseite, Menü, Standort & Suche"
    [hilfe.hub.glattt.com/app/2/](https://hilfe.hub.glattt.com/app/2/)

**Absicht:** Nach einem Update zeigt die App einmal, was neu ist. Dasselbe Blatt trägt auch einen Gruß,
etwa zu Neujahr. Es hängt an der Person und nicht am Gerät: Wer es am iPhone gesehen hat, sieht es am
iPad nicht noch einmal. Fehlen Profilbild oder Mitteilungen, bittet die App höchstens einmal pro Woche
darum.

**Pflege:** Admin → System → **App-Neuigkeiten** (`AppAnnouncementResource`, Recht `manage_news`). Titel
und Texte kennen `{vorname}`. Zeitraum, ab App-Version, Institute und Rollen grenzen ein; ein einzelner
Punkt kann an ein Recht gebunden sein (Inventar sieht nur, wer es öffnen darf). „In meiner App ansehen“
merkt eine Vorschau für das eigene Konto vor, sie zählt nicht als gesehen. „Allen erneut zeigen“ löscht
die Gesehen-Einträge.

| Teil | Ort |
|---|---|
| Regeln | `App\Services\App\AppNoticeService` |
| Tabellen | `app_announcements`, `app_announcement_reads` (je Person), `users.profile_photo_reminded_at` |
| Endpunkte | `GET /api/app/notices?version=`, `GET …/history`, `POST …/{id}/seen`, `POST …/photo-reminder` |
| App | `Notices/AppNoticeCenter.swift` (wann), `NoticeSheet.swift`, `ReminderSheet.swift` |

**Regeln:**

- Die neueste ungesehene Neuigkeit kommt, ältere derselben Art gelten damit als gesehen. Neue Konten
  bekommen keine Neuerungen von vor ihrem Anlegen.
- `AppNoticeCenter.isCalm` hängt nur am Zustand: angemeldet, geladen, nicht gesperrt, keine Einführung,
  kein wartendes Ziel aus einer Mitteilung, keine laufende Behandlung (`autoLogout.isHeld`). Zusätzlich
  darf kein anderes Blatt offen sein. Gefragt wird höchstens einmal pro Minute.
- Nie zwei Blätter hintereinander: Nach einer Neuigkeit ist zwölf Stunden Ruhe.
- Kommt „gesehen“ ohne Netz nicht beim Hub an, merkt sich das Gerät die Nummer und reicht sie nach,
  statt das Blatt noch einmal zu zeigen.
- `ReminderSheet` zeigt nur, was fehlt. Fehlt beides, sind es zwei gleich große Teile; golden ist dann nur
  „Foto aufnehmen“. Fehlt nur die Mitteilung, führt sie das Blatt an.
- Der Wochenabstand für das Bild liegt am Konto (Hub), der für Mitteilungen am Gerät.
- Zum Nachlesen: Einstellungen → Hilfe → **Was ist neu** (nur Neuerungen, keine Grüße).

**Prüfstand:** `-glatttSkipOnboarding` unterdrückt die Blätter in Klicktests, `-glatttShowNotices` holt sie
zurück. Tests: `AppNoticeTest` (Hub), `NoticeSnapshotTests`, `NoticeUITests`.

### Auto-Abmeldung in der App (seit 11.10.2026, Build 90)

**Absicht (Jan, 11.10.2026):** Die Auto-Abmeldung je Konto (`users.auto_logout_timeout`, meist
120 s) gilt in der App **wie im Browser** — auch wer die App während der zwei Minuten verlässt,
ist danach abgemeldet. **Ausnahme: im Termin mit der Kundin wird nie abgemeldet** (Terminansicht,
Einstellungszettel, Laser-Wartung). Die iPad-Seitenleiste zeigt den Countdown wie die Web-Sidebar,
am iPhone steht er im Mehr-Sheet unter dem Profil.

**Warum neu:** Bis Build 89 zählte `auto-logout.js` in jedem WebView für sich. Befund 299 (Sitzung
weg mitten im Chat nach 7 Minuten Hintergrund) wurde mit „im Hintergrund pausieren, beim Zurückkehren
alles zurücksetzen" behoben — damit bekam **jede** Rückkehr volle zwei Minuten, und ein mit zehn
Sekunden Restzeit weggelegtes Institut-iPad war eine Stunde später noch als die Vorgängerin
angemeldet. Die Face-ID-Sperre greift nur auf persönlichen Geräten (`BiometricLock`, Opt-in), auf
dem geteilten iPad sperrte nichts.

**Bauteile:**

| Teil | Datei | Aufgabe |
|---|---|---|
| `AutoLogoutMonitor` | `ios/glatttHub/Lock/AutoLogoutMonitor.swift` | Ein Zähler je Sitzung: `configure(timeout:)` (Hub-Zeit, erneut dieselbe Zeit setzt nichts zurück), `noteActivity()`, `hold/release(key:)`, `didEnterBackground()` (kein Zeitgeber, die Uhr läuft weiter), `didBecomeActive()` → `true` wenn abgelaufen, `tick()` → `onExpired` genau einmal. Pure Logik testbar (`AutoLogoutMonitorTests`) |
| Bridge | `NativeBridge.swift` (`autoLogoutConfigure`/`Activity`/`Hold`), `bridge.js` | `auto-logout.js` meldet Zeit, Bedienung (gedrosselt 2 s) und Pausen; Pausen-Schlüssel werden je Herkunfts-WebView geführt und beim Verwerfen des WebViews gelöst |
| Container | `AppContainer.swift` | `didBecomeActive()`: **zuerst** `autoLogout.didBecomeActive()` — abgelaufen → `logout(automatic: true)` und Abbruch, bevor irgendetwas lädt. `didEnterBackground()`, `loadNavigation()` (Zeit aus `user.auto_logout_timeout`), `sessionExpired`/`logout` → `reset()`. `logout(automatic:)`: nativer Aufräumweg (Push-Abo, Offline-Stand, Gerätetoken, Chat) — nicht mehr der Web-POST aus einem WebView; Face ID darf nach einer Auto-Abmeldung von selbst anlaufen |
| Bedienung | `ActivityObserver` → `WebViewStore.noteNativeActivity()` → `onNativeActivity` | Jede Berührung im Fenster zählt (Tastatureingaben über eine externe iPad-Tastatur nicht — bekannte Lücke) |
| Pausen nativ | `.holdsAutoLogout("Termin")` (`AutoLogoutViews.swift`) an `AppointmentDetailView`, `TreatmentSettingsPane` („Einstellungszettel"), `LaserMaintenanceView` („Laser-Wartung") | `onAppear`/`onDisappear` mit eigenem Schlüssel je Instanz; ein Blatt über der Terminansicht löst deren Pause nicht |
| Anzeige | `AutoLogoutCountdownView` in `PadShell` (Fußzeile) und `MoreSheet` (Profilzeile) | „Auto-Logout in 1:55" mit Balken, letzte 30 s rot, pausiert = voller Balken in der Zweitfarbe mit Grund; nichts bei Zeit 0 |
| Hub | `MobileNavigation` (`user.auto_logout_timeout`), `auto-logout.js`, `theme_glattt.css` (`.is-held`) | Zeit auch ohne Bridge-Seite bekannt (nativer Kaltstart); Web-Verhalten siehe [SESSION-ABLAUF.md](SESSION-ABLAUF.md) |

**Fallstricke:** Die Zeit darf nie aus Ereignisreihenfolge kommen (`lastActivity` + Uhr, keine
`asyncAfter`-Heuristik). `configure` mit derselben Zeit ist ein No-op — jede Seite meldet sie.
Aus dem Hintergrund wird nie abgemeldet (kein Netz, kein UI), nur beim Zurückkehren. Der Nachweis
für „abgelaufen → abgemeldet" ist `AutoLogoutMonitorTests` plus ein Lauf am Gerät: App mit
10 s Restzeit verlassen, nach einer Minute öffnen → Anmeldeseite.

### Verteilung

Apple Business Manager **Custom App** (App Store Connect → „Privat — nur für bestimmte Organisationen"
mit ABM-Org-ID → Review) → Miradore weist Lizenzen zu, installiert als Pflicht-App (`Removable=false`),
setzt die Managed App Configuration; BYOD über ABM-Einlösecodes. TestFlight für Pilot. Rückfall bei
Review-Problemen (Guideline 4.2 Wrapper): Unlisted App. Review-Notes: interne Business-App,
Login Google Workspace → PIN, Reviewer-Konto, Ausnahme Guideline 4.8 (Firmenkonto).
Voraussetzungen: Developer-Konto als Organisation mit akzeptiertem Paid-Apps-Agreement, ABM-Org-ID,
Apps-&-Bücher-Token in Miradore.

### Phasen & Stand (22.09.2026)

| Phase | Inhalt | Stand |
|---|---|---|
| 0 | Konten prüfen, App-Datensatz, Reviewer-Konto, Gerätebestand (LB-Regel `/.well-known/*` existiert bereits) | ✅ **22.09.2026:** Paid-Apps-Vertrag aktiv (W-8BEN-E, Bankkonto), DSA-Händlerangabe, App-Datensatz `glatttHub` (App-ID 6814964852), API-Key mit Admin. Offen: Reviewer-Konto B11, ABM-Org-ID, ältestes iOS in Miradore |
| 1 | Hülle & Login, Downloads, Kamera, Offline, Einstellungen; B1–B2 | ✅ abgenommen (Jan, 22.09.: CSV-Export und Kamera-Upload auf dem Gerät erfolgreich) |
| 1b | Push, Universal Links, Long-Press-Menü, MDM-Config, Kiosk, Face ID; B3–B6, B10 | ✅ Push auf dem iPhone abgenommen (Jan, 22.09.); Kiosk-Modus auf einem Miradore-iPad weiter offen (kein Gerät vor Ort) |
| A (20.09.) | Native Tab-Leiste (Liquid Glass), Mehr-Sheet nativ (Standort, Mitteilungen, Suche), WebView je Tab + Mehr-Pool, Pull-to-Refresh, Schnellaktionen, PIN-Sheet, Ladeschirm | ✅ abgenommen (Jan, 20./21.09.) |
| B (20.09.) | Gerätetoken B7, Face-ID-Anmeldung, App-Geräte im Profil B9 | ✅ gebaut; Face-ID-Flow auf dem Gerät von Jan bestätigt („technisch funktioniert es") |
| C (20.–22.09.) | Widgets B8: Kennzahlen, Tagesübersicht, Beratungsgespräche, Körperzonen | ✅ gebaut; Feinschliff nach 13 Geräte-Screenshots am 22.09. (Höhen füllen, Sparkline-Spalte, Kürzel, Tendenzpfeile, Prognose gestrichelt) — Abnahme der neuen Fassung auf dem Gerät offen |
| 1c | TestFlight-Pilot, Review, Custom-App-Einreichung, Miradore, Klickanleitungen | ✅ **TestFlight läuft** (22.09.2026): Build `1.0.0 (1)` gegen Prod, interne Gruppe „Pilot“ — Ablauf und Fallstricke in `.github/knowledge/ios-testflight-verteilung.md`; seit 24.09.2026 als Skript `ios/scripts/testflight-upload.sh ios|tvos` für beide Apps. Offen: zwei Testerinnen als ASC-Benutzer, ABM-Org-ID + Apps-und-Bücher-Token, Reviewer-Konto, Klickanleitungen Profil (App-Geräte) und Institut (Kiosk-Block) |
| D (22.09.) | Versionsprüfung, Siri/App Intents, Dokumentenscanner, Diagnose teilen, iPad-Tastaturkürzel | ✅ gebaut (Abschnitt „Phase D"); Gerätetest offen: Siri-Sätze, Scanner-PDF im Hub, ⌘-Overlay am iPad |
| E (22.09.) | Native Startseite „Cockpit" je Rolle (Entwurf 1), Admin-Resource, `/api/app/start` | ✅ auf dem iPad abgenommen (Jan, 22.09.) |
| F (22.09.) | Native Terminseite (Liste, KPIs, Kalender, Web-Terminansicht als Detailseite im Tab), `/api/app/appointments` | ✅ auf dem iPad abgenommen (Jan, 22.09.) |
| G (22.09.) | Native Login-Seite „Schlüssel", native Kundenliste + Kundenübersicht (Web-Registerkarten als Detailseite im Tab), `/api/app/clients` | ✅ auf dem iPad abgenommen (Jan, 22.09.; Name + Kundennummer kleben in der Kundenübersicht oben) |
| H (22.09.) | Native Terminansicht komplett: Stufe 1 (Split-View iPad quer, Übersicht, Sitzungssteuerung, Beenden-Ablauf), Stufe 2 (Einstellungszettel nativ), Stufe 3 (Formularliste/Kette nativ, Ausfüllen als eingebettete Web-Engine), Stufe 4 (Direkt behandeln als Web-Blatt + nativer Abschluss, Kasse, Minderjährige) | ✅ Stufen 1–4 auf dem iPad abgenommen (Jan, 22.09.; inkl. geplante Zonen im Zettel, Skintel-Sperre, Direktzahler ohne SEPA, „Termin verlegen" nativ) |
| J (23.09.) | Native Laser-Wartung (Liste + Assistent, `hub/laser/api`, gemeinsamer Entwurf mit dem Web-Fenster) und natives Bonus-Board (Mehr-Seite, beide Sichten, Export) | ✅ gebaut (Abschnitt „Native Laser-Wartung und Bonus-Board"); Abnahme auf dem Gerät offen |
| K (25.09.) | Native Verträge (Mehr-Seite, Liste + Vertragsseite mit vier Reitern, einfache Schreibaktionen nativ, GoCardless als Web-Blatt, iPad-Split) — erster Nachzug nach der Regel „jede neue Seite auch nativ" | ✅ gebaut, Version 1.2.0 (20) in TestFlight; Abnahme auf dem Gerät offen |
| L (26.09.) | Native Gutscheine (Tresen-Suche mit Scanner, Gutscheinkarte mit drei Korrekturen, neuer Gutschein, Guthaben-Karte der Kundin) — Nachzug 2 | ✅ gebaut, Version 1.2.0 (23) in TestFlight; Abnahme auf dem Gerät offen |
| M (26.09.) | Native Laser-Seite (Raum-Sicht des Instituts, Werkbank „Alle“, Geräteakte mit acht Reitern, Teile-Akte, Reparatur/STK/Behörde nativ mit Dokument-Upload) — Nachzug 3, Entwurf 2 + 1 + 3 | ✅ gebaut, Version 1.2.0 (25) in TestFlight; Abnahme auf dem Gerät offen |
| N (26.09.) | Native Reisekosten (Anspruchstage, Reisekarte mit Live-Summe, Belege mit Kamera/Scanner, Freigabe mit Berichtigen) — Nachzug 5, Entwurf C + Belege aus B; davor Stufe 1 der Web-Überarbeitung | ✅ in TestFlight als 1.2.1 (27); Abnahme auf dem Gerät offen |
| I (22.09.) | iPad: native Seitenleiste (quer fest, hoch Symbol-Spalte + Überlagerung) ersetzt das Web-Menü; native Startseite als Raster | ✅ auf dem iPad abgenommen (Jan, 22.09.; Standort/Mitteilungen als Popover, Spotlight-Suche, Dunkelmodus in Slate) |
| 3 | Härtung Weg B (App-Host ohne IAP, Google Sign-In nativ, App Attest) | offen |
| 4 | Native Prozesse nach Pilot-Entscheidung (Tageserfassung 4–6 Wochen, Laser-Wartung 2–3 Wochen) | offen |

Bauen & testen: Xcode-Projekt aus `ios/project.yml` (`cd ios && xcodegen generate` nach neuen Dateien),
Schema „glatttHub" (Debug = Staging + APNs-Sandbox), Unit-Tests `xcodebuild … test` (24 Swift-Tests + Cockpit-Snapshot),
Springboard-UI-Test im Schema „glatttHub UI", Widget-Snapshots im Schema „glatttHub Widgets" (s. o.). Hub-Tests: `AppDeviceTokenTest`, `AppWidgetKpiTest`, `AppVersionPolicyTest`, `AppScanButtonTest`, `AppStartTest`, `AppStartLayoutAdminTest`, `AppAppointmentsTest`,
`MobileNavigationTest`, `SafeAreaConventionTest`.

### Fallstricke (vorab bekannt)

- **`ASWebAuthenticationSession` bringt keine Cookies in die App** — deshalb Login im WebView (Weg A) oder Gate im Laravel (Weg B).
- **Popup-WebView braucht dieselbe `WKWebViewConfiguration`**, sonst fehlen `window.opener` und die Cookies — der Google-Login bleibt hängen.
- **APNs Sandbox ≠ Production**: Xcode-Debug-Builds liefern Sandbox-Tokens; ohne `apns_environment` je Subscription meldet Prod `BadDeviceToken`.
- **AASA hinter IAP** ist für Apple unsichtbar → Universal Links funktionieren still nicht.
- **iPad-User-Agent** darf nicht die `Macintosh`-Variante sein, sonst liefert der Hub das Desktop-Layout.
- **Simulator empfängt keine APNs** — Push nur auf echten Geräten testen.
- **Kein `WKWebView` pro Seite**: ein Data-Store, sonst laufen Sitzungen auseinander.
- **`window.open(blob:)`** öffnet nichts — Blob-Downloads über `glatttNative.saveFile`.
- **UIKit lädt die View des `UITabBarController` schon im `init`** (Setzen von `mode`/
  `tabBarMinimizeBehavior`): Alles, was `viewDidLoad` für den ersten Tab braucht (native
  Factories), muss über den Initializer kommen — sonst zeigt der erste Tab bis zur geladenen
  Navigation das Hüllen-WebView. Das war das „Durchscheinen beim ersten Laden" (22.09.2026).
- **iOS 18+: kein `tabBarItem` im `UITab`-Provider** eines bestehenden Controllers setzen —
  Absturz `insertObject:atIndex:` in `setTabs`.

### Kaltstart-Prüfstand — Pflicht vor „behoben" bei Start-/Sichtbarkeitsfehlern

Sichtbarkeit beim Start ist erst dann geklärt, wenn der Kaltstart **als Bildfolge** vorliegt —
Logik-Fixes ohne Bild waren dreimal an der falschen Stelle. Das Rezept (Simulator gegen den
lokalen Hub, weil das iPhone nur per WLAN-Tunnel an Xcode hängt und Logs dort root brauchen):

1. Build mit `HUB_BASE_URL=http://glattthub.local:8888` als xcodebuild-Override (Info.plist
   erlaubt `NSAllowsLocalNetworking` — nur `.local`/IP-Hosts, Prod/Staging bleiben https).
2. Anmeldung per PIN des lokalen Testusers: `TEST_RUNNER_HUB_PIN=… TEST_RUNNER_FLASH_DIR=…
   xcodebuild test -scheme "glatttHub UI" -only-testing:glatttHubUITests/LaunchFlashUITests …`
   (`ios/glatttHubUITests/LaunchFlashUITests.swift`; ohne PIN übersprungen). Die Sitzung
   bleibt im Simulator.
3. Kaltstart aus der Shell: `simctl terminate` → `log stream --predicate 'subsystem ==
   "com.glattt.hub"'` im Hintergrund → `simctl launch` → Schleife `simctl io booted
   screenshot` (~100 ms je Bild) → Frames als Kontaktbogen ansehen. (`app.launch()` in
   XCUITest blockiert bis ~5 s nach Start, die frühen Frames fehlen dort.)
4. `testTabsAfterColdStart` prüft danach Termine → Kunden → Start.

Erwartete Bildfolge: Launch-Screen (Nachtblau) → Himmel mit Marke → Institut, Licht an → das Foto wird zum
Kopfbild, darunter kommen die Karten. Nie ein Hub-Kopf, nie glatttBert, nie die Hülle.
Projektwissen: `.github/knowledge/ios-kaltstart-nie-aus-timing.md`.

### Relevante Dateien

Vorhanden: `app/Support/NativeApp.php`, `app/Http/Controllers/App/AppleAppSiteAssociationController.php`,
`public/js/push-notifications.js`, `app/Services/ApplePushNotificationService.php`,
`app/Services/PushNotificationService.php` (`subscribeNative`), `resources/views/layouts/hub.blade.php`
(Meta-Tags, Body-Klasse, Push-Init), `resources/views/layouts/partials/sidebar.blade.php` (Badge).
Geplant: `ios/glatttHub/` (App), `ios/glatttHubWidgets/` (Extension), `ios/Config/*.xcconfig`,
`ios/release.sh`, `app/Http/Controllers/Api/App/*` (Geräte-Token, Widget-API).

---

## Changelog

| Datum | Version | Änderung |
|---|---|---|
| 30.12.2026 | 1.9.0 (167) | **Startanimation „Himmel 2“** (lang beim Neustart, kurz bei Rückkehr und Anmeldung, mit Ziel bei Mitteilungen, Neujahrsfassung vom 1. bis 5. Januar; der Hub grüßt dann mit „Frohes neues Jahr“). **Neuigkeiten** nach dem Update, je Person einmal, aus dem Admin gesteuert. **Erinnerung** höchstens einmal je Woche an Profilbild und Mitteilungen. **TestFlight 476, 477:** Terminliste ohne „Fertig“, gleiche Zahlen in Kacheln und Diagramm der zukünftigen Beratungsgespräche. |
| 29.12.2026 | 1.9.0 (165) | **TestFlight 454–473:** Aktionen jeder Akte an derselben Stelle (Leiste unten, Stift und ⋯ oben), Name und Nummer im Titel, Titel und Suche schrumpfen auch nach schnellem Wischen, Startfoto dehnt sich ohne Streifen (iPhone und iPad), Fenster der iPad-Leiste schließen beim Tipp daneben, Bewertungen ohne Trinkgeld, Widerruf-Verlauf lesbar, Uhrzeiten beim Verlegen einzeilig, Personen im Dienst als Spalte der Zeitachse, Tageskalender beim Buchen im Look der Zeitachse. **Start:** Ziele des Leitungsbonus mit Prognose, Stufe und Betrag in einer Zeile, Prozent nur bei großen Zielen. **Laser:** Verlauf nennt Bauteil und Werte in Klartext. |
| 29.12.2026 | 1.9.0 (164) | **Apples Titelleiste und Knöpfe auf allen Seiten** (TestFlight 439, 440, 443, 447, 448, 450), Zeitachse in fester Reihenfolge (441), Verlegen-Blatt füllt sich schrittweise (442), Kundenchat und Tickets im Look des Team-Chats (444, 445, 453), Fragetext in Dokumenten (446), Gutschein-Bestand (449), Widerrufe-Karte im Bonus (451), eigene Bewertungen lesbar (452). |
| 28.12.2026 | 1.9.0 (160) | **TestFlight 416–418, 420, 421, 424:** BWA-PDF als Dateivorschau, Datei- und Fehlerseiten legen die App nicht mehr still, Zurückwischen im Chat, Glocke im Kopf des Menüs, Blätter in halber Höhe mit festem Hintergrund (`hubSheetBackground()`), Institute-Blatt folgt dem Finger. |
| 28.12.2026 | 1.9.0 (159) | **TestFlight 407–414:** Material auf mehrere Bretter aufteilen, Bauteil-Kacheln beim Erfassen, Lager-Auswahl im Regalplan, Bilder laden zuverlässig, weicher Übergang unter der Kopfleiste auf allen nativen Seiten mit `scrollsUnderSafeArea(.bottom)`. |
| 28.12.2026 | 1.9.0 (158) | **Upselling, Laser-Wartung und TestFlight 396–406:** Upselling nach beendetem Termin und ohne Termin aus dem Kundenprofil (Schrittfolge nur durch fehlende Unterlagen), Laser-Auswertung und Lebensweg der Teile nativ, „Noch da?“ für Teile ohne Info, Bauteil bei Fehlern und Reparaturen, Prüfregel Maschine − Handstück. Enthält außerdem alles aus 1.9.0 (157) vom 27.12.2026: Inventar neu, Links öffnen immer die native Seite. |
| 27.12.2026 | 1.9.0 (157) | **Links öffnen immer die native Seite** (Laser-Akten, Berichte, Kundinnen, Etikett-Link, Kaltstart aus Push). **Inventar:** „+“ fragt zuerst „Welcher Artikel?“, „Gibt es schon?“ beim Benennen, Seriennummer wird vorab geprüft und lässt sich im Laser-Modul mit anlegen. |
| 27.12.2026 | 1.9.0 (157) | **Inventar neu** (Entwurf „Aufgaben zuerst“ mit Plus/Minus), Sendungen, Vormerken, Fehlmengen, Abgleich, Wartungs-Sets, Serien-Scan, Brett prüfen, Seriennummer per Kamera. **Laser:** Material & Sendungen, Ersatz auf Lager, Verbleib des ausgebauten Teils. |
| 22.12.2026 | (nächster Build) | **BWA nativ** (Berichtsseite „Wie im Hub“): Monat über das neue Rahmenfeld `page_filters`, sieben Karten mit Sprung „Was auffällt“ → Kosten, eigene Säulen/Balken für negative Ergebnisse. Kein TestFlight-Build. |
| 25.11.2026 | (nächster Build) | **Laser: Wartungsprotokoll ansehen** (Entwurf 1 „Protokoll-Blatt“): Blatt mit allen Werten und Fotos einer Wartung aus Geräteakte, Teile-Akte, Kachel „letzte Wartung“ und Raum-Sicht; iPad zweispaltig, Foto-Betrachter mit Wischen und Zoom, PDF über Quick Look, Nachbar-Wartungen, Offline-Stand. |
| 15.11.2026 | (nächster Build) | **Forderungen:** „Vereinbarung nicht eingehalten …“ im Reiter Ratenzahlung (Blatt `ReceivableRzvBreachSheet`, Optionen und Vorbelegung aus `rzv.breach`, `POST …/rzv/{agreement}/resume-dunning` mit `reentry`); Schritt-Blatt der 1. Mahnung mit Schalter „SEPA-Einzüge jetzt pausieren“ (`sepa_pause_option` → `pause_sepa`). Kein TestFlight-Build |
| 01.11.2026 | 1.7.1 (131) | **glattt Coach Etappe 2b + 3**: Video-Kundin über Simli-WebRTC (eigener Client, Ton als Rückfall), Zuweisungen verwalten für Leitung/Büro, Feier-Karte nach bestandener Prüfung, Cockpit-Abschnitt „Mein glattt Coach“. |
| 31.10.2026 | 1.7.1 (130) | **glattt Coach nativ** (Mehr-Seite, nur Super-Admin): Startseite „Plan zuerst“, Gesprächsraum im Vollbild mit Zuhören auf dem Gerät, Google-Stimme, Souffleur, Ergebnis und Verlauf. |
| 26.10.2026 | (vor Freigabe) | **CarPlay** (Entwurf 1 „Drei Reiter“: Gespräche, Team, Institute mit Anruf/Nachricht/Route), **Siri im Team-Chat** (vorlesen, antworten, gelesen), Siri-Sätze mit KPZ zuerst plus „Körperzonen im Monat“ und „Neue Nachrichten“, alle vier Widgets im CarPlay-Widget-Bereich. CarPlay/SiriKit-Berechtigung bis zu Apples Freigabe nur im Simulator. |
| 16.10.2026 | 1.4.5 (106) | **Anrufe im Team-Chat**: CallKit + VoIP-Push (klingelt auch gesperrt), WebRTC mit demselben Protokoll wie Browser und Mac-App, Spur im Verlauf mit Zurückrufen, Bildschirm der Gegenseite groß. |
| 14.10.2026 | 1.4.5 (99) | **Ruhezeiten nativ** (Einstellungen › Mitteilungen, Chat-Einstellungen): Uhr wie der iOS-Schlafplan, Pläne mit eigenen Wochentagen, Urlaubsstreifen aus askDANTE, Ausnahmen für Bereiche, Anlässe, Chats und Personen. |
| 11.10.2026 | 1.4.x (90) | **Auto-Abmeldung nativ** (`AutoLogoutMonitor`): ein Zähler je Sitzung statt einem je WebView, zählt im Hintergrund weiter und meldet beim Zurückkehren ab; Pause in Terminansicht, Einstellungszettel und Laser-Wartung; Countdown in iPad-Seitenleiste und Mehr-Sheet. Hub: `auto-logout.js` mit Pausen-API und Übergabe an die App, personenbezogene Anlässe (nur Betroffene/einzelne Nutzerinnen) nie an geteilte Geräte |
| 08.10.2026 | 1.4.1 | **glatttBert nativ** (TestFlight 252, Entwurf 1 „Blatt von überall“): Chat-Blatt aus Schnellzugriff, Mehr, Siri und ⌘K mit Vorschlägen zur Seite, Tabellen, Quellen, Karten, Feedback, Verlauf (Menü/iPad-Spalte); Hub: `BertConversations` + `/api/app/bert/*`. Dazu Info-i zu den Vergleichszahlen (250/251, `comparison.hint`), Mitteilungen einzeilig mit Symbol (253) |
| 04.10.2026 | 1.4.x | **Apple Watch: Ring-Sammlung** — sechs runde Ziffernblatt-Widgets (KPZ im Monat, Prognose, Beratungen heute mit offen/No-Show, Abschlüsse, Ø KPZ je Beratung, nächste Beratung); Uhr-Seiten „Heute“ und „Monat“ erweitert; „Mehr“ bleibt in der Tab-Leiste markiert, solange das Mehr-Blatt offen ist (TestFlight 243/244) |
| 03.10.2026 | 1.4.0 | **Apple-Watch-App** mit Ziffernblatt-Widgets (Kombination der Entwürfe KPZ-Ring, Standorte, Mein Tag): KPZ gegen das Standortziel der Bonus-Seite, Standortvergleich, Heute, Bonus-Ring, nächste Beratung und Kassen-Erinnerung im Smart Stack; Uhr als eigenes Gerät (`watchos`), Token per WatchConnectivity; Hub: `GET /api/app/widgets/watch` |
| 29.09.2026 | 1.3.0 (61) | Kasse: Tresor-Bewegungen „→ zur Bank“ und „→ in die Kasse“ direkt am Tresor (213); Kennzahl-Kachel „Beratungen heute“ mit Tendenz und Wochentags-Schnitt (`comparison.reference`, 214) |
| 29.09.2026 | 1.3.0 (60) | Neue native Seite **Kasse** (Kassenabschluss, [KASSE.md](KASSE.md)): `NativeMorePage.cash`, Monatsliste und Waage, Schnellzugriff „Kassenabschluss“ im Cockpit, solange heute offen (212) |
| 29.09.2026 | 1.3.0 (60) | iPad-Cockpit: Bonus-Karten in einer Zeile oder wischbar (`BonusGoalPager` mit `fraction`), unvollständige Raster-Zeilen verteilen ihren Rest (`CockpitSections.pack`) (206); PIN-/Passwort-Wechsel als Vollbild vor dem Hub, kurze Bestätigung nach vier Ziffern, `DrawnCheckmark` bei Erfolg (208); Profilbild-Blatt zeigt das aktuelle Bild (210); Behandlungs-Ranking schickt 4 Monate wie das Web statt der ganzen Historie (211). Hub (live): Blind-Challenges auch in PDF/CSV verdeckt (207), 419-Seite übergibt an die native Anmeldung (209), Behandlungs-Intervalle je Aufruf nur einmal abgefragt (211) |
| 29.09.2026 | 1.3.0 (59) | Trinkgeld-Karten der Mitarbeiterperformance nativ (Befund 198): `personal.tip-ranking` als Rangliste Trinkgeld/Sterne mit „(du)“ und Zeitraum Monat–12 M., `personal.tip-history` als Säulen Netto + Gebühr (= brutto) bzw. Sterne-Linien, beide mit Tabelle; die Karten wählen `date_from` selbst, weil der Hub ohne Zeitraum nur den laufenden Monat rechnet, `null`-Sterne bleiben fehlend statt 0. Berichtstitel mittig zur ganzen Leiste statt zwischen „‹ Berichte“ und ⋯ (199). Hub: Admin „Trinkgeld & Qualität“ unter Team statt Verkauf (200). Tagesmessung: Tipp auf eine Zelle öffnet die Beratungen dahinter als Blatt (`DailyCellDetailSheet`, `GET …/staff-performance/cell-details`) mit Ausschließen/Zuordnen/Aufheben wie im Web-Modal, sichtbar über `can_adjust` in der Antwort (204). Eingebettetes Formular: Ladeanimation `FormLoadingView` (nachgezeichnete Marke wie beim Start) bis Bridge-`formEvent` „ready“ (aus `form-ready` in `form-fill.js`, Rückfall 20 s); Hub: Terminseite im Formularmodus (`data-native-form`) lädt nur Termin, Formularliste, Formular und Kontext parallel, `x-init="init()"` hub-weit entfernt (43 Seiten luden doppelt) (205) |
| 29.09.2026 | 1.3.0 (58) | Bonus-Board ohne Stufen-Pillen und Serien-Flammen (Befund 196, Jan): bleiben mit der Abzeichen-Karte hinter `BonusEmployeeView.showsBadges`, bis Level und Serie produktiv sind; Stufen-Marken am Balken und Tagesziel bleiben |
| 29.09.2026 | 1.3.0 (57) | TestFlight-Runde 168–195: Abmelden ohne Face-ID-Auto-Anmeldung, Startseite lädt Teil für Teil, Bonus-Karten als Wischer je Ziel mit Stufen-Ring und Abzeichen „Ziel erreicht“, Ladeschirm „Logo nachgezeichnet“ mit Durchflug ins Cockpit (Marke wie das App-Icon, kein Balken), Achsenbeschriftung dünnt beim Zoomen aus, Berichtstitel in der Leiste, Mitteilungs-Chips über der Liste statt `safeAreaInset` (190), Laser-Listen folgen dem Standortfilter (`branch_id` an `hub/laser/api/lasers` und `error-lasers`, 193/194), Tippflächen der Vectus-Grafik vor dem `.offset` (195); Hub: Team-Tagesmessung alle 15 Min. vorgewärmt, Institute-Leitung sieht das Bonus-Board nur für den eigenen Standort. Build 56 ging trotz Abbruch ohne 188–195 hoch |
| 28.09.2026 | 1.3.0 | Native Bonus-Verwaltung (Entwurf 1 „Monat im Griff“ + Regel-Liste/Regel-Akte aus Entwurf 3): Abschluss-Checkliste, offene Widerrufe mit Entscheidung je Bereich, Minimalziele, Wert-Korrekturen, Zwischenstand/Final einfrieren (final ab Folgemonat), Regelwerk mit Chips, Regel-Akte, Regel-Assistent in vier Schritten nativ, Sichtbarkeit je Nutzerin, iPad mit Seitenleiste; Hub: `GET /hub/bonus/verwaltung/data` |
| 29.09.2026 | 1.3.0 | Modul Trinkgeld & Qualität: native Seite „Trinkgeld“ (Entwurf 1), Startseiten-Abschnitt `tips` nach dem Bonus, Schalter „Diesmal keine Nachricht“ im Beenden-Blatt, Sperre in der Kundenakte; Hub: Nachricht nach der Behandlung, Bewertungsseite mit Trinkgeld (Mollie), Seite Trinkgeld, Berichte, Admin je Standort |
| 28.09.2026 | 1.3.0 (51) | TestFlight-Runde zu Build 49 (Befunde 109–125): Zeit-Diagramme mit Pinch-Zoom, Wischen und Bereichsleiste, antippbare Legende, Tagesachse mit Montagen, Heatmap-Summen, Tagesmessung als Web-Matrix mit Zeitraum-Chip, Beratungs-Ranking mit Zeitraum und zwei Nachkommastellen, Buchungsstand-Tabelle über volle Breite, gleitender Durchschnitt, Brief-Vorschau ohne Weißraum, Wartezeit für Berichtskarten 90 s; Zufriedenheit lädt erst den Stand und sucht Kandidatinnen im Hintergrund (Befunde 127/128); Mehr-Menü ohne Kachel „App“, Farbschema als Dreier-Schalter (130/132); Hub: Cache für die vier Termin-Endpunkte, Seiten Schulden und Services ausgebaut (125/129); Entwürfe für Mitteilungszentrale und Unternehmensverträge nativ vorgelegt (126/131); iPad-Runde 133–142: Hülle nach dem Freischalten neu laden, Onboarding holt den Push-Dialog, einheitliche Auswahl in Listen, Umsetzungs-Blatt (eingebettete Web-Fassung nie nativ abfangen), „Text anpassen“ über der Vorschau, Seitenleiste folgt dem Lohnmonat, KPZ Monat, Öffnungszeiten-Zeile, Einstellungen-Spalte; Mitteilungszentrale „Heute zuerst“ mit Chips, Dringlich, Tagesgruppen und Kennzahlen-Zeile (131); Unternehmensverträge nativ „Fristen zuerst“ mit Kosten, Fristen-Ampel, Gruppen nach Typ, Vertragsseite und eingebettetem Wizard, neue Endpunkte `/data` (126); Bonus-Challenge zeigt abgezogene geparkte KPZ (139/143); die neun Registerkarten der Kundenakte nativ (Entwurf 3 mit Reiter-Leiste), neuer Endpunkt `/hub/clients/{id}/appointments/data` |
| 27.09.2026 | 1.3.0 | Native Zufriedenheit (Entwurf 1 „Drei Stapel“ + Kanal-Hinweis): Aufgaben, Kandidatinnen, Verlauf, Detailkarte, iPad drei Spalten; Hub: `hints=1` und `can` im Datenendpunkt — damit ist die letzte Bestandsseite nativ |
| 27.09.2026 | 1.3.0 | Native Forderungen (Entwurf 1 „Arbeitsliste und Akte“ + Schritt-Blatt + Stufenleiter als „Bestand“): Arbeitsliste, Fallakte mit allen Aktionen, Schreiben-Vorschau; Hub: `GET /hub/receivables/{case}/data` aus `caseContext()`, Kundenseite mit nächstem Schritt; Widerrufe: Snapshot-Test und App-Deck nachgezogen |
| 27.09.2026 | 1.2.1 (48) | Verkaufsstatistik vollständig nativ: KPZ pro Tag, Standort-Vergleich, Laufzeiten, Zahlungsausfälle, Lastschriften-Bestand, Rücklastschriften, Direktzahler, Monatsübersicht; Bausteine C–F, Liniendiagramm, Tages- und flache Tabellen |
| 27.09.2026 | 1.2.1 (47) | Native Verkaufsstatistik (Muster „Wie im Hub“): KPI-Zeile, zwölf Karten in Web-Reihenfolge, vier davon nativ mit Swift Charts, Rest als Web-Karte; Hub: `/api/app/reports/page`, `/hub/reports/statistic/{key}/embed`, Registry-Feld `native`, `ReportRegistry::statisticsOf()` |
| 27.09.2026 | 1.2.1 (46) | Berichte-Übersicht: Diagramme mit Achse und Werten, Verkaufsstatistik mit KPZ nach Standort, Zeitraum-Marken („Bestand“, „lfd. Monat“), Vergleich an der Tendenz, Storno-Kennzahlen, Zukünftige BG mit Heute/28 Tage/Monatsende |
| 27.09.2026 | 1.2.1 (45) | Personalakte: Überblick als Kontakt (Nummer wählbar und formatiert, E-Mail, Adresse mit Karte) und Anstellung (Vertrag + Befristung in einer Zeile) statt Anstellung/Stammdaten; Hub: Teamliste-Import ergänzt die führende Null von Telefonnummern |
| 27.09.2026 | 1.2.1 (43) | Native Berichte-Übersicht (Nachzug 6, Entwurf 2): Standort, Zeitraum, Suche, Dashboards mit Kennzahlen, Berichte nach Bereich mit Leitkennzahlen und Verlauf, iPad-Raster, Assistent als Blatt; Hub: `ReportRegistry` `area`/`kpis`, `GET /api/app/reports` + `/values`, `/hub/reports?shell=native` |
| 27.09.2026 | 1.2.1 (41) | Checklisten Eintritt/Austritt ausgeblendet (Karte nur, wenn der Hub sie ausliefert) |
| 27.09.2026 | 1.2.1 (40) | Native Personalseite (Entwurf 2): Personen, Akte mit Vergütung, Hub-Konto anlegen, Lohnmonat mit TXT-Übergabe, Brief an die Steuerberatung und Lohnarten, Checklisten Eintritt/Austritt in Akte und Liste; Hub: Lohnliste (Lohnarten, Bezüge, Dienstwagen, Lohnmonat, Teamliste-Import) |
| 26.09.2026 | 1.2.1 (38) | „Andere Uhrzeit …" je Tag (alle freien Startzeiten, `booking/api/day-slots`) in Termin buchen, Folgetermin und Verlegen — App und Web (Befund 84); Verlegen wählt die Leistungen des Termins vor und steht in voller Breite (Befund 82, Build 37); keine vergangenen Zeiten mehr (Befund 83, Hub); Standort-Pille mit eigenem Blatt (Befund 81, Build 36) |
| 26.09.2026 | 1.2.1 (35) | Native Seite „Termin buchen" (Slot-Finder): Detailseite im Termine-Tab, Plus in der Terminliste, Knopf in der Kundenübersicht, ⌘N, Web-Links nativ; iPad-Raster; Hub: `kind: new` an `booking/api/book`, `user.can_book`, `/hub/booking` als Detail-Präfix |
| 26.09.2026 | 1.2.1 (27) | Reisekosten Stufe 2/3 in der App: Status „Ausgezahlt“, Belege per QuickLook (`/travel-expenses/receipts/{id}/file`), Adresssuche und Strecke über den Hub mit gespeicherten Koordinaten |
| 26.09.2026 | 1.2.0 (26) | Native Reisekosten (Nachzug 5): Anspruchstage, Reisekarte (Live-Summe, fünf Abschnitte, Streckenberechnung, Belege mit Kamera/Scanner/Datei), Einreichen/Zurückziehen/Löschen, Freigabe mit Berichtigen und Entscheidung, iPad-Split; Hub: Stufe 1 der Reisekosten-Überarbeitung (`/travel-expenses/me`, Eigentum, Statusübergänge, Freigabe-Route), `upload(fields:)` |
| 26.09.2026 | 1.2.0 (24) | Native App-Geräte (Nachzug 4): Liste mit Chips/Kennzahlen, Code ausstellen in drei Schritten mit QR (CoreImage) und Teilen-Blatt, Code zurückziehen, Steckbrief mit Widerruf, iPad-Split; keine Hub-Änderung, Feldvertrag `AppDevicesNativeTest` |
| 26.09.2026 | 1.2.0 (23) | Native Gutscheine: Tresen-Suche (Seriennummer, Scan, Kundin), Gutscheinkarte mit Restwert/Gültigkeit/Kundin-Korrektur, neuer Gutschein, Guthaben-Karte in der Kundenübersicht; Hub `GET /hub/vouchers/search`, `/hub/vouchers/{id}/data`, `vouchers` in `/api/app/clients/{id}` |
| 25.09.2026 | 1.2.0 (20) | Native Verträge: Liste (Suche, Chips, Monate) und Vertragsseite mit Übersicht/Zahlungen/Verlauf/E-Mails, Notiz/Zahlung verbuchen/Rate begleichen nativ, GoCardless als `?shell=native`-Blatt, iPad-Split; `ContractSummary`, `bounced`-Filter, `history`/`email_logs` im Detail-JSON |
| 25.09.2026 | — | Regel „jede neue Seite auch nativ" (Jan): dreistufig nativ/eingebettet/bestand, Bauplan in fünf Schritten, App-Inventar, `.github/app-abdeckung.json` + `NativeAppCoverageTest`, `.github/instructions/ios.instructions.md` als Komponentenkatalog |
| 20.09.2026 | — | Bauplan beschlossen (WKWebView-Hülle, IAP-Login Weg A/B, Custom App via ABM/Miradore, Widgets) |
| 20.09.2026 | 0.1 (dev) | Native Tab-Leiste (Liquid Glass) statt Web-Bottom-Nav, `MobileNavigation` als gemeinsame Quelle, `GET /api/app/navigation`, natives Mehr-Sheet und Suche |
| 21.09.2026 | 0.1 (dev) | Widgets III: Tagesübersicht-Widget, Sparklines im Kennzahlen-Widget, Körperzonen mit Prognose-Balken und Tages-Chart im großen Widget, Extra-Large-Portrait (iOS 27) |
| 22.09.2026 | 0.1 (dev) | iPad: native Seitenleiste `PadShellView`/`PadSidebar` (Entwurf 1) statt Web-Menü (`body.ios-native-menu`), Tab-Leiste verborgen, Auswahl gespiegelt in `activeTabKey`; Startseite als Raster (Entwurf A, `CockpitSections.pack`) |
| 22.09.2026 | 0.1 (dev) | Native Terminansicht Stufe 4: „Direkt behandeln" als Kachel und im Beenden-Ablauf (Livewire-Modal im Web-Blatt `?direct=1`, Bridge `directTreatment`, nativer Abschluss + Wechsel in den neuen Termin mit Auto-Start) |
| 22.09.2026 | 0.1 (dev) | Native Terminansicht Stufe 3: Formularliste und Kette nativ (Sperren, Mitunterzeichner-Blatt, Zusatzformulare, SEPA-Banner), Ausfüllen als eingebettetes Web-Formular (`?view=forms&shell=native&form=ID`, `apt-detail--native-form`, Bridge `formEvent`) — Engine bleibt eine Wahrheit |
| 22.09.2026 | 0.1 (dev) | Native Terminansicht Stufe 2: Einstellungszettel nativ — `BodyZoneCatalog` (Klickflächen aus dem Blade, Ebenen im Asset-Katalog), `TreatmentSettingsModel`/`-View` gegen die Endpunkte von `treatment-settings.js`, Zonen-Formular mit Verlauf, Red-Flag-Bestätigung, Fotos per `HubSession.upload` |
| 22.09.2026 | 0.1 (dev) | Native Terminansicht Stufe 1: Split-View (iPad quer) / gestapelt (iPhone), dieselben Hub-Endpunkte wie das Web via `HubSession.json`, Termin beginnen/beenden (Kasse → Folgetermin → Notiz), Web-Blätter `?shell=native`; Öffnen aus Web (`livewire:navigate`-Hook, Coordinator), Tab, Push; iPad-Vollbild via `presentedAppointment` |
| 22.09.2026 | 0.1 (dev) | Native Kundenliste und Kundenübersicht (Tab „Kunden"): `GET /api/app/clients`, `/api/app/clients/{id}`; `ClientSearchService` und `ClientAppointmentHistoryService` aus den Controllern herausgezogen; native Detailseiten im nativen Tab (`nativeDetailFactories`); Web-Push-Angebot im WebView unterdrückt |
| 22.09.2026 | 0.1 (dev) | Native Login-Seite „Schlüssel": ganzseitig, eigener Ziffernblock, Face ID, Begrüßung mit Namen, E-Mail-Sheet (Fortify JSON), Google-Schritt mit nativem Kopf; `PinLoginView` entfällt |
| 22.09.2026 | 0.1 (dev) | Terminseite: Karte neu (Zeit-Spalte, Status-Kante innerhalb der Rundung, Chips, runde Kontakt-Knöpfe), Terminnotizen per `GET /api/app/appointments/notes` beim Ausklappen, Geräteregistrierung gegen Doppel-Insert gesperrt |
| 22.09.2026 | 0.1 (dev) | Kaltstart: Start-Tab ist vom ersten Frame an das Cockpit (Factories über den Initializer, Prüfstand `LaunchFlashUITests`, `HubTabBarControllerTests`); abgebrochene Navigationen beenden den Ladeschirm nicht mehr |
| 22.09.2026 | 0.1 (dev) | Native Terminseite (Tab „Termine"): `GET /api/app/appointments` (angereichert, eine Quelle für Zustand/Beratung/Verkäufe), Liste mit Swipe, KPI-Streifen, Tageskalender, Web-Terminansicht als Detailseite im Tab; Architektur: `detail_prefixes` in der Navigation, `NativeTabNavigationController`, `HubWebPageController`; Befund doppeltes Dedupe bei „Alle Standorte" behoben |
| 22.09.2026 | 0.1 (dev) | Native Startseite „Cockpit" (Entwurf 1 vom 22.09.): `app_start_layouts` je Rolle + Admin-Resource, `GET /api/app/start`, `CockpitView` über dem Start-WebView, Bonus-Stand nur mit eigenem Board |
| 22.09.2026 | 0.1 (dev) | Phase D: Versionsprüfung (`/api/app/version`, `RejectOutdatedNativeApp` 426, `UpdateRequiredView`), Siri/App Intents (Tagesüberblick gesprochen, Termine, Suche, glatttBert, Mitteilungen), Dokumentenscanner (`scanDocument`/`scanInto`, `<x-app-scan-button>` an fünf Upload-Stellen), Diagnose teilen (+ Kiosk-Fünffach-Tipp), iPad-Tastaturkürzel |
| 22.09.2026 | 0.1 (dev) | Widgets IV (Feinschliff nach Gerätetest): Höhen füllen statt fester Maße, Sparkline-Spalte rechts mit Prognose als gestrichelter Linie, Tendenzpfeile (Vergleichs-Schlüssel `value`/`trend` korrigiert), Institutskürzel `code` aus `AppBranchList`, keine Sparkline für `glattt`-Quelle, Snapshot-Target `glatttHubWidgetSnapshots` |
| 20.09.2026 | 0.1 (dev) | Widgets II: Beratungsgespräche- und Körperzonen-Widget (Swift Charts), Kennzahlen klein mit bis zu drei Werten und Trend-Pfeilen, Extra-Large; Ladeanimation, Launch-Logo, Inhalt im App-Switcher |
| 20.09.2026 | 0.1 (dev) | Phase C: Widget-Endpunkte (B8, KpiRegistry mit Token-Rechten, lineare Monatsprognose), Widget-Token getrennt vom Sitzungs-Token, WidgetKit-Erweiterung mit App-Intent-Konfiguration in vier Größen |
| 20.09.2026 | 0.1 (dev) | Phase B: Gerätetoken (B7, `app_devices` + Sanctum), Face-ID-Anmeldung als Sheet-Phase, App-Geräte im Profil (B9) |
| 20.09.2026 | 0.1 (dev) | Phase A: ein WebView je Haupttab (Instant-Wechsel), Tab-Leiste minimiert beim Scrollen, Pull-to-Refresh, Schnellaktionen; Standort/Theme zwischen Tabs synchron |
| 20.09.2026 | 0.1 (dev) | Safe-Area als CSS-Variablen aus der App (env() war 0), glatttBert über der Tab-Leiste |
| 20.09.2026 | 0.1 (dev) | Nativer PIN-Login als Sheet über der Login-Seite (bleibt mit Ladezustand bis `ready`); Ladeschirm statt schwarzem WebView beim Start; Abmelden ohne Rückfrage und nur aus dem Hub (Google/IAP bleibt, außer `sharedDevice`); Tab-Leiste nur angemeldet; Admin Panel in der System-Zeile |
| 20.09.2026 | 0.1 (dev) | Mehr-Sheet als Spiegel des Web-Sheets (Suche oben, Raster mit Überschriften, Werkzeuge, Profil/Abmelden); Such-Tab entfernt (sechs Tabs → System-„Mehr"); Standortwahl und Mitteilungen nativ (`branches` im Navigations-Payload, `glattt:set-branch`), Lupe im Scroll-Header öffnet das native Mehr — das Web-Sheet geht in der App nicht mehr auf |
| 20.09.2026 | 0.1 (dev) | Xcode-Projekt unter `ios/` (XcodeGen) mit Phase-1-Code; Google/IAP-Login rendert im WKWebView mit Safari-UA (Weg A bewiesen, Simulator); 14 Swift-Tests |
| 20.09.2026 | — | Backend-Vorarbeiten B1 (App-Erkennung), B2 (generische Bridge), B3 (`apns_environment`), B4 (Payload + `mark-read`), B5 (Badge), B6 (AASA-Route), B10 (Kiosk-Konfiguration im Institut-Modul) auf `develop`; LB-Regel `/.well-known/*` war schon vorhanden |

## Passkeys und die iOS-App (24.10.2026)

Die Apple-App-Site-Association enthält `webcredentials.apps` (Team + Bundle-ID) und die App den Eintrag `webcredentials:hub.glattt.com`;
die Relying-Party-ID ist für `hub.glattt.com` und `app.hub.glattt.com` dieselbe.

**Bestätigung sensibler Aktionen nativ (ab 1.5.3, Build 120):** Antwortet der Hub einem Aufruf der `HubSession` (`json`, `jsonBody`,
`download`) mit **423** und `pin_required`, fragt `HubConfirmation` nach — System-Passkey per `ASAuthorizationController`
(Optionen von `POST /hub/bestaetigen/passkey/options`, Antwort an `…/passkey`, gleiches JSON wie `public/js/passkey.js`), für Personen ohne
Passkey die PIN (Alert, `POST /hub/pin-bestaetigen`) — und wiederholt den Aufruf einmal. Downloads schicken dafür `Accept: application/json`,
sonst leitet der Hub auf die HTML-Bestätigungsseite um. Die WebViews der App nutzen das Fenster aus `pin-confirm.js` (WebAuthn im WKWebView).
Serverseitig ist die iOS-App nur noch **bis `security.ios_confirmation_min_version` (1.5.3)** ausgenommen (`RequirePinConfirmation::oldIosApp`);
ältere Builds haben kein Fenster und bleiben deshalb frei — aber nur als nachgewiesene App: freigeschaltetes Gerät (`X-Hub-Device`/Cookie) plus
Versionsstand im User-Agent (Sicherheitsreview 24.10.2026; vorher reichte die Kopfzeile allein). Beim **Pflichtwechsel der PIN** nach dem Erstzugang
(`AccessSetupView`, Modus `.change`) schickt die App die PIN der eben erfolgten Anmeldung als `current_pin` mit (`CredentialChangeRequest.currentPin`
aus `HubSession.postCredentials`) — der Hub verlangt sie seit 24.10.2026 für jeden PIN-Wechsel; Feldfehler `current_pin` erscheint am Ziffernblock. Auf dem Gerät **nicht** verifiziert (Simulator hat keine Passkeys) — per TestFlight prüfen.
Siehe `MISSBRAUCHS-BREMSE.md`.
