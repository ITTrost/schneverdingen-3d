# Schneverdingen 3D

Interaktive 3D-Karte von Schneverdingen in der Lüneburger Heide. Sie läuft komplett im Browser, ohne Server, ohne API-Schlüssel und ohne Build-Schritt.

## Stadtansicht (Startseite, `index.html` und `stadt/`)

Die Startseite ist eine eigenständige 3D-Szene ohne Kartenbibliothek. Klinker, Putz, Dachpfannen, Fenster, Türen, Schaufenster, Straßen mit Gehwegen und Bäume werden als echte Formen gezeichnet, nicht als Foto. Suche, Heide-Tour, Tageszeit, Kartenebenen, Gebäude-Info und Bearbeitungsmodus (`?bearbeiten`) sind eingebaut. Die Ansicht steht in der Adresszeile (`#blick=x,z,Entfernung,Richtung,Neigung`) und lässt sich als Link teilen. Links mit `#karte=…` und Adressen unter `…/stadt/` führen weiter an dieselbe Stelle.

| Datei | Inhalt |
|---|---|
| `stadt/js/main.js` | Kamera, Bedienung, Ansichten (`ANSICHTEN`), Qualitätsstufen je Gerät (`STUFEN`) |
| `stadt/js/welt.js` | lädt die 1-km-Kacheln rund um den Blickpunkt, wählt Detailstufen |
| `stadt/js/ueberdachung.js` | Carports, Terrassen- und Vordächer als Dach auf Pfosten (Liste: `tools/stadt_dach.py`) |
| `stadt/js/parken.js` | Stellplätze und geparkte Autos auf den Supermarkt-Parkplätzen, Reihen nach dem Luftbild aus `data/stadt/parken.json` |
| `stadt/js/neubauten.js` | rund 230 Neubauten, die im amtlichen Modell noch fehlen, aus `data/stadt/neubauten.json` |
| `stadt/js/ausflug.js` | Ausflugsziele der Heide aus `data/ausflug.json`: Heidegarten, Pietzmoor, Theeshof, Höpen, Hof Barrl, Camp Reinsehlen; dazu der Hof der Firma Dorow, das Gelände der KGS, die Höfe der drei Grundschulen, der Walter-Peters-Park, das Sportzentrum Osterwald und die Kreuzung Am Markt |
| `stadt/js/werk.js` | Bausteine für das BRESPA-Werk: Portalkrane, Kranbahnen, Zementsilos, Förderband, Fahrzeuge, Halden, Maschendrahtzaun und die Plattenstapel |
| `stadt/js/camp.js` | Bausteine für Camp Reinsehlen: Lodge-Pavillons, MehrBlick, Zelte, Hängematten, Kletterturm, Wasserbecken, Kunstobjekte |
| `stadt/js/schule.js` | Bausteine für Schulen, von `ausflug.js` benutzt: Betonfassade der 70er, Fensterbänder, Glasbogen, Kopfbau, Turnhallenwand, Fahrradständer, Solarunterstand, Kleinspielfeld |
| `stadt/js/park.js` | Bausteine für den Walter-Peters-Park, von `ausflug.js` benutzt: Pavillon, Golfbahnen und Kiosk, Quarterpipe, Spielburg, Seilpyramide, Seilbahn, Brücke, Schilf, Kneippbecken, Bewegungsparcours |
| `stadt/js/sport.js` | Bausteine für Sportanlagen, von `ausflug.js` benutzt: Tore, Netze, Körbe, Wurfkäfig, Überdachung, Unterstände, Geländer mit Banden und die aufgemalten Feldlinien |
| `stadt/js/kreuzung.js` | Bausteine für die Kreuzung Am Markt, von `ausflug.js` benutzt: Ampelmasten, Verkehrszeichen, Wegweiser, Glasvordach, Bogengang, Runderker, Markisen, Rankpflanze, Geflechtstühle, Palmen |
| `stadt/js/hof.js` | Bausteine für Gasthöfe und Reiterhöfe, von `ausflug.js` benutzt: Glasgiebel, Fachwerk, Schilder, Zäune, Terrassenmöbel, Teich, Pferde |
| `stadt/js/gewerbe.js` | Bausteine für Gewerbehöfe, von `ausflug.js` benutzt: Fassadenteile, Lieferwagen, Anhänger, Container, Schiebetore, Stabmattenzaun, Fahnen, Werbestele, Silo |
| `stadt/js/brunnen.js` | Rathausplatz, von `ausflug.js` benutzt: Stadtbrunnen mit Wasser, Freitreppen, Stufenanlage, Lampen, Wappen |
| `stadt/js/gastro.js` | Gastronomie im Freien, von `ausflug.js` benutzt: Markise, Palettenmöbel, Tischgruppen, Marktschirme, Stehtische |
| `stadt/js/hecken.js` | Hecken an den Gartengrenzen aus `data/stadt/hecken.json` |
| `stadt/js/stoffe.js` | Materialien und Formen: Klinker, Dach, Wege, Fenster, Bäume |
| `stadt/js/himmel.js` | Himmel, Sonne, Schatten (Testadresse: `?zeit=21`) |
| `stadt/js/gebaeude.js` | Gebäude anklicken und einzeln gestalten nach `data/landmarks.json` |
| `stadt/js/wahrzeichen.js` | Bauteile für bekannte Gebäude: Kirchturm, Spitzbogenfenster, Tore, Giebelpferde |
| `stadt/js/neubau.js` | Häuser aus Bauteilen neu aufbauen (Flügel, Blöcke, Vordächer, Arkaden) und Klinkerpflaster |
| `stadt/js/fahren.js` | Fahrmodus („Losfahren“): Fahrphysik, Kamera, Tacho, Stadtplan, Tastatur, Gamepad und Touch |
| `stadt/js/gelaende.js` | Bodenhöhe einer Kachel (10-m-Gitter und feine Fahrbahn) und das Bodennetz dazu |
| `stadt/js/hindernisse.js` | Fahrmodus: Belag und Hindernisse, berechnet aus den gezeichneten Netzen (Schnitt in Stoßstangenhöhe) |
| `stadt/js/wagen.js` | Fahrmodus: das Auto, Staub, Reifenspuren, Schatten |
| `stadt/js/menschen.js` | Menschen als kleine Puppen aus Bausteinen (Kopf, Frisur, Kleidung, Haltung); Beschreibungen in `FIGUREN`, z. B. Heidekönigin, Ehrendame, Page |
| `stadt/js/ereignisse.js` | Kleine Szenen zum Entdecken (Easter Eggs), Liste `EREIGNISSE`: Krönung der Heidekönigin auf der Freilichtbühne. Spielt beim Näherkommen und auf Klick; Kleider der Ehrendamen und Pagen, Teppich und Heidebogen sind frei erfunden |
| `stadt/js/sagen.js` | Sechs Sagen als versteckte Szenen. Sichtbar ist nur eine kleine Spur, gespielt wird erst beim Anklicken. Quellen stehen je Szene im Info-Feld; Figuren und genaue Plätze sind erfunden |
| `stadt/js/heide.js` | Heidebüsche rund um die Kamera, Heidschnucken |
| `stadt/js/namen.js`, `ebenen.js`, `info.js`, `geo.js` | Beschriftung, Kartenebenen, Info-Feld, Koordinaten |
| `js/search.js`, `tour.js`, `editor.js`, `config.js`, `sun.js` | gemeinsam mit der bisherigen Karte genutzt |
| `data/stadt/` | Kacheln aus `tools/stadt_daten.py`, Namen, Linien und Flächen aus `tools/stadt_karte.py`; Rohdaten lädt `tools/stadt_laden.py` |

