export const ROLE_NAMES = { mitarbeiter: 'Mitarbeiter/in', leitung: 'Leitung', traeger: 'Träger' };

export const ROLE_HELP = {
  mitarbeiter: 'Mitarbeiter/in: sieht und bearbeitet nur die eigenen Zeiten.',
  leitung: 'Leitung: sieht und bearbeitet alle Zeiten und verwaltet Personen und Arbeitszeiten.',
  traeger: 'Träger: sieht die Monate aller Personen und druckt sie, trägt aber nichts ein.',
};

export const ROLE_OPTIONS = Object.entries(ROLE_NAMES).map(([value, label]) => ({ value, label }));

// The Träger only looks; everyone else records their own time.
export const keepsTime = (role) => role !== 'traeger';
