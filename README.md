# OTTO World

OTTO World ist ein unabhängiger Testshop. Vom verglasten Atrium aus sind Wohnloft, Küche, Technik, Kaffeebar, Autohaus, Werkzeugladen und Parfümerie in einem zusammenhängenden 3D-Store erreichbar. Der Katalog enthält **44 Artikel für Testbestellungen und drei Ausstellungsstücke**. Der Filter „Bei OTTO“ führt zu 26 konkreten Produktseiten. Zu 25 davon gibt es ein Originalfoto. Preise und Verfügbarkeit werden nicht synchronisiert. Die Raumbilder sind Visualisierungen und die 3D-Modelle sind illustrative Entwürfe.

Werkzeugladen und Parfümerie sind jeweils 9,30 × 12,15 Meter groß. In der Werkstatt stehen beide STIHL MSA 600 C-O aus dem STIHL-Showroom im selben Maßstab. Das 50-cm-Modell dient zum Vergleich. Für die 63-cm-Variante ist ein Testpreis von 1.499 € ohne Akkus und Ladegerät hinterlegt. Die Produktansichten laden die vollständigen 3D-Modelle erst beim Öffnen.

Die Technikabteilung umfasst 408 m². Der Mittelgang führt zwischen Audio und Heimkino durch einen vier Meter breiten Eingang zur 144 m² großen Call-of-Duty-Arena. Dort stehen vier PC-Plätze und drei vergrößerte PS5-Hüllen. Die Hüllen lassen sich drehen und über die Testkasse bestellen. Die Geräte und Displays sind Ausstellungsstücke ohne spielbare Software.

Der rote Wandschein der OTTO-Schriftzüge im Atrium und Wohnloft folgt den Buchstabenkonturen. Die Vitrinen der Parfümerie und die neuen Technikinseln nutzen neutraleres Licht als das Atrium.

## Rundgang und Bedienung

„In 3D betreten“ öffnet die aktuelle Abteilung. Auf den Boden tippen, mit WASD oder den Pfeiltasten gehen und zum Umsehen ziehen. Ein Ziel auf der Karte oder im Menü oben links startet die Wegführung. Die Türen öffnen sich bei Annäherung. Das Plus an einem Artikel öffnet die Detailansicht mit drehbarem Modell. „Im Store ansehen“ führt zum Objekt.

In der Produktansicht lassen sich drei passende Vorschläge mit einem Klick öffnen. „Zurück“ führt zum vorherigen Artikel. Bei Kaffeemaschinen stehen die drei anderen Modelle aus Küche und Kaffeebar zur Auswahl, jeweils mit Bild und Testpreis.

„T-Rex“ startet die Begleitkamera für das etwa sieben Meter lange Skelett aus PHINIX.MEDIA – T-Rex Studio. Die Kamera folgt einer vorausberechneten, rund 154 Meter langen Runde. An engen Stellen gleitet sie an den Möbeln vorbei. An den Eingängen der beiden neuen Läden schaut der T-Rex hinein und dreht wieder ins Atrium. Beim Ziehen verschiebt sich die Kamera auf ihrer Bahn und kehrt während des Laufens sanft in die Ausgangsperspektive zurück. „T-Rex anhalten“ pausiert die Bewegung, „Gehen“ bringt dich wieder an deinen Standort. Auf der vergrößerten Karte kannst du den T-Rex ein- und ausblenden. Bei reduzierter Bewegung ist er anfangs ausgeblendet.

Der Rundgang startet im Kerzenschein. Im Atrium steht ein rund 7,2 Meter hoher Weihnachtsbaum mit 376 warmweißen Lichtern und 16 Geschenken. Beleuchtete Girlanden, Kränze und Sterne schmücken die Galerien und Abteilungen. In dieser Einstellung sind Sonne und direkte Strahler im Atrium aus. Die Flammen, Lichtreflexe und indirekt beleuchteten Galerien sind Teil der 3D-Szene. Über die Lichtauswahl oben im Rundgang sind auch Abendlicht und Tageslicht verfügbar. Bei aktivierter Systemeinstellung für reduzierte Bewegung bleibt das Kerzenlicht ruhig.

Die 4K-Taste schaltet auf geeigneten Geräten die höhere Auflösung ein. Im Format 16∶9 rendert der Store im Stand und beim Laufen mit 3840 × 2160 Pixeln. Andere Fensterformate behalten ihre Proportionen. Auf Touchgeräten ist 4K anfangs ausgeschaltet. Wenn die Bildrate beim automatischen Folgen dauerhaft unter 24 Bilder pro Sekunde fällt, reduziert die Kamera die Auflösung für diese Fahrt. Eine manuelle 4K-Auswahl bleibt bestehen. Bodenspiegelungen im Atrium und Kontaktschatten bleiben beim Gehen in beiden Einstellungen aktiv. Die [Materialübersicht](MATERIALS.md) nennt die Quellen für die Fototexturen und das Umgebungslicht. Die Kamerataste exportiert ein JPEG in 3840 × 2160 Pixeln im Querformat ohne Bedienelemente. Die Augentaste oder H blendet die Oberfläche aus und wieder ein.

| Direktlink | Ziel |
| --- | --- |
| `/` oder `/#showrooms` | Startseite mit Raumvorschauen |
| `/#rundgang` | Rundgang im Atrium starten |
| `/#werkzeugladen`, `/#parfuemerie` | Vorschau für Werkzeug und Düfte |
| `/#rundgang/werkzeugladen`, `/#rundgang/parfuemerie` | Werkstatt und Parfümerie in 3D betreten |
| `/#technikgalerie` | Direkt zu Heimkino, Gaming und Audio |
| `/#call-of-duty` | Den Call-of-Duty-Themenbereich betreten |
| `/#t-rex` | Dem T-Rex mit Weihnachtsmütze durch den Store folgen |
| `/#wohnloft`, `/#kueche` | Vorschau für Wohnen und Küche |
| `/#kaffeebar`, `/#elektronikmarkt`, `/#autohaus` | Vorschau der jeweiligen Welt und ihr Sortiment |
| `/#autohaus-eingang`, `/#enbergs-arbeitsbuehne` | Rundgang direkt vor der Automatiktür oder am Stellplatz der Bühne |
| `/#sortiment`, `/#warenkorb` | Gesamter Katalog oder gemeinsamer Warenkorb |
| `/meine-bestellungen/` | Bestätigte Testbestellungen des angemeldeten Kontos |

## Testbestellung durchspielen

1. Einen Artikel im Sortiment, in der Produktansicht oder auf der Einkaufsliste in den Warenkorb legen. Einkaufsliste und Warenkorb bleiben auf dem Gerät erhalten. Bei Artikeln mit Händlerangebot führt ein Link zur ursprünglichen Produktseite.
2. An der Kasse eine Beispieladresse und eine erfolgreiche oder abgelehnte Testzahlung wählen. Die Testpreise in Cent und die einmalige Versandpauschale von 4,90 € stehen in `src/data/checkout.ts` und `src/data/boutiques.ts`. Zahlung und Versand sind simuliert.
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
