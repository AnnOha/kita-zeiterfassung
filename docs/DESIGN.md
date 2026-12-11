# Gestaltung: Arbeitszeiten Kita „Sonnenschein“

Vorlage für die Oberfläche. Entwürfe: `design/index.html` (statisches HTML, gleiche Klassen wie hier).
Stile: `web/src/styles/` (einmal `index.css` importieren). Icons: `web/src/ui/icons.jsx`.
Bei Widersprüchen zu Daten und Rechenregeln gilt `docs/SPEC.md`. Der Stil ersetzt die frühere Papier-Optik vollständig.

## 1. Grundsätze

1. **Der Inhalt führt.** Weiße Gruppen auf hellgrauem Grund, Haarlinien statt Rahmen, kein Schatten außer bei Sheets und Toast.
2. **Eine Hauptaktion je Bildschirm**, blau und gefüllt (`btn--primary`). Auf „Mein Monat“ ist das „Wie geplant eintragen“. Alles andere ist grau getönt oder Text.
3. **Eine Akzentfarbe (Blau = antippbar)** plus Bedeutungsfarben, nur für ihre Bedeutung: Orange = Tag fehlt, Grün = erledigt, Petrol = Urlaub, Rosa = Krank, Violett = Feiertag, Rot = löschen/Fehler. Nie Farbe allein: immer Icon und Wort daneben. Salden (Plus/Minus) bleiben neutral; das Vorzeichen trägt die Bedeutung.
4. **Ruhige Typografie.** Große Titel (34 px fett), Fließtext 17 px am Handy, 16 px am PC. Alle Ziffern tabellarisch (`font-variant-numeric` ist global gesetzt). Zeiten `08:00–16:00` mit Halbgeviertstrich, Salden `+0:15` / `−0:45` mit echtem Minus (U+2212).
5. **Raster 4 px.** Abstände nur aus `--space-*`. Gruppen haben 16 px Radius, Knöpfe 12 px, Sheets 22 px.
6. **Zonen zum Antippen mindestens 44 px.** Kleine Knöpfe (`btn--small`) vergrößern ihre Trefferfläche unsichtbar.
7. **Hell und dunkel** über `prefers-color-scheme`, ohne Schalter. Bewegung kurz (120–340 ms), bei `prefers-reduced-motion` aus.
8. **Keine Anrede** (weder „du“ noch „Sie“), kein Emoji, kein Füllertext.

## 2. Technik

- Keine `style`-Attribute und keine `<style>`-Blöcke (CSP). Zustände über Klassen, `hidden`, `aria-*`. Icons sind SVG mit Präsentationsattributen, das ist erlaubt.
- Nutzertexte nur als Text einsetzen (React tut das).
- `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">` und `<meta name="color-scheme" content="light dark">` in `web/index.html`.
- Umbrüche (nur Bildschirm): **< 760 px** Handy (Tab-Leiste unten), **≥ 760 px** Seitenleiste, **≥ 1160 px** „Mein Monat“ zweispaltig mit klebender Seitenspalte.
- Sheets mit `dialog.showModal()` öffnen; `::backdrop` ist der Schleier. Escape schließt. Fokus geht beim Schließen zurück auf den auslösenden Knopf.
- Schrift: Systemschrift (iOS SF, Windows Segoe UI Variable, Android Roboto). Keine Schriftdateien.

## 3. Seitenrahmen

```html
<div class="app">
  <nav class="nav" aria-label="Bereiche">
    <div class="nav__brand">
      <IconSun />
      <div class="nav__brand-text"><span class="nav__brand-name">Kita Sonnenschein</span><span class="nav__brand-sub">Arbeitszeiten</span></div>
    </div>
    <ul class="nav__list">
      <li><a class="nav__item" href="…" aria-current="page"><IconCalendar /><span>Mein Monat</span></a></li>
      <li><a class="nav__item" href="…"><IconTeam /><span>Team</span></a></li>
      <li><a class="nav__item" href="…"><IconPeople /><span>Personen</span></a></li>
      <li class="nav__tab-only"><a class="nav__item" href="…"><IconAccount /><span>Konto</span></a></li>
    </ul>
    <div class="nav__user">
      <a class="nav__account" href="…" aria-current="page"> <!-- aria-current nur auf der Seite „Konto“ -->
        <span class="avatar">AL</span>
        <span class="nav__account-text"><span class="nav__account-name">Anna Lindner</span><span class="nav__account-role">Mitarbeiter/in</span></span>
      </a>
      <button type="button" class="nav__logout"><IconLogout /> Abmelden</button>
    </div>
  </nav>
  <main class="main"><div class="page page--wide">…</div></main>
</div>
<div class="toast-region" role="status" aria-live="polite"></div>   <!-- immer vorhanden -->
```

