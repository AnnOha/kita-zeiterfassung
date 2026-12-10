# Gestaltung: Arbeitszeiten Kita „Sonnenschein“

Vorlage für die echte Oberfläche. Die Entwürfe liegen in `design/` (Einstieg: `design/index.html`),
alle Stile in `public/css/app.css`. Bei Widersprüchen gilt `docs/SPEC.md`.

## 1. Grundsätze

- **Der Stundenzettel, digital.** Ein weißes Blatt auf grauem Tisch. Linien statt Karten, keine Schatten.
  Summen wie im Kassenbuch: die Endsumme ist doppelt unterstrichen.
- **Drei Stifte.** Blau = anklickbar. Rot = fehlt, Minus, löschen. Textmarker = heute oder geändert.
  Mehr Farben gibt es nicht. Rot nie allein: immer auch Wort oder Vorzeichen.
- **Schrift.** Bahnschrift (DIN, auf jedem Windows) für Überschriften und Zahlen, Segoe UI bzw.
  Systemschrift für Text. Zahlen immer tabellarisch und rechtsbündig.
- **Einfach.** Eine blaue Hauptaktion je Bereich. Knöpfe heißen wie das, was passiert. Keine Icons,
  keine Menüs zum Aufklappen, keine Anrede (weder „du“ noch „Sie“).

## 2. Technik

- Keine `style`-Attribute, keine `<style>`-Blöcke (CSP). Zustände über Klassen, `hidden`, `aria-*`.
- Nutzertexte nur mit `textContent` einsetzen.
- Umbruch bei `56rem` (nur Bildschirm). Darunter werden Tabellen zu Blöcken. Dafür nötig:
  `data-label` an den Zellen wie in den Entwürfen, und **leere Zellen wirklich leer** (kein Leerzeichen),
  weil das CSS `td:empty` ausblendet.
- Farben, Abstände, Schriftgrößen sind Variablen in `:root`.
- Nur für die Entwürfe: `.statusbar--static`, `.timesheet--preview`, offene Dialoge mit `open`.

## 3. Seitenrahmen

```
header.app-header
  div.app-header__bar
    p.brand            „Kita Sonnenschein“ <span>Arbeitszeiten</span>
    div.whoami         span.whoami__name (+ span.whoami__role) · button.btn.btn--small „Abmelden“
  nav.tabs             a.tabs__item, aktiv: aria-current="page"
main.sheet             genau ein Blatt je Ansicht
```

| Rolle | Register | Startansicht |
|---|---|---|
| mitarbeiter | Mein Monat · Passwort | Mein Monat |
| leitung | Mein Monat · Team · Personen · Passwort | Mein Monat |
| traeger | Team · Passwort | Team |

Der angemeldete Name steht immer oben (gemeinsamer PC). Die Rolle wird nur bei Leitung und Träger genannt.

Formate: Dauer `7:30` · Saldo `+0:15`, `−0:45` (Zeichen U+2212), `0:00` · Zeitraum `08:00–16:00`
(Halbgeviertstrich) · Tabellenzeile `Mo 07.` · Verweise `Mo 07.12.` · Dialogkopf
`Montag, 7. Dezember 2026` · Salden mit `.negative` bzw. `.zero`.

## 4. Mein Monat (`mein-monat.html`, `monat-ansehen.html`)

Reihenfolge im `main.sheet.no-print`:

1. `.viewing` (nur bei fremdem Monat)
2. `.page-head`: `p.page-head__who`, `h1` „Dezember 2026“, `nav.monthnav`, `dl.ledger`
3. `section.today`
4. `p.notice.notice--missing`
5. `.toolbar`: „Urlaub oder Krank eintragen“, „Drucken“, Link `.toolbar__end` „Änderungsverlauf“
6. `table.days`, danach `p.legend`

Daneben (Geschwister von `main`) immer `section.timesheet` für den Druck, siehe 7.

**Kontostand `dl.ledger`**

| Zeile | Feld aus `Month` |
|---|---|
| Übertrag aus {Vormonat} | `carryInMin` |
| {Monat} bisher (vergangene Monate: nur {Monat}) | `totals.balanceMin` |
| `.ledger__total` Neuer Stand | `carryOutMin` |
| `.ledger__vacation` Resturlaub {Jahr} | `vacation.remaining` + „Tag/Tage“ |
| `.ledger__detail` | „Anspruch 30, genommen 23, geplant 5“ |

**Heute-Streifen `section.today`**: nur im eigenen, laufenden Monat.
Status `open`: „Geplant 08:00–16:00“, „Wie geplant“ (blau), „Andere Zeit“.
Status `worked`: „Eingetragen: 07:55–16:10“, „Ändern“ (bei mehreren Blöcken stattdessen Link
„Zur heutigen Zeile“). Sonst weglassen.

