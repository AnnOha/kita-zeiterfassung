// Addresses of the views. userId is undefined for the own month.
export const monthHref = (userId, month) => (
  userId === undefined ? `#/monat/${month}` : `#/team/${userId}/${month}`
);
export const historyHref = (userId, month) => `${monthHref(userId, month)}/verlauf`;
export const teamHref = (month) => `#/team/${month}`;
export const personHref = (userId) => `#/personen/${userId}`;
export const PEOPLE_HREF = '#/personen';
export const NEW_PERSON_HREF = '#/personen/neu';
