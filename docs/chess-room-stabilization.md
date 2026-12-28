# Online chess room stabilization

Status: development only. Do not deploy until the security and regression gates pass.

## Reported emulator status (2026-12-28)

Gemini reported testing development commit `3f5a2940922fe64493297e502163b74c68d5055d` with `chess-spectator-capacity-candidate.json` on local Firebase emulators. This report has not been independently rerun here.

| Milestone | Reported status |
| --- | --- |
| A: room lifecycle | Ready to close; 7/7 atomic cleanup checks passed. |
| B: spectator capacity | Ready to close; 18/18 targeted spectator rules and browser checks passed. |
| C: private chat | Player-only chat checks passed; retain as regression coverage. |
| D: Fog of War and room read isolation | Open; raw moves and roomsV2 collection remain readable to authenticated users. |

Combined report: 28/30 passed. One failure was an outdated test fixture that omitted the required `_session` marker. Update that fixture before treating the suite as clean. The other failure is the real read-exposure blocker. No production deployment is authorized.


## Reported Milestone D rules checkpoint (2026-12-28)

Gemini reported testing commit `626cf13b745eafb9c66e955fe289e08cc14f29e0` with the unmodified `chess-read-isolation-candidate.json` on local RTDB emulators. This report has not been independently rerun here.

- Permanent regression suite: 10/10 passed.
- Read-isolation and compatibility suite: 11/12 passed; combined 21/22.
- Verified by report: unauthorized roomsV2 enumeration, existing room-root reads, private chat reads, and Fog spectator state/moves reads were denied. Seated Fog players and admitted normal spectators retained their tested child reads.
- Remaining rules failure: legacy `rooms/.read = auth != null` permits authenticated collection and descendant reads. Prepare a separate candidate with legacy collection read disabled; do not deploy until legacy client dependencies are checked.
- Frontend incompatibilities under the candidate: collection capacity query, pre-admission active state and spectator slot reads, and room-root spectator subscriptions. Split state/moves/spectators listeners and redesign public discovery/admission without exposing private state.
- The candidate is not deployable until frontend compatibility, legacy access, and full regression checks pass. Seated Fog players still receive raw game data; this checkpoint does not establish opponent-information secrecy against a modified player client.
- No production deployment or merge was performed for this checkpoint.

## Current baseline
- Room state and moves are under roomsV2; chat was recently moved to roomChatsV2.
- The room-root subscription still includes state, moves and spectator data.
- Existing room-wide Firebase read permissions expose descendants. UI hiding is not authorization.
- Client-side room deletion followed by separate chat deletion is best effort, not atomic.
- Existing session-specific spectator paths need stricter admission validation and emulator tests.
- Fog of War raw state remains sensitive. Do not enable spectator access without trusted visibility filtering.

## Milestone A: room lifecycle
Status: implementation and targeted emulator/browser checks reported passing. Keep the concurrent join-versus-close and atomic cleanup tests in the regression suite.

1. Inventory all listeners, writes, disconnect hooks and cleanup paths.
2. Add permanent regression tests for room creation, seat joining, concurrent joins, closure, expiry, reconnect and repeated leave.
3. Define one authoritative room lifecycle. Avoid two independent deletion operations. If chat remains separate, explicitly test failure between deletes; prefer a room-contained chat with child-level read authorization and separate state/move/spectator subscriptions.
4. Test the lobby query permissions and indexes before removing room-wide reads. Firebase permissions are not filters; a query must be authorized as issued.
5. Test room closure while clients are offline, reconnecting, or concurrently writing. Do not claim guaranteed deletion from browser-only cleanup.

## Milestone B: spectator capacity
Status: implementation and targeted emulator/browser checks reported passing at commit `3f5a294`. The current design uses a fixed slot with a `_session` marker and one matching session leaf. Marker-only slots are reclaimable and do not count as occupied.

- Keep a maximum of five occupied slots.
- Test cold transactions, simultaneous joins, stale onDisconnect, reconnect, malicious multi-child writes, ownership and release.
- If a stale disconnect can erase a replacement, fail closed and redesign; do not weaken capacity.
- Run the rules and browser tests against Firebase emulators before changing production.

## Milestone C: private chat
- Only seated players may read or write chat.
- Verify direct REST/SDK reads by spectators and unrelated authenticated users fail.
- Verify parent and collection reads cannot expose chat.
- Verify room deletion removes chat and failed cleanup is handled explicitly.

## Milestone D: room read isolation and Fog of War

This is the next security milestone. The current broad `roomsV2` collection and room reads expose raw state and moves. Denying a child read cannot override a granted parent read.

### Client audit (development)

- `subscribeRoom` listens to the entire room root and consumes state, moves and spectator slots. Replace this with separately managed listeners before denying active room-root reads. Ensure detach removes all new listeners.
- `countActiveFirebaseRooms` queries `roomsV2` directly. Replace with a minimal capacity/discovery mechanism before denying collection reads; do not expose private room records to support a count.
- `createOnlineRoom` reads and transacts on a candidate room root. A blanket denial of all room-root reads would break room creation and collision detection. Preserve narrowly scoped waiting/nonexistent-room access or redesign creation, and test concurrent claims.
- `joinOnlineRoom` reads state before seat or spectator admission. Active Fog state cannot be used as public admission metadata. Separate admission metadata from game state, or require a server-authorized admission path. Do not grant raw Fog access to make joining work.
- `expireRoom` and atomic room/chat deletion require lifecycle regressions after listener and rules changes.

First checkpoint: update permanent tests to include direct collection and room-root read denial, then run them against the current candidate to establish the expected failures. Do not deploy the broad-read removal independently of compatible client changes.

1. Inventory every `roomsV2` listener and query in the client, including room discovery, room code lookup, active game synchronization, and spectator count.
2. Design a minimal public lobby index containing only intentionally public metadata. Verify query authorization and indexes; do not expose the room collection to support discovery.
3. Replace broad room-root subscriptions with narrowly scoped reads. Authorize seated players only for game state and moves, and authorize spectator presence separately as required.
4. Keep Fog of War spectator admission disabled. Also test direct SDK/REST access by spectators and unrelated authenticated users; UI restrictions alone do not protect data.
5. Verify normal variants, public and private room discovery, reconnect, chat isolation, room cleanup, and spectator lifecycle against the revised rules.
6. Fix the outdated `_session` fixture and rerun the entire suite. Do not deploy until the remaining read-exposure checks pass.

## Release gates
- Existing eight-variant gameplay regressions pass.
- Permanent emulator tests pass for all milestones, including the updated `_session` fixture.
- Browser tests pass for lifecycle and spectator behavior.
- No production changes or rule deployment without explicit approval.