**Fehlende Tage**: alle Tage mit `status: "missing"`, jeder als Link auf `#d-YYYY-MM-DD`.
Mehr als 5: die ersten 5, dann „und 3 weitere“. Keine fehlenden Tage: Hinweis weglassen.

**Tabelle `table.days`**

Zeile: `tr.day.day--{status}`, `id="d-YYYY-MM-DD"`, dazu `.is-weekend`, `.is-week-start` (Montag),
`.is-today`. Immer alle acht Zellen:

| Zelle | Inhalt |
|---|---|
| `th.c-date` | `span.day__wd`, `span.day__num`, heute zusätzlich `span.day__tag` „heute“ |
| `td.c-plan` | `scheduled.start–end`; leer ohne Plan und bei `before-start` |
| `td.c-entry` | siehe unten |
| `td.c-break` | Summe `breakMin` + `autoBreakMin`, wenn > 0; bei `autoBreakMin > 0` `span.auto` „autom.“ |
| `td.c-actual` | Spalte „Ist“ = **`creditedMin`** (nicht `workedMin`, sonst geht Ist − Soll nicht auf) |
| `td.c-target` | `targetMin`, wenn > 0 |
| `td.c-balance` | `balanceMin` |
| `td.c-add` | `button.link-btn` „+ Zeit“ |

`c-actual` und `c-balance` nur, wenn `balanceMin !== null` und `targetMin` oder `creditedMin` > 0.

| `status` | `c-entry` | „+ Zeit“ |
|---|---|---|
| `before-start` | `span.muted` „vor Beginn“ | nein |
| `holiday` | `span.stamp` „Feiertag“ + Name, darunter Arbeitsblöcke | ja |
| `vacation` | `span.stamp` „Urlaub“ + „Löschen“ | nein |
| `sick` | `span.stamp` „Krank“ + „Löschen“, darunter Arbeitsblöcke | ja |
| `worked` | Arbeitsblöcke | ja |
| `free` | `span.muted` „frei“ | ja |
| `missing` | `div.quick`: `span.day__missing` „fehlt“, `button.btn.btn--small` „Wie geplant“, „Andere Zeit“ | nein |
| `open`, heute | `div.quick`: „Wie geplant“, „Andere Zeit“ | nein |
| `open`, später | leer | ja |

Block: `ul.blocks > li.block` mit `span.block__time`, `button.link-btn` „Ändern“, optional
`span.block__note`. Knöpfe in der Tabelle brauchen ein `aria-label` mit Datum (siehe Entwurf).

Fuß: `tr.days__total` „Summe bisher“ bzw. „Summe November“ (`totals.creditedMin`, `targetMin`,
`balanceMin`; in künftigen Monaten weglassen) und `tr.days__planned` „Soll für den ganzen Monat“
(`totals.plannedTargetMin`).

**Fremder Monat** (`.viewing` mit „‹ Zurück zum Team“, kein Heute-Streifen):

- Leitung: „**Monat von {Name}.** Änderungen werden mit dem eigenen Namen gespeichert.“ Alles bedienbar.
- Träger: „**Monat von {Name}.** Nur ansehen und drucken.“ Keine Knöpfe in der Tabelle,
  in der Werkzeugleiste nur „Drucken“ (blau) und „Änderungsverlauf“.

**Verhalten**

- „Wie geplant“: `POST entries` mit Planzeiten, `breakMin: 0`, `note: ""`. Ohne Rückfrage. Danach
  Statuszeile mit „Rückgängig“ (`DELETE` des neuen Eintrags).
- „Andere Zeit“ / „+ Zeit“: Dialog „Zeit eintragen“. Von/Bis mit Planzeit vorbelegen, wenn der Tag
  noch keinen Arbeitsblock hat, sonst leer.
- „Ändern“: Dialog „Zeit ändern“. Kein Datumsfeld; `PUT` mit dem Datum des Eintrags.
- Urlaub/Krank: „Von“ mit heute vorbelegen, „Bis“ folgt „Von“. Wenn `skipped` nicht leer ist,
  Ergebnisdialog; sonst Statuszeile.
- Nach jeder Änderung Monat neu laden, Scrollposition halten, Fokus zurück in die Zeile.

**Statuszeile**: ein dauerhaft vorhandener Container mit `role="status"`, in den bei Bedarf
`div.statusbar` (`<p>` + optional `button.link-btn`) eingesetzt wird. Mindestens 10 Sekunden stehen
lassen. Fehler ohne Formular (z. B. bei „Wie geplant“) ebenfalls hier, ohne „Rückgängig“.