- Dieselbe `nav` ist unten die Tab-Leiste (Handy) und links die Seitenleiste (PC). `li.nav__tab-only` („Konto“) erscheint nur am Handy; am PC ersetzt ihn `nav__user`.
- Gemeinsamer PC: der Name steht am PC immer links unten, am Handy als `page-header__eyebrow` über dem Titel.
- Einträge je Rolle: Mitarbeiter/in: Mein Monat · Konto. Leitung: Mein Monat · Team · Personen · Konto. Träger: Team · Konto. Rolle in `nav__account-role`: „Mitarbeiter/in“, „Leitung“, „Träger“.
- `page--narrow` (38 rem: Formulare, Konto), `page` (40 rem: Verlauf), `page--medium` (52 rem: Team, Personen), `page--wide` (70 rem: Mein Monat). Die Seite bekommt Abstände von selbst.

### Großer Titel

```html
<header class="page-header">
  <a class="backlink" href="…"><IconChevronLeft /><span>Team</span></a>            <!-- optional -->
  <p class="page-header__eyebrow">Anna Lindner</p>                                  <!-- optional -->
  <div class="page-header__row">
    <h1 class="title">Dezember <span class="title__aside">2026</span></h1>
    <nav class="stepper" aria-label="Monat wechseln">
      <a class="stepper__btn" href="…" aria-label="November 2026"><IconChevronLeft /></a>
      <a class="stepper__btn" href="…" aria-label="Januar 2027"><IconChevronRight /></a>
    </nav>
    <a class="btn btn--primary page-header__action" href="…">Person anlegen</a>      <!-- optional -->
  </div>
  <p class="page-header__note">…</p>                                                  <!-- optional -->
</header>
```

## 4. Bausteine

### Knöpfe

`button.btn` (grau getönt, blauer Text = zweitrangig) · `btn--primary` (blau gefüllt) · `btn--plain` (nur Text) · `btn--danger` (roter Text) · `btn--danger-fill` (nur in Rückfragen zum Löschen) · `btn--large` (50 px) · `btn--small` · `btn--block` (volle Breite). Laufende Aktion: `aria-busy="true"` (dimmt, sperrt). Icon vor dem Text ist erlaubt (`<IconPrint /> Drucken`).
Nur-Icon-Knopf: `button.icon-btn[aria-label]`.

### Gruppierte Liste und Zeile

```html
<section class="section">
  <h2 class="section__title">Aktiv</h2>                       <!-- optional -->
  <ul class="group group--inset-avatar">                       <!-- --inset-avatar: Haarlinie beginnt hinter dem Avatar -->
    <li>
      <a class="row" href="…">
        <span class="avatar">JS</span>
        <span class="row__text"><span class="row__title">Julia Sommer</span><span class="row__sub">Mitarbeiter/in · 24 Tage Urlaub · seit 01.08.2022</span></span>
        <span class="row__value">…</span>                      <!-- optional -->
        <IconChevronRight className="row__chevron" />
      </a>
    </li>
  </ul>
  <p class="section__footer">Erläuterung in 13 px.</p>          <!-- optional -->
</section>
```
`row` ist `a`, `button` oder `div`. `row--danger` für „Abmelden“ / „Konto deaktivieren“. Deaktivierte Personen: `row is-inactive` plus `<span class="tag">deaktiviert</span>` hinter dem Namen.

### Felder

```html
<div class="fields">
  <div class="fields__row">
    <label class="fields__label" for="von">Von</label>
    <div class="fields__control"><input class="input input--time" id="von" type="time" value="08:00"></div>
  </div>
  <div class="fields__row">
    <label class="fields__label" for="pause">Pause</label>
    <div class="fields__control"><input class="input input--number" id="pause" type="number" min="0" inputmode="numeric"><span class="fields__unit">Min.</span></div>
  </div>
  <div class="fields__row fields__row--wide">                  <!-- Text: Label oben, Feld volle Breite -->
    <label class="fields__label" for="notiz">Notiz (freiwillig)</label>
    <div class="fields__control"><input class="input" id="notiz" maxlength="200"></div>
  </div>
</div>
<p class="fields__footer">Hinweis unter der Gruppe.</p>
```
Varianten: `input--time`, `input--date`, `input--number`, `input--figures` (rechtsbündig), `select.select`. Fehler am Feld: `aria-invalid="true"`. Fehlertext der API immer oben im Formular: `<p class="form-error" role="alert"><IconMissing /><span>Text</span></p>`. Formularknöpfe: `div.form-actions` (Handy gestapelt, PC rechtsbündig; Hauptknopf zuerst im DOM).

