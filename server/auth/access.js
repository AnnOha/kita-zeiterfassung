// Each route names one of these rules. Roles are listed explicitly; an unknown role gets nothing.
export const PUBLIC = 'public';

export const signedIn = () => true;
export const leitung = (actor) => actor.role === 'leitung';
export const leitungOrTraeger = (actor) => actor.role === 'leitung' || actor.role === 'traeger';
export const timeKeepers = (actor) => actor.role === 'leitung' || actor.role === 'mitarbeiter';

export const canView = (actor, userId) => leitungOrTraeger(actor) || actor.id === userId;
export const canEdit = (actor, userId) =>
  leitung(actor) || (actor.role === 'mitarbeiter' && actor.id === userId);
