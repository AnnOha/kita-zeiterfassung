# Reflexion: Arbeitszeiterfassung Kita „Sonnenschein“

LF10a/LF11a · Team: Anna, Daria, Alex · Stand: 11.12.2026

Diese Seite hält fest, wie das Projekt gelaufen ist: was gut lief, was nicht perfekt lief, wie wir
mit KI gearbeitet haben, wie gut die App getestet ist, welche Randfälle wir abgedeckt haben und mit
welchem Material wir gearbeitet haben. Alle Zahlen stammen aus dem Repository (Stand `main`, Commit
`35cf460`). Stellen in eckigen Klammern füllt das Team selbst aus.

## 1. Kurzer Überblick

| | |
|---|---|
| Ergebnis | Web-App für Handy und PC, läuft auf einem PC im Kita-WLAN, ohne laufende Kosten |
| Technik | Node.js 24 ohne fremde Pakete auf dem Server, SQLite, React 19 + Vite |
| Rollen | Mitarbeiter/in, Leitung, Träger |
| Tests | 146 Unit- und Servertests, 31 Browsertests, alle bestanden (11.12.2026) |
| Dokumentation | README, Kurzdoku, technische Spezifikation, Gestaltung, Drehbuch für das Produktvideo |
| Projektsteuerung | Meilenstein „v1.0.0 – Abgabe“, 11 Issues, Pull Requests, Changelog und Release-Ablauf |

## 2. Was gut lief

- **Anforderungen vor dem Code.** Aus dem Kundengespräch haben wir zuerst Widersprüche und offene
  Fragen gesammelt (z. B. Pause „nach 6 Stunden“ gegen 8–14 Uhr ohne Pause, 5-Tage-Woche gegen eine
  Kollegin mit Mo–Do) und jeweils eine Entscheidung getroffen. Diese Entscheidungen stehen in der
  Kurzdoku (Abschnitt 3) und finden sich im Code und in den Tests wieder.
- **Rechenregeln an einer Stelle.** Pausenregel, Soll, Saldo und Übertrag liegen in `server/calc/`
  und werden bei jeder Anfrage neu berechnet, nicht gespeichert. Eine Korrektur in einem alten
  Monat wirkt dadurch sofort auf alle späteren Überträge. Die Beispiele in der Kurzdoku haben wir von
  Hand nachgerechnet und mit den Tests verglichen.
- **Datenschutz und Nachweis von Anfang an mitgedacht.** Rechte werden auf dem Server geprüft, nicht
  nur in der Oberfläche. Nichts wird endgültig gelöscht, jede Änderung steht im Änderungsverlauf.
  Passwörter nur als Hash, automatische Abmeldung nach 30 Minuten wegen gemeinsam genutzter PCs.
- **Erst entwerfen, dann bauen.** Für jede Ansicht gibt es einen HTML-Entwurf im Ordner `design/`
  (25 Seiten) und die Regeln in `docs/DESIGN.md`. Die React-Oberfläche wurde danach gebaut, und die
  Browsertests prüfen auch die Handy-Breite (390 px) und dass keine Konsolenfehler auftreten.
- **Hohe Testabdeckung der Logik.** Die Server- und Rechenlogik ist fast vollständig durch Tests
  abgedeckt (siehe Abschnitt 5).
- **Professioneller Abschluss.** Gegen Ende haben wir Issues mit „Fertig, wenn“-Kriterien, einen
  Meilenstein, Pull Requests, ein Changelog, einen Release-Ablauf (`docs/RELEASE.md`) und einen
  automatischen Testlauf bei jedem Pull Request (GitHub Actions) eingerichtet.

## 3. Was nicht perfekt lief

- **`main` war lange ein Zwischenstand.** Der dritte Commit hieß wörtlich „WIP: React interface, new
  design, docs and review fixes in progress“. In diesem Stand schlugen 7 von 93 Unit-Tests und 11 von
  31 Browsertests fehl. Die Tests waren nicht falsch, sie prüften noch das alte Verhalten, nachdem
  sich die API geändert hatte (z. B. neues Feld `endDate`, Arbeitszeit in der Zukunft wird jetzt
  abgelehnt, Fehler 409 nennt das Feld `start`).
