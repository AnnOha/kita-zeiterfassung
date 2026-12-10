# Drehbuch: Produktvideo Arbeitszeiterfassung Kita „Sonnenschein“

Arbeitspaket 1.4.1 (Drehbuch, Alex). Grundlage für 1.4.2 (Video aufnehmen und schneiden, Alex und Daria, 60 Minuten).

- **Länge:** etwa 2:55 Minuten (Ziel 2 bis 3 Minuten)
- **Aufnahme:** Bildschirmaufnahme der App im Browser, dazu eine Sprecherstimme. Zwei kurze Folien (Szene 1, 2, 13, 14).
- **Daten:** nur die erfundenen Testdaten aus `npm run seed`. Konten: `mehmet`, `leitung`, `traeger` (und `anna`, `julia` nur zum Anschauen).
  Das Passwort der Testkonten steht in der Ausgabe von `npm run seed`; es wird im Video nur als Punkte gezeigt und nicht gesprochen.
- **Achtung Namen:** Das Testkonto `anna` ist die erfundene Erzieherin „Anna Lindner“, nicht Anna aus unserem Team.
- **Sprechtempo:** ruhig, etwa 2 Wörter pro Sekunde. Wenn eine Szene zu lang wird, beim Schnitt das Bild strecken, nicht schneller sprechen.

## Drehbuch

Klicks und Beschriftungen stammen aus der Oberfläche (`web/src/`) und den Entwürfen (`design/`). Vor dem Dreh einmal komplett
durchklicken; heißt ein Knopf in der fertigen App anders, im Drehbuch anpassen.

