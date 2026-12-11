# Kurzdokumentation: Arbeitszeiterfassung Kita „Sonnenschein“

LF10a/LF11a · Klasse WIT3E/C · Team: Anna, Daria, Alex · Arbeitspaket 1.5.1 · Stand: 11.12.2026

## 1. Ziel und Ausgangslage

In der Kita „Sonnenschein“ schreiben die Mitarbeiterinnen ihre Arbeitszeiten bisher auf Zettel.
Die Leitung rechnet Plus- und Minusstunden von Hand aus, und alle können alle Zettel sehen. Die
Leitung wünscht sich eine digitale Lösung. Der Träger ist mit den Zetteln zufrieden und möchte
keine Kosten haben. Eine Vorgabe von Träger oder Gesetz zur Form gibt es nicht, bei Prüfungen muss
die Kita die Zeiten aber nachweisen können.

Ziel unseres Projekts: eine einfache App, in der jede Person ihre eigenen Zeiten einträgt und die
Plus/Minus, Übertrag und Urlaub selbst ausrechnet. Sie soll ohne laufende Kosten im Kita-WLAN
laufen, und ein Ausdruck zur Ablage soll weiterhin möglich sein.

Für die Anforderungen nicht wichtig waren aus dem Gespräch der Zahnarztbesuch in Gruppe 2 und der
Anruf vom Bäcker.

## 2. Anforderungen und Umsetzung

[Team: Priorisierung mit unserer Anforderungsliste aus 2a/2b abgleichen und ggf. anpassen.]

| Prio | Anforderung | Umsetzung |
|---|---|---|
| Muss | Anmeldung, jede Person sieht nur eigene Zeiten; Leitung und Träger sehen alle | Rollen `mitarbeiter`, `leitung`, `traeger`; jede Prüfung auf dem Server |
| Muss | Feste Zeiten und frei eingetragene Zeiten erfassen | Feste Zeiten je Person und Wochentag; „Wie geplant eintragen“ übernimmt sie mit einem Klick, „Andere Zeit“ für abweichende Zeiten |
| Muss | Automatisch rechnen in Stunden:Minuten mit Plus/Minus und Übertrag | Rechenregeln in `server/calc/`, siehe Abschnitt 6 |
| Muss | Urlaub, Krankheit, Feiertage | Abwesenheiten über Zeitraum buchbar; gesetzliche Feiertage aller 16 Bundesländer (eingestellt: Niedersachsen) |
| Muss | Keine laufenden Kosten | Läuft auf einem vorhandenen PC, nur freie Software |
| Soll | Änderungen bleiben sichtbar | Änderungsverlauf mit Zeitpunkt, Person, vorher/nachher; nichts wird endgültig gelöscht |
| Soll | Ausdruck zur Ablage | Arbeitszeitnachweis je Monat auf A4 mit Unterschriftsfeldern; Team-Übersicht druckbar |
| Soll | Arbeitstage und Zeiten je Person einstellbar | Feste Zeiten je Wochentag mit „gilt ab“; frühere Monate bleiben unverändert |
| Soll | Urlaubskonto | Anspruch je Person, genommen, geplant, Rest im Kalenderjahr |
| Soll | Einfache Bedienung, auch am Handy | Oberfläche für Handy und PC, große Knöpfe, Hinweis auf fehlende Tage |
| Kann | Sommerschließzeit für alle buchen | Leitung bucht einen Zeitraum als Urlaub für alle aktiven Personen |
| Kann | Eintragen von zu Hause | Nicht umgesetzt (siehe Abschnitt 3 und 9) |

[Screenshot Mein Monat]

[Screenshot Zeit eintragen]

[Screenshot Team-Übersicht]

[Screenshot Änderungsverlauf]

[Screenshot Arbeitszeitnachweis (Druck)]

## 3. Entscheidungen und Annahmen

Widersprüche aus dem Kundengespräch und unsere Entscheidung (aus dem Arbeitsplan):