## 5. Dialoge (`zustaende.html`)

`dialog.dialog > form` mit `.dialog__head` (`h2`, `p.dialog__date`), `.dialog__body`,
`.dialog__actions`. Mit `showModal()` öffnen; am Handy liegt der Dialog unten. Hauptknopf zuerst,
„Eintrag löschen“ als `.link-btn.link-btn--danger.dialog__delete`. Servertext (`error`) in
`p.form-error[role="alert"]`, betroffenes Feld `aria-invalid="true"`. Während des Speicherns Knopf
`disabled`. Rückfragen nur beim Löschen, Deaktivieren und bei „Für alle eintragen“.

Formularbausteine: `.field` (Label, Eingabe, `.hint`), `.field--short`, `.field-row` (Von/Bis),
`fieldset.choice > .choice__options > label` (Urlaub/Krank), `.form-actions`.

## 6. Weitere Ansichten

**Anmeldung**: `main.login` mit `.login__head`, ohne Kopfzeile.

**Änderungsverlauf**: `table.list.list--stack.history`, Reihenfolge wie von der API. Spalten:
Geändert am (`10.12. 07:14`, anderes Jahr mit Jahreszahl) · Von wem · Für den Tag · Was · Vorher · Nachher.
Was: `create` „neu eingetragen“, `update` „geändert“, `delete` „gelöscht“ (`.history__action--delete`).
Bei `update` die abweichenden Teile in `strong.changed`. Leerer Zustand: „–“ und Klasse `.is-none`
(am Handy ausgeblendet). Notiz in `span.history__note`.

**Team**: `table.list.list--stack`: Name (Link zum Monat) · Ist (`creditedMin`) · Soll (`targetMin`) ·
{Monat} +/− (`balanceMin`) · Stand gesamt (`carryOutMin`) · Resturlaub · Fehlt („nichts“ als `.muted`,
sonst `span.flag` „1 Tag“ / „2 Tage“). Im laufenden Monat `p.page-head__note`.
`p.print-only` „Kita Sonnenschein, Stand TT.MM.JJJJ“.

**Personen**: `table.list.list--stack`; deaktivierte zuletzt, `tr.is-inactive` + `span.tag`
„deaktiviert“. Beim Träger bleiben Urlaub und Beginn leer. Darunter `section.section`
„Sommerschließzeit“; vor dem Senden Rückfrage mit Zeitraum und Anzahl Personen. Ergebnis wie bei
Urlaub, übersprungene Tage mit Namen (aus `userId`) nennen.

**Person anlegen / bearbeiten**: Abschnitte `section.form-section` (links Titel, rechts Felder).

- Bearbeiten hat zwei getrennte Speichern-Knöpfe: Person (`PATCH`) und Arbeitszeiten (`PUT schedule`
  mit „Gilt ab“, vorbelegt mit dem nächsten Monatsersten). Anlegen hat nur „Person anlegen“ (`POST`).
- Wochentabelle `table.week`: immer alle 7 Tage senden, leere Felder als `null`. Soll je Tag und
  Wochensoll beim Tippen neu rechnen.
- „Stundenstand bei Beginn“ als `H:MM` mit optionalem Minus eingeben, in Minuten umrechnen.
- Vorschlag Urlaubstage: `Math.round(30 * Arbeitstage / 5)`.
- Rolle Träger: Abschnitte Stundenkonto und Arbeitszeiten ausblenden.
- Bei deaktivierten Konten heißt der Abschnitt „Konto aktivieren“, Knopf „Wieder aktivieren“.

**Passwort**: Wiederholung im Browser prüfen. Nach 204 `GET /api/me`; bei 401 zur Anmeldung mit
„Passwort geändert. Bitte mit dem neuen Passwort anmelden.“, sonst „Passwort geändert.“

## 7. Ausdruck „Arbeitszeitnachweis“ (`druck.html`)

„Drucken“ ruft `window.print()`. Am Bildschirm ist `section.timesheet` unsichtbar, im Druck ersetzt
es `main.no-print`. Aufbau genau wie im Entwurf: `.timesheet__head` (mit `dl.timesheet__fields`),
Tabelle, `.timesheet__totals`, `.timesheet__signatures`, `p.timesheet__foot`.

- Eine Zeile je Tag; mehrere Blöcke mit Komma in einer Zelle.
- Spalte Arbeitszeit: `vacation` „Urlaub“ · `sick` „Krank“ oder „08:00–10:30, krank“ · `holiday`
  „Feiertag“ (oder die Blöcke) · `missing` „fehlt“.
