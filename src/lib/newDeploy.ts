// A page file that a deploy replaced while the tab was open (2026-11-29, pages load on demand: performance audit
// "admin lazy pages"). Same rule as the buyer app's src/lib/newDeploy.ts.

const RELOAD_KEY = "cosora-admin.chunkReloadAt";

/**
 * Reload the page to pick up a new deploy, at most once every 30 seconds, so a file that is really missing can't put
 * the tab in a reload loop. Returns false when it held back.
 */
export function reloadOnceForNewDeploy(): boolean {
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
    if (Date.now() - last < 30_000) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    // Storage blocked: reload anyway; the browser's own back-off is the guard.
  }
  window.location.reload();
  return true;
}
