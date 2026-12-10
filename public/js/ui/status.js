// The status line at the bottom: feedback after a click, with an optional follow-up action.
import { el, lockButton } from '../dom.js';
import { errorMessage, isAbort } from '../errors.js';

const VISIBLE_MS = 12_000;
const container = document.getElementById('status');
let timer;

export function clearStatus() {
  clearTimeout(timer);
  container.replaceChildren();
}

function hideLater() {
  clearTimeout(timer);
  timer = setTimeout(() => {
    // Not while someone is just about to use it.
    if (container.querySelector('.statusbar:hover, .statusbar:focus-within')) hideLater();
    else clearStatus();
  }, VISIBLE_MS);
}

// For buttons outside of forms: one request at a time, errors go to the status line.
export async function runAction(button, action) {
  if (button.disabled) return;
  const release = lockButton(button);
  try {
    await action();
  } catch (error) {
    if (!isAbort(error)) showStatus(errorMessage(error));
  } finally {
    release();
  }
}

// followUp: { label, run }
export function showStatus(message, followUp) {
  const button = followUp && el('button', {
    type: 'button',
    class: 'link-btn',
    on: { click: () => runAction(button, followUp.run) },
  }, followUp.label);
  container.replaceChildren(el('div', { class: 'statusbar' }, el('p', {}, message), button));
  hideLater();
}