| Nr. | Zeit | Was ist zu sehen (Ansicht, Rolle, Klicks) | Sprechtext (wörtlich) | Einblendung |
|---|---|---|---|---|
| 1 | 0:00–0:10 (10 s) | **Folie** „Titel“: Sonne als Symbol, Schrift „Kita Sonnenschein – Arbeitszeiten“. Keine App. | „Das ist unsere App für die Arbeitszeiten in der Kita Sonnenschein. In knapp drei Minuten zeigen wir, was sie kann.“ | Kita Sonnenschein – Arbeitszeiten einfach erfassen |
| 2 | 0:10–0:28 (18 s) | **Folie** „So ist es heute“: Foto eines selbst ausgefüllten Papier-Stundenzettels mit erfundenem Namen (oder gezeichnetes Symbol), daneben drei Stichpunkte, die nacheinander erscheinen. | „Heute schreibt jede Kollegin ihre Zeiten auf einen Zettel. Die Zettel liegen offen im Büro, also kann jeder die Zeiten von allen sehen. Und am Monatsende rechnet die Leitung Stunden und Minuten von Hand zusammen. Das dauert und es passieren leicht Fehler.“ | 1. Zettel auf Papier<br>2. Jeder sieht alle Zettel<br>3. Von Hand zusammenrechnen |
| 3 | 0:28–0:38 (10 s) | **Anmeldung**, niemand angemeldet. Ins Feld „Benutzername“ `mehmet` tippen, ins Feld „Passwort“ das Testpasswort, auf „Anmelden“ klicken. Es öffnet sich „Mein Monat“ von Mehmet Kaya. | „Jetzt die Lösung. Wir begleiten Mehmet, einen Erzieher, durch seinen Tag. Er meldet sich mit seinem eigenen Konto an.“ | Rolle: Mitarbeiter |
| 4 | 0:38–0:52 (14 s) | **Mein Monat**, Rolle Mitarbeiter (`mehmet`). Maus langsam auf die Karte „Heute, …“ mit den geplanten Zeiten 08:30–16:30. Auf „Wie geplant eintragen“ klicken. Die Karte zeigt „Eingetragen“ mit Haken. Kurz stehen lassen. | „Oben steht der heutige Tag mit Mehmets festen Zeiten. War alles wie geplant, reicht ein einziger Klick auf ‚Wie geplant eintragen‘. Fertig. Die Stunden rechnet die App selbst aus.“ | Ein Klick: „Wie geplant eintragen“ |
| 5 | 0:52–1:06 (14 s) | **Mein Monat**, `mehmet`. In der Heute-Karte auf „Weitere Zeit“ klicken. Im Fenster „Zeit eintragen“: Von `18:00`, Bis `19:30`, Pause leer bzw. 0 lassen, Notiz `Dienstbesprechung`. Auf „Speichern“ klicken. Die Heute-Karte zeigt jetzt zwei Zeiten. | „Am Abend ist noch Dienstbesprechung. Die bucht die App nicht automatisch. Mehmet trägt sie einfach als zweite Zeit am selben Tag ein. So zählt genau das, was wirklich gearbeitet wurde.“ | Dienstbesprechung = zweite Zeit am selben Tag |
| 6 | 1:06–1:16 (10 s) | **Mein Monat**, `mehmet`. Nach unten zur Tagesliste scrollen. Maus auf einen Tag zeigen, bei dem in der Spalte „Pause“ „0:30 autom.“ steht. | „Zur Pause: Erst bei mehr als sechs Stunden gehen dreißig Minuten ab. Wer von acht bis vierzehn Uhr arbeitet, bekommt volle sechs Stunden.“ | Pause: 30 Min. erst bei mehr als 6 Std.<br>08:00–14:00 = 6:00<br>08:00–14:15 = 5:45 |
| 7 | 1:16–1:31 (15 s) | **Mein Monat**, `mehmet`. Auf „Urlaub oder Krank eintragen“ klicken. „Urlaub“ wählen. Von: ein Donnerstag in etwa drei Wochen, Bis: der Dienstag danach (im Kalenderfeld wählen). Auf „Eintragen“ klicken. Meldung „4 Tage Urlaub eingetragen“ zeigen, „Schließen“. Maus kurz auf „Resturlaub“ oben. | „Urlaub trägt Mehmet für mehrere Tage auf einmal ein. Wochenenden und Feiertage lässt die App von selbst weg. Krankheit geht genauso, auch für einen halben Tag. Der Resturlaub stimmt sofort.“ | Urlaub und Krank: mehrere Tage auf einmal |
| 8 | 1:31–1:44 (13 s) | **Mein Monat**, `mehmet`. Nach oben scrollen. Maus nacheinander auf „Übertrag aus …“, „… bisher“, „Neuer Stand“. Danach auf den Hinweis „… fehlt noch“ zeigen. | „Oben sieht Mehmet seinen Stand: den Übertrag aus dem letzten Monat, sein Plus oder Minus in diesem Monat und den neuen Stand. Ein Tag fehlt noch. Der zählt als Minus, bis er eingetragen ist.“ | Übertrag + dieser Monat = neuer Stand |
| 9 | 1:44–1:55 (11 s) | **Mein Monat**, `mehmet`. Auf „Änderungsverlauf“ klicken. Die Liste zeigt neueste Änderungen zuerst; Maus auf eine Zeile „gelöscht“ von Sabine Berger (ggf. mit „‹“ in den Vormonat). Danach oben rechts „Abmelden“. | „Jede Änderung bleibt sichtbar: wer wann etwas eingetragen, geändert oder gelöscht hat. Endgültig gelöscht wird nichts.“ | Änderungsverlauf: wer, wann, vorher, nachher |
| 10 | 1:55–2:08 (13 s) | **Anmeldung**: `leitung` anmelden. Links auf „Team“ klicken. Tabelle mit Ist, Soll, Monat, Stand, Resturlaub, Fehlt. Maus auf die Markierung „1 Tag“ bei Mehmet Kaya in der Spalte „Fehlt“. | „Die Leitung sieht im Team alle auf einen Blick: Soll und Ist, den Stand, den Resturlaub und fehlende Tage. Zusammenrechnen muss sie nichts mehr.“ | Rolle: Leitung |
| 11 | 2:08–2:19 (11 s) | **Personen**, `leitung`. Links auf „Personen“ klicken, bei Julia Sommer auf „Bearbeiten“. Langsam zu „Feste Arbeitszeiten“ scrollen (Mo bis Do 08:00–14:00, Fr frei). Nichts speichern. Danach „Abmelden“. | „Unter Personen legt die Leitung Konten an und stellt feste Zeiten und Urlaubstage ein. Julia zum Beispiel arbeitet nur Montag bis Donnerstag.“ | Arbeitstage und Zeiten je Person einstellbar |
| 12 | 2:19–2:32 (13 s) | **Anmeldung**: `traeger` anmelden. „Team“, auf Anna Lindner klicken. Mit „‹“ einen Monat zurück (abgeschlossener Monat). Hinweis „Nur ansehen und drucken“ kurz zeigen. Auf „Drucken“ klicken; die Druckvorschau „Arbeitszeitnachweis“ zeigen. Danach im Druckfenster „Abbrechen“. | „Der Träger kann alles ansehen und den Monatsnachweis ausdrucken, für die Ablage oder für eine Prüfung. Ändern kann er nichts.“ | Rolle: Träger – nur ansehen und drucken |
| 13 | 2:32–2:45 (13 s) | **Folie** „Datenschutz und Technik“: links drei Zeilen zu den Rollen, rechts ein PC-Symbol mit WLAN-Zeichen. | „Jeder sieht nur, was er sehen darf: Mitarbeitende ihre eigenen Zeiten, Leitung und Träger alle. Die App läuft auf einem PC in der Kita, über das Kita-WLAN. Ohne Cloud und ohne laufende Kosten.“ | Mitarbeiter: nur eigene Zeiten<br>Leitung: alle, auch Personen verwalten<br>Träger: alle ansehen und drucken<br>1 PC im Kita-WLAN, keine laufenden Kosten |
| 14 | 2:45–2:55 (10 s) | **Folie** „Zusammenfassung“, danach Schlussbild mit Namen des Teams. | „Kurz gesagt: eintragen mit einem Klick, rechnen macht die App, und jeder sieht nur seine eigenen Zeiten. Vielen Dank fürs Zuschauen.“ | Ein Klick statt Zettel · Rechnet von selbst · Nur eigene Zeiten<br>Anna, Daria, Alex – WIT3E/C |

