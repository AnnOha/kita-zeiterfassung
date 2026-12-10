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
  vacation_days (Anspruch pro Jahr), start_date, opening_balance_min.
- `schedules`: feste Zeiten je Person und Wochentag (1 = Montag), mit `valid_from`. Eine neue Regelung
  ändert vergangene Monate nicht. Pro Datum gilt die jüngste Regelung mit `valid_from <= Datum`.
- `entries`: id, user_id, date, type (`work` | `vacation` | `sick`), start, end, break_min, note, deleted_at.
- `audit_log`: Zeitpunkt, handelnde Person, betroffene Person, Datum, Aktion
  (`create` | `update` | `delete`), Zustand vorher und nachher (JSON). Jede Änderung an `entries`
  schreibt in derselben Transaktion einen Eintrag. Nichts wird endgültig gelöscht
  (Aufbewahrung mindestens 2 Jahre).
- `sessions`: nur der Hash des Tokens wird gespeichert.

## 5. Rechenregeln

Entscheidungen aus dem Arbeitsplan:

1. **Tagessoll** = feste Zeit des Wochentags abzüglich Pausenregel. Vor `start_date` ist das Soll 0.
2. **Pausenregel**: 30 Minuten erst bei *mehr als* 6 Stunden. 08:00–14:00 ergibt 6:00 ohne Abzug,
   08:00–14:15 ergibt 5:45.
3. Mehrere Arbeitsblöcke pro Tag sind erlaubt (z. B. Dienstbesprechung am Abend). Blöcke dürfen sich
   nicht überschneiden. Keine automatische Buchung der Dienstbesprechung.
   - `present` = Summe der Blockdauern minus eingetragene Pausen
   - Blöcke, zwischen denen weniger als 15 Minuten liegen, gelten dafür als ein Block.
   - Ist ein einzelner Block (abzüglich seiner Pause) länger als 6 Stunden, muss die Pause in diesem
     Block liegen: `autoBreak` = für jeden solchen Block max(0, 30 − Pause des Blocks). Die Lücke vor
     einem Abendtermin ersetzt sie nicht.
   - Sonst, wenn `present > 360`: `autoBreak` = max(0, 30 − eingetragene Pausen − `gaps`), wobei
     `gaps` die Summe der Lücken zwischen Blöcken ab 15 Minuten ist.
   - Sonst `autoBreak` = 0.
   - `worked` = present − autoBreak
4. **Angerechnete Zeit**: Feiertag = Soll + gearbeitet; Urlaub = Soll; Krank = max(Soll, gearbeitet);
   sonst gearbeitet.
5. Urlaub und Arbeit am selben Tag sind nicht möglich. Krank und Arbeit sind möglich (Teilkrankheit).
   Urlaub und Krank am selben Tag nicht: erst den vorhandenen Eintrag löschen.
6. **Zählt der Tag?** Nur ab `start_date` und wenn er vor heute liegt, oder heute ist und schon ein
   Eintrag existiert. Saldo des Tages = angerechnet − Soll.
   Wird ein Konto deaktiviert, ist das Soll nach diesem Tag 0 (keine Minusstunden nach dem Ausscheiden).
   Beim erneuten Aktivieren entfällt dieses Enddatum.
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
Anfrage-JSON heißt; die Oberfläche markiert damit das Eingabefeld.

| Methode und Pfad | Wer | Inhalt |
|---|---|---|
| `POST /api/login` `{username,password}` | alle | `{user}`; setzt Cookie |
| `POST /api/logout` | angemeldet | 204 |
| `GET /api/me` | angemeldet | `{user}` |
| `POST /api/password` `{currentPassword,newPassword}` | angemeldet | 204; neues Passwort mind. 10 Zeichen |
| `GET /api/users` | leitung, traeger | `{users:[User]}` |
| `POST /api/users` `{username,displayName,role,password,vacationDays,startDate,openingBalanceMin,days}` | leitung | `{user}` |
| `PATCH /api/users/:id` (Teilmenge, auch `active`, `password`) | leitung | `{user}` |
| `GET /api/users/:id/schedule` | selbst, leitung, traeger | `{validFrom,days:[ScheduleDay],upcoming:{validFrom,days}\|null}`: heute gültige Regelung und die nächste künftige |
| `PUT /api/users/:id/schedule` `{validFrom,days}` | leitung | `{validFrom,days}` |
| `GET /api/users/:id/month/:month` (`YYYY-MM`) | selbst, leitung, traeger | `Month` |
| `POST /api/users/:id/entries` `{date,start,end,breakMin,note}` | selbst, leitung | `{entry}` (Typ `work`) |
| `POST /api/users/:id/absences` `{type,from,to,note}` | selbst, leitung | `{created:n,skipped:[{date,reason}]}`; nur Tage mit Soll, keine Feiertage |
| `PUT /api/entries/:id` `{date,start,end,breakMin,note}` | selbst, leitung | `{entry}`; nur Arbeitseinträge |
| `DELETE /api/entries/:id` | selbst, leitung | 204 |
| `GET /api/users/:id/history?month=YYYY-MM` | selbst, leitung, traeger | `{changes:[Change]}`, neueste zuerst |
| `GET /api/overview?month=YYYY-MM` | leitung, traeger | `{rows:[OverviewRow]}`; ohne Träger-Konten |
| `POST /api/closures` `{from,to,note}` | leitung | `{created:n,skipped:[{userId,date,reason}]}` |

```
User        { id, username, displayName, role, active, vacationDays, startDate, openingBalanceMin }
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
Change      { at (ISO), actorName, action, date, before: Entry|null, after: Entry|null }
OverviewRow { userId, displayName, targetMin, creditedMin, balanceMin, carryOutMin,
              vacationRemaining, missingDays }
```

`status` wird in dieser Reihenfolge bestimmt: before-start, holiday, vacation, sick, worked, free
(Soll 0), missing (vor heute), open.

`totals.targetMin`, `creditedMin` und `balanceMin` umfassen nur gezählte Tage, `plannedTargetMin` den
ganzen Monat. `vacation.remaining` = Anspruch − verbraucht − geplant. Träger-Konten brauchen keine
Arbeitszeiten und kein Startdatum. Fehlermeldungen sind unpersönlich formuliert (weder „du“ noch „Sie“).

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
