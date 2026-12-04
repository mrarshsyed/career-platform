/**
 * Full-page navigation after sign-in, MFA or sign-out. A document load (not a
 * client-side transition) discards every cached render of pages that belonged to
 * the previous session state, and makes the server route boundary run again.
 */
export function hardNavigate(path: string): void {
  window.location.assign(path);
}
