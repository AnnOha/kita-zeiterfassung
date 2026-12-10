import { el } from '../dom.js';
import { ROLE_NAMES } from '../format.js';
import { matchRoute } from '../router.js';
import { runAction } from './status.js';

const TABS = [
  { tab: 'monat', label: 'Mein Monat' },
  { tab: 'team', label: 'Team' },
  { tab: 'personen', label: 'Personen' },
  { tab: 'passwort', label: 'Passwort' },
];

export function headerContent(user, onSignOut) {
  // The route table decides which role has which tab.
  const tabs = TABS.filter(({ tab }) => matchRoute(`#/${tab}`, user.role));
  const role = user.role !== 'mitarbeiter'
    && el('span', { class: 'whoami__role' }, `(${ROLE_NAMES[user.role]})`);

  return [
    el('div', { class: 'app-header__bar' },
      el('p', { class: 'brand' }, 'Kita Sonnenschein ', el('span', {}, 'Arbeitszeiten')),
      el('div', { class: 'whoami' },
        el('span', { class: 'whoami__name' }, user.displayName, role && ' ', role),
        el('button', {
          type: 'button',
          class: 'btn btn--small',
          on: { click: (event) => runAction(event.currentTarget, onSignOut) },
        }, 'Abmelden'))),
    el('nav', { class: 'tabs', 'aria-label': 'Bereiche' },
      tabs.map(({ tab, label }) => (
        el('a', { class: 'tabs__item', href: `#/${tab}`, 'data-tab': tab }, label)
      ))),
  ];
}
