# OTTO World

OTTO World ist ein unabhängiger Testshop. Vom verglasten Atrium aus sind Wohnloft, Küche, Technik, Kaffeebar und Autohaus in einem zusammenhängenden 3D-Store erreichbar. Der Katalog enthält **29 Artikel für Testbestellungen und zwei Ausstellungsstücke**. Der Filter „Bei OTTO“ führt zu 15 konkreten Produktseiten. Zu 14 davon gibt es ein Originalfoto. Preise und Verfügbarkeit werden nicht synchronisiert. Die Raumbilder sind Visualisierungen und die 3D-Modelle sind illustrative Entwürfe.

## Rundgang und Bedienung

„In 3D betreten“ öffnet die aktuelle Abteilung. Auf den Boden tippen, mit WASD oder den Pfeiltasten gehen und zum Umsehen ziehen. Ein Ziel auf der Karte oder im Menü oben links startet die Wegführung. Die Türen öffnen sich bei Annäherung. Das Plus an einem Artikel öffnet die Detailansicht mit drehbarem Modell. „Im Store ansehen“ führt zum Objekt.

Der Rundgang startet im Kerzenschein. In dieser Einstellung sind Sonne und direkte Strahler im Atrium aus. Die Flammen, Lichtreflexe und indirekt beleuchteten Galerien sind Teil der 3D-Szene. Über die Lichtauswahl oben im Rundgang sind auch Abendlicht und Tageslicht verfügbar. Bei aktivierter Systemeinstellung für reduzierte Bewegung bleibt das Kerzenlicht ruhig.

Die 4K-Taste schaltet auf geeigneten Geräten die höhere Auflösung ein. Im Format 16∶9 rendert der Store im Stand und beim Laufen mit 3840 × 2160 Pixeln. Andere Fensterformate behalten ihre Proportionen. Auf Touchgeräten ist 4K anfangs ausgeschaltet. Auf schwächeren Geräten lässt sich 4K für eine höhere Bildrate ausschalten. Bodenspiegelungen im Atrium und Kontaktschatten bleiben beim Gehen in beiden Einstellungen aktiv. Die [Materialübersicht](MATERIALS.md) nennt die Quellen für die Fototexturen und das Umgebungslicht. Die Kamerataste exportiert ein JPEG in 3840 × 2160 Pixeln im Querformat ohne Bedienelemente. Die Augentaste oder H blendet die Oberfläche aus und wieder ein.

| Direktlink | Ziel |
| --- | --- |
| `/` oder `/#showrooms` | Startseite mit Raumvorschauen |
| `/#rundgang` | Rundgang im Atrium starten |
| `/#wohnloft`, `/#kueche` | Vorschau für Wohnen und Küche |
| `/#kaffeebar`, `/#elektronikmarkt`, `/#autohaus` | Vorschau der jeweiligen Welt und ihr Sortiment |
| `/#autohaus-eingang`, `/#enbergs-arbeitsbuehne` | Rundgang direkt vor der Automatiktür oder am Stellplatz der Bühne |
| `/#sortiment`, `/#warenkorb` | Gesamter Katalog oder gemeinsamer Warenkorb |
| `/meine-bestellungen/` | Bestätigte Testbestellungen des angemeldeten Kontos |

## Testbestellung durchspielen

1. Einen Artikel im Sortiment, in der Produktansicht oder auf der Einkaufsliste in den Warenkorb legen. Einkaufsliste und Warenkorb bleiben auf dem Gerät erhalten. Bei Artikeln mit Händlerangebot führt ein Link zur ursprünglichen Produktseite.
2. An der Kasse eine Beispieladresse und eine erfolgreiche oder abgelehnte Testzahlung wählen. Die Testpreise in Cent und die einmalige Versandpauschale von 4,90 € stehen in `src/data/checkout.ts`. Zahlung und Versand sind simuliert.
3. Nach einer erfolgreichen Testzahlung zeigt die Kasse die Bestellnummer an und speichert die Bestellung in D1. Derselbe Versuch mit unverändertem Inhalt liefert dieselbe Bestätigung. „Meine Bestellungen“ zeigt die damals gespeicherten Artikelpreise. Alte Bestätigungen lassen sich per Bestellnummer übernehmen. Beim Öffnen der Übersicht übernimmt der Shop die zuletzt im früheren Warenkorb gespeicherte Bestätigung automatisch.

## Lokal entwickeln und prüfen

Ab Node.js 22.13 startet die Entwicklungsvorschau mit einer lokalen D1-Datenbank für Testbestellungen.

```sh
npm ci
npm run dev
```

`npm test` prüft Produktdaten, Laufwege, Testkasse und Bestellverlauf. `npm run build` erstellt Website und Checkout-Worker in `dist/`. `npm run preview` startet die lokale Vorschau dieses Builds. Die 3D-Szenen liegen in `src/showroom/`, die GLB-Modelle in `public/models/`.

## Hinweise zur öffentlichen Projektversion

Diese Version enthält den Quellcode, die 3D-Modelle, die für die Darstellung benötigten Medien und die Datenbankmigrationen. Lokale Testbestellungen und die Konfiguration der gehosteten Instanz sind ausgenommen. Für die Entwicklung verwendet der Shop eine eigene lokale Testidentität und eine lokale Datenbank.

Das Projekt ist eine unabhängige Studie und kein offizieller Shop von OTTO. Marken, Logos und Produktfotos gehören den jeweiligen Rechteinhabern. Die Veröffentlichung dieses Repositories erteilt keine gesonderten Nutzungsrechte an diesen Inhalten. Die Quellen der Oberflächentexturen und des Umgebungslichts stehen in [MATERIALS.md](MATERIALS.md). Die Schriftlizenzen liegen in `public/brand/`.