- **Grobe Git-Historie.** Die App entstand in wenigen, sehr großen Commits (der erste allein mit über
  16.000 geänderten Zeilen). Aus der Historie kann man daher kaum ablesen, in welcher Reihenfolge was
  entstanden ist und wer was gemacht hat. Kleinere Commits mit klaren Nachrichten wären besser
  gewesen.
- **Fehlerursachen falsch eingeschätzt.** Aus den fehlgeschlagenen Browsertests haben wir zuerst
  Issues abgeleitet, z. B. #6 „Abmelden-Knopf in der Monatsansicht fehlt“. Bei der genaueren Analyse
  zeigte sich: Auf dem Handy liegt „Abmelden“ laut Design absichtlich unter „Konto“. Der Test hatte
  auf den Knopf gewartet, und das war der Grund für 5 der 11 Fehler. Wir hätten den Fehler erst
  verstehen und dann das Issue schreiben sollen.
- **Echte Lücken in der Oberfläche.** Einige Fehler waren aber echt: Der erste Schritt der
  Sommerschließzeit hieß „Für alle eintragen“, obwohl er noch nichts bucht; Felder beim Passwort
  ändern hatten keine Namen für Screenreader; nach dem Abmelden konnte man über „Zurück“ im Browser
  in der Adresse der vorigen Person landen.
