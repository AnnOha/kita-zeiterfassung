import { addMonths, monthName } from '../dates.js';
import { el } from '../dom.js';

export function monthNav(month, hrefFor) {
  const link = (key, target, label) => el('a', {
    class: 'btn btn--small', href: hrefFor(target), 'data-focus-key': key,
  }, label);
  const previous = addMonths(month, -1);
  const next = addMonths(month, 1);
  return el('nav', { class: 'monthnav', 'aria-label': 'Monat wechseln' },
    link('previous-month', previous, `‹ ${monthName(previous)}`),
    link('next-month', next, `${monthName(next)} ›`));
}