| Widerspruch | Entscheidung | In der App |
|---|---|---|
| Dienstbesprechung jeden Mittwochabend oder alle 2 Wochen | Keine automatische Buchung, es zählt die eingetragene Zeit | Mehrere Zeitblöcke pro Tag möglich |
| Pause „nach 6 Stunden“, aber 8–14 Uhr ohne Pause | 30 Minuten Pause erst bei mehr als 6 Stunden | 08:00–14:00 bleibt 6:00 |
| Alle haben 5-Tage-Woche, aber eine Kollegin arbeitet Mo–Do | Arbeitstage und Zeiten je Person einstellbar | Feste Zeiten je Wochentag |
| Keine Vorgabe, aber Nachweis bei Prüfungen | Zeiten aufbewahren, Pausenregel beachten | Kein endgültiges Löschen, Verlauf |
| Träger will keine Kosten, Leitung will digital | Lösung ohne laufende Kosten, Ausdruck bleibt möglich | Eigener PC, Druckansicht |
| Heute sehen alle alle Zettel | Anmeldung mit Rollen | Rechte auf dem Server geprüft |

Offene Fragen und unsere vorläufigen Annahmen:

| Offene Frage | Annahme | In der App |
|---|---|---|
| Wie zählt die zweiwöchige Sommerschließzeit? | Wie Urlaub, mit Tagessoll | Leitung bucht den Zeitraum für alle als Urlaub |
| Wie lange und in welcher Form aufbewahren? | Mindestens 2 Jahre, Ausdruck oder PDF | Nichts wird gelöscht; PDF über „Drucken“ → „Als PDF speichern“ im Browser |
| Wie hoch ist der Urlaubsanspruch? | 30 Tage bei 5-Tage-Woche, je Person änderbar | Vorschlag 30 × Arbeitstage / 5, änderbar |
| Wie zählen angebrochene Wochen am Monatsanfang? | Soll je Arbeitstag, der im Monat liegt | Monatssoll = Summe der Tagessolls im Monat |
| Eintragen von zu Hause ohne Cloud und Budget? | Erste Version nur im Kita-WLAN | Server nur im lokalen Netz erreichbar |

Diese Annahmen müssen noch mit der Kita bestätigt werden.

## 4. Technikwahl

| Teil | Wahl | Begründung |
|---|---|---|
| Server | Node.js ab Version 24, nur eingebaute Module | Kostenlos, keine fremden Pakete auf dem Server, läuft unter Windows |
| Datenbank | SQLite (`node:sqlite`), eine Datei `data/kita.db` | Kein eigener Datenbankserver, Sicherung durch Kopieren der Datei |
| Oberfläche | React, gebaut mit Vite | Im Browser auf Handy und PC, keine App-Installation nötig |
| Betrieb | Ein PC in der Kita, Zugriff über das Kita-WLAN | Keine Cloud, keine laufenden Kosten, funktioniert ohne Internet |

Die Oberfläche lädt nichts aus dem Internet (keine Web-Fonts, kein CDN). Eine Cloud-Lösung haben wir
nicht gewählt, weil sie laufende Kosten hätte und Arbeitszeiten personenbezogene Daten sind, die
dann außerhalb der Kita lägen.

## 5. Datenmodell (kurz)

| Tabelle | Inhalt |
|---|---|
| `users` | Benutzername, Name, Rolle, Passwort-Hash, aktiv, Urlaubstage pro Jahr, Beginn der Erfassung, Stundenstand zu Beginn, Enddatum bei Deaktivierung |
| `schedules` | Feste Zeiten je Person und Wochentag mit `valid_from`; pro Datum gilt die jüngste Regelung |
| `entries` | Einträge: Datum, Typ (`work`, `vacation`, `sick`), Beginn, Ende, Pause, Notiz, `deleted_at` |
| `audit_log` | Jede Änderung an `entries`: Zeitpunkt, wer, für wen, Aktion, Zustand vorher und nachher |
| `sessions` | Angemeldete Sitzungen (nur Hash des Tokens) |

Zeiten werden intern als ganze Minuten gerechnet. Salden und Überträge werden nicht gespeichert,
sondern bei jeder Anfrage aus den Einträgen berechnet. Eine Korrektur in einem alten Monat wirkt
dadurch sofort auf alle späteren Überträge.

## 6. Rechenregeln mit Beispielen

- **Tagessoll** = feste Zeit des Wochentags minus Pausenregel. Vor dem Beginn der Erfassung ist das
  Soll 0.