**Fahrmodus:** „Losfahren“ setzt das Auto auf die nächste Straße im Blickfeld, aus der Ferne ans Rathaus. W A S D oder Pfeiltasten fahren, Leertaste ist die Handbremse, C wechselt die Kamera, R stellt den Wagen zurück auf die Straße, Esc steigt aus. Gamepad: linker Stick, rechter und linker Trigger, A Handbremse, Y Kamera. Häuser und Bäume halten den Wagen auf; Hecken, Laternen und geparkte Autos geben nach (nur bis zum Neuladen). Die Adresse `#fahren=x,z,Richtung` startet direkt im Auto. Straßennamen und Verläufe stehen in `data/stadt/strassen.json` aus `tools/stadt_strassen.py`. Bäume, deren Stamm nach dem Luftbild mitten auf der Fahrbahn stünde, lässt `welt.js` weg.

**Häuser nachbauen:** In `data/landmarks.json` steht für jedes bekannte Haus ein Eintrag. Reicht die amtliche Form, genügen `wand`, `dach`, `fenster`, `laden`, `schilder` und `anbau` (Vordach, Band, Pfeiler, Arkade, Balkon; mit `bereich` nur auf einem Wandstück, Meter von links). Ist sie zu grob (am Markt oft Flachdach statt Ziegeldach), ersetzt `neubau` sie durch Bauteile: `zug` ist ein Flügel mit Dach entlang einer Linie, auch um die Ecke; `block` ist ein Baukörper mit Flachdach. `ergaenzt` fügt solche Bauteile zum amtlichen Haus hinzu (Gauben, Zwerchgiebel), `weg` blendet ein Haus aus, das in einem Nachbarn aufgeht. Koordinaten sind Meter in der Szene (x nach Osten, z nach Süden), Linien laufen von außen gesehen von links nach rechts. `waende` beschreibt einzelne Hausseiten (`bei: [x, z]` wählt die Wand): eigene Fenster, Türen, Läden und mit `flaechen` Verkleidungen aus Holz, Putz oder Klinker zwischen zwei Höhen. `plaetze` legt Klinkerpflaster zwischen Häuser und Straße (`art: grau` für graues Pflaster, `art: sand` für Sandwege, `art: fahrbahn` macht Asphalt zu Pflaster); `ohneBaeume` entfernt in der Fläche Bäume, die es laut Fotos nicht gibt, mit `art: frei` ohne Pflaster. Ausgearbeitet sind Am Markt, die Verdener Straße bis Nr. 39, die Schulstraße bis Nr. 40, die Harburger Straße bis zum Ortsausgang mit Harry-Werk und Gewerbegebiet, die Bahnhofstraße bis zum Bahnübergang, der Bahnhof mit Vorplatz und Bahnsteigen, die Heberer Straße vom Bahnübergang bis zum Ortsschild, die Oststraße mit Kino und Kaffeehaus, die Rotenburger Straße mit Modehaus Witte und dem neuen REWE, die Overbeckstraße, der Tannenweg, die Feldstraße mit der neuen Residenz Heideblüte, die Marktstraße mit Aldi, Edeka und Tankstelle, die Inseler Straße, die Weststraße (bis Nr. 14), Am Holzfeld, die Flur-, Schröder-, Garten-, Bargmann-, Nord-, Sand- und Rosenstraße (soweit Fotos da sind), Roggenkamp und Tinesch, dazu einzeln famila mit Tankstelle, hagebaumarkt, Hotel Schäferhof, Pflegeheim Der Tannenhof, Schoneboom und rund 35 verstreute Häuser, außerdem ohne Foto nach Luftbild St. Ansgar, Landhotel Schnuck, Landhaus Höpen, Heidjers Wohl, Grundschule am Osterwald, Zum Alten Krug , Raiffeisen Markt mit Speicherturm. Vorlage waren Mapillary-Straßenfotos (CC BY-SA 4.0, Bildnummern im Feld `quelle`); die Fotos selbst sind nicht enthalten.

