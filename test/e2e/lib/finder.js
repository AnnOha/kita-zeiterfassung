// Runs inside the page. Finds elements by role and accessible name, by label or by visible
// text, the way assistive technology names them. Sent with each DevTools call as source text,
// so nothing has to be injected into the app (and its CSP stays untouched).
function installFinder() {
  const clean = (text) => (text ?? '').replace(/[\s ]+/g, ' ').trim();

  const toMatcher = (pattern, { exact = true } = {}) => {
    if (pattern === undefined || pattern === null) return () => true;
    if (typeof pattern === 'object') {
      const regex = new RegExp(pattern.source, pattern.flags);
      return (value) => regex.test(clean(value));
    }
    const wanted = clean(pattern);
    return exact ? (value) => clean(value) === wanted : (value) => clean(value).includes(wanted);
  };

  const visible = (element) => {
    if (!element.isConnected) return false;
    if (element.checkVisibility && !element.checkVisibility({ visibilityProperty: true, opacityProperty: false })) {
      // Inputs inside a visually styled label (segmented controls) may be hidden themselves;
      // they count as visible when their label is.
      const label = element.closest('label');
      return element.tagName === 'INPUT' && label ? visible(label) : false;
    }
    const rects = element.getClientRects();
    if (rects.length > 0) return true;
    const label = element.closest('label');
    return element.tagName === 'INPUT' && label ? visible(label) : false;
  };

  // Text as it would be read out: skips aria-hidden parts, uses alt and aria-label of children.
  const textOf = (node) => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return '';
    if (node.getAttribute('aria-hidden') === 'true') return '';
    if (['SCRIPT', 'STYLE', 'TEMPLATE'].includes(node.tagName)) return '';
    if (node.tagName === 'IMG') return node.getAttribute('alt') ?? '';
    if (node.tagName === 'INPUT' || node.tagName === 'SELECT' || node.tagName === 'TEXTAREA') return '';
    const label = node.getAttribute('aria-label');
    if (label) return ` ${label} `;
    const style = getComputedStyle(node);
    const block = style.display !== 'inline' ? ' ' : '';
    return block + [...node.childNodes].map(textOf).join('') + block;
  };

  const byIds = (ids) => ids.split(/\s+/).map((id) => document.getElementById(id))
    .filter(Boolean).map((element) => clean([...element.childNodes].map(textOf).join(''))).join(' ');

  const isFormControl = (element) => ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName);

  const nameOf = (element) => {
    const labelledBy = element.getAttribute('aria-labelledby');
    if (labelledBy) {
      const text = byIds(labelledBy);
      if (text) return text;
    }
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return clean(ariaLabel);
    if (isFormControl(element)) {
      const labels = element.labels ? [...element.labels] : [];
      if (labels.length) {
        return clean(labels.map((label) => [...label.childNodes].map(textOf).join('')).join(' '));
      }
      if (element.placeholder) return clean(element.placeholder);
      if (element.type === 'submit' || element.type === 'button') return clean(element.value);
      return clean(element.title);
    }
    if (element.tagName === 'FIELDSET') {
      const legend = element.querySelector(':scope > legend');
      return legend ? clean(textOf(legend)) : '';
    }
    if (element.tagName === 'TABLE') {
      const caption = element.querySelector(':scope > caption');
      if (caption) return clean(caption.textContent);
    }
    return clean([...element.childNodes].map(textOf).join('')) || clean(element.title);
  };

  const ROLE_SELECTORS = {
    button: 'button, input[type=button], input[type=submit], input[type=reset], [role=button], summary',
    link: 'a[href], [role=link]',
    field: 'input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=reset]):not([type=hidden]), select, textarea, [role=textbox], [role=combobox], [role=spinbutton]',
    radio: 'input[type=radio], [role=radio]',
    checkbox: 'input[type=checkbox], [role=checkbox], [role=switch]',
    heading: 'h1, h2, h3, h4, h5, h6, [role=heading]',
    dialog: 'dialog[open], [role=dialog], [role=alertdialog]',
    // Named sections, asides and forms: containers a person can point to by their heading.
    region: 'section[aria-label], section[aria-labelledby], [role=region], aside[aria-label], aside[aria-labelledby], form[aria-label], form[aria-labelledby]',
    navigation: 'nav, [role=navigation]',
    main: 'main, [role=main]',
    alert: '[role=alert]',
    status: '[role=status]',
    table: 'table, [role=table], [role=grid]',
    row: 'tr, [role=row]',
    listitem: 'li, [role=listitem]',
    list: 'ul, ol, [role=list]',
    group: 'fieldset, [role=group], [role=radiogroup]',
    any: '*',
  };

  const scopeOf = (query) => {
    if (!query.within) return [document.body];
    return find(query.within);
  };

  function find(query) {
    if (query.role === 'document') return [document.body];
    const scopes = scopeOf(query);
    const results = [];
    for (const scope of scopes) {
      if (query.role === 'text') {
        // The smallest visible elements whose own text contains the words.
        const matcher = toMatcher(query.name, { exact: false });
        const candidates = [...scope.querySelectorAll('*')].filter((element) => visible(element)
          && matcher(element.innerText ?? ''));
        for (const element of candidates) {
          if (!candidates.some((other) => other !== element && element.contains(other))) results.push(element);
        }
        continue;
      }
      const selector = ROLE_SELECTORS[query.role ?? 'any'];
      if (!selector) throw new Error(`Unbekannte Rolle: ${query.role}`);
      const matchName = toMatcher(query.name, { exact: query.exact !== false });
      const matchText = toMatcher(query.text, { exact: false });
      for (const element of scope.querySelectorAll(selector)) {
        if (!visible(element)) continue;
        if (query.name !== undefined && !matchName(nameOf(element))) continue;
        if (query.text !== undefined && !matchText(element.innerText ?? '')) continue;
        if (query.level && element.tagName !== `H${query.level}`) continue;
        if (query.checked !== undefined && element.checked !== query.checked) continue;
        results.push(element);
      }
    }
    return [...new Set(results)];
  }

  const one = (query) => {
    const all = find(query);
    if (all.length === 0) return { element: null, reason: 'kein Treffer' };
    const index = query.nth ?? 0;
    if (query.nth === undefined && all.length > 1 && query.unique) {
      return { element: null, reason: `${all.length} Treffer` };
    }
    return { element: all[index] ?? null, reason: all[index] ? '' : `nur ${all.length} Treffer` };
  };

  const center = (element) => {
    element.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    const target = element.tagName === 'INPUT' && !element.getClientRects().length
      ? element.closest('label') : element;
    const rect = target.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, target };
  };

  const nativeSetter = (element) => {
    const prototype = element.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype
      : element.tagName === 'SELECT' ? HTMLSelectElement.prototype : HTMLInputElement.prototype;
    return Object.getOwnPropertyDescriptor(prototype, 'value').set;
  };

  return {
    count(query) {
      return { count: find(query).length };
    },
    hasText(within, pattern) {
      const scopes = find(within);
      const matcher = toMatcher(pattern, { exact: false });
      const ok = scopes.some((scope) => matcher(scope.innerText ?? ''));
      return { ok, reason: scopes.length === 0 ? 'Bereich nicht gefunden' : '' };
    },
    text(within) {
      return { text: find(within).map((scope) => scope.innerText).join('\n') };
    },
    attribute(query, name) {
      const { element, reason } = one(query);
      return element ? { ok: true, value: element.getAttribute(name) } : { ok: false, reason };
    },
    value(query) {
      const { element, reason } = one(query);
      return element ? { ok: true, value: element.value } : { ok: false, reason };
    },
    prepareClick(query) {
      const { element, reason } = one(query);
      if (!element) return { ok: false, reason };
      if (element.disabled || element.closest('fieldset:disabled')) return { ok: false, reason: 'deaktiviert' };
      const { x, y, target } = center(element);
      const hit = document.elementFromPoint(x, y);
      if (!hit || !(target.contains(hit) || hit.contains(target) || hit.closest('label') === target)) {
        const what = hit ? `<${hit.tagName.toLowerCase()}> ${clean(hit.textContent).slice(0, 40)}` : 'nichts';
        return { ok: false, reason: `verdeckt von ${what}` };
      }
      return { ok: true, x, y };
    },
    prepareFill(query) {
      const { element, reason } = one(query);
      if (!element) return { ok: false, reason };
      if (element.disabled || element.readOnly) return { ok: false, reason: 'nicht bearbeitbar' };
      center(element);
      element.focus();
      const typed = element.tagName === 'TEXTAREA'
        || ['text', 'password', 'search', 'email', 'tel', 'url', ''].includes(element.getAttribute('type') ?? '');
      if (typed) element.select?.();
      if (typed && element.value !== '') {
        // Clear first, the way select-all + delete does, so React sees the change.
        nativeSetter(element).call(element, '');
        element.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return { ok: true, typed };
    },
    setValue(query, value) {
      const { element, reason } = one(query);
      if (!element) return { ok: false, reason };
      element.focus();
      nativeSetter(element).call(element, value);
      element.dispatchEvent(new Event('input', { bubbles: true }));
      element.dispatchEvent(new Event('change', { bubbles: true }));
      element.blur();
      return { ok: true };
    },
  };
}

export const FINDER_SOURCE = installFinder.toString();