- **Pausenregel**: 30 Minuten werden erst bei *mehr als* 6 Stunden abgezogen. Eine eingetragene
  Pause wird angerechnet. Lücken zwischen Zeitblöcken ab 15 Minuten zählen als Pause. Ein einzelner
  Block über 6 Stunden braucht seine Pause aber in sich selbst; die Lücke vor einem Abendtermin
  ersetzt sie nicht.
- **Angerechnete Zeit**: Urlaub = Soll; Krank = Soll oder gearbeitete Zeit, je nachdem was größer
  ist; Feiertag = Soll plus gearbeitete Zeit; sonst gearbeitete Zeit.
- **Saldo des Tages** = angerechnet − Soll. Ein Tag zählt, wenn er vor heute liegt, oder heute ist
  und schon einen Eintrag hat. Ein vergangener Arbeitstag ohne Eintrag zählt also als Minus.
- **Übertrag** = Stundenstand zu Beginn + Summe aller gezählten Tagessalden bis zum Monatsanfang.

Die folgenden Beispiele haben wir von Hand gerechnet und mit dem Code (`server/calc/`) und den
Tests (`test/day.test.js`, `test/month.test.js`) verglichen. Die Ergebnisse stimmen überein.

**Beispiel 1: Grenze der Pausenregel (6:00 gegen 6:15)**

| Eingetragen | Anwesend | Abzug | Gearbeitet |
|---|---|---|---|
| 08:00–14:00, Pause 0 | 6:00 | 0:00 (nicht mehr als 6 Std.) | 6:00 |
| 08:00–14:15, Pause 0 | 6:15 | 0:30 | 5:45 |
| 08:00–14:15, Pause 15 Min. | 6:00 | 0:00 | 6:00 |

Wer 15 Minuten länger bleibt und keine Pause einträgt, hat also 15 Minuten *weniger* angerechnet.
Das folgt aus der Regel „30 Minuten bei mehr als 6 Stunden“. Wer die tatsächliche Pause einträgt,
bekommt die richtige Zeit.

**Beispiel 2: Geteilter Tag mit Dienstbesprechung am Abend**

Feste Zeit 08:00–16:30, Tagessoll: 8:30 − 0:30 = 8:00.

| Eingetragen | Brutto | Abzug | Gearbeitet | Saldo |
|---|---|---|---|---|
| 08:00–16:30 ohne Pause und 19:00–20:30 | 8:30 + 1:30 = 10:00 | 0:30 | 9:30 | +1:30 |
| 08:00–16:30 mit Pause 30 Min. und 19:00–20:30 | 10:00 | 0:30 eingetragen, kein Abzug | 9:30 | +1:30 |

Im ersten Fall ist der Vormittagsblock (8:30) länger als 6 Stunden, deshalb werden 30 Minuten
abgezogen, obwohl zwischen 16:30 und 19:00 eine lange Lücke liegt.

Anderer Fall, Person mit fester Zeit 08:00–14:00 (Soll 6:00): 08:00–14:00 und 18:00–19:30. Kein
Block ist länger als 6 Stunden. Zusammen sind es 7:30, also mehr als 6 Stunden, aber die Lücke von
14:00 bis 18:00 (4 Stunden) gilt als Pause. Kein Abzug, gearbeitet 7:30, Saldo +1:30.

**Beispiel 3: Übertrag**

Feste Zeit Mo–Fr 08:00–16:30 (Soll 8:00), Beginn der Erfassung Montag 23.02.2026, Stundenstand zu
Beginn +1:40.

| Tag | Eintrag | Angerechnet | Saldo |
|---|---|---|---|
| Mo 23.02. | 08:00–17:30, Pause 30 Min. | 9:00 | +1:00 |
| Di 24.02. | 08:00–14:00 | 6:00 | −2:00 |
| Mi 25.02. | Urlaub | 8:00 | 0:00 |
| Do 26.02. | Krank | 8:00 | 0:00 |
| Fr 27.02. | kein Eintrag | 0:00 | −8:00 |

Übertrag in den März: +1:40 + 1:00 − 2:00 − 8:00 = **−7:20**. Die App liefert −440 Minuten, also
−7:20. Wird der 27.02. nachgetragen, ändert sich der Übertrag sofort.

## 7. Rollen und Datenschutz

