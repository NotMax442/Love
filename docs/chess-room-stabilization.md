# Online chess room stabilization

Status: development only. Do not deploy until the security and regression gates pass.

## Current baseline
- Room state and moves are under roomsV2; chat was recently moved to roomChatsV2.
- The room-root subscription still includes state, moves and spectator data.
- Existing room-wide Firebase read permissions expose descendants. UI hiding is not authorization.
- Client-side room deletion followed by separate chat deletion is best effort, not atomic.
- Existing session-specific spectator paths need stricter admission validation and emulator tests.
- Fog of War raw state remains sensitive. Do not enable spectator access without trusted visibility filtering.

## Milestone A: room lifecycle
1. Inventory all listeners, writes, disconnect hooks and cleanup paths.
2. Add permanent regression tests for room creation, seat joining, concurrent joins, closure, expiry, reconnect and repeated leave.
3. Define one authoritative room lifecycle. Avoid two independent deletion operations. If chat remains separate, explicitly test failure between deletes; prefer a room-contained chat with child-level read authorization and separate state/move/spectator subscriptions.
4. Test the lobby query permissions and indexes before removing room-wide reads. Firebase permissions are not filters; a query must be authorized as issued.
5. Test room closure while clients are offline, reconnecting, or concurrently writing. Do not claim guaranteed deletion from browser-only cleanup.

## Milestone B: spectator capacity
- Keep a maximum of five occupied slots. A fixed scalar slot with uid and immutable session is the candidate design.
- Test cold transactions, simultaneous joins, stale onDisconnect, reconnect, malicious multi-child writes, ownership and release.
- If a stale disconnect can erase a replacement, fail closed and redesign; do not weaken capacity.
- Run the rules and browser tests against Firebase emulators before changing production.

## Milestone C: private chat
- Only seated players may read or write chat.
- Verify direct REST/SDK reads by spectators and unrelated authenticated users fail.
- Verify parent and collection reads cannot expose chat.
- Verify room deletion removes chat and failed cleanup is handled explicitly.

## Milestone D: Fog of War
- No raw room or moves reads for spectators or unrelated users.
- Keep unsafe spectator admission disabled. Trusted visibility filtering is a separate design gate.

## Release gates
- Existing eight-variant gameplay regressions pass.
- Permanent emulator tests pass for all milestones.
- Browser tests pass for lifecycle and spectator behavior.
- No production changes or rule deployment without explicit approval.
