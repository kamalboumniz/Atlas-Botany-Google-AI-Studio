/**
 * Runtime flag helper for SHOW_OWNER_NOTES (defaults to false).
 * Controlled by server env var SHOW_OWNER_NOTES (injected as window.__SHOW_OWNER_NOTES__)
 * or Vite build env VITE_SHOW_OWNER_NOTES.
 */
export function isShowOwnerNotesEnabled(): boolean {
  if (typeof window !== 'undefined') {
    const win = window as unknown as { __SHOW_OWNER_NOTES__?: boolean };
    if (typeof win.__SHOW_OWNER_NOTES__ === 'boolean') {
      return win.__SHOW_OWNER_NOTES__;
    }
  }
  const viteVal = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_SHOW_OWNER_NOTES;
  return viteVal === 'true';
}