### Segmentierte Auswahl

```html
<fieldset class="segmented">
  <legend class="visually-hidden">Was?</legend>
  <label class="segmented__option"><input type="radio" name="type" value="vacation" checked><span>Urlaub</span></label>
  <label class="segmented__option"><input type="radio" name="type" value="sick"><span>Krank</span></label>
</fieldset>
```
Einsatz: Urlaub/Krank, Rolle einer Person (Mitarbeiter/in · Leitung · Träger; darunter `p.fields__footer.role-help` mit Erklärung der gewählten Rolle).

### Sheet (Bearbeiten, Rückfragen)

```html
<dialog class="sheet" aria-labelledby="t">                    <!-- + sheet--alert (Rückfrage) oder sheet--wide -->
  <form method="dialog" class="sheet__form">
    <div class="sheet__grabber"></div>                          <!-- nur Handy sichtbar -->
    <header class="sheet__header">
      <h2 class="sheet__title" id="t">Zeit eintragen</h2>
      <p class="sheet__subtitle">Dienstag, 8. Dezember 2026</p>
      <button type="button" class="icon-btn sheet__close" aria-label="Schließen"><IconClose /></button>
    </header>
    <div class="sheet__body">
      <p class="form-error" role="alert" hidden>…</p>
      <div class="fields">…</div>
      <p class="sheet__result"><span>Arbeitszeit</span><b>7:30 Std.</b></p>
      <p class="fields__footer">…</p>
    </div>
    <footer class="sheet__footer">
      <button type="submit" class="btn btn--primary btn--large">Speichern</button>
      <button type="button" class="btn btn--plain sheet__cancel">Abbrechen</button>
      <button type="button" class="btn btn--plain btn--danger sheet__delete">Eintrag löschen</button>
    </footer>
  </form>
</dialog>
```
Handy: Sheet unten, Hauptknopf volle Breite, „Löschen“ darunter. PC: Mitte, 440 px, Knöpfe rechts (Hauptknopf ganz rechts), „Löschen“ links. Rückfragen (`sheet--alert`): kein `sheet__header`-Untertitel nötig, Hauptknopf `btn--danger-fill`, „Abbrechen“ `btn`.
Vorschau `sheet__result` („Arbeitszeit 7:30 Std.“) nur zeigen, wenn der Tag keinen anderen Arbeitsblock hat: Dauer − Pause − (Dauer − Pause > 6 h ? max(0, 30 − Pause) : 0). Sonst weglassen.

### Toast

```html
<div class="toast"><IconCheck /><span class="toast__text">Heute eingetragen: 08:00–16:00</span><button type="button" class="toast__action">Rückgängig</button></div>
```
In `.toast-region` einsetzen, mindestens 10 s stehen lassen. Fehler: `toast toast--error` mit `IconOffline`/`IconMissing`, ohne Aktion.

### Hinweis (Callout), leer, lädt

```html
<div class="callout callout--attention">          <!-- attention | error | success | info -->
  <IconMissing />
  <div class="callout__body">
    <p class="callout__title">Ein Tag fehlt noch</p>
    <p class="callout__text">Er zählt als Minus, bis er eingetragen ist.</p>
    <div class="callout__links"><a class="chip" href="#d-2026-12-08">Di 8.12.</a></div>
  </div>
</div>
<div class="empty"><IconHistory /><p class="empty__title">Nichts geändert</p><p class="empty__text">Im Januar 2027 wurde noch nichts geändert.</p></div>
<p class="loading"><span class="spinner"></span> Wird geladen …</p>
```

## 5. Mein Monat

Aufbau im `page page--wide`:

```html
<header class="page-header">… eyebrow = Name, title = „Dezember 2026“, stepper …</header>
<div class="month">
  <div class="month__lead">  today · callout fehlende Tage </div>
  <aside class="month__aside" aria-label="Stundenkonto und Urlaub"> summary · ul.actions </aside>
  <div class="month__list"> .days </div>
</div>
```
DOM-Reihenfolge = Handy-Reihenfolge: Heute, fehlende Tage, Konto, Aktionen, Tage. Am PC (≥ 1160) steht die Seitenspalte rechts und klebt.

### Heute-Karte (`section.today`, nur eigener, laufender Monat)

