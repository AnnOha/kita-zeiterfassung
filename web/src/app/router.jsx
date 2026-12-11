import { useSyncExternalStore } from 'react';
import { hrefFor } from './routes.js';

export { hrefFor, matchRoute, startRoute } from './routes.js';

// Set when the app itself moves to another page (a link, navigate()), so that the new page starts
// at the top. Back and forward leave it unset; the browser keeps the scroll position then.
let movedByApp = false;

export function takeMovedByApp() {
  const moved = movedByApp;
  movedByApp = false;
  return moved;
}

export function navigate(name, params, { replace = false } = {}) {
  const href = hrefFor(name, params);
  movedByApp = true;
  if (replace) location.replace(href);
  else location.hash = href;
}

const subscribe = (onChange) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};
const currentPath = () => location.hash.slice(1);

export const useHashPath = () => useSyncExternalStore(subscribe, currentPath);

export function Link({ to, params, onClick, ...props }) {
  const href = hrefFor(to, params);
  return (
    <a
      href={href}
      onClick={(event) => {
        const plain = event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey;
        if (plain && href !== location.hash) movedByApp = true;
        onClick?.(event);
      }}
      {...props}
    />
  );
}
