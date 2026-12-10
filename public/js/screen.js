// The only place that puts views into the page and moves the focus between them.
import { el } from './dom.js';

const header = document.getElementById('header');
const main = document.getElementById('main');
const printArea = document.getElementById('print');

export function showHeader(content) {
  header.replaceChildren(...content);
  header.hidden = false;
}

export function hideHeader() {
  header.replaceChildren();
  header.hidden = true;
}

export function markTab(tab) {
  for (const link of header.querySelectorAll('[data-tab]')) {
    if (link.dataset.tab === tab) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

// page: { title, content, className?, print? }
export function showPage({ title, content, className = 'sheet', print }) {
  document.title = `${title} – Kita Sonnenschein`;
  main.className = className;
  main.replaceChildren(...content.filter(Boolean));
  main.querySelector('h1')?.setAttribute('tabindex', '-1');
  printArea.replaceChildren(...(print ? [print] : []));
}

export function showLoading() {
  main.className = 'sheet';
  main.replaceChildren(el('p', { class: 'muted' }, 'Wird geladen …'));
  printArea.replaceChildren();
}

export function showFailure(message, retry) {
  showPage({
    title: 'Fehler',
    content: [
      el('p', { class: 'notice notice--error', role: 'alert' }, message),
      el('button', { type: 'button', class: 'btn', on: { click: retry } }, 'Noch einmal versuchen'),
    ],
  });
}

// Call before the content is replaced. Null if the focus is outside of it, e.g. on a tab.
export function rememberFocus() {
  const active = document.activeElement;
  return main.contains(active) ? { key: active.dataset.focusKey } : null;
}

// Back on the element with the same key (month buttons), otherwise on the new heading.
export function restoreFocus({ key }) {
  const same = key && main.querySelector(`[data-focus-key="${key}"]`);
  (same || main.querySelector('h1'))?.focus({ preventScroll: true });
}

export function focusInside(selector) {
  const area = main.querySelector(selector);
  const target = area?.querySelector('button, a[href]') ?? area ?? main.querySelector('h1');
  target?.focus({ preventScroll: true });
}
