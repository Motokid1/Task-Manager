// A "router" maps URLs to pages/views.
// We use hash-based routing: /#/dashboard, /#/login, etc.
// No server changes needed — the hash is handled by the browser.
//
// Concept: SPA (Single Page Application) routing
//   - Browser loads index.html ONCE
//   - JS swaps out content based on the URL hash
//   - No full page reloads!
// ============================================================

const routes = {}; // { '#/path': renderFunction }
let currentPage = null; // Currently rendered page element

// ----------------------------------------------------------
// register(hash, renderFn) — Map a hash path to a render function
// renderFn should return an HTMLElement
// ----------------------------------------------------------
export function register(hash, renderFn) {
  routes[hash] = renderFn;
}

// ----------------------------------------------------------
// navigate(hash) — Go to a route programmatically
// ----------------------------------------------------------
export function navigate(hash) {
  window.location.hash = hash;
}

// ----------------------------------------------------------
// start(appEl, fallback) — Begin routing
// Listens for hash changes and renders the right page
// ----------------------------------------------------------
export function start(appEl, fallback = "#/login") {
  function render() {
    const hash = window.location.hash || fallback;
    const renderFn = routes[hash];

    if (!renderFn) {
      navigate(fallback);
      return;
    }

    // Remove previous page from DOM
    if (currentPage) currentPage.remove();

    // Render new page
    currentPage = renderFn();
    appEl.appendChild(currentPage);
  }

  // Listen for hash changes (back/forward, link clicks)
  window.addEventListener("hashchange", render);

  // Render on first load
  render();
}
