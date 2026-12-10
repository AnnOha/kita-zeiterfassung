# Technische Spezifikation: Arbeitszeiterfassung Kita „Sonnenschein“

Dieses Dokument ist die gemeinsame Grundlage für Server und Oberfläche.

## 1. Rahmen

- Läuft auf einem PC in der Kita, Zugriff über Browser im Kita-WLAN. Keine Cloud, keine laufenden Kosten.
- Server: Node.js ab Version 24, nur eingebaute Module (`node:http`, `node:sqlite`, `node:crypto`,
  `node:test`).
- Oberfläche: React, gebaut mit Vite. Außer `react` und `react-dom` keine Laufzeit-Abhängigkeiten.
  Keine externen Ressourcen (kein CDN, keine Web-Fonts), die App muss ohne Internet funktionieren.
- Sprache der Oberfläche und aller Fehlermeldungen: Deutsch. Bezeichner im Code: Englisch.

## 2. Ordner

```
config.json          Einstellungen (Bundesland, Port)
server/              HTTP-Server, Datenbank, Anmeldung, Berechnung
test/                Tests (node --test)
web/index.html       einzige Seite der App
web/src/             React-Oberfläche
web/src/styles/      Gestaltung inkl. Druckansicht
dist/                gebaute Oberfläche, wird vom Server ausgeliefert (nicht im Git)
design/              statische Entwürfe der Ansichten
data/                SQLite-Datei (nicht im Git)
```

Befehle: `npm install` und `npm run build` (einmalig bzw. nach Änderungen), `npm run dev` (Entwicklung,
leitet `/api` an Port 3000 bzw. `API_PORT` weiter), `npm start` (nur dieser PC),
`npm run start:lan` (ganzes WLAN), `npm run seed`
(erfundene Testdaten), `npm run setup` (erstes Leitungs-Konto für den echten Betrieb), `npm test`.
Der Server hört standardmäßig auf `127.0.0.1`, mit `--lan` auf `0.0.0.0`. Port aus `PORT` oder `config.json`.
Datenbankpfad aus `KITA_DB`, sonst `data/kita.db`.

## 3. Rollen

| Rolle         | Eigene Zeiten     | Zeiten anderer     | Personen und Arbeitszeiten verwalten |
|---------------|-------------------|--------------------|--------------------------------------|
| `mitarbeiter` | sehen, bearbeiten | nichts             | nein                                 |
| `leitung`     | sehen, bearbeiten | sehen, bearbeiten  | ja                                   |
| `traeger`     | erfasst keine     | nur sehen, drucken | nein                                 |

Jede Prüfung findet auf dem Server statt. Konten werden nie gelöscht, nur deaktiviert.
Die letzte aktive Leitung kann weder deaktiviert noch herabgestuft werden.

## 4. Daten

- Zeiten intern als ganze Minuten, Datum als `YYYY-MM-DD`, Uhrzeit als `HH:MM`.
- `users`: id, username (eindeutig, ohne Groß/Klein), display_name, role, password_hash, active,
  vacation_days (Anspruch pro Jahr), start_date (erster Tag überhaupt), opening_balance_min,
  end_date (letzter Arbeitstag, `null` = offen).
- `inactive_periods`: user_id, first_day, last_day. Lücke zwischen zwei Beschäftigungszeiten
  (Ausscheiden und Wiedereinstieg); an diesen Tagen ist das Soll 0.
- `schedules`: feste Zeiten je Person und Wochentag (1 = Montag), mit `valid_from`. Eine neue Regelung
  ändert vergangene Monate nicht. Pro Datum gilt die jüngste Regelung mit `valid_from <= Datum`.
- `entries`: id, user_id, date, type (`work` | `vacation` | `sick`), start, end, break_min, note, deleted_at.
- `audit_log`: Zeitpunkt, handelnde Person (id und Name zum Zeitpunkt der Änderung), betroffene
  Person, Datum, Aktion (`create` | `update` | `delete`), Zustand vorher und nachher (JSON). Jede
  Änderung an `entries` schreibt in derselben Transaktion einen Eintrag. Nichts wird endgültig
  gelöscht (Aufbewahrung mindestens 2 Jahre).