Offen (`status: "open"`):
```html
<section class="today" aria-labelledby="today-h">
  <div>
    <h2 class="today__eyebrow" id="today-h">Heute, Donnerstag, 10. Dezember</h2>
    <p class="today__time">08:00<span class="today__dash">–</span>16:00</p>
    <p class="today__sub">Geplant · 7:30 Std.</p>
  </div>
  <div class="today__actions">
    <button class="btn btn--primary btn--large"><IconCheck /> Wie geplant eintragen</button>
    <button class="btn btn--large">Andere Zeit</button>
  </div>
</section>
```
„Wie geplant“ speichert sofort (Planzeit, Pause 0, Notiz leer), zeigt Toast „Heute eingetragen: 08:00–16:00“ + „Rückgängig“ und wechselt die Karte in den Zustand erledigt.
Erledigt (`status: "worked"`): `section.today.today--done` (beim Wechsel einmalig `today--just-done` für das Abhaken), `today__time` zeigt den Eintrag (mehrere Blöcke: `today__time today__time--small`, durch Komma getrennt), `today__sub` = `<IconCheck className="today__check" /> Eingetragen · 7:30 Std.` (`workedMin`), Knöpfe: „Ändern“ (nur bei einem Block) und „Weitere Zeit“. Bei Urlaub, Krank, Feiertag, frei: Karte weglassen. Bei fremdem Monat und Träger: nie.

### Zusammenfassung (`section.summary`)

```html
<section class="summary" aria-label="Stundenkonto und Urlaub">
  <div class="summary__item">
    <h2 class="summary__label">Stundenstand</h2>
    <p class="summary__value">−2:23</p>                                  <!-- carryOutMin -->
    <dl class="summary__lines">
      <div><dt>Übertrag<span class="summary__long"> aus November</span></dt><dd>+3:15</dd></div>   <!-- carryInMin -->
      <div><dt>Dezember<span class="summary__long"> bisher</span></dt><dd>−5:38</dd></div>          <!-- totals.balanceMin; vergangene Monate ohne „bisher“ -->
    </dl>
  </div>
  <div class="summary__item">
    <h2 class="summary__label">Resturlaub 2026</h2>
    <p class="summary__value">2 <span class="summary__unit">Tage</span></p>   <!-- vacation.remaining -->
    <dl class="summary__lines">
      <div><dt>genommen</dt><dd>23</dd></div><div><dt>geplant</dt><dd>5</dd></div><div><dt>von</dt><dd>30</dd></div>
    </dl>
  </div>
</section>
```
Zahlen bleiben neutral (kein Rot für Minus).

### Aktionen

```html
<ul class="actions">
  <li><button class="action"><IconCalendarPlus /><span>Urlaub oder Krank eintragen</span></button></li>
  <li><a class="action" href="…"><IconHistory /><span>Änderungsverlauf</span></a></li>
  <li><button class="action"><IconPrint /><span>Drucken</span></button></li>
</ul>
```
Träger: nur „Änderungsverlauf“ und „Drucken“; am Handy `actions` dann mit zwei Spalten wirkt wie von selbst.

### Tage (`div.days`)

```html
<div class="days">
  <div class="days__head" aria-hidden="true"><span></span><span></span><span>Pause</span><span>Ist</span><span>Soll</span><span>+/−</span><span></span></div>
  <section class="week" aria-labelledby="kw49">
    <header class="week__header"><h3 class="week__title" id="kw49">KW 49 · 1.–6. Dezember</h3><p class="week__sum">Woche <b class="num">+1:37</b></p></header>
    <ol class="group">  <li class="day day--worked" id="d-2026-12-01"> … </li> </ol>
  </section>
  … weitere Wochen (Montag bis Sonntag, im Monat abgeschnitten) …
  <div class="group">
    <div class="total"><p class="total__label">Summe bisher</p><p class="total__detail">45:22 von 51:00 Std.</p><p class="total__saldo num">−5:38</p></div>
    <div class="total total--plain"><p class="total__label">Soll im ganzen Dezember</p><p class="total__detail">166:30 Std.</p></div>
  </div>
  <p class="section__footer"><span class="auto">auto</span> = Pause automatisch abgezogen: 30 Minuten bei mehr als 6 Stunden, 45 Minuten bei mehr als 9 Stunden.</p>
</div>
```
Wochensumme: Summe `balanceMin` der gezählten Tage der Woche; leer lassen, wenn keiner zählt. Summenzeile nur im laufenden und in vergangenen Monaten („Summe bisher“ bzw. „Summe November“).