| Rolle | Eigene Zeiten | Zeiten anderer | Personen verwalten |
|---|---|---|---|
| Mitarbeiter/in | sehen, eintragen, ändern | nichts | nein |
| Leitung | sehen, eintragen, ändern | sehen, ändern | ja |
| Träger | erfasst keine | nur sehen und drucken | nein |

- Die Rechte werden bei jeder Anfrage auf dem Server geprüft, nicht nur in der Oberfläche.
- Jede Änderung an einem Eintrag wird mit Zeitpunkt, handelnder Person und Zustand vorher und
  nachher im Änderungsverlauf gespeichert. Ändert die Leitung Zeiten einer Mitarbeiterin, steht ihr
  Name im Verlauf.
- Einträge werden nur als gelöscht markiert, Konten nur deaktiviert. Damit bleiben die Daten
  mindestens 2 Jahre (und länger) erhalten.
- Passwörter werden nur als Hash (scrypt) gespeichert. Nach 30 Minuten ohne Aktivität wird
  automatisch abgemeldet, weil PCs gemeinsam genutzt werden. Nach 5 Fehlversuchen ist die Anmeldung
  für diesen Benutzernamen 60 Sekunden gesperrt.
- Die Daten verlassen die Kita nicht.

## 8. Tests

Automatische Tests mit `node --test` (Befehl `npm test`). Letzter Lauf am 11.12.2026 mit Node.js
24.24.0: **93 Tests, davon 86 bestanden und 7 fehlgeschlagen.** Die 7 Fehler kommen aus Änderungen,
die beim Umbau auf React noch nicht fertig sind (Code und Tests passen dort noch nicht zusammen):

| Test | Was nicht stimmt |
|---|---|
| `auth.test.js`: Anmeldung setzt geschütztes Cookie | Antwort enthält zusätzlich `endDate` |
| `entries.test.js`: Sommerschließzeit für alle | Ein Tag mit eingetragener Arbeitszeit wird nicht übersprungen |
| `entries.test.js`: Monat und Übersicht | Übersicht enthält zusätzlich `active` |
| `entries.test.js`: Deaktivierte bleiben in der Übersicht | Deaktivierte Person fehlt in der Übersicht |
| `entries.test.js`: Kein Soll nach dem Deaktivieren | Soll nach dem Enddatum ist nicht 0 |
| `entries.test.js`: Fehler nennen das Feld | Feld `start` wird nicht genannt |
| `scripts.test.js`: `npm run seed` | Datenbank ist im Test schon geschlossen |

| Datei | Was geprüft wird |
|---|---|
| `day.test.js` | Pausenregel, Grenze 6:00/6:01/6:15, Lücken, geteilte Tage, angerechnete Zeit, Status eines Tages |
| `month.test.js` | Monatssoll bei angebrochenen Wochen, Beginn der Erfassung, neue Arbeitszeiten, Übertrag, Urlaubstage |
| `holidays.test.js`, `dates.test.js` | Ostern, Feiertage der 16 Bundesländer, Datumsrechnung über Monats- und Jahresgrenzen |
| `entries.test.js` | Eingabeprüfungen, Überschneidungen, Urlaub/Krank/Arbeit am selben Tag, Änderungsverlauf, Sommerschließzeit, Deaktivieren |
| `auth.test.js`, `authorization.test.js` | Anmeldung, Sperre, Sitzungsablauf, Rechte der drei Rollen |
| `scripts.test.js`, `static.test.js` | `npm run seed`, `npm run setup`, Auslieferung der Oberfläche |
| `web/*.test.js` | Zeit- und Datumsformate der Oberfläche |

Die Oberfläche wird zusätzlich im Browser getestet (`npm run test:e2e`, 31 Abläufe in
`test/e2e/specs/`: Tag eintragen, Zeitblöcke und Verlauf, Abwesenheiten, Rechte der Rollen,
Leitung, Konto und Sitzung, Konsolenfehler und Handy-Breite). Vorgesehen ist Microsoft Edge unter
Windows. Letzter Lauf am 11.12.2026 mit Chromium unter Linux: **31 Abläufe, 20 bestanden,
11 fehlgeschlagen.** Die Fehler liegen alle in Teilen der React-Oberfläche, die noch fehlen: der
Knopf „Abmelden“ ist auf schmalen Bildschirmen nicht zu finden, und bei „Feste Arbeitszeiten“
(„Gilt ab“), „Passwort ändern“, „Deaktivieren“ und im Dialog zur Sommerschließzeit fehlen Felder
oder Knöpfe.

