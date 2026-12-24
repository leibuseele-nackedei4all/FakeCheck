# FakeCheck

**Nicht teilen. Erst prüfen.** FakeCheck ist eine kleine, installierbare Web-App (PWA), die öffentliche Social-Media-Links, Texte und Zitate mit der **SIFT-Methode von Mike Caulfield** untersucht.

## Was die App kann

- **Link oder Text prüfen:** TikTok-, Facebook-, Instagram-, YouTube- und andere öffentliche Links sowie Captions und Zitate eingeben.
- **Vier Moves statt Bauchgefühl:** Stop, Quelle lateral prüfen (inkl. „Domain + Wikipedia“), bessere Berichterstattung finden und einen abweichenden Canonical-Link als Originalkontext abrufen.
- **Transparenter Bericht:** Das Ergebnisfenster zeigt die vier Moves, gesammelte Quellen/Suchtreffer, offene Punkte und Unsicherheiten.
- **Installierbare PWA:** Manifest, Service Worker und Icons sind enthalten. Auf unterstützten Browsern kann FakeCheck als Ziel im Teilen-Menü erscheinen; ohne Share-Target-Unterstützung funktioniert die manuelle Eingabe weiterhin.
- **Kein erfundenes Faktenurteil:** Ohne konfigurierten KI-Anbieter oder ausreichende Belege bleibt das Ergebnis ausdrücklich „Noch nicht verifiziert“.

## Schnellstart

Voraussetzung: **Node.js 22 oder neuer**.

```bash
npm install
npm run dev
```

Die App läuft auf `http://localhost:3000` und bindet an `0.0.0.0` für Preview-Umgebungen.

Für einen Produktions-Build:

```bash
npm run build
npm start
```

## Optionale KI-Bewertung

Die App enthält einen serverseitigen SIFT-Arbeitsablauf mit Seitenabruf und Live-Suche. Für eine zusätzliche KI-Quellenbewertung kann ein OpenAI-compatible Chat-Completions-Endpunkt konfiguriert werden:

```bash
cp .env.example .env
# In .env den API-Schlüssel und optional Modell/Endpunkt eintragen
npm run dev
```

Verfügbare Umgebungsvariablen:

| Variable | Standard | Beschreibung |
| --- | --- | --- |
| `AI_API_KEY` | leer | API-Schlüssel; ohne Schlüssel läuft der geführte SIFT-Modus |
| `AI_BASE_URL` | `https://api.openai.com/v1` | OpenAI-compatible Basis-URL |
| `AI_MODEL` | `gpt-4o-mini` | Verwendetes Modell |
| `SEARCH_ENABLED` | `true` | Live-Suche über DuckDuckGo HTML; `false` deaktiviert sie |
| `PORT` | `3000` | HTTP-Port |

**Wichtig:** Ein KI-Schlüssel allein garantiert keine korrekte Faktenprüfung. Der Server gibt der KI nur das abgerufene Material und die gesammelten Rechercheergebnisse als Daten mit. Sie soll keine Quellen erfinden; bei unzureichender Beleglage muss sie `unclear` liefern. Externe Seiten können blockieren, sich ändern oder Prompt-Injection enthalten. Der Server blockt außerdem häufige private/lokal IP-Ziele und prüft Weiterleitungen, ersetzt aber keinen zusätzlichen SSRF-Schutz in einer öffentlich exponierten Produktivumgebung. Der Bericht ist daher eine Prüfhilfe, keine Wahrheitgarantie.

## API

```bash
curl -X POST http://localhost:3000/api/check \
  -H 'Content-Type: application/json' \
  -d '{"text":"Eine zu prüfende Behauptung","platform":"tiktok"}'
```

`GET /api/health` zeigt den aktuellen Modus an, ohne Schlüssel oder interne Details preiszugeben.

## Installation und Teilen

1. `npm run build && npm start` ausführen und die App über **HTTPS** bereitstellen (außer auf localhost).
2. Im Browser **App installieren / Zum Startbildschirm hinzufügen** wählen.
3. In einer unterstützten Umgebung den Inhalt in TikTok, Facebook oder einer anderen App teilen und **FakeCheck** als Ziel auswählen.

Der Web Share Target API-Status hängt vom Betriebssystem und Browser ab. Nicht jeder Browser – insbesondere nicht jeder iOS-Browser – unterstützt diesen Mechanismus. In diesem Fall bleibt „Link einfügen“ bzw. „Text / Zitat“ der Fallback. Der Service Worker speichert eine geteilte Auswahl nur kurz im Cache; der serverseitige Fallback speichert sie fünf Minuten im Arbeitsspeicher und löscht sie nach dem Auslesen.

## Tests

```bash
npm test
npm run build
```

## Methodik und Lizenz

Die vier Moves folgen **Mike Caulfield, “SIFT (The Four Moves)”, Hapgood, 19. Juni 2019**:

- Original: https://hapgood.us/2019/06/19/sift-the-four-moves/
- Originaltext lizenziert unter **CC BY 4.0**: https://creativecommons.org/licenses/by/4.0/

Das vorhandene Repository-Lizenzfile ist **CC0 1.0**. Die Methodik wird hier zitiert und sinngemäß für die App umgesetzt; FakeCheck ist keine offizielle Anwendung von Mike Caulfield.