**Ausflugsziele in der Heide:** Was kein Haus ist, steht in `data/ausflug.json` und wird von `stadt/js/ausflug.js` gebaut: die Heideuhr und die Beete des Heidegartens (`uhr`, `beete`), Bohlenwege mit Geländer, Gras und Wollgras (`bohlen`), Beschriftungen (`tafeln`), einzelne Bäume (`baeume`) und unter `dinge` alles vom Findling über den Ziehbrunnen bis zum Aussichtsturm. Eine neue Art von Ding ist eine Funktion in `DINGE`. Beete, Uhr, Bohlenwege und Wasserflächen folgen Luftbild und OpenStreetMap. Bänke, Wacholder, Infotafeln, Wegweiser, Totholz und der Bienenzaun sind nach Fotos geformt, ihr genauer Platz ist geschätzt. Die Häuser am Theeshof, der Heide-Kiosk und die Schafställe stehen wie alle anderen in `data/landmarks.json`.

**Freilichtbühne im Höpental:** Steinrand, Bankreihen, Rasen und Wege liegen nach den Luftbildern des LGLN von 2021 und 2024 (CC BY 4.0). Die Bauart der Bänke ist geschätzt. Die Krönung der Heidekönigin in `stadt/js/ereignisse.js` folgt Textbeschreibungen; Kulisse, Gesichter, Kleiderschnitt, Heidekübel und Publikum sind erfunden. Fotos werden nur genutzt, auch als Vorlage, wenn eine freie Lizenz oder eine Genehmigung vorliegt.

**Hof Barrl:** Der Gasthof an der B 3 ist komplett nachgebaut: Haupthaus mit Doppelgiebel und Türmchen, Glasanbauten zum Hof, Fachwerk-Gästehaus, Stall mit Garagen, Terrassen, Teich, Koppeln, Parkplatz und Trauplatz. Grundrisse und Höhen kommen aus LoD2, Oberflächenmodell und Luftbild, Fassaden und Einzelheiten sind nach Fotos geformt. Geschätzt sind der genaue Platz einzelner Möbel sowie einige Fenster im Norden und Westen.

**Dorow GmbH:** Der Betrieb am Hoornsfeld 4 ist mit Hof nachgebaut: Werkhalle mit schwarzer Verkleidung und Solardach, Bürotrakt mit Walmdach, Eckpavillon mit Dachlaterne, Eingangskubus aus Blech und Fassadenplatten, dazu Zaun, Tore, Hecke, Stele, Fahnen, Fahrzeuge und Lager. Grundrisse kommen aus LoD2, Höhen aus dem Oberflächenmodell (DOM1), Farben und Einzelheiten aus Fotos und der Firmenbroschüre; gebaut ist der neueste Stand, nicht der ältere mit grauer Halle. Geschätzt sind die Nordseite und die Lage von Fahrzeugen und Lagergut.

**Rathaus und Stadtbrunnen:** Das Rathaus ist mit Haupteingang, Freitreppe, zweitem Eingang in der Ecke, Südflügel samt Glasgiebel und verglastem Verbindungsgang nachgebaut. Grundrisse und Höhen kommen aus LoD2, DGM1 und Oberflächenmodell, Fassaden und Einzelheiten aus Fotos; West- und Südseite sind weitgehend geschätzt. Der Hof liegt rund 90 cm höher als der Vorplatz am Südflügel. Damit Stufen und Podeste passen, ist das Gelände dort nicht überhöht: `data/gelaende.json` nennt solche Flächen, `tools/stadt_fahrbahn.py` setzt sie um (`stufen` senkt den Boden unter einer Stufenanlage ab, `eben` hält ihn waagerecht). Der Bronzebaum und die fünf Figurengruppen des Brunnens entstehen in `tools/stadtbrunnen.py` aus weich verschmolzenen Grundkörpern und stehen als Netz in `data/stadtbrunnen.bin` (braucht `scikit-image` und `fast-simplification`). An einem Platz in `data/landmarks.json` blendet `ohneWege` die Fußwege der Karte aus, `fein` setzt die Zellgröße und `aus` spart eine Fläche aus.

**La Habana und Rathauspassage:** Das Haus Rathauspassage 2–4 ist mit dunklem Klinker, zurückgesetztem Dachgeschoss, umlaufendem Ziegelband und Quergiebeln neu aufgebaut, dazu der Platz davor mit Terrasse, Schirmen und Palettenmöbeln. Umriss und Höhen kommen aus LoD2, DGM1 und Oberflächenmodell, die Seite des La Habana aus Fotos des Lokals, die Nordseite aus Mapillary. Geschätzt sind Fenster und Läden im Ostflügel, die Süd- und Ostseite sowie die genaue Stellung der Tische und Schirme.

**Rathauspassage Süd:** Umriss, Traufen, Quergiebel und der breite Dachaufbau stammen aus LoD2, DGM1, Oberflächenmodell und Luftbild. Straßenfotos vom Haus gibt es nicht, deshalb sind die Fassaden in der Bauart von Rathauspassage 2–4 geschätzt. Das Hinterhaus der Bäckerei daneben hat jetzt sein niedriges Ziegeldach statt der bisherigen drei Geschosse, dazu kommen Durchgang, Parkplatz und Ostweg nach dem Luftbild. Die Tourist-Information sitzt laut Stadt inzwischen in der Schulstraße 8.