Manueller Test mit den Demodaten (`npm run seed`): [Team: Ablauf und Ergebnis des Tests aus 1.3.7
eintragen, z. B. welche Rolle welche Schritte durchgespielt hat und welche Fehler gefunden und
behoben wurden.]

## 9. Bekannte Grenzen

- Verbindung im WLAN über HTTP ohne Verschlüsselung (kein TLS). Wer im selben WLAN mithört, könnte
  Daten mitlesen. Das Kita-WLAN muss deshalb mit Passwort geschützt sein.
- Kein Zugriff von zu Hause, nur im Kita-WLAN.
- Passwort der Leitung vergessen: Zurücksetzen nur direkt am Server-PC
  (`npm run setup -- --reset-password <benutzername>`). Passwörter anderer Personen setzt die Leitung
  in der App neu.
- Die Datensicherung muss von Hand gemacht werden (Datei kopieren). Fällt der PC ohne Sicherung aus,
  sind die Daten weg.
- Daten werden nach Ablauf der Aufbewahrungsfrist nicht automatisch gelöscht.
- Keine Nachtschichten (Ende muss nach Beginn am selben Tag liegen), keine halben Urlaubstage.
- Der Änderungsverlauf erfasst Einträge, aber keine Änderungen an Konten und festen Zeiten.
- Die Sommerschließzeit lässt sich nur Tag für Tag zurücknehmen.

## 10. Abweichungen vom Plan

Was sich am Code ablesen lässt:

- **Oberfläche zweimal gebaut.** Die erste Oberfläche war ohne Framework (reines JavaScript). Danach
  haben wir sie mit React und Vite neu gebaut. Die alte Oberfläche wird nicht mehr verwendet und ist
  entfernt.
- **Umbau noch nicht fertig.** Zum Stand 11.12.2026 fehlen in der React-Oberfläche noch einige
  Teile (Abmelden auf dem Handy, Gilt-ab-Datum der festen Zeiten, Passwort ändern, Deaktivieren,
  Dialog zur Sommerschließzeit). 7 von 93 automatischen Tests und 11 von 31 Browser-Tests schlagen
  deshalb fehl (siehe Abschnitt 8).
- **Über den Plan hinaus:** Sommerschließzeit für alle, Team-Übersicht mit Ausdruck, Feiertage aller
  16 Bundesländer, automatische Browser-Tests.
- **Nicht umgesetzt:** Eintragen von zu Hause (Kann-Anforderung, siehe Abschnitt 9).

Was nur das Team weiß, bitte ergänzen:

- Zeitbedarf je Arbeitspaket: geplant laut Arbeitsplan / tatsächlich: [ ]
- Meilensteine M1, M2, M3 erreicht am: [ ] / [ ] / [ ]
- Muss-Anforderungen zu M2 fertig und getestet: [ja / nein, was fehlte]
- Änderungen an Zuständigkeiten: [ ]
- Wurde der Puffer (Reserve, Hausarbeit) gebraucht? [ ]

## 11. KI-Einsatz

Die App (Server, Oberfläche, Tests), die Gestaltung und die Entwürfe dieser Dokumentation und der
README wurden mit Claude (KI, Anthropic) erstellt. Auch der Entwurf des Arbeitsplans,
Projektstrukturplans und Netzplans entstand mit Claude. Die Aktualisierung dieser Dokumentation am
11.12.2026 (Testzahlen in Abschnitt 8, Abschnitt 10) wurde ebenfalls mit Claude gemacht. Die Testzahlen in Abschnitt 8 stammen aus echten Testläufen, nicht
aus Schätzungen.

Vom Team geprüft bzw. geändert:

- [ ]
- [ ]
- [ ]

[Team: z. B. welche Rechenbeispiele wir selbst nachgerechnet haben, welche Annahmen wir geändert
haben, welche Fehler wir beim Testen gefunden haben, welche Texte wir umformuliert haben.]