**Tageszeile** `li.day.day--{status}`, zusätzlich `is-weekend` (Sa/So), `is-today`. `id="d-YYYY-MM-DD"`, `tabindex="-1"` für Sprung und Fokus.

```html
<li class="day day--worked" id="d-2026-12-01">
  <p class="day__date"><span class="day__wd">Di</span><span class="day__num">1</span></p>
  <div class="day__main">
    <button type="button" class="entry" aria-label="Di 1.12., 07:58 bis 16:05, ändern">
      <span class="entry__time">07:58–16:05</span>
      <span class="entry__note">Notiz</span>                       <!-- optional -->
    </button>
    <p class="day__meta">7:37 Std. · Pause 0:30 automatisch</p>      <!-- nur Handy sichtbar -->
  </div>
  <p class="day__fig day__fig--break"><span class="auto">auto</span> 0:30</p>
  <p class="day__fig day__fig--ist">7:37</p>
  <p class="day__fig day__fig--soll">7:30</p>
  <p class="day__fig day__fig--saldo">+0:07</p>
  <div class="day__action"><button type="button" class="icon-btn day__add" aria-label="Weitere Zeit am 1.12. eintragen"><IconPlus /></button></div>
</li>
```
Immer alle Bereiche ausgeben (leere `p` ohne Inhalt sind in Ordnung), damit die Spalten stehen. `fig--ist` = `creditedMin`, `fig--saldo` = `balanceMin` (bei 0 zusätzlich `is-zero`, dann grau); beide nur wenn `balanceMin !== null` und (`targetMin` oder `creditedMin` > 0). Pause = Summe `breakMin` + `autoBreakMin`, `auto` nur bei `autoBreakMin > 0`. `day__meta` (nur Handy): „7:37 Std. · Pause 0:30 auto“, nur wenn Ist angezeigt wird. Mehrere Arbeitsblöcke: mehrere `button.entry` untereinander.

| `status` | Inhalt von `day__main` | Zusatz |
|---|---|---|
| `worked` | `button.entry` je Block | `+` |
| `vacation` | `button.entry` mit `<span class="day__state day__state--vacation"><IconVacation />Urlaub</span>` und ggf. `entry__note`; Tippen öffnet „Urlaub löschen?“ | kein `+` |
| `sick` | wie Urlaub, `day__state--sick`, `IconSick`, „Krank“; darunter ggf. Arbeitsblöcke | `+` |
| `holiday` | `p.day__state.day__state--holiday` (`IconHoliday`) mit Feiertagsname (kein Knopf); darunter ggf. Arbeitsblöcke | `+` |
| `free` | `<p>frei</p>` (Zeile niedrig, Text grau) | `+` |
| `missing` | `p.day__state.day__state--missing` (`IconMissing`) „Nicht eingetragen“, `p.day__plan` „Geplant 08:00–16:00“, `button.btn.btn--small.day__quick` „Wie geplant“; Zeile bekommt orange Tönung | `+` („Andere Zeit“) |
| `open`, heute | `p.day__plan` „Geplant 08:00–16:00“ (Datum als blauer Kreis via `is-today`). Eigener Monat: keine Schnellaktion (die Karte oben ist es). Fremder Monat (Leitung): zusätzlich `button.day__quick` | `+` |
| `open`, später | `p.day__plan` grau | `+` |
| `before-start` | `<p>vor Beginn</p>` | kein `+` |

Träger (schreibgeschützt): kein `day__quick`, kein `day__add`, `entry` wird `div.entry` statt Knopf (kein Hover), `day__action` bleibt leer.
Tippen auf `entry`: Arbeit → Sheet „Zeit ändern“, Urlaub/Krank → Rückfrage „Urlaub löschen?“. `+`: Sheet „Zeit eintragen“ (Von/Bis nur dann mit Planzeit vorbelegt, wenn der Tag noch keinen Arbeitsblock hat).
Nach jeder Änderung: neu laden, Scrollposition halten, Zeile `is-flash` (kurzes Aufleuchten), Fokus in die Zeile.

### Fremder Monat

Oben, vor `page-header`: `backlink` „Team“. Leitung: `p.page-header__note` „Änderungen werden mit dem eigenen Namen gespeichert.“ Träger: `p.page-header__note` „Nur ansehen und drucken.“ mit `IconEye`. Kein `today`. Beim Träger ist „Drucken“ der einzige Hauptknopf: `<button class="btn btn--primary">` in `page-header__action`. Nicht der laufende Monat: neben dem Stepper `a.btn.btn--small` „Zum aktuellen Monat“.