**BRESPA-Werk:** Das Spannbetonwerk der DW Systembau an der Stockholmer Straße 1 ist mit Hallen, Mischanlage, Silos, Turm, Verwaltung, zwei Portalkranen, Einfahrt und Lagerplätzen nachgebaut. Grundrisse kommen aus LoD2, Höhen aus DGM1 und Oberflächenmodell. Die rund 700 Plattenstapel liegen dort, wo sie das Luftbild zeigt; ihre Höhe ist aus dem Schattenwurf abgeleitet. Farben und Fassaden folgen Drohnenbildern der Firma und zwei Straßenfotos (Einfahrt und K 53). Geschätzt sind die West- und Südseiten der alten Hallen, Werkstatt und Nebengebäude auf der Rückseite, Plattendicken und die Stellung der Fahrzeuge. Das Werksgelände ist nicht überhöht. Die Stapel stehen in `data/ausflug.json` unter `platten`: `[x, z, Länge, Platten nebeneinander, Winkel in Grad, Lagen, Dicke in cm]`.

**Camp Reinsehlen:** Lodge Reinsehlen mit Holzpavillons, Rezeption und den beiden MehrBlick-Häusern, Verwaltung, Atelier, Gasthaus mit Alfred Toepfer Akademie, die Hallen, das Trafohaus auf der Prärie und die HöhenwegArena in der früheren Panzerwaschanlage sind nachgebaut, dazu Lounge- und Stretchzelt, Lavendellabyrinth, Knickpyramide und weitere Kunst. Grundrisse und Höhen kommen aus LoD2, DGM1 und Oberflächenmodell, Fassaden aus Fotos. Nach Luftbild geschätzt sind das neue Foyer der Hallen, die Innenhöfe, die Wände der Kletterhalle, viele Rückseiten und der genaue Platz der meisten Kunstwerke und Möbel. `tools/stadt_praerie.py` bessert dort Boden und Bäume nach: Bäume, die das Oberflächenmodell nicht zeigt, entfallen, die übrigen bekommen ihre wahre Höhe, und der Magerrasen bekommt den Ton trockenen Grases. In `data/ausflug.json` streut `wiesen` Grasbüschel und Blumen über eine Fläche (`je` = Büschel je m², `blumen` = Anteil, `ohne` = ausgesparte Flächen); bei `baeume` steht die 2 am Ende für Birken. In `data/gelaende.json` senkt `becken` den Boden senkrecht ab, etwa für die Wasserbecken. `rotkies` und `bretter` (waagerechte Schalung) sind neu als Pflasterart und Wandmaterial.

**KGS Schneverdingen:** Das Schulgelände Am Timmerahde ist mit Hauptgebäude von 1976, Großturnhalle, Südostflügel von 2004, Mensa mit Medienoase, dem dreigeschossigen Neubau und dem Nebengebäude der Jahrgänge 5 und 6 nachgebaut, dazu Höfe, Fahrradständer, Modulbau, Kleinspielfeld und Parkplätze. Grundrisse und Höhen der älteren Gebäude kommen aus LoD2, DGM1 und Oberflächenmodell. Der Neubau fehlt dort noch: Sein Umriss folgt dem Luftbild, die Höhen sind aus Fotos abgeleitet. Fassaden folgen Fotos der Schule, der Architekten und von Wikimedia Commons. Der Nordhof mit Klinkerwand, Mansarddach über dem Eingang und Modulbau folgt einem Ortsfoto. Geschätzt sind die Fenster des Modulbaus, die meisten übrigen Hof- und Rückseiten, die Nordseite des Südostflügels, die Farbfolge der blauen Tafeln und die Stellung der Möbel. In `data/gelaende.json` legt `ebenen` Flächen auf eine feste Höhe (`flaeche`, `hoehe`, `rand` = Breite des Übergangs), hier für den Bauplatz des Neubaus und die Terrassen. `platten` ist neu als Pflasterart (Gehwegplatten im Verband). In `data/ausflug.json` ist `fensterband` eine Wandlinie mit Feldern `[links, rechts, unten, oben, Flügel oder Farbe, Material]`, gemessen von links bei Blick auf die Wand.

