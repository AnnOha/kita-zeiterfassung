# Versionierung und Releases

## Versionsnummern

Wir nutzen [Semantic Versioning](https://semver.org/lang/de/): `MAJOR.MINOR.PATCH`.

| Teil  | Erhöhen, wenn …                                                         | Beispiel        |
|-------|-------------------------------------------------------------------------|-----------------|
| MAJOR | sich etwas ändert, das bestehende Daten oder Bedienung bricht           | 1.4.2 → 2.0.0   |
| MINOR | eine neue Funktion dazukommt                                            | 1.4.2 → 1.5.0   |
| PATCH | nur ein Fehler behoben wird                                             | 1.4.2 → 1.4.3   |

Versionen unter 1.0.0 sind Entwicklungsstände. 1.0.0 ist die erste fertige Version zur Abgabe.

## Arbeitsablauf

1. Jede Aufgabe hat ein Ticket (Issue) und steht auf dem Projekt-Board.
2. Arbeit passiert auf einem eigenen Branch mit sprechendem Namen, z. B. `fix/e2e-tests`,
   `feat/schliesszeit-rueckfrage`, `docs/kurzdoku`, `chore/release-setup`.
3. Ein Pull Request nach `main` schließt das Ticket (`Closes #4` in der Beschreibung).
   Die Tests laufen automatisch; gemergt wird erst, wenn sie grün sind und jemand aus dem Team
   den PR geprüft hat.
4. Jede sichtbare Änderung kommt in `CHANGELOG.md` unter „Unveröffentlicht“.

## Release erstellen

1. Alle Tickets im Meilenstein sind geschlossen, `npm test` und `npm run test:e2e` sind grün.
2. Version in `package.json` (und `package-lock.json`) setzen: `npm version 1.0.0 --no-git-tag-version`.
3. In `CHANGELOG.md` „Unveröffentlicht“ in `[1.0.0] – JJJJ-MM-TT` umbenennen und die Links unten
   anpassen.
4. Pull Request „Release v1.0.0“ mergen.
5. Auf GitHub unter **Releases → Draft a new release** den Tag `v1.0.0` auf `main` anlegen,
   als Text den Abschnitt aus dem Changelog einfügen und veröffentlichen.