## 6. Weitere Ansichten

**Anmeldung** (`main.login`, ohne Rahmen): `div.login__panel` > `div.login__brand` (`IconSun`, `p.login__name` „Kita Sonnenschein“, `p.login__sub` „Arbeitszeiten“) · `form.form` mit `p.form-error`, `.fields` (Benutzername, Passwort, `fields__row--wide` nicht nötig) und `btn btn--primary btn--large btn--block` „Anmelden“ · `p.login__hint` „Passwort vergessen? Die Leitung kann ein neues setzen.“ Nach Ablauf der Sitzung davor `callout--info`.

**Konto** (`page--narrow`): `.profile` (avatar--large, `profile__name`, `profile__meta` „Mitarbeiter/in · Benutzername anna“) in `.group`; Abschnitt „Passwort ändern“ mit `.fields` (Bisheriges Passwort, Neues Passwort, Neues Passwort noch einmal), Fußzeile „Mindestens 10 Zeichen. Ein kurzer Satz lässt sich gut merken.“, `btn--primary` „Passwort ändern“; `.group` mit `row row--danger` „Abmelden“ und Fußzeile „Nach 30 Minuten ohne Aktivität wird automatisch abgemeldet.“

**Änderungsverlauf** (`page`): Titel „Änderungen“, Stepper; je Änderungstag `section.section` mit `h2.section__title` („Donnerstag, 10. Dezember“) und `ul.group > li.change`:
```html
<li class="change">
  <span class="change__time">07:14</span>
  <div class="change__body">
    <p class="change__title"><b>Mi 9.12.</b> <span class="change__what">geändert</span></p>   <!-- neu eingetragen | geändert | gelöscht (change__what--delete) -->
    <p class="change__diff"><del class="change__before"><span class="visually-hidden">Vorher </span>08:00–15:45</del><IconArrowRight className="change__arrow" /><ins class="change__after"><span class="visually-hidden">Nachher </span><strong>07:30</strong>–15:45</ins></p>
    <p class="change__note">Frühdienst übernommen</p>
    <p class="change__by">Sabine Berger</p>
  </div>
</li>
```
Neu: nur `ins`. Gelöscht: nur `del`. Abweichende Teile in `strong`. Gruppiert nach Datum von `at`, Reihenfolge wie von der API. Pause: „08:00–16:00, Pause 30 Min.“. Leer: `.empty` „Im Januar 2027 wurde noch nichts geändert.“

**Team** (`page--medium`): Titel „Team“ + Monat, Stepper, `btn` „Drucken“ in `page-header__action`, Hinweis `page-header__note`. `div.group > table.table`:
Spalten Name (`th scope=row > a.person-cell` mit Avatar; die ganze Zeile ist klickbar) · Ist · Soll · {Monat} · Stand · Resturlaub · Fehlt. Zellen `td.c-num[data-label]`. Fehlt: `<span class="flag">1 Tag</span>` oder `<span class="muted">–</span>`. Am Handy wird jede Zeile zu einer Karte (Name, darunter beschriftete Werte); Saldo bleibt neutral.

**Personen** (`page--medium`): Titel „Personen“, Hauptknopf „Person anlegen“. `.people-layout`: links `section.section` „Aktiv“ und „Deaktiviert“ (`ul.group.group--inset-avatar`, Zeilen wie oben, Unterzeile `Rolle · N Tage Urlaub · seit TT.MM.JJJJ`; Träger ohne Urlaub und Beginn), rechts `.note-card` „Sommerschließzeit“ mit Text und `btn` „Zeitraum eintragen“ (öffnet Sheet: Von, Bis, Notiz vorbelegt „Sommerschließzeit“; danach Rückfrage „Für alle Urlaub eintragen?“ mit Zeitraum und Personenzahl; Ergebnis mit übersprungenen Tagen und Namen).

**Person anlegen / bearbeiten** (`page--narrow`): `backlink` „Personen“, Titel. Abschnitte als `section.section` mit `.fields`: Person (Name, Benutzername, Rolle als `segmented`, Passwort) · Stundenkonto und Urlaub (Beginn, Stundenstand bei Beginn als `H:MM` mit optionalem Minus, Urlaubstage; Fußzeile mit Vorschlag) · Feste Arbeitszeiten · Konto deaktivieren. Bearbeiten hat zwei getrennte Speichern-Knöpfe: „Änderungen speichern“ (Person und Konto, `PATCH`) und „Arbeitszeiten speichern“ (`PUT schedule`). Anlegen hat einen: „Person anlegen“. Träger: Abschnitte Stundenkonto und Arbeitszeiten ausblenden.