## Drehliste (Shot list)

Jede Aufnahme einzeln aufnehmen, Reihenfolge wie unten (spart Ab- und Anmelden). Ton getrennt aufnehmen.

| Aufnahme | Für Szene | Konto | Inhalt | Ca. Länge roh |
|---|---|---|---|---|
| F1 | 1 | – | Folie Titel | 10 s |
| F2 | 2 | – | Folie „So ist es heute“ mit Zettel-Foto, Stichpunkte nacheinander | 20 s |
| A1 | 3 | `mehmet` | Anmelden bis „Mein Monat“ geladen ist | 15 s |
| A2 | 4 | `mehmet` | Heute-Karte, „Wie geplant eintragen“ | 15 s |
| A3 | 5 | `mehmet` | „Weitere Zeit“ 18:00–19:30 „Dienstbesprechung“ | 20 s |
| A4 | 6 | `mehmet` | Tagesliste scrollen, „0:30 autom.“ zeigen | 12 s |
| A5 | 7 | `mehmet` | Urlaub für vier Arbeitstage eintragen, Resturlaub zeigen | 25 s |
| A6 | 8 | `mehmet` | Übertrag, Monat, Neuer Stand, „fehlt noch“ | 15 s |
| A7 | 9 | `mehmet` | Änderungsverlauf, dann Abmelden | 15 s |
| A8 | 10 | `leitung` | Anmelden, Team-Tabelle | 20 s |
| A9 | 11 | `leitung` | Personen, Julia Sommer bearbeiten (nicht speichern), Abmelden | 20 s |
| A10 | 12 | `traeger` | Anmelden, Team, Anna Lindner, Vormonat, Drucken, Vorschau, Abbrechen | 25 s |
| F3 | 13 | – | Folie Datenschutz und Technik | 13 s |
| F4 | 14 | – | Folie Zusammenfassung und Team | 10 s |
| T1 | 1–14 | – | Sprechtext komplett, am Stück, mit kurzen Pausen zwischen den Szenen | 3 min |

## Tipps für die Aufnahme

