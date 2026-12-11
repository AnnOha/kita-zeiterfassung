# Changelog

Alle wichtigen Änderungen an diesem Projekt stehen in dieser Datei.

Das Format folgt [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), die Versionsnummern folgen
[Semantic Versioning](https://semver.org/lang/de/). Wie ein Release entsteht, steht in
[docs/RELEASE.md](docs/RELEASE.md).

## [Unveröffentlicht]

Geplant für 1.0.0 (Abgabe), siehe Meilenstein „v1.0.0 – Abgabe“ auf GitHub.

### Hinzugefügt
- Changelog, Release-Ablauf und automatische Tests mit GitHub Actions.

### Behoben
- Unit-Tests an das aktuelle API-Verhalten angepasst (#3).
- Browsertests und Lücken in der Oberfläche (#4, #5, #6, #7).

### Geändert
- Kurzdoku mit echten Testergebnissen (#8).

### Entfernt
- Alte Oberfläche in `public/` (#8).

## [0.1.0] – 2026-12-10

Erster Stand mit neuer React-Oberfläche. Noch nicht fertig: 7 von 93 Unit-Tests und 11 von 31
Browsertests schlagen fehl.

### Hinzugefügt
- Arbeitszeiterfassung für die Kita Sonnenschein: Beginn, Ende, Pause, Ist, Soll, Plus/Minus und
  Übertrag in Stunden:Minuten.
- Urlaub, Krankheit, Feiertage je Bundesland und Sommerschließzeit.
- Rollen Mitarbeiterin, Leitung und Träger; Konten anlegen, bearbeiten und deaktivieren.
- Änderungsverlauf für alle Einträge.
- Monatsnachweis zum Drucken auf A4.
- Server ohne Abhängigkeiten mit SQLite (`node:sqlite`), Betrieb nur im Kita-WLAN.
- Neue Oberfläche mit React und Vite, Entwürfe in `design/`.
- Unit-Tests und Browsertests, Kurzdokumentation, README und Drehbuch für das Produktvideo.

[Unveröffentlicht]: https://github.com/AnnOha/kita-zeiterfassung/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/AnnOha/kita-zeiterfassung/releases/tag/v0.1.0