Arbeitszeiten:
```html
<ul class="group">
  <li class="plan__row"><span class="plan__day">Mo</span><div class="plan__times"><input class="input input--time" type="time" aria-label="Montag von"><span class="plan__dash">–</span><input class="input input--time" type="time" aria-label="Montag bis"></div><span class="plan__target">7:30</span></li>
  <li class="plan__row"><span class="plan__day">Mi</span><div class="plan__times">…leer…</div><span class="plan__target is-free">frei</span></li>
  <li class="plan__row plan__total"><span></span><span class="plan__day">Wochensoll</span><span class="plan__target">36:00</span></li>
</ul>
<p class="fields__footer">Leer = freier Tag. Bei mehr als 6 Stunden gehen 30 Minuten Pause ab, bei mehr als 9 Stunden 45 Minuten.</p>
<button type="button" class="btn btn--plain">Montag für Dienstag bis Freitag übernehmen</button>
<div class="fields"> … Gilt ab (input--date), vorbelegt mit dem nächsten Monatsersten … </div>
<p class="fields__footer">Frühere Monate bleiben, wie sie sind.</p>
```
Liegt „Gilt ab“ in der Zukunft, darunter `div.upcoming` (`IconInfo`): „Gilt erst ab Freitag, 1. Januar 2027. Bis dahin bleiben die jetzigen Zeiten.“ Nach dem Speichern bleibt dieser Hinweis mit den gespeicherten Zeiten stehen (aus der Antwort von `PUT`). Hinweis an Entwickler: `GET schedule` liefert nur die jetzt gültige Regelung; nach einem Neuladen ist eine künftige Regelung daher nicht mehr zu sehen (siehe Übergabe).

## 7. Zustände (Zusammenfassung)

| Zustand | Darstellung |
|---|---|
| Heute offen | Heute-Karte mit Hauptknopf; Zeile mit blauem Datumskreis |
| Heute erledigt | Karte `today--done`, grünes Häkchen, Toast mit „Rückgängig“ |
| Fehlt | Orange: Callout oben mit Chips, Zeile getönt, Label „Nicht eingetragen“ |
| Urlaub / Krank / Feiertag | Petrol / Rosa / Violett: Icon und Wort im Label, Rest der Zeile neutral |
| Frei, vor Beginn, künftig | grau, niedrig bzw. nur Plan |
| Schreibgeschützt | keine Knöpfe, `div.entry` |
| Speichern läuft | `aria-busy="true"` am Knopf |
| Fehler im Formular | `form-error` oben, Feld `aria-invalid="true"` |
| Fehler ohne Formular / Verbindung | `toast--error` bzw. `callout--error` |
| Lädt | `p.loading` |
| Leer | `.empty` |

## 8. Bewegung

Sheet Handy: von unten, 340 ms, `cubic-bezier(.32,.72,0,1)`. Sheet PC: 200 ms ein, minimal skaliert. Toast: 200 ms. Druckknopf: 98 % beim Drücken. Häkchen der Heute-Karte zeichnet sich in 360 ms. Zeile nach Änderung blitzt 1,4 s. Mit `prefers-reduced-motion` entfällt alles bis auf den Zustandswechsel selbst.

## 9. Wortlaut

Formate: Dauer `7:30` · Saldo `+0:15`, `−0:45`, `0:00` · Zeitraum `08:00–16:00` · Zeile `Mo 7.12.` · Sheet-Kopf `Dienstag, 8. Dezember 2026` · Leerzeichen vor „Std.“ geschützt (`&nbsp;`).

**Knöpfe**: Anmelden · Abmelden · Wie geplant eintragen (Karte) / Wie geplant (Zeile) · Andere Zeit · Weitere Zeit · Ändern · Speichern · Abbrechen · Eintrag löschen · Löschen · Eintragen · Schließen · Rückgängig · Urlaub oder Krank eintragen · Änderungsverlauf · Drucken · Person anlegen · Änderungen speichern · Arbeitszeiten speichern · Zeitraum eintragen · Für alle eintragen · Deaktivieren · Wieder aktivieren · Passwort ändern.

**Felder**: Benutzername · Passwort · Von · Bis · Pause (Min.) · Notiz (freiwillig) · Vor- und Nachname · Rolle · Startpasswort / Neues Passwort · Beginn · Stundenstand bei Beginn · Urlaubstage pro Jahr · Gilt ab · Bisheriges Passwort · Neues Passwort noch einmal.

