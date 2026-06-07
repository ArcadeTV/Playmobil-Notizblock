# Playmobil Ersatzteile Notizblock

Eine Firefox-Extension für Playmobil-Sammler zum Erfassen und Verwalten von Ersatzteil-Nummern.

> **Hinweis:** Diese Extension ist ein unabhängiges Open-Source-Projekt und steht in keiner Verbindung zur Playmobil® / geobra Brandstätter Gruppe.

## Features

- **Produktnummern erfassen**: Markiere eine Produktnummer auf einer Website, Rechtsklick → "Produktnummer speichern"
- **Automatische Normalisierung**: Egal ob `30 79 54 73` oder `30795473` - die Nummer wird immer ohne Leerzeichen gespeichert
- **Automatische Bezeichnung**: Der deutsche Teilename wird automatisch von PlaymoDB abgerufen
- **URL-Referenz**: Die Quell-URL wird automatisch mit gespeichert
- **Editierbare Tabelle**: Name und Notizen zu jedem Eintrag hinzufügen
- **Dynamische Links**: Schnellzugriff auf PlaymoDB, Playmobil Shop, eBay etc. per Icon
- **Konfigurierbare Link-Vorlagen**: Eigene URL-Templates mit `{partNumber}` Platzhalter erstellen
- **CSV-Export**: Tabelle als CSV-Datei herunterladen
- **Google Sheets**: Daten in Zwischenablage kopieren für direktes Einfügen

## Installation

### Option 1: Mozilla Add-ons (empfohlen)

Installiere die Extension direkt aus dem offiziellen Mozilla Add-ons Store:

👉 **[Playmobil Ersatzteile Notizblock auf addons.mozilla.org](https://addons.mozilla.org/de/firefox/addon/playmobil-ersatzteile-liste/)**

### Option 2: Lokale Installation (Entwickler-Version)

Für die neueste Entwicklerversion mit allen aktuellen Features:

1. Repository klonen oder als ZIP herunterladen
2. Firefox öffnen → `about:debugging` eingeben
3. "Dieser Firefox" → "Temporäres Add-on laden"
4. Die `manifest.json` aus diesem Ordner auswählen

> **Hinweis:** Bei temporärer Installation muss das Add-on nach jedem Browser-Neustart erneut geladen werden. Für eine permanente lokale Installation kann die Extension über `about:addons` → Zahnrad → "Add-on aus Datei installieren" als signierte `.xpi`-Datei installiert werden.

## Verwendung

### Produktnummer speichern

1. Auf einer Website Text mit Produktnummer markieren (z.B. "Part Number: 30 05 3282")
2. Rechtsklick → "Produktnummer speichern"
3. Die Nummer erscheint im Notizblock

### Notizblock öffnen

- Klick auf das Extension-Icon in der Toolbar

### Link-Vorlagen verwalten

- Im Popup auf ⚙️ klicken
- Oder: Rechtsklick auf Extension-Icon → "Einstellungen"

## Standard Link-Vorlagen

| Name           | URL-Template                                                                |
|----------------|-----------------------------------------------------------------------------|
| PlaymoDB       | `https://playmodb.org/cgi-bin/showpart.pl?partnum={partNumber}`             |
| Playmobil Shop | `https://www.playmobil.de/ersatzteilservice/beschreibung/{partNumber}.html` |
| eBay Suche     | `https://www.ebay.de/sch/i.html?_nkw=playmobil+{partNumber}`                |

## Lizenz

MIT
