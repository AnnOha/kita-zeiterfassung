// Strings become text nodes, so what people type can never turn into markup.
// Attributes with the value false, null or undefined are left out.
export function el(tag, attributes = {}, ...children) {
  const node = document.createElement(tag);
  const { on = {}, ...rest } = attributes;
  for (const [type, listener] of Object.entries(on)) node.addEventListener(type, listener);
  for (const [name, value] of Object.entries(rest)) {
    if (value === false || value === null || value === undefined) continue;
    node.setAttribute(name, value === true ? '' : value);
  }
  // Skipping empty strings keeps empty cells really empty (the CSS hides td:empty).
  node.append(...children.flat(Infinity).filter((child) => child || child === 0));
  return node;
}

export const classes = (...names) => names.filter(Boolean).join(' ') || null;

export const columnHeader = (title, className) => (
  el('th', { scope: 'col', class: className }, title)
);

// Disables a button while a request runs. The returned function enables it again and gives
// back the keyboard focus, which a disabled button loses.
export function lockButton(button) {
  const hadFocus = document.activeElement === button;
  button.disabled = true;
  return () => {
    button.disabled = false;
    if (hadFocus && document.activeElement === document.body) button.focus();
  };
}

let lastId = 0;
export const uniqueId = (prefix) => `${prefix}-${++lastId}`;
