import { transaction } from '../db.js';
import { HttpError } from '../http/errors.js';
import { recordAccountChange } from '../store/audit.js';
import { deleteRule, listRules, saveRule } from '../store/schedules.js';

const findRule = (db, userId, validFrom) =>
  listRules(db, userId).find((rule) => rule.validFrom === validFrom) ?? null;

const logRule = (db, { actor, userId, now }, before, after) => recordAccountChange(db,
  { at: now, actor, userId, kind: 'schedule', field: 'days', before, after });

// Past months stay as they were: a rule starts in the current month at the earliest.
// An existing rule with the same validFrom is only replaced when asked to.
export function putRule(db, { actor, userId, rule, replace, today, now }) {
  if (rule.validFrom < `${today.slice(0, 7)}-01`) {
    throw new HttpError(400,
      'Gilt ab: Frühestens ab dem Ersten des laufenden Monats.', 'validFrom');
  }
  return transaction(db, () => {
    const before = findRule(db, userId, rule.validFrom);
    if (before && replace !== true) {
      throw new HttpError(409,
        'Gilt ab: Für diesen Tag gibt es schon eine Regelung. Soll sie ersetzt werden?',
        'validFrom');
    }
    if (JSON.stringify(before) === JSON.stringify(rule)) return rule;
    saveRule(db, userId, rule);
    logRule(db, { actor, userId, now }, before, rule);
    return rule;
  });
}

// Only rules that have not started yet can be deleted, and never the first one.
export function removeRule(db, { actor, userId, validFrom, today, now }) {
  transaction(db, () => {
    const rules = listRules(db, userId);
    const before = rules.find((rule) => rule.validFrom === validFrom);
    if (!before) throw new HttpError(404, 'Diese Regelung gibt es nicht.');
    if (validFrom <= today) {
      throw new HttpError(409,
        'Gilt ab: Nur Regelungen, die noch nicht begonnen haben, können gelöscht werden.',
        'validFrom');
    }
    if (before === rules[0]) {
      throw new HttpError(409, 'Die erste Regelung kann nicht gelöscht werden.', 'validFrom');
    }
    deleteRule(db, userId, validFrom);
    logRule(db, { actor, userId, now }, before, null);
  });
}
