# Arbeitszeiterfassung Kita „Sonnenschein“

Schulprojekt LF10a/LF11a, Klasse WIT3E/C, Team Anna, Daria, Alex.

Die App ersetzt die Stundenzettel der Kita. Jede Mitarbeiterin trägt ihre Arbeitszeit im Browser ein
(Handy oder PC), die App rechnet Pause, Ist, Soll, Plus/Minus und Übertrag in Stunden:Minuten.
Urlaub, Krankheit und Feiertage werden berücksichtigt, jede Änderung bleibt im Änderungsverlauf
sichtbar, und ein Monat lässt sich als Arbeitszeitnachweis auf A4 drucken.

Die App läuft auf einem PC in der Kita und ist nur im Kita-WLAN erreichbar. Es gibt keine Cloud und
keine laufenden Kosten. Die Daten liegen in einer SQLite-Datei auf diesem PC.

Kurzdokumentation: [docs/KURZDOKU.md](docs/KURZDOKU.md) · Technische Spezifikation:
[docs/SPEC.md](docs/SPEC.md)

## Voraussetzungen

- Node.js ab Version 24 (die Datenbank nutzt das eingebaute Modul `node:sqlite`)
- npm (kommt mit Node.js)
- Internet nur einmal für `npm install`; danach läuft alles offline

## Installation und erster Start

Im Programmordner:

```
npm install          # React und Vite installieren
npm run build        # Oberfläche nach dist/ bauen (nach jeder Änderung an web/ wiederholen)
npm run setup        # erstes Leitungs-Konto anlegen (Fragen im Terminal beantworten)
npm start            # Server starten, nur auf diesem PC: http://localhost:3000
```

Für den Betrieb im Kita-WLAN statt `npm start`:

```
npm run start:lan
```

Der Server hört dann auf allen Netzwerkschnittstellen. Die Geräte im WLAN öffnen
`http://<IP-Adresse des Kita-PCs>:3000`. Die IP-Adresse zeigt unter Windows `ipconfig`.
Eventuell muss die Windows-Firewall den Zugriff für Node.js im privaten Netzwerk erlauben.

`npm run setup` fragt Benutzername, Name, Passwort (mindestens 10 Zeichen), Urlaubstage,
Startdatum, Stundenstand zu Beginn und die festen Zeiten Montag bis Freitag. Alle weiteren Personen
legt die Leitung danach in der App an. Gibt es schon ein Leitungs-Konto, bricht `setup` ab.

Passwort der Leitung vergessen (nur am Server-PC möglich):

```
npm run setup -- --reset-password <benutzername>
```

Einstellungen in `config.json`:

| Schlüssel    | Bedeutung                                               | Standard |
|--------------|---------------------------------------------------------|----------|
| `bundesland` | Kürzel für die Feiertage, z. B. `NI`, `NW`, `BY`        | `NI`     |
| `port`       | Port des Servers                                        | `3000`   |

Die Umgebungsvariable `PORT` hat Vorrang vor `config.json`, `KITA_DB` setzt einen anderen Pfad
für die Datenbankdatei.

## Demodaten

```
npm run seed            # legt erfundene Testdaten an, nur wenn es noch keine Datenbank gibt
npm run seed -- --reset # löscht die vorhandene Datenbank und legt die Testdaten neu an
```

Die Testdaten beginnen am Ersten des Monats drei Monate vor dem heutigen und enthalten
Arbeitszeiten, Urlaub, Krankheit, eine Dienstbesprechung am Abend, nachträgliche Korrekturen und
einen gelöschten Eintrag.

| Benutzername | Name            | Rolle       | Feste Zeiten            |
|--------------|-----------------|-------------|-------------------------|
| `leitung`    | Sabine Berger   | Leitung     | Mo–Fr 08:00–16:30       |
| `traeger`    | Thomas Reinholt | Träger      | –                       |
| `anna`       | Anna Lindner    | Mitarbeiter | Mo–Fr 07:00–15:30       |
| `mehmet`     | Mehmet Kaya     | Mitarbeiter | Mo–Fr 08:30–16:30       |
| `julia`      | Julia Sommer    | Mitarbeiter | Mo–Do 08:00–14:00       |

Alle Testkonten haben dasselbe Passwort. Es steht in `server/seed.js` (`DEMO_PASSWORD`) und wird
am Ende von `npm run seed` ausgegeben.

Achtung: `npm run setup` legt kein Konto an, solange die Testdatenbank ein Leitungs-Konto enthält.
Vor dem echten Betrieb die Datei `data/kita.db` umbenennen oder `KITA_DB` auf eine neue Datei setzen.

## Entwicklung

```
npm start      # Terminal 1: API-Server auf Port 3000
npm run dev    # Terminal 2: Vite auf http://localhost:5173, leitet /api an Port 3000 weiter
npm test       # alle Tests mit node --test
```

Läuft der API-Server auf einem anderen Port (Umgebungsvariable `PORT`), muss für `npm run dev`
die Umgebungsvariable `API_PORT` denselben Wert haben.

## Datensicherung

Alle Daten stehen in einer Datei: `data/kita.db` im Programmordner (oder dem Pfad aus `KITA_DB`).

Sicherung:

1. Server beenden (Strg+C im Terminal), damit kein Eintrag gerade geschrieben wird.
2. `data/kita.db` auf einen USB-Stick oder ein anderes Laufwerk kopieren, z. B. als
   `kita-2026-12-10.db`. Liegt daneben eine Datei `kita.db-journal`, ist ein Schreibvorgang
   unterbrochen worden; dann den Server einmal starten und wieder beenden und erst danach kopieren.
3. Server wieder starten.

Wiederherstellen: Server beenden, die gesicherte Datei als `data/kita.db` zurückkopieren, Server
starten.

Die Sicherung macht die App nicht selbst. Wir empfehlen, sie mindestens einmal pro Woche und vor
jedem Update durchzuführen. Die Datei enthält Arbeitszeiten und Passwort-Hashes und gehört nicht in
eine Cloud oder an einen unverschlossenen Ort.

## Projektstruktur

```
config.json        Bundesland und Port
package.json       Befehle und Abhängigkeiten
vite.config.js     Build der Oberfläche, Proxy für npm run dev
server/            Node.js-Server ohne fremde Pakete
  server.js        Start (npm start, npm run start:lan)
  app.js           Anfragen verteilen, Anmeldung prüfen, Sicherheits-Header
  setup.js         erstes Leitungs-Konto, Passwort zurücksetzen
  seed.js          erfundene Testdaten
  db.js            Tabellen der SQLite-Datenbank
  validate.js      Prüfung aller Eingaben
  calc/            Rechenregeln: Pause, Tag, Monat, Übertrag, Urlaub, Feiertage
  auth/            Passwörter, Sitzungen, Sperre nach Fehlversuchen, Rechte
  routes/          API-Endpunkte
  services/        Buchungen, Konten, Monatsberichte
  store/           Zugriff auf die Tabellen, Änderungsverlauf
  http/            Anfragen, Antworten, Auslieferung von dist/
web/               React-Oberfläche (Quelltext)
  index.html       einzige Seite der App
  src/             Ansichten, Bausteine, Gestaltung inkl. Druck
test/              Tests (node --test), test/web/ für Funktionen der Oberfläche
docs/              Spezifikation, Gestaltung, Kurzdokumentation
design/            statische Entwürfe der Ansichten (HTML)
public/            älterer Oberflächenstand ohne React, wird vom Server nicht ausgeliefert
dist/              gebaute Oberfläche (entsteht mit npm run build, nicht im Git)
data/              Datenbankdatei kita.db (nicht im Git)
```