- `account_log`: Zeitpunkt, handelnde Person (id und Name zum Zeitpunkt), betroffene Person,
  kind (`schedule` | `account`), field, vorher und nachher (JSON). Jede Änderung an Arbeitszeiten
  (anlegen, ersetzen, löschen) und an Kontofeldern schreibt in derselben Transaktion einen Eintrag
  je Feld. Ein neues Passwort wird nur als Ereignis vermerkt (vorher und nachher `null`).
  Der erste Arbeitszeitplan beim Anlegen eines Kontos ist Teil des Anlegens und wird nicht vermerkt.
- `sessions`: nur der Hash des Tokens wird gespeichert. `ended_sessions`: Hash und Grund
  (`expired` | `deactivated` | `password-changed`) beendeter Sitzungen, 24 Stunden lang, damit
  ein 401 den Grund nennen kann.

## 5. Rechenregeln

Entscheidungen aus dem Arbeitsplan:

1. **Tagessoll** = feste Zeit des Wochentags abzüglich Pausenregel. Vor `start_date` ist das Soll 0.
2. **Pausenregel**: 30 Minuten erst bei *mehr als* 6 Stunden, 45 Minuten bei *mehr als* 9 Stunden
   (ArbZG §4, Entscheidung des Teams vom 10.12.2026). Die 45 Minuten gelten insgesamt: 30 davon müssen
   wie unten in einem langen Block liegen, der Rest darf auch eine Lücke zwischen Blöcken sein. 08:00–14:00 ergibt 6:00 ohne Abzug,
   08:00–14:15 ergibt 5:45.
3. Mehrere Arbeitsblöcke pro Tag sind erlaubt (z. B. Dienstbesprechung am Abend). Blöcke dürfen sich
   nicht überschneiden. Keine automatische Buchung der Dienstbesprechung.
   - `present` = Summe der Blockdauern minus eingetragene Pausen
   - Blöcke, zwischen denen weniger als 15 Minuten liegen, gelten dafür als ein Block.
   - Ist ein einzelner Block (abzüglich seiner Pause) länger als 6 Stunden, muss die Pause in diesem
     Block liegen: `autoBreak` = für jeden solchen Block max(0, 30 − Pause des Blocks). Die Lücke vor
     einem Abendtermin ersetzt sie nicht.
   - `autoBreak` = max(Summe aus dem vorigen Punkt, Pflichtpause(`present`) − eingetragene Pausen −
     `gaps`), wobei die Pflichtpause 45 Minuten über 540, 30 über 360 und sonst 0 ist und `gaps` die
     Summe der Lücken zwischen Blöcken ab 15 Minuten.
   - `worked` = present − autoBreak
4. **Angerechnete Zeit**: Feiertag = Soll + gearbeitet; Urlaub = Soll; Krank = max(Soll, gearbeitet);
   sonst gearbeitet.
5. Urlaub und Arbeit am selben Tag sind nicht möglich. Krank und Arbeit sind möglich (Teilkrankheit).
   Urlaub und Krank am selben Tag nicht: erst den vorhandenen Eintrag löschen.
6. **Zählt der Tag?** Nur ab `start_date` und wenn er vor heute liegt, oder heute ist und schon ein
   Eintrag existiert. Saldo des Tages = angerechnet − Soll.
   Nach `end_date` und in `inactive_periods` ist das Soll 0 (keine Minusstunden nach dem Ausscheiden).
7. **Angebrochene Wochen**: Das Monatssoll ist die Summe der Tagessolls der Tage, die im Monat liegen.
8. **Übertrag**: Anfangsstand der Person plus alle gezählten Tagessalden von `start_date` bis zum
   Monatsanfang. Wird berechnet, nicht gespeichert.
9. **Urlaubstage**: Anspruch je Person (Vorschlag 30 × Arbeitstage / 5). Verbraucht = Urlaubseinträge
   im Kalenderjahr bis heute, geplant = nach heute; nur Tage mit Soll > 0, die kein Feiertag sind.
10. **Sommerschließzeit**: Die Leitung bucht sie für alle aktiven Personen als Urlaub.
11. **Feiertage**: gesetzliche Feiertage des Bundeslandes aus `config.json` (alle 16 Länder unterstützen,
    Kürzel wie `NW`, `BY`).

## 6. Prüfungen bei Eingaben

Gültiges Datum; Uhrzeit `HH:MM`; Ende nach Beginn (keine Nachtschichten); Pause ganzzahlig, 0 bis
kleiner als die Blockdauer; Notiz höchstens 200 Zeichen; Zeiträume höchstens 62 Tage.

## 7. API

