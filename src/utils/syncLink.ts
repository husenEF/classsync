/**
 * The sync link carries the whole dataset, so where it sits in the address
 * matters. Everything after "?" is sent to whoever hosts the app; everything
 * after "#" stays in the browser. New links use "#", and links that were sent
 * before this changed still open.
 */

const PARAM = 'sync';

/** A link that opens this app and offers to merge `code`. */
export function buildSyncLink(code: string): string {
  const {origin, pathname} = window.location;
  return `${origin}${pathname}#${PARAM}=${encodeURIComponent(code)}`;
}

/**
 * The code in the current address, or null. The address is cleaned before
 * returning, replacing the history entry, so the data is not left on screen,
 * behind the Back button, or in the next thing shared from the browser.
 */
export function takeSyncCode(): string | null {
  const fragment = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  if (!fragment.has(PARAM) && !query.has(PARAM)) return null;

  const {origin, pathname} = window.location;
  window.history.replaceState({}, document.title, `${origin}${pathname}`);
  return fragment.get(PARAM) || query.get(PARAM) || null;
}