**Meldungen**: „Heute eingetragen: 08:00–16:00“ (andere Tage „Di 8.12. eingetragen: …“) · „Gespeichert.“ · „Gelöscht.“ · „4 Tage Urlaub eingetragen.“ / „2 Krankheitstage eingetragen.“ · „In diesem Zeitraum liegt kein Arbeitstag.“ · „Ein Tag fehlt noch“ / „3 Tage fehlen noch“ mit Text „Er zählt als Minus, bis er eingetragen ist.“ / „Sie zählen als Minus, bis sie eingetragen sind.“ (mehr als 5: erste 5, dann „und 3 weitere“) · „Aus Sicherheitsgründen abgemeldet, weil 30 Minuten nichts passiert ist.“ · „Keine Verbindung zum Kita-PC. Ist das Handy im Kita-WLAN?“ · „Die beiden neuen Passwörter sind nicht gleich.“ · „Passwort geändert.“ / „Passwort geändert. Bitte mit dem neuen Passwort anmelden.“ · „Wird geladen …“. Servertexte unverändert anzeigen.

**Rückfragen** (`sheet--alert`): „Zeit löschen?“ (Datum, Zeitraum · „Die Änderung bleibt im Änderungsverlauf sichtbar.“) · „Urlaub löschen?“ / „Krank löschen?“ · „Für alle Urlaub eintragen?“ („2. bis 20. August 2027, für 6 Personen.“ · „Zurücknehmen geht nur einzeln, Tag für Tag.“) · „{Name} deaktivieren?“ („Anmelden geht dann nicht mehr. Alle Zeiten bleiben gespeichert. Das Konto lässt sich wieder aktivieren.“).

**Leer**: „Im Januar 2027 wurde noch nichts geändert.“ · „{Name} hat am TT.MM.JJJJ angefangen. Davor gibt es keine Zeiten.“ · „Noch keine Personen angelegt.“

## 10. Arbeitszeitnachweis (Druck, A4)

`section.timesheet` als Geschwister von `.app` (am Bildschirm unsichtbar, im Druck ersetzt es `.app`). „Drucken“ ruft `window.print()`. Schwarz auf Weiß, keine Farbe, Seitenränder 14/16 mm über `@page`.

```html
<section class="timesheet" aria-label="Arbeitszeitnachweis">
  <header class="timesheet__head">
    <div><h1>Arbeitszeitnachweis</h1><p class="timesheet__org">Kita Sonnenschein</p></div>
    <dl class="timesheet__fields"><dt>Name</dt><dd>Anna Lindner</dd><dt>Monat</dt><dd>Dezember 2026</dd></dl>
  </header>
  <p class="timesheet__open">Zwischenstand vom 10.12.2026. Der Monat ist noch nicht abgeschlossen.</p>   <!-- nur im laufenden Monat -->
  <table>
    <thead><tr><th scope="col">Tag</th><th scope="col">Arbeitszeit</th><th scope="col" class="c-num">Pause</th><th scope="col" class="c-num">Ist</th><th scope="col" class="c-num">Soll</th><th scope="col" class="c-num">+/−</th><th scope="col" class="c-note">Anmerkung</th></tr></thead>
    <tbody><tr class="is-week-start"><th scope="row">Mo 07.12.</th><td>08:00–16:00</td><td class="c-num">0:30</td><td class="c-num">7:30</td><td class="c-num">7:30</td><td class="c-num">0:00</td><td class="c-note"></td></tr> …</tbody>
  </table>
  <div class="timesheet__totals"><dl>… <div class="timesheet__result"><dt>Neuer Stand</dt><dd>−2:23</dd></div></dl><dl>…</dl></div>
  <div class="timesheet__signatures"><p>Datum, Unterschrift Mitarbeiter/in</p><p>Datum, Unterschrift Leitung</p></div>
  <p class="timesheet__foot">Ausgedruckt am 10.12.2026</p>
</section>
```
Eine Zeile je Tag; mehrere Blöcke mit Komma. Spalte Arbeitszeit: `vacation` „Urlaub“ · `sick` „Krank“ oder „08:00–10:30, krank“ · `holiday` „Feiertag“ (oder die Blöcke) · `missing` „fehlt“. Anmerkung: Feiertagsname und Notizen. `tr.is-off` für Wochenende, Feiertag, frei; `tr.is-week-start` für Montag. Läuft der Monat noch: „bisher“ in den Summen. Ein Monat passt auf eine A4-Seite. Team druckt sich selbst (Navigation entfällt, `p.print-only` „Kita Sonnenschein, Stand TT.MM.JJJJ“).
