/**
 * Opens a page with a full load instead of client navigation. Used when the login state
 * changes, so nothing rendered for the previous state stays in memory.
 */
export function loadPage(path: string): void {
  window.location.assign(path);
}