- Anmerkung: Feiertagsname und Notizen.
- `tr.is-off` für Wochenende, Feiertag, frei; `tr.is-week-start` für Montag.
- Läuft der Monat noch: `p.timesheet__open` und „bisher“ statt Monatsname in den Summen.
- Urlaubs- und Krankheitstage: Tage dieses Status mit `targetMin > 0`.

Ein normaler Monat passt auf eine A4-Seite; viele lange Notizen ergeben eine zweite.

## 8. Wortlaut

**Knöpfe**: Anmelden · Abmelden · Wie geplant · Andere Zeit · + Zeit · Ändern · Löschen · Speichern ·
Abbrechen · Eintrag löschen · Eintragen · Schließen · Rückgängig · Urlaub oder Krank eintragen ·
Drucken · Person anlegen · Bearbeiten · Deaktivieren · Wieder aktivieren · Arbeitszeiten speichern ·
Für alle eintragen · Passwort ändern · ‹ November / Januar ›

**Felder**: Benutzername · Passwort · Von · Bis · Pause in Minuten · Notiz (freiwillig) · Was? ·
Vor- und Nachname · Rolle · Startpasswort / Neues Passwort · Beginn · Stundenstand bei Beginn ·
Urlaubstage pro Jahr · Gilt ab · Bisheriges Passwort · Neues Passwort noch einmal

**Rollen**: Mitarbeiter/in · Leitung · Träger

**Meldungen**

| Anlass | Text |
|---|---|
| Wie geplant | „Di 08.12. eingetragen: 08:00–16:00“ + Rückgängig |
| gespeichert / gelöscht | „Gespeichert.“ / „Gelöscht.“ |
| Abwesenheit | „4 Tage Urlaub eingetragen.“ / „2 Krankheitstage eingetragen.“ (Einzahl beachten) |
| nichts einzutragen (`created: 0`, nichts übersprungen) | „In diesem Zeitraum liegt kein Arbeitstag.“ |
| 1 Tag fehlt | „Di 08.12. fehlt noch. Der Tag zählt als Minus, bis er eingetragen ist.“ |
| mehrere fehlen | „Mo 07.12., Di 08.12. fehlen noch. Diese Tage zählen als Minus, bis sie eingetragen sind.“ |
| 401 nach Ablauf | „Aus Sicherheitsgründen abgemeldet, weil 30 Minuten nichts passiert ist.“ |
| Server nicht erreichbar | „Keine Verbindung zum Kita-PC. Ist das Handy im Kita-WLAN?“ |
| Passwörter verschieden | „Die beiden neuen Passwörter sind nicht gleich.“ |
| Laden | „Wird geladen …“ |

Fehlertexte vom Server (z. B. „Benutzername oder Passwort stimmt nicht.“, „Zu viele Versuche. Bitte
60 Sekunden warten.“, „Das Ende muss nach dem Beginn liegen.“) werden unverändert angezeigt.

**Leere Zustände** (`.empty`): „Im Januar 2027 wurde noch nichts geändert.“ ·
„{Name} hat am TT.MM.JJJJ angefangen. Davor gibt es keine Zeiten.“ · „Noch keine Personen angelegt.“

**Rückfragen**

| Titel | Text | Knöpfe |
|---|---|---|
| Zeit löschen? | „Mittwoch, 9. Dezember, 07:30–15:45“ · „Die Änderung bleibt im Änderungsverlauf sichtbar.“ | Löschen (rot), Abbrechen |
| Urlaub löschen? / Krank löschen? | Datum · gleicher Satz | Löschen (rot), Abbrechen |
| Für alle Urlaub eintragen? | „2. bis 20. August 2027, für 6 Personen.“ · „Zurücknehmen geht nur einzeln, Tag für Tag.“ | Für alle eintragen, Abbrechen |
| {Name} deaktivieren? | „Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert. Das Konto lässt sich wieder aktivieren.“ | Deaktivieren (rot), Abbrechen |

## 9. Annahmen zur Spezifikation (mit dem Server abgleichen)

- `totals.targetMin`, `creditedMin`, `balanceMin` zählen nur die gezählten Tage (SPEC 5.6).
- `vacation.remaining` = Anspruch − genommen − geplant.
- Beim Anlegen eines Träger-Kontos schickt die Oberfläche `vacationDays: 0`, `openingBalanceMin: 0`,
  `startDate` = heute und 7 freie Tage.
- Abwesenheiten lassen sich nur löschen, nicht ändern (`PUT` gilt nur für Arbeit).
