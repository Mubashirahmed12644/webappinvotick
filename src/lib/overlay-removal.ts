/**
 * "The person removed this overlay (stamp or signature) with its cross" — remembered against the picture it was removed from.
 *
 * It used to be a bare boolean that nothing ever cleared (owner, 2026-12-21): remove a stamp, apply another one, and the new
 * stamp never showed, because the flag still said "removed". The app takes the picture away when it hears the removal, so the
 * latch lets go the moment the picture changes (a different stamp, or none and then one again, which is Undo).
 */
export type RemovalLatch = { readonly url: string | null | undefined; readonly removed: boolean };

export function startLatch(url: string | null | undefined): RemovalLatch {
  return { url, removed: false };
}

/** The cross was pressed on the picture being shown. */
export function latchOnRemove(latch: RemovalLatch): RemovalLatch {
  return latch.removed ? latch : { url: latch.url, removed: true };
}

/** What the app sends now. The same picture keeps the latch (and the same object); any other picture clears it. */
export function latchOnUrl(latch: RemovalLatch, url: string | null | undefined): RemovalLatch {
  return latch.url === url ? latch : { url, removed: false };
}