- **Parallele Arbeit ohne Abstimmung.** Die Pull Requests für Unit-Tests (#1), Kurzdoku (#2) und
  Browsertests (#14) wurden gegen den WIP-Stand gebaut. Danach kam auf `main` ein großer Commit, der
  die Oberfläche fertigstellt und die Tests selbst anpasst. #1 und #14 haben dadurch jetzt
  Konflikte und sind zum Teil überholt. Erst zusammenführen, dann weiterbauen wäre besser gewesen.
- **Dokumentation hing hinterher.** Die Kurzdoku nennt in Abschnitt 8 noch „86 Tests“, aktuell sind
  es 146. Abschnitt 9 sagt, Änderungen an Konten und festen Zeiten würden nicht protokolliert; das
  ist inzwischen eingebaut. Einige Platzhalter (Screenshots, manueller Test, Abschnitte 10 und 11)
  sind noch offen.
- **Testumgebung nicht gleich Zielumgebung.** Die Browsertests sind für Microsoft Edge unter Windows
  geschrieben, gelaufen sind sie zuletzt unter Linux mit Chromium. Edge nutzt dieselbe Engine, ein
  Lauf unter Windows steht aber noch aus.
- **Nicht alles ließ sich automatisieren.** Release-Tag und GitHub-Projects-Board konnten nicht
  automatisch angelegt werden (fehlende Rechte); das muss von Hand im GitHub-Konto passieren.
- [Team: Zeitplan, Meilensteine, Aufgabenverteilung. Was lief im Team nicht perfekt?]

## 4. Arbeitsweise mit KI

Wir haben Claude (KI von Anthropic) über das ganze Projekt eingesetzt, offen und mit Nennung in der
Kurzdoku (Abschnitt 11) und in den Commits (`Co-Authored-By: Claude`).

**Wofür wir die KI genutzt haben**

- Entwürfe für Arbeitsplan, Projektstrukturplan und Netzplan
- Technische Spezifikation (`docs/SPEC.md`), Gestaltungsregeln und HTML-Entwürfe
- Code für Server, Oberfläche und Tests
- Review des eigenen Codes („review fixes“) und Behebung der Befunde
- Analyse fehlschlagender Tests, Issues mit Abnahmekriterien, Pull Requests
- Entwürfe für README, Kurzdoku, Drehbuch, Changelog und diese Reflexion

**Ablauf**

1. Wir beschreiben die Aufgabe auf Deutsch, z. B. „die Tests schlagen fehl, bitte reparieren“.
2. Die KI liest den Code, führt die Tests aus und arbeitet auf einem eigenen Branch
   (`fix/…`, `chore/…`, `docs/…`).
3. Ergebnis ist ein Pull Request mit Beschreibung: was geändert wurde, warum, und Testergebnis vorher
   und nachher.
4. Wir prüfen den Pull Request und führen ihn zusammen.

**Was gut funktioniert hat**

- Die KI hat Tests nicht einfach „grün gemacht“, sondern begründet, warum ein Test veraltet war
  (mit Verweis auf `docs/SPEC.md`), und Code- von Testfehlern getrennt.
- Sie hat Unsicherheiten offen benannt, z. B. dass unter Windows/Edge nicht getestet wurde.
- Viel Routinearbeit (Formulare, Tests, Doku-Gerüst) ging sehr schnell.

**Was wir dabei gelernt haben**

- Die KI ist nur so gut wie die Vorgaben. Wo Kundengespräch und Spezifikation klar waren (Rechenregeln,
  Rollen), war das Ergebnis gut. Wo wir selbst unklar waren, mussten wir nacharbeiten.
- Ergebnisse müssen geprüft werden. Ein Beispiel ist Issue #6: Die erste Einschätzung „Knopf fehlt“
  war falsch.
- Mehrere KI-Sitzungen parallel auf demselben Stand erzeugen Konflikte (siehe Abschnitt 3).
- Fachliche Entscheidungen (z. B. Urlaubsanspruch, Sommerschließzeit) haben wir getroffen, nicht die
  KI. Sie stehen als Annahmen in der Kurzdoku und müssen mit der Kita bestätigt werden.
- Wir sind für den Code verantwortlich, auch wenn die KI ihn geschrieben hat. Deshalb müssen wir
  ihn erklären können.
- [Team: Was haben wir selbst geprüft, nachgerechnet oder geändert?]

## 5. Testabdeckung

**Automatische Tests (Stand 11.12.2026, Node 24)**

| Art | Befehl | Anzahl | Ergebnis |
|---|---|---|---|
| Unit- und Servertests | `npm test` | 146 | alle bestanden |
| Browsertests (E2E) | `npm run test:e2e` | 31 | alle bestanden (Chromium unter Linux) |

Entwicklung der Ergebnisse: Auf dem WIP-Stand waren es 86 von 93 Unit-Tests und 20 von 31
Browsertests. Nach Anpassung der Tests und Fertigstellung der Oberfläche bestehen alle.

**Codeabdeckung** (gemessen mit `node --test --experimental-test-coverage`)

| Bereich | Zeilen | Zweige | Funktionen |
|---|---|---|---|
| Rechenregeln `server/calc/` | 100 % | 97–100 % | 100 % |
| Anmeldung und Rechte `server/auth/` | 100 % | 100 % | 100 % |
| Routen und Dienste `server/routes/`, `server/services/` | 100 % | 93–100 % | 100 % |
| Datenbank `server/store/` | 100 % | 100 % | 100 % |
| Hilfsfunktionen der Oberfläche `web/src/lib/` u. a. | 98–100 % | 65–100 % | 50–100 % |
| **Gesamt (alle geladenen Dateien)** | **99,2 %** | **96,4 %** | **97,1 %** |

**Was die Zahl nicht zeigt:** Die Messung zählt nur Dateien, die die Unit-Tests laden. Die 49
React-Komponenten (`.jsx`) der Oberfläche sind darin nicht enthalten. Sie werden nur über die
Browsertests geprüft, und dafür gibt es keine Abdeckungszahl. Außerdem sagt eine hohe Abdeckung nur,
dass eine Zeile ausgeführt wurde, nicht, dass das Ergebnis geprüft wurde. Ein Teil der Tests prüft
deshalb gezielt, dass absichtlich falscher Code auffallen würde.

**Was die Browsertests abdecken:** Eintragen am Tag, mehrere Zeitblöcke und Verlauf, Urlaub und
Krankheit, die drei Rollen, Aufgaben der Leitung (Personen, feste Zeiten, Sommerschließzeit), Konto
und Sitzungsablauf, sowie Qualität auf allen Ansichten (keine Konsolenfehler, kein waagerechtes
Scrollen bei 390 px, Sicherheitskopfzeilen, Druckansicht).

**Manueller Test:** [Team: Ablauf und Ergebnis des manuellen Tests aus 1.3.7 eintragen.]

## 6. Randfälle

**Abgedeckt und getestet**

| Bereich | Randfall |
|---|---|
| Pause | Genau 6:00 ohne Abzug, 6:01 und 6:15 mit 30 Min. Abzug; über 9 Std. 45 Min. |
| Pause | Lücken ab 15 Min. zählen als Pause; ein einzelner Block über 6 Std. braucht die Pause in sich |
| Pause | Dienstbesprechung am Abend, egal in welcher Reihenfolge eingetragen |
| Soll | Angebrochene Wochen am Monatsanfang und -ende; kein Soll vor Beginn und nach Ende der Erfassung |
| Soll | Neue feste Zeiten ändern frühere Monate nicht |
| Übertrag | Über den Jahreswechsel; Korrektur in altem Monat wirkt sofort |
| Urlaub | Nur an Arbeitstagen, die kein Feiertag sind; Vorjahresurlaub zählt nicht für das neue Jahr |
| Datum | Sommerzeitumstellung, Monats- und Jahresende, keine Verschiebung durch Zeitzonen, nur echte Daten |
| Feiertage | Ostern, alle 16 Bundesländer, Buß- und Bettag nur in Sachsen |
| Einträge | Überschneidende Blöcke, Urlaub schließt Arbeit und Krankheit aus, Krankheit erlaubt Arbeit |
| Einträge | Keine Arbeitszeit für Tage nach heute, keine Einträge außerhalb der Beschäftigung |
| Einträge | Unverändertes Speichern schreibt nichts; Eintrag wird nicht gespeichert, wenn der Verlauf nicht geschrieben werden kann |
| Rechte | Mitarbeiterin kann auf keinem Weg Daten anderer lesen oder ändern; Träger nur lesen |
| Rechte | Die letzte aktive Leitung kann nicht deaktiviert werden |
| Anmeldung | Gleiche Antwort bei falschem Passwort, unbekanntem und deaktiviertem Konto; Sperre nach 5 Fehlversuchen |
| Anmeldung | Passwortwechsel beendet andere Sitzungen; Raten des aktuellen Passworts wird ebenfalls gebremst |
| Eingaben | Umlaute in Benutzernamen, egal wie getippt; unbekannte Felder werden abgelehnt |
| Oberfläche | Handy-Breite 390 px ohne waagerechtes Scrollen, auch in der Druckansicht |

**Bewusst nicht abgedeckt (bekannte Grenzen)**

- Nachtschichten über Mitternacht
- Halbe Urlaubstage
- Zugriff von zu Hause (nur Kita-WLAN)
- Verschlüsselte Verbindung (HTTP ohne TLS im WLAN)
- Automatische Datensicherung und automatisches Löschen nach Ablauf der Aufbewahrungsfrist
- Sommerschließzeit lässt sich nur Tag für Tag zurücknehmen

## 7. Notizen und Material

**Eigene Dokumente im Repository**

- `README.md`: Installation, Start, Demodaten, Datensicherung
- `docs/KURZDOKU.md`: Kurzdokumentation für die Abgabe
- `docs/SPEC.md`: technische Spezifikation (Daten, Rechenregeln, API, Sicherheit)
- `docs/DESIGN.md` und `design/`: Gestaltungsregeln und 25 HTML-Entwürfe
- `docs/FRONTEND.md`: Aufbau der Oberfläche
- `docs/DREHBUCH.md`: Drehbuch und Drehliste für das Produktvideo
- `CHANGELOG.md`, `docs/RELEASE.md`: Versionen und Release-Ablauf (Pull Request #15)
- Issues #3–#13 und Pull Requests #1, #2, #14, #15 auf GitHub

**Grundlagen und Quellen**

- Kundengespräch mit der Kita „Sonnenschein“ und Aufgabenstellung LF10a/LF11a
- Eigener Arbeitsplan, Projektstrukturplan und Netzplan
- Arbeitszeitgesetz (ArbZG) § 4 Ruhepausen: https://www.gesetze-im-internet.de/arbzg/__4.html
- Gesetzliche Feiertage der Bundesländer (Feiertagsgesetze der Länder)
- Node.js-Dokumentation (`node:sqlite`, `node:test`): https://nodejs.org/docs/latest/api/
- React: https://react.dev, Vite: https://vite.dev
- Claude (Anthropic) als KI-Werkzeug, siehe Abschnitt 4
- [Team: weitere Quellen, Unterrichtsmaterial, Notizen]

## 8. Was wir beim nächsten Mal anders machen

- Kleine Commits mit klarer Nachricht, `main` immer lauffähig halten, Arbeit nur über Branches und
  Pull Requests
- Tests im selben Schritt wie den Code ändern, und automatische Tests bei jedem Pull Request von
  Anfang an
- Fehler erst verstehen, dann Issue schreiben
- Parallele Arbeit absprechen und offene Pull Requests zuerst zusammenführen
- Dokumentation mit jedem Pull Request aktuell halten
- Früher unter Windows mit Edge testen, also in der echten Umgebung der Kita