**Grundschulen:** Pietzmoorschule (Ernst-Dax-Straße 5 und 7), Schule in Hansahlen (Am Jordan 7) und Osterwaldschule (Osterwaldweg 13) sind samt Turnhallen und Schulhöfen nachgebaut. Umrisse, Dächer und Höfe kommen aus LoD2, DGM1 und dem Luftbild 2026, Farben und Fassaden folgen den Fotos auf den Websites der Schulen ([Pietzmoor](https://www.gsp-schneverdingen.de), [Hansahlen](https://www.gs-in-hansahlen.de), [Osterwald](https://www.gso-schneverdingen.de)) und des [TV Jahn](https://www.tvjahn.de/ueber-uns/sportstaetten/). Geschätzt sind die Aufteilung der Fenster je Wand, alle Rückseiten, die Lage der Haupteingänge am Pietzmoor und in Hansahlen, der Eingang der Sporthalle am Osterwaldweg und die Stellung der Möbel und Leuchten. Eingangstrakt und Pavillons der Osterwaldschule sind nach den Fotos eingeschossig, im amtlichen Modell sind sie höher. Bei einer Tafel in `data/ausflug.json` färbt `bunt` die Buchstaben der Reihe nach ein, `bogen` legt sie auf einen Bogen.

**Walter-Peters-Park (Südpark):** Schafstallkirche, Nordteich mit Bachbrücke, Kneippbecken, Pavillon und Schutzhütte, Adventure Schnucken-Golf mit 18 Bahnen und Kiosk, Skateanlage mit Rollbahn, Abenteuerspielplatz (Spielburg, Seilpyramide, Seilbahn, Schaukeln), Boulebahn, Grillplatz, Bewegungsparcours, Holzbrücke und Schilf an den Südteichen sowie die neuen Wege auf der Südwiese. Lage und Größe folgen den Luftbildern 2009, 2021, 2024 und 2026 des LGLN, der Umriss der Kirche LoD2, die Ausstattung den Beschreibungen der [Stadt](https://www.schneverdingen.de/desktopdefault.aspx/tabid-7283/) und der [Lüneburger Heide GmbH](https://www.lueneburger-heide.de/service/sehenswuerdigkeiten/343/schneverdingen-walter-peters-park.html). Bodenfotos lagen nicht vor. Geschätzt sind deshalb alle Fassaden, Höhen und Farben der Spielgeräte, die Figuren auf den Golfbahnen und drei Bahnen unter Bäumen, Form und Ort des Kneippbeckens, die Deutung der Boulebahn und des Bewegungsparcours, Fachwerk und Tor der Schafstallkirche sowie Bänke, Tafeln und Rhododendren. In `data/ausflug.json` nehmen `golfbahn`, `quarterpipe`, `schilf` und `seilparcours` eine `linie`, `parkbruecke` und `seilbahn` einen Endpunkt `bis`, alle ohne Drehung. Ein Platz mit `art: "frei"` und `ohneWege` entfernt nur die Fußwege der Karte.

**Jettepark:** Boulebahn, Bank, Weg zur Oststraße, geschnittene Büsche und Hecke an Bergstraße und Oststraße. Lage und Größe folgen den Luftbildern 2009, 2015, 2021 und 2026 des LGLN; die Boulebahn nennt auch die Broschüre „ErlebnisReich Schneverdingen“. Bodenfotos lagen nicht vor. Geschätzt sind Holzrahmen und Kugeln, der Abfallkorb, Höhe und Art der Büsche und der Weg unter den Bäumen. `rahmen: false` bei `boule` lässt den ebenen Rahmen weg; am Hang bilden ihn `linien` nach, die dem Gelände folgen.

**Kreuzung Am Markt:** Fahrbahnen, Inseln, Bordsteine und Markierungen sind aus dem Luftbild nachgezeichnet. Der erste Eintrag unter `plaetze` in `data/landmarks.json` hat `art: "raus"`: In diesem Vieleck entfallen Straßen, Wege und Laternen aus den Kartendaten; er muss vor allen anderen Flächen stehen. Rossmann, Schuhhaus Dehning, Heide-Apotheke, Kreissparkasse, Intersport mit M-ONE, City Grill und das Kanzleihaus Am Markt 4 haben eigene Fassaden (Höhen aus dem Oberflächenmodell DOM1). Pfeile und Zebrastreifen liegen in `feldlinien`; `b2` ist die Breite am Ende eines Strichs und ergibt Pfeilspitzen. Geschätzt sind die Rückseiten, ein Teil der Schaufenster an der Schulstraße und der Text des Wegweisers dort. Ampeln, Schilder und Masten stehen nach Straßenfotos: je Zufahrt rechts ein Mast mit Ausleger, links ein kleiner Mast.

**Sportzentrum Osterwald:** Stadion mit 400-m-Bahn, Kunstrasenplatz, zwei Rasenplätze, Faustballplätze, Kleinspielfelder, Beachfeld, fünf Tennisplätze, Sportlerheim „Treffpunkt“, Umkleiden mit Stadiontor, Funktionsgebäude aus Holz, Sprecherhaus, Vereinshaus am Kunstrasen und das Studio des TV Jahn. Lage und Größe der Plätze sind im parallel zu den Linien entzerrten Luftbild gemessen, Gebäude und Höhen kommen aus LoD2, DGM1 und Oberflächenmodell. Fassaden folgen Fotos von [europlan-online.de](https://www.europlan-online.de/osterwald-stadion/stadion-1881.html) und [tvjahn.de](https://www.tvjahn.de/ueber-uns/sportstaetten/). Geschätzt sind Rückseiten, das Tennis-Clubhaus, die Masten auf den Nebenplätzen und die Jugendfelder auf dem Kunstrasen; Werbebanden sind bewusst nur farbige Flächen. Neue Bodenarten für `plaetze`: `tartan`, `kunstrasen`, `rasen`, `spielrasen`, `tennis`, `altrasen`. `feldlinien` in `data/ausflug.json` enthält die Markierungen als `{b: Breite, farbe, L: [[x, z], …]}`. In `data/gelaende.json` legt `platz` fest, wo die Platzhöhe Vorrang vor dem Längsprofil einer Fahrgasse hat.

**Bleche und freie Dächer:** `data/landmarks.json` kennt als Material auch `trapez` (Trapezblech), `falz` (Stehfalz), `paneel` (Fassadenplatten), `solar` (Solarmodule) und `lamelle` (Raffstores, Rolltore); die Muster rechnet `stadt/js/stoffe.js`. Ein Bauteil `netz` nimmt freie Flächen `{ p: [[x, z, Höhe], …], farbe, material }` für Dächer, die weder Flügel noch Flachdach sind. `schlicht: true` an einem Fenster lässt die Sprossen weg. In `data/ausflug.json` ist `fassade` eine Wandlinie mit Teilen `[links, rechts, unten, oben, vor0, vor1, Farbe, Material]`, `hecken` sind eigene Hecken und in den Flächen `heckenfrei` entfallen die im Luftbild erkannten.

Weitere Angaben in den Daten: `bei: [x, z]` an einem Ding oder einer Tafel nimmt die Bodenhöhe von diesem Punkt (zusammen mit `hoch` für alles, was an einer Wand hängt), `straeucher` in `data/ausflug.json` sind Büsche als `[x, z, Radius, Höhe, Farbe]`, `art: "asphalt"` macht einen Platz in `data/landmarks.json` samt seiner Wege zu Asphalt, `ohneLinien` lässt auf einem Parkplatz in `data/stadt/parken.json` die weißen Striche weg.

**Glatte Straßen:** Das Gelände ist ein 10-m-Gitter. Auf der Straße war jede Gitterlinie ein Knick, und mancher Gitterpunkt traf den Graben statt der Fahrbahn. `tools/stadt_fahrbahn.py` liest deshalb für alle Straßen (rund 585 km, Feldwege nur mit Namen oder festem Belag) die Höhe auf der Straßenmitte aus dem DGM1 und sucht das glatteste Profil, das bei diesen Werten bleibt; an Kreuzungen stimmen die Höhen überein. Es weicht im Mittel 1,4 cm von der gemessenen Fahrbahn ab, an 99 % der Punkte weniger als 17 cm, Hügel bleiben also erhalten. Brücken und Durchlässe werden überbrückt. Das Ergebnis steht als Feld `fein` (alle 2,5 m, in 2-mm-Schritten) in den Kacheln, daneben läuft es als Böschung aus. `stadt/js/gelaende.js` rechnet daraus die Bodenhöhe für Bodennetz, Straßen, Räder und Gegenstände. Nach jedem Lauf von `tools/stadt_daten.py` muss `tools/stadt_fahrbahn.py` erneut laufen.

**Straßen am Hang:** Beim Laden einer Kachel legt `anlegen` in `stadt/js/welt.js` die Straßen an das Gelände an, damit an Kuppen kein Gras durch den Asphalt stößt. `tools/stadt_strassen.py` schreibt neben den benannten Straßen auch solche, die nur eine Nummer haben (z. B. B 3), für den Fahrmodus.

`tools/stadt_daten.py` braucht LoD2, Geländemodell (DGM1), Luftbild (DOP20), Oberflächenmodell (DOM1) und OpenFreeMap-Kacheln als Rohdaten; der Aufbau des Arbeitsordners steht im Kopf der Datei. Fenster, Türen und Wandfarben sind nach Regeln erzeugt, nicht vermessen. Die Bäume kommen aus dem Oberflächenmodell: Lage, Höhe und Farbe sind echt, die Kronenform nicht. Die Hecken erkennt `tools/stadt_hecken.py` im Luftbild an ihrer schmalen dunkelgrünen Linie; Lage und Farbton stammen von dort, die Höhe ist geschätzt, und nicht jede Hecke wird gefunden. Das Gelände stammt aus der amtlichen Laservermessung (DGM1, siehe [Gelände](#gelände)) und ist hier 2-fach überhöht.

Das amtliche 3D-Modell ist älter als das Luftbild. `tools/stadt_neubauten.py` vergleicht es mit OpenStreetMap und ergänzt fehlende Häuser: Umriss aus OpenStreetMap, Dachform, Dachfarbe und Traufhöhe aus Luftbild und Schlagschatten. Wandfarben und Fenster sind dort angenommen. Abgerissene Häuser sind in `data/landmarks.json` mit `weg` markiert. Außerdem bekommen 147 Wohnhäuser, die im amtlichen Modell fälschlich ein Flachdach haben, eine geneigte Dachform nach dem Luftbild.

## Bisherige Karte (`karte/`)

Die erste Fassung auf Basis von MapLibre bleibt unter `…/karte/` erreichbar.

**Funktionen**

- **Auf Schneverdingen begrenzt:** Die Karte zeigt das Gemeindegebiet und etwa 2 km darum herum. Weiter lässt sie sich nicht verschieben oder herauszoomen. Alles außerhalb der Gemeindegrenze ist blass überdeckt. Die Grenzen dafür stehen in `js/main.js` (`minZoom`, `maxBounds`).
- **3D-Stadtmodell:** alle rund 24.700 Gebäude der Gemeinde aus dem amtlichen LoD2-Gebäudemodell des LGLN, mit echten Dachformen (Sattel-, Walm-, Krüppelwalmdach …). Die Dächer tragen das echte Luftbild (DOP20 des LGLN), man sieht also Ziegelfarbe, Solaranlagen und Flachdächer wie in Wirklichkeit. Die Fassaden richten sich nach der amtlichen Gebäudefunktion: Wohnhäuser in Klinker oder Putz mit Fenstern, Höfe mit Fachwerk, Ställe und Scheunen mit Holz oder Klinker, Hallen mit Blechverkleidung und Lichtband, Kirchen in Backstein
- **Gelände:** echtes Relief aus dem amtlichen Geländemodell DGM1 des LGLN, 4-fach überhöht, damit die flachen Heide-Hügel (29–169 m ü. NN) sichtbar werden. Dazu eine kräftige Reliefschattierung (Ebene „Relief“). Gebäude und Bäume stehen auf dem Gelände
- **Tageszeit:** Schieberegler mit dem echten Sonnenstand für Schneverdingen. Abends wird das Licht golden, nachts leuchten Fenster und Straßen. „Jetzt“ springt zur aktuellen Uhrzeit
- **Bäume:** Wälder, Parks, Gärten und Heideflächen werden mit Kiefern und Laubbäumen bepflanzt, berechnet aus den Kartendaten
- **Suche:** Geschäfte, Einrichtungen, Straßen, Haltestellen und Ausflugsziele aus den eigenen Daten, dazu jede Adresse in der Gemeinde
- **Gebäude-Info:** Klick auf ein Gebäude zeigt Adresse, Gebäudefunktion, Dachform und Höhe (aus den LGLN-Daten), die Entfernung zu Rathaus und Bahnhof sowie Haltestellen, Cafés, Geschäfte usw. im Umkreis von 300 m
- **Kartenebenen:** Luftbild (LGLN), 3D-Gebäude, Heideflächen, Wald, Gewässer & Moore, Naturschutzgebiete, Straßen nach Typ, Bahn & Bus, Wanderwege, Gemeindegrenze
- **Heide-Tour:** Rundflug über 9 Stationen von der Stadtmitte über Höpen, Osterheide und Pietzmoor zum Bahnhof

Die Position steht in der Adresszeile (`#karte=zoom/lat/lon/drehung/neigung`). So lässt sich jede Ansicht als Link teilen.

## Lokal starten

```bash
python3 -m http.server 8000
```

Dann <http://localhost:8000> öffnen. Ein Doppelklick auf `index.html` reicht nicht, weil der Browser dann die Daten-Dateien blockiert.

## Auf GitHub Pages veröffentlichen

1. Repository auf GitHub pushen (Branch `main`).
2. Auf GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Der Workflow `.github/workflows/pages.yml` veröffentlicht die Seite bei jedem Push auf `main`. Die Adresse lautet dann `https://<benutzer>.github.io/<repo>/`.

## Inhalte anpassen

| Datei | Inhalt |
|---|---|
| `data/tour.json` | Stationen der Heide-Tour: Titel, Text, Kameraposition (`center` = [Länge, Breite], `zoom`, `pitch` = Neigung, `bearing` = Drehung) |
| `data/places.json` | Orte, die die Suche zuerst vorschlägt, mit Suchbegriffen (`aliases`) |
| `data/gemeindegrenze.geojson` | Gemeindegrenze (aus OpenStreetMap) |
| `data/lod2/` | Gebäude als Binärkacheln (1 × 1 km), erzeugt mit `tools/build_lod2.py` |
| `data/dem/`, `data/relief/` | Geländehöhen (Terrain-RGB) und Reliefschattierung, erzeugt mit `tools/build_dem.py` |
| `js/buildings.js` | Darstellung der Gebäude und Bäume (Three.js), Farben der Fassaden und Dächer im Shader |
| `data/landmarks.json` | Aussehen einzelner Gebäude (Material, Farbe, Fenster, auch je Gebäudeteil) mit Quelle. Die Gebäude-ID steht im Info-Panel, wenn man ein Gebäude anklickt |
| `js/layers.js` | Kartenebenen und ihre Farben |
| `css/style.css` | Farben und Schriften (oben im `:root`-Block) |

Eine gute Kameraposition für eine neue Tour-Station findest du so: Ansicht in der Karte einstellen und die Werte aus der Adresszeile übernehmen. Dort steht `#karte=zoom/breite/länge/drehung/neigung`. In `center` gehören Länge und Breite in umgekehrter Reihenfolge.

Die Tour-Texte sind kurz gehalten und sollten vor einer offiziellen Nutzung von jemandem mit Ortskenntnis gegengelesen werden.

## Gebäudedaten neu erzeugen

Die Gebäude stammen aus dem LoD2-Gebäudemodell des LGLN (CityGML, 1-km-Kacheln). So holst du eine neuere Fassung:

```bash
pip install lxml numpy pyproj mapbox_earcut
mkdir -p gml && cd gml
curl -O https://lod2.opengeodata.lgln.niedersachsen.de/LoD2_32_552_5885_1_ni.gml   # je Kachel, siehe unten
cd .. && python3 tools/build_lod2.py gml data/lod2
```

Die Kachelnamen lauten `LoD2_32_<Ostwert km>_<Nordwert km>_1_ni.gml` (UTM Zone 32). Für Schneverdingen sind es die Ostwerte 541–562 und die Nordwerte 5876–5897. Verwendet werden nur die Kacheln, die die Gemeinde berühren (194 Stück). Die CityGML-Dateien selbst (über 500 MB) liegen nicht im Repository.

### Gelände

Die Höhen stammen aus dem amtlichen Geländemodell DGM1 des LGLN, einer Laservermessung mit einem Messwert je Quadratmeter. `tools/dgm1.py` lädt die 1-km-Kacheln (GeoTIFF) der Gemeinde, `tools/build_dem.py` macht daraus Höhen- und Reliefkacheln für diese Karte, und `tools/stadt_daten.py hoehe` das 10-m-Raster der Stadtansicht. Gegen die 1-m-Daten geprüft weicht dieses Raster an der Hälfte der Punkte um höchstens 2 cm ab, an 90 % um höchstens 11 cm und an 99 % um höchstens 38 cm; steile Böschungen und schmale Gräben sind also leicht geglättet. Eine frühere Fassung aus dem 8-Bit-Bild des WMS lag am Wilseder Berg 12 m zu tief.

Ändert sich nur das Gelände, setzt `tools/lod2_hoehen.py` die Bodenhöhe aller Gebäude in `data/lod2/` neu, ohne sie umzuwandeln. Für einen vollständigen Neubau gilt: Nach dem Gelände müssen die Gebäude mit dem Höhenraster neu umgewandelt werden:

```bash
pip install scipy pillow rasterio
python3 tools/build_dem.py arbeitsordner data/dem
python3 tools/fetch_dop.py gml luftbilder        # Luftbilder für die Dächer (194 × ~4 MB)
python3 tools/osm_context.py osm.json                # Geschäfte und Straßen aus OpenStreetMap
python3 tools/build_lod2.py gml data/lod2 arbeitsordner/dem.npz luftbilder osm.json
```

Für jede Kachel schneidet `build_lod2.py` die Dächer aus dem Luftbild aus und packt sie in einen Atlas (`data/lod2/<E>_<N>.jpg`, zusammen etwa 15 MB). Läden im Erdgeschoss bekommen Gebäude, in denen OpenStreetMap ein Geschäft kennt oder die laut ALKIS Wohn- und Geschäftshäuser sind, und zwar nur an den Wänden zur Straße. Fenster folgen der echten Geschosshöhe (aus der Traufhöhe) und sitzen mittig in der Wand. Die Fassadenregeln stehen in `facade_class()` in `tools/build_lod2.py` und im Shader in `js/buildings.js`.

Die Überhöhung steht in `js/buildings.js` (`EXAG`). Mehr als 4,5-fach geht nicht, ohne das Datenformat zu ändern.

### Einzelne Gebäude gestalten (Bearbeitungsmodus)

Mit `?bearbeiten` hinter der Adresse (z. B. `https://ittrost.github.io/schneverdingen-3d/?bearbeiten`) erscheint rechts ein Bearbeitungsfeld. Ein Klick auf ein Gebäude öffnet seine Einstellungen:

- **Wand:** Material (Klinker, Putz, Feldstein, Holz, Fachwerk), Farbe, Höhe, ab der das Dach beginnt
- **Fenster:** Art, Abstand (eng, normal, weit), Breite, Rahmenfarbe
- **Laden:** Ladenfront automatisch, rundum oder keine; Markisenfarbe, gestreift oder glatt, Schild mit Schriftzug
- **Dach:** eigene Farbe statt Luftbild, eigenes Walmdach mit Neigung und Traufbrett

Änderungen sind sofort zu sehen und bleiben im Browser gespeichert. Mit **„landmarks.json speichern“** entsteht die fertige Datei, die `data/landmarks.json` im Repository ersetzt. Schriftbögen (`bogen`) und weitere Schilder (`schilder`) werden direkt in der Datei eingetragen; das Eiscafé Venezia ist ein vollständiges Beispiel.

Die Foto-Werkzeuge (`tools/facade_photo.py`, `fit_camera.py`, `solve_camera.py`, `facades_mapillary.py`) bleiben als Hilfe zum Ausmessen erhalten, werden für die Karte aber nicht mehr verwendet.

## Datenquellen und Lizenzen

| Daten | Quelle | Lizenz |
|---|---|---|
| Karte, Gebäude, Wege, Flächen | © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende über [OpenFreeMap](https://openfreemap.org) / [OpenMapTiles](https://openmaptiles.org) | ODbL |
| Gelände (DGM1) | © GeoBasis-DE/LGLN, [OpenGeoData.NI](https://ni-lgln-opengeodata.hub.arcgis.com/pages/digitales-gel-ndemodell-dgm1) | CC BY 4.0 |
| 3D-Gebäude (LoD2) | © GeoBasis-DE/LGLN, [OpenGeoData.NI](https://opengeodata.lgln.niedersachsen.de) | CC BY 4.0 |
| Oberflächenmodell (DOM1, für die Bäume in `stadt/`) | © GeoBasis-DE/LGLN, [DOM1-WMS](https://opendata.lgln.niedersachsen.de/doorman/noauth/dom_wms?SERVICE=WMS&REQUEST=GetCapabilities) | CC BY 4.0 |
| Luftbild (DOP20) | © GeoBasis-DE/LGLN, [OpenGeoData.NI](https://ni-lgln-opengeodata.hub.arcgis.com/) | CC BY 4.0 |
| Vorlagen für einzelne Gebäude | [Mapillary](https://www.mapillary.com)-Mitwirkende (nur als Vorlage, keine Bilder in der Karte) | CC BY-SA 4.0 |
| Weitere Vorlagen | Websites der Gebäude, z. B. Rathaus, [KGS](https://www.kgs-schneverdingen.de), [MRO Architekten](https://www.mro.de/projekte/schule-schneverdingen), [La Habana](https://habana-schneverdingen.de), St. Ansgar, Landhaus Höpen, Heidjers Wohl, dazu [Heimatbund Schneverdingen](https://heimatbund-schneverdingen.de/freilichtmuseum-theeshof.php) und [Lüneburger Heide GmbH](https://www.lueneburger-heide.de) sowie [Hof Barrl](https://www.hofbarrl.de) und [Archiv Wintermoor](https://archiv-wintermoor.de/umzu/barrl/hof-barrl) für die Ausflugsziele sowie [DW Systembau](https://www.dw-systembau.de/unser-unternehmen/) und [Dorow GmbH](https://www.dorow-online.de) (nur angesehen und nachgebaut, keine Bilder in der Karte; Quelle steht je Haus in `data/landmarks.json`) | – |
| Adresssuche | [Photon](https://photon.komoot.io) von komoot, OSM-Daten | ODbL |
| Umgebung und Wanderrouten (live) | [Overpass API](https://overpass-api.de), OSM-Daten | ODbL |
| Kartenbibliothek | [MapLibre GL JS](https://maplibre.org) 4.7.1 (`vendor/`) | BSD-3-Clause |
| 3D-Darstellung | [three.js](https://threejs.org) r160 (Karte) und r180 (`stadt/`), beide in `vendor/` | MIT |

Ist die Overpass API gerade nicht erreichbar, zeigt das Info-Panel eine vereinfachte Umgebung aus den Kartenkacheln. Bei den Wanderwegen erscheinen dann nur die Pfade und Feldwege.

Alle Dienste sind kostenlos und brauchen keinen Schlüssel. Für eine Seite mit sehr vielen Besuchern (z. B. als offizielles Angebot der Stadt) sollte man die Nutzungsbedingungen von Photon und Overpass prüfen und gegebenenfalls eigene Instanzen betreiben.