**Vorbereitung**
- Kurz vor dem Dreh die Testdaten frisch anlegen (`npm run seed -- --reset`), dann die App starten. Nur so ist bei `mehmet` der heutige Tag noch offen.
- An einem Werktag (Montag bis Freitag) drehen, der kein Feiertag ist; sonst gibt es für Mehmet keine Heute-Karte.
- Misslingt eine Aufnahme ab A2, die Testdaten erneut anlegen und ab A1 neu aufnehmen.
- Nach 30 Minuten ohne Aktivität meldet die App ab. Zwischen den Aufnahmen also nicht zu lange Pause machen.
- Nur Testdaten verwenden, nie echte Namen oder echte Zeiten. Auch das Zettel-Foto in Szene 2 mit erfundenem Namen.

**Bildschirm und Browser**
- Eigenes, leeres Browser-Profil oder Gastfenster benutzen: keine Lesezeichen, keine Erweiterungen, kein Verlauf in der Adresszeile. Lesezeichenleiste ausblenden (Strg + Umschalt + B).
- Browserfenster auf 1280 × 720 Pixel, Seitenzoom 125 %, damit die Schrift im Video gut lesbar ist. Alle Aufnahmen mit derselben Größe und demselben Zoom.
- Nur das Browserfenster aufnehmen, nicht den ganzen Bildschirm (keine Taskleiste, keine Uhr, keine Desktop-Symbole).
- Windows-Benachrichtigungen ausschalten („Nicht stören“), Messenger und Mail schließen.
- Maus langsam bewegen und vor jedem Klick kurz stillhalten. Wenn das Aufnahmeprogramm es kann: Mausklicks hervorheben.
- Bildschirmaufnahme z. B. mit OBS Studio oder dem Windows-Snipping-Tool (Aufnahme-Modus).

**Ton**
- Eine Stimme für das ganze Video. Sprechtext getrennt aufnehmen (Aufnahme T1), mit Headset-Mikrofon in einem ruhigen Raum.
- Lieber eine Szene noch einmal sprechen als Versprecher stehen lassen. Zwischen den Szenen zwei Sekunden Pause lassen, das erleichtert den Schnitt.
- Beim Schnitt das Bild an den Ton anpassen: Standbild verlängern oder Wartezeiten herausschneiden.

**Schnitt**
- Einblendungen unten im Bild, ruhige Schrift, jeweils so lange wie der Satz dazu.
- Keine Musik nötig; wenn doch, sehr leise und lizenzfrei.
- Am Ende einmal komplett ansehen: Länge zwischen 2 und 3 Minuten, keine privaten Daten im Bild, Text gut lesbar.

## Wer macht was (laut Arbeitsplan)

| Paket | Wer | Zeit | Aufgabe |
|---|---|---|---|
| 1.4.1 Drehbuch | Alex (C) | 20 Min., Block 2 | Dieses Drehbuch |
| 1.4.2 Video aufnehmen und schneiden | Alex (C) und Daria (B) | 60 Min., Block 4 (Min. 270–330), nach dem Test 1.3.7 | Aufnahme, Ton, Schnitt, Export |
| 1.5.1 Kurzdoku (parallel) | Anna (A) | 30 Min. | Kurzdokumentation; schaut sich vorher kurz Drehbuch und Folien an |
| 1.6.1 Schlusskontrolle | alle | 30 Min. | Fertiges Video gemeinsam ansehen und abgeben |

Vorschlag für die 60 Minuten in 1.4.2:

| Minuten | Alex | Daria |
|---|---|---|
| 0–10 | Folien F1 bis F4 anlegen, Zettel-Foto machen | Testdaten neu anlegen, App starten, Browser einrichten (Profil, Größe, Zoom) |
| 10–35 | klickt die Aufnahmen A1 bis A10 | nimmt den Bildschirm auf, achtet auf Fehler und private Daten |
| 35–45 | spricht den Text (T1) | nimmt den Ton auf |
| 45–60 | prüft Länge und Verständlichkeit | schneidet, setzt die Einblendungen, exportiert das Video (MP4) |
