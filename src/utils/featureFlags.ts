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

/**
 * Runtime flag helper for VERIFIED_CLAIMS (defaults to false).
 * Gates trust badges and third-party verification claims until the owner
 * supplies documented proof. Controlled by server env var VERIFIED_CLAIMS
 * (injected as window.__VERIFIED_CLAIMS__) or VITE_VERIFIED_CLAIMS.
 */
export function isVerifiedClaimsEnabled(): boolean {
  if (typeof window !== 'undefined') {
    const win = window as unknown as { __VERIFIED_CLAIMS__?: boolean };
    if (typeof win.__VERIFIED_CLAIMS__ === 'boolean') {
      return win.__VERIFIED_CLAIMS__;
    }
  }
  const viteVal = (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_VERIFIED_CLAIMS;
  return viteVal === 'true';
}