JSON. Fehler: `{ "error": "Text für die Nutzerin", "field": "end" }` mit 400, 401, 403, 404, 409 oder
429. `field` (optional) nennt das Feld der Anfrage, auf das sich der Fehler bezieht, genau wie es im
Anfrage-JSON heißt; die Oberfläche markiert damit das Eingabefeld. Fehler in einem Wochentag der
Arbeitszeiten haben `field: "days"` und zusätzlich `weekday` (1..7). Jede 401-Antwort hat `code`:
`"expired"` | `"deactivated"` | `"password-changed"` | `"unauthenticated"`. Meldungen verwenden die
Beschriftungen der Oberfläche („Gilt ab“, „Beginn“, „Stundenstand“).

| Methode und Pfad | Wer | Inhalt |
|---|---|---|
| `POST /api/login` `{username,password}` | alle | `{user}`; setzt Cookie |
| `POST /api/logout` | angemeldet | 204 |
| `GET /api/me` | angemeldet | `{user}` |
| `POST /api/password` `{currentPassword,newPassword}` | angemeldet | 204; neues Passwort mind. 10 Zeichen |
| `GET /api/users` | leitung, traeger | `{users:[User]}` |
| `POST /api/users` `{username,displayName,role,password,vacationDays,startDate,openingBalanceMin,days}` | leitung | `{user}` |
| `PATCH /api/users/:id` (Teilmenge von `username,displayName,role,password,currentPassword,vacationDays,startDate,endDate,openingBalanceMin,active`) | leitung | `{user}`; siehe unten |
| `GET /api/users/:id/schedule` | selbst, leitung, traeger | `{validFrom,days:[ScheduleDay],upcoming:{validFrom,days}\|null,rules:[{validFrom,days}]}`: heute gültige Regelung, die nächste künftige und alle, älteste zuerst |
| `PUT /api/users/:id/schedule` `{validFrom,days,replace?}` | leitung | `{validFrom,days}`; siehe unten |
| `DELETE /api/users/:id/schedule/:validFrom` | leitung | 204; nur künftige Regelungen, nicht die erste |
| `GET /api/users/:id/month/:month` (`YYYY-MM`) | selbst, leitung, traeger | `Month` |
| `POST /api/users/:id/entries` `{date,start,end,breakMin,note}` | selbst, leitung | `{entry}` (Typ `work`) |
| `POST /api/users/:id/absences` `{type,from,to,note}` | selbst, leitung | `{created:n,skipped:[{date,reason}]}`; nur Tage mit Soll, keine Feiertage |
| `PUT /api/entries/:id` `{date,start,end,breakMin,note}` | selbst, leitung | `{entry}`; nur Arbeitseinträge |
| `DELETE /api/entries/:id` | selbst, leitung | 204 |
| `GET /api/users/:id/history?month=YYYY-MM` | selbst, leitung, traeger | `{changes:[Change]}`, neueste zuerst |
| `GET /api/overview?month=YYYY-MM` | leitung, traeger | `{rows:[OverviewRow]}`; ohne Träger-Konten |
| `POST /api/closures` `{from,to,note}` | leitung | `{created:n,skipped:[{userId,date,reason}]}` |

```
User        { id, username, displayName, role, active, vacationDays, startDate, openingBalanceMin,
              endDate: "YYYY-MM-DD"|null }
ScheduleDay { weekday: 1..7, start: "08:00"|null, end: "16:30"|null }
Entry       { id, date, type, start, end, breakMin, note }        // bei Abwesenheit start/end null
Month       {
  user: { id, displayName }, month, today,
  days: [{ date, weekday, holiday: string|null, scheduled: {start,end}|null,
           targetMin, entries: [Entry], grossMin, autoBreakMin, workedMin, creditedMin,
           balanceMin: number|null,
           status: "before-start"|"holiday"|"vacation"|"sick"|"worked"|"free"|"missing"|"open" }],
  totals: { targetMin, creditedMin, balanceMin, plannedTargetMin },
  carryInMin, carryOutMin,
  vacation: { entitlement, taken, planned, remaining }
}
Change      { kind: "entry", at (ISO), actorName, action, date, before: Entry|null, after: Entry|null }
          | { kind: "schedule", at, actorName, action: "create"|"update"|"delete", date: validFrom,
              field: "days", before: {validFrom,days}|null, after: {validFrom,days}|null }
          | { kind: "account", at, actorName, action: "update", date: null, field, before, after }
              // field: username, displayName, role, active, vacationDays, startDate, endDate,
              // openingBalanceMin, inactivePeriod ({from,to}), password (before/after null)
OverviewRow { userId, displayName, active, targetMin, creditedMin, balanceMin, carryOutMin,
              vacationRemaining, missingDays }
```

