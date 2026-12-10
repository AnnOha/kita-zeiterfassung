# Oberfläche: Schnittstellen im Code

Verbindlich für alle, die in `web/src/` arbeiten.

## Ordner

```
web/src/lib/        api.js, time.js, date.js          (reine Funktionen, ohne React)
web/src/app/        session.jsx, router.jsx, hooks.js (Anmeldung, Navigation, Datenladen)
web/src/screens/    eine Datei oder ein Ordner je Ansicht
web/src/ui/         gemeinsame Bausteine (Sheet, Liste, Feld, Segment, Knopf), icons.jsx
web/src/styles/     CSS
```

## lib/api.js

```js
api.get(path)            // path ohne /api, z. B. '/users/3/month/2026-12'
api.post(path, body)
api.put(path, body)
api.patch(path, body)
api.del(path)
class ApiError extends Error { status; field }   // message = Text des Servers
```

## lib/time.js, lib/date.js

```js
formatMinutes(min, { sign = false } = {})  // 450 -> "7:30", mit sign: "+7:30" / "−0:15" (echtes Minus)
parseTime('08:30')                         // -> 510, ungültig -> null
today()                                    // 'YYYY-MM-DD' in lokaler Zeit
addDays(date, n), addMonths(month, n)      // month = 'YYYY-MM'
monthOf(date)                              // 'YYYY-MM'
formatMonth('2026-12')                     // 'Dezember 2026'
formatDate('2026-12-10', 'short' | 'long') // 'Do 10.12.' / 'Donnerstag, 10. Dezember 2026'
```

## app/

```js
useSession()        // { user, login(username, password), logout() }; user null = abgemeldet
useRoute()          // { name, params }
navigate(name, params)
<Link to={name} params={...}>
useQuery(path)      // { data, error, loading, reload }; path null = nichts laden; veraltete Antworten werden verworfen
useMutation(fn)     // { run(...args) -> Promise, pending, error }; während pending kein zweiter Aufruf
```

Routen: `login`, `month` (`{ month? }`, eigene Person), `person-month` (`{ userId, month? }`),
`history` (`{ userId, month }`), `team` (`{ month? }`), `people`, `person` (`{ userId | 'neu' }`),
`password`.

Fehler mit `field` markieren das Feld mit diesem Namen; sonst Meldung über dem Formular.
