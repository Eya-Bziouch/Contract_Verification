/**
 * Client-side navigation — pushes a new URL and fires a popstate event
 * so the App.jsx listener re-renders the correct page component,
 * without a full browser reload.
 *
 * @param {string} path  e.g. '/admin', '/offers/mobile'
 */
export function navigate(path) {
  window.history.pushState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