`actorName` ist der Name zum Zeitpunkt der Änderung. Die Historie eines Monats enthält Einträge, deren
Datum (vorher oder nachher) im Monat liegt, und Arbeitszeit- und Kontoänderungen, deren `at` (Ortszeit)
im Monat liegt.

`status` wird in dieser Reihenfolge bestimmt: before-start, holiday, vacation, sick, worked, free
(Soll 0), missing (vor heute), open.

`totals.targetMin`, `creditedMin` und `balanceMin` umfassen nur gezählte Tage, `plannedTargetMin` den
ganzen Monat. `vacation.remaining` = Anspruch − verbraucht − geplant. Träger-Konten brauchen keine
Arbeitszeiten und kein Startdatum. Fehlermeldungen sind unpersönlich formuliert (weder „du“ noch „Sie“).

Regeln für Änderungen:

- **Arbeitszeiten** (`PUT .../schedule`): `validFrom` nicht vor dem Ersten des laufenden Monats
  (400, `validFrom`). Gibt es zu `validFrom` schon eine Regelung: 409 (`validFrom`), außer mit
  `replace: true`.
- **Arbeitseinträge**: nicht nach heute, nicht vor `startDate`, nicht nach `endDate` und nicht in
  einer inaktiven Zeit (400, `date`). Überschneidung: 409, `start`. Ein `PUT` mit unveränderten
  Werten ändert nichts und schreibt keine Historie (200 mit dem Eintrag). Abwesenheiten in der
  Zukunft sind erlaubt; Tage außerhalb der Beschäftigung stehen in `skipped` mit `reason`
  „vor Beginn“ oder „nach Ende“.
- **PATCH /api/users/:id**: unbekannte Felder 400 (`field` = das Feld).
  - `endDate`: `YYYY-MM-DD` oder `null`, nicht vor `startDate`. Deaktivieren ohne `endDate` setzt
    heute (ein früheres vorhandenes Enddatum bleibt). Reaktivieren lässt `endDate` stehen, außer es
    wird ausdrücklich `endDate: null` gesendet (dann zählen die Tage dazwischen normal).
  - Neue Beschäftigungszeit: `startDate` nach dem vorhandenen `endDate` (nur zusammen mit einem
    aktiven Konto, sonst 409 `startDate`) legt die Tage dazwischen als inaktive Zeit (Soll 0) an und
    entfernt `endDate` (oder setzt das mitgesendete). `User.startDate` bleibt der erste Tag.
  - Sonst darf `startDate` nicht hinter den ersten Eintrag rücken (409, `startDate`).
  - `role: "traeger"` nur ohne Einträge (409, `role`).
  - `password` für das eigene Konto nur mit richtigem `currentPassword` (400, `currentPassword`).
- **Übersicht**: alle Nicht-Träger-Konten mit Soll > 0 oder Einträgen im Monat, auch deaktivierte
  (`active: false`).
Vergessenes Passwort der Leitung: `npm run setup -- --reset-password <benutzername>` am Server-PC.

## 8. Sicherheit

- Passwörter mit `scrypt` und zufälligem Salt, Vergleich mit `timingSafeEqual`.
- Sitzungs-Cookie `HttpOnly`, `SameSite=Strict`. Ablauf nach 30 Minuten ohne Aktivität
  (gemeinsam genutzter PC). Deaktivieren oder neues Passwort beendet bestehende Sitzungen.
- Nach 5 Fehlversuchen ist die Anmeldung für diesen Benutzernamen 60 Sekunden gesperrt (429).
- Ändernde Anfragen nur mit `Content-Type: application/json` und passendem `Origin`, falls gesendet.
- Content-Security-Policy `default-src 'self'` (keine Inline-Skripte, keine Inline-Styles im HTML),
  `X-Content-Type-Options: nosniff`, kein Zugriff auf Dateien außerhalb von `dist/`.
- Nutzereingaben in der Oberfläche nur als Text einsetzen, nie als HTML.
- Bekannte Grenze der ersten Version: HTTP ohne TLS im WLAN.
