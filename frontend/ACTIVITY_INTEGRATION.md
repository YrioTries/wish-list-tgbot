# Tier lists and action history (Stage 67)

Frontend-only increment over Stage 66. Existing local storage keys and collection IDs are retained.
Level colors migrate from legacy named tokens to literal hexadecimal colors; custom colors are independent of system/profile palette. The optional title overlay is saved per tier list (initially off). Native color input, drag, long-press touch, Alt+arrows and Delete are supported. Deletion is local to the current list and reversible for 6.5 seconds.

## Local actions
`wishly-action-history-v1` stores a stable **local demo** owner ID, action kind, object type/ID, title, timestamp, source scope, optional context ID and metadata. No historical actions are manufactured from existing fixtures.
- Wishlist additions, bookmark additions, status transition to received, test submission, event decision and completion, newly changed ranked assignments on successful save, and transition to completed bundle are recorded.
- Catalog/detail views are weak signals: one latest entry per owner/object, only with social personalization enabled. Excluded from the owner's significant history and all shared projections.
- Guest simulation does not write owner records. Owner history is not rendered to guest. Personalization is opt-in and turning it off removes view records and stops match requests; significant local history remains.
- Source privacy is recorded at action time for local context, **not** an authorization token. Server must check current ACL, actor, recipient, visibility, relationship and consent; never disclose private list contents, direct messages or view history.

## Future backend
Set `VITE_WISHLY_SOCIAL_MATCHES=true` only after deploying the authenticated same-origin endpoint `GET /api/social/matches?eventId=...`. It must derive user identity from the authenticated session, never trust local demo owner IDs. No raw action history is uploaded by this increment. Backend needs authenticated action ingestion tied to real mutations, consent persistence, current ACL filtering, deduplication / rate limits and ranking policy (weights not specified). The requested server projection is an array:
```json
[
  {
    "participantId": "server-id",
    "displayName": "Participant",
    "authorized": true,
    "sharedThemes": ["Книги"],
    "sharedActions": [
      {"kind":"tier","title":"Allowed catalog object","scope":"public","authorized":true}
    ],
    "meeting": {"id":"meeting-id","title":"Allowed meeting","authorized":true}
  }
]
```
Only server-authorized projections are rendered; unknown/unavailable data produces no matches. Existing explicitly labelled demo participants remain separate, not actual matches. Never automatically add contacts or friends. The client does not calculate new matching weights. Server ranking should use latest meaningful state and deduplicate rather than count repeated toggles, including consent and exclusion of private content. 
