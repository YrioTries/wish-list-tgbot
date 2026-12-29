# Stage 65 — UI integration boundaries

## Collections
The existing `wishly-demo-collections` storage key and its Zustand JSON envelope are preserved. Legacy S/A/B/C/D assignments are migrated without changing the user’s order; bundle items retain their order. New drafts are private and unsaved until explicitly saved. New tier-list items start unranked. Saving writes storage before changing the in-memory state; a failure stays in the editor. The router uses React Router's data router so route changes, browser Back and Telegram Back can be blocked while a draft is dirty. Reload/close uses the browser's beforeunload confirmation.

The picker accepts official catalog IDs from the catalog, linked personal wishes, saved wishes and existing personal works. No unlinked wish obtains official status, XP or tests. `copyTierTemplate` provides independent template-copy semantics (new private work, independent levels and unranked entries). No community/template API or fake community/template data is added. Until it exists, the template section is omitted and visibility is a locally stored preference, not published access control.

## Friend gifts
`src/entities/gift/model/friendGiftModel.ts` defines `FriendGiftSource` and `configureFriendGiftSource`. The app currently has no authenticated friend-feed backend connected. The empty UI is deliberate: old demonstration bookings are not presented as actual friends' wishes. The old demo store is not deleted or rewritten.

A backend adapter must be configured at application startup after authentication. Its `load(signal)` returns `{ wishes, reservations }` for the authenticated viewer; each entry contains the original immutable `createdAt`, authorized author display name, title, optional image/price, availability and a viewer-specific booking state (`available`, `mine`, `taken`). The server must already filter to authorized friends and enforce wish and wishlist visibility; the UI's filtering is only a defensive presentation check. Do not send private/deleted/purchased wishes or private donor identity. For the recipient, booking responses must never include the anonymous donor identity. Reserve/cancel must be authenticated, atomic, idempotent and recheck current ownership, availability, access, and gift status on the server; do not rely on UI state for authorization. Resolve competing reservations server-side; reject stale mutations and re-fetch. The UI calls reserveAnonymous/cancelReservation and reloads the snapshot. No local simulation of these operations is used by this screen.

## Gift picker
The shared drawer/bottom sheet navigates to `/catalog` with `gift=1`, query and validated gift-prefixed parameters. Existing catalog taxonomy filters remain independent. Broad interests combine by OR; applicable refinements combine by AND between axes and OR within the same axis. Video and board branches are independent. Removing a parent clears only its dependent refinements; collapsing the accordion is non-destructive.

Existing catalog category, genre, theme and tag metadata remain the source of matching. Optional `formats`, `price`, and `minimumAge` from the catalog API enable verified additions; no fake metadata was inserted. When budget is set, objects without known prices are excluded with an explanation. Age only excludes objects with a known higher minimum age; unknown suitability is not confirmed. Gender is a retained preference, not a basis for filtering or ranking. Real demographic personalization requires a separately agreed data source and method.

## Local/global search
Global search: home and wishlist overview. Local search: within a wish list and in the catalog, events, saved items, collections, tests and chat contacts. Gift search is available within its context panel. Existing wish creation/edit contextual catalog search remains available.

## Install
Extract the stage archive into the existing frontend directory after Stage 64, replacing files with the same relative paths. No new dependencies, no deletions required. Run `npm run build`, `npm test`, and restart `npm run dev` if needed.
