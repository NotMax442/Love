# TestforUHS — Project Plan

> Living project tracker. Update this file whenever project priorities, decisions, QA status, or known issues change.

**Last updated:** 2027-01-02  
**Repository:** `NotMax442/Love`  
**Production:** https://testforuhs.com  
**Staging:** https://love-staging-5tw.pages.dev

## 1. Source of truth and update rules

This file is the persistent project plan and handoff reference for future development sessions.

- Read this file at the start of each development session before proposing or making changes.
- Update it when work starts, decisions change, QA finds an issue, a fix is verified, or an item is completed/deferred.
- Remove an issue from the active backlog only after its fix has been implemented and verified. Preserve a short resolution note in the history when useful.
- Keep observations distinct from confirmed defects. Record test environment, exact commit, and evidence where available.
- Do not mark work complete based only on code inspection or an unverified claim.
- Keep entries concise and current; archive completed details rather than allowing the active plan to become an unstructured log.

## 2. Branch and release rules

- `main` is production. Never modify it without explicit authorization.
- `development` is the only default working branch.
- `test` is staging. Never push to it without explicit authorization.
- Fetch the latest repository files and branch references before making changes.
- Make small, incremental changes and preserve existing functionality.
- Before every authorized push to `test`, increment the staging patch version in BOTH `chess.html` and `game.html`.
- Preserve production version values.
- After changes, report branch, commit SHA, changed files, and testing status.
- Distinguish syntax checks from browser/runtime tests. Never claim behavior works unless it was tested.
- Keep solutions free and lightweight.

## 3. QA and collaboration rules

- Gemini is for independent testing and verification ONLY. Do not ask Gemini to code, edit, format, commit, or push files.
- Review Gemini's test reports critically, including exact tested commit, browser/version, environment, test coverage, failures, and limitations.
- If a report is incomplete, request targeted retesting rather than assuming a pass.
- Keep production and staging untouched unless explicitly authorized.

## 4. Current project status

### Medical Pulse loading animation

**Status: COMPLETE — final QA PASS**

- Final verified commit: `7b5276fd3959f378df8617b5f74f2a9eb2569f3b` — `Make Quiz loading cleanup exception-safe`.
- Previous design commit: `f8c73deddf148e98fcff898d7dee33477c321eed`.
- Latest implementation changed `quiz.js`; no staging push was made.
- Gemini reported PASS on Chromium `131.0.6778.33` and Firefox `132.0`.
- `node --check quiz.js` passed.
- Verified storage rejection handling, loading overlay cleanup, normal Quiz/Study flows, in-app cancel/confirm navigation while loading, visual regression, eight viewport sizes, dark/light themes, and reduced-motion behavior.
- Native browser `beforeunload` OS confirmation prompts were not directly tested interactively in headless Playwright; in-app navigation confirmation was tested.
- Do not continue modifying the Medical Pulse design unless a new, reproducible defect is found.


### Main-site v2.0 release notes and versioning

**Status: IMPLEMENTED ON DEVELOPMENT — awaiting staging QA**

- The main website has its own release version, independent of Chess and Sudoku versions.
- Production main-site version: `v2.0`; staging main-site version: `v2.0.0` on `love-staging-5tw.pages.dev`.
- Updated `english-update.txt` and `khmer-update.txt` with concise feature summaries covering the study library, Study/Quiz modes, missed-question review, progress/statistics, offline study packs, Chess, Sudoku, responsive navigation, themes, and reliability.
- Updated `home.js` so the Patch Notes badge and release-note cache key use the host-specific main-site version.
- Chess and Sudoku retain independent versioning. Chess release version remains `1.1`; its staging patch is incremented from `64` to `65` in both `chess.html` and `game.html` for the next staging deployment. No Sudoku version was changed.
- Staging deployment is authorized by the user after development implementation; do not change `main`.

## 5. Active backlog

### HOME-001 — Handle storage rejections in `home.js`

**Status:** RESOLVED — implementation and independent QA PASS  
**Priority:** Low / reliability hardening  
**Affected file:** `home.js`

**Original observation:** During Medical Pulse fault-injection tests, the test harness kept the `storage.js` rejection override active after the Quiz page redirected to Home. Home-page calls to `StudyRepository.getStudyProgress()` and `StudyRepository.getMissedQuestions()` then produced unhandled promise rejections. This was observed under intentionally injected storage failure, not established as a normal-user failure.

**Implementation (2027-01-02):**
- Commit: `1ba0062019ff2cd41c575ef6e506c1eeafaa6d07` — `Handle Home page storage read failures`.
- Changed `home.js` only. Added `readHomeStorage(operation, fallback, context)`, which catches rejected storage reads, logs a contextual warning, and returns a safe fallback.
- Applied it to subject-wide study progress (`null` fallback), each professor's missed-question list (`[]` fallback), and each professor's study progress (`null` fallback). Successful return values pass through unchanged.

**Independent QA (2027-01-02): PASS**
- Exact tested development HEAD: `3c8d9078a82ecd9d1bf00e35212fa465dfd3e6c3`, including application commit `1ba0062019ff2cd41c575ef6e506c1eeafaa6d07`. Local and remote HEAD matched; working tree was clean.
- Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`.
- `node --check home.js` passed (exit code 0).
- Normal operation preserved subject-wide actions, professor cards, saved-progress Continue buttons, missed-question badges, and question counts.
- Subject-wide progress rejection, individual missed-question rejection, individual professor-progress rejection, combined failures, mixed success/failure across three professors, and all relevant reads rejecting all passed in both browsers.
- Tested desktop `1280×800` and mobile `390×844`. Professor cards and primary Study/Quiz actions remained available when reads failed.
- Across all scenarios and both browsers: **0 unhandled promise rejections and 0 uncaught page errors**. Contextual warnings appeared only for injected failures.
- External AdSense/presence endpoint errors were local test-environment limitations.
- **Scope note:** `StudyRepository.saveMissedQuestions(key, []).then(...)` at `home.js:640` is a write path, outside HOME-001's storage-read scope; write-rejection handling was not changed or verified.

**Resolution:** HOME-001's identified storage-read rejection issue is resolved within the tested scope. The separate write-rejection path is not included in this resolution.

### HOME-002 — Handle saved missed-question deletion failures

**Status:** RESOLVED — implementation and independent QA PASS  
**Priority:** Low / reliability hardening  
**Affected file:** `home.js`

**Observation:** The Home page's `clearSavedMissed()` call did not handle rejected `StudyRepository.saveMissedQuestions()` promises. It also refreshed the professor cards for any resolved value, including `false` from a failed deletion. These paths could leave the saved missed-question badge visible without informing the user, and a rejected write could become an unhandled promise rejection.

**Implementation (2027-01-02):**
- Commit: `d39ee5a774304299b3fc5989ecfa5607bcd7a157` — `Handle saved missed-question clear failures`.
- Changed `home.js` only. `clearSavedMissed()` now awaits the deletion inside a `try/catch`, refreshes the professor cards only after a successful deletion, treats a false result as failure, and shows an error toast while retaining the current UI when deletion fails.
- The fallback `localStorage.removeItem()` path is also inside the same error boundary.

**Independent QA (2027-01-02): PASS**
- Exact tested development HEAD: `08b16eebbe5f439af53a8b1c843e39835e804dd2`, including application commit `d39ee5a774304299b3fc5989ecfa5607bcd7a157`. Gemini reported a clean read-only clone and exact HEAD match.
- Environment: Linux `6.12.105+`, Node.js `v18.20.4`, npm `9.2.0`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`.
- `node --check home.js` passed (exit code 0); source inspection confirmed all nine expected implementation behaviors.
- Successful deletion, resolved false, rejected repository promise, rejected fallback `localStorage.removeItem()`, mixed professor outcomes, and normal Home regression all passed in both browsers.
- Tested desktop `1280×800` and mobile `390×844`; no horizontal overflow was observed.
- Across all scenarios, browsers, and viewports: **0 unhandled promise rejections and 0 uncaught page errors**. No unexpected application console errors; contextual warnings appeared only for expected injected failures.

**Resolution:** HOME-002 is resolved within the tested deletion-failure scope.

### CHESS-ANALYSIS-001 — Classify Free Move attempts on the board

**Status:** IMPLEMENTED ON DEVELOPMENT — Great outcome-transition and 'only good move' approximations passed targeted Chromium QA with limitations; terminal stalemate comparison passed with limitations; multi-move Brilliant saving-sacrifice detector implemented; real-Stockfish Chromium positive QA PASS WITH LIMITATIONS on the pre-tie-fix commit; tied-alternative robustness correction now implemented and targeted QA pending  
**Priority:** Medium / analysis UX  
**Affected file:** `game.html`

**Confirmed behavior requirements (2027-01-02):**
- In Free Move / variation analysis, evaluate every attempted move against the engine's best move from the position before it, using the resulting position after it.
- Display the classification badge at the top-right corner of the moved piece on its destination square.
- When that same piece is moved again, replace the previous badge with the new move's classification. When navigating backward/forward through the variation, show the classification belonging to the move that produced the displayed position.
- Keep analysis isolated from the actual game history and game state.
- Use Chess.com's **publicly documented Classification V2** as the design reference, rather than the project's earlier independent heuristics. The documented model converts engine evaluation into Expected Points (0.00 = certain loss, 0.50 = even, 1.00 = certain win), then classifies the mover's Expected Points loss: Best = 0; Excellent = >0–0.02; Good = >0.02–0.05; Inaccuracy = >0.05–0.10; Mistake = >0.10–0.20; Blunder = >0.20. These boundaries are implemented consistently in `classifyExpectedPointsLoss()`.
- Chess.com's published special criteria: Brilliant is a best/nearly-best good piece sacrifice, where the player is not left in a bad position and was not already completely winning; Great is a critical move that changes the course of the game (e.g. losing to equal, equal to winning, or the only good move); Tricky is a Good move or Inaccuracy that creates a difficult problem for the opponent (rating-relative); Miss is failing to capitalize on an opponent's mistake and missing a chance to reach a winning position. Chess.com also uses Book for conventional opening moves.
- For Free Move, implement only classifications that can be supported by available local evidence. Book requires a verified opening database; Tricky requires an opponent-difficulty / rating-relative model. Do not invent either when those inputs are unavailable.
- Great and Miss now use conservative Expected-Points-based transitions. Preserve the existing ordinary-move Brilliant heuristic for now, as the user explicitly requested no change until stronger evidence is available. The separate Brilliant-saving-stalemate sequence detector remains deferred; do not claim full Chess.com Brilliant parity. Keep the user's terminal stalemate rules integrated with the same evaluation framework.
- Chess.com's Expected Points depend on both engine evaluation and player rating. Because Free Move is unrated, use Stockfish's native `UCI_ShowWDL` output as a rating-independent approximation. Compute Expected Points from the mover's perspective as Win + 0.5 × Draw, normalized to 0.00–1.00; invert the side-to-move WDL score when evaluating the position after the move. Stockfish WDL is calibrated to engine self-play conditions and material, not human player ratings, so this is a transparent approximation, not Chess.com's formula.
- Public documentation does not disclose Chess.com's complete Expected Points conversion function, rating calibration, or all implementation details. Implement a transparent, locally computed approximation and label it as Chess.com-inspired, not an exact reproduction.

**Additional terminal-position classification requirements (2027-01-02) — USER-APPROVED; PARTIALLY IMPLEMENTED, BROWSER QA PENDING:**
- A legal move that delivers checkmate should receive **Best**, rather than the current unavailable em-dash state.
- An actual stalemate while the player is losing should receive **Best** only when the position is an endgame in which the player has too little mating material / no realistic way to checkmate the opponent before the opponent can force mate. Material count alone is not sufficient evidence.
- A move that merely could lead to a future stalemate must not automatically receive Best. The move must actually force stalemate, or be evaluated normally as an attempt to create a drawing opportunity.
- If the player has a winning continuation but chooses a stalemate instead, classify the lost opportunity according to the evaluation loss; do not award Best simply because the result is a draw.
- If the player is winning and allows stalemate, penalize the move according to the evaluation loss (potentially Mistake or Blunder).
- **Brilliant stalemate:** award Brilliant only when the player is losing, faces imminent mate (for example mate in one or a forced mating sequence soon), and a genuine sacrifice is objectively necessary to force the actual stalemate. The sacrificed piece need not have a particular value; necessity and the saving result are the criteria.
- In an already drawn position, classify according to the available winning/drawing chances and the move's evaluation impact. A stalemate is not automatically Best or Blunder.
- Implement terminal-position handling as part of the Chess.com-inspired classification framework. Replace the existing Brilliant/Great heuristics with the documented sacrifice and critical-move criteria; retain the user's explicit stalemate outcomes. If the engine cannot establish the required result or sacrifice necessity, do not invent a classification.

**Classification-model decision (2027-01-02):**
- User approved adopting Chess.com's documented classification philosophy as the standard for TestforUHS Free Move. This supersedes the earlier project-specific Brilliant/Great heuristics.
- Evidence source: Chess.com Help Center, “How are moves classified? What is a 'blunder' or 'brilliant,' etc.?” (Classification V2). It documents Expected Points cutoffs (Best 0; Excellent 0–0.02; Good 0.02–0.05; Inaccuracy 0.05–0.10; Mistake 0.10–0.20; Blunder 0.20–1.00) and special criteria for Brilliant, Great, Tricky, and Miss. It states Expected Points are based on engine evaluation and player rating.
- Current Free Move review UI labels both players “Unrated”. User decision (2027-01-02): do not add ratings, Elo, or a rating selector. Implemented WDL-based Expected Points in `game.html`; if valid WDL data is unavailable, classification remains unavailable rather than silently substituting a rating or centipawn conversion.
- Book requires a verified opening database; Tricky is rating-relative and requires a defensible opponent-difficulty model. Do not assign these labels until those dependencies exist.
- Brilliant attribution follows the Chess.com concept: the Brilliant label belongs to the actual move that makes the objectively justified sacrifice, not merely the later move that completes the terminal stalemate. In a multi-move forced line, evaluate the sacrifice move in the context of the resulting best continuation.
- Rating policy is resolved: unrated, rating-independent Expected Points derived from Stockfish WDL. The bundled `stockfish-18-lite-single.js` source includes the `UCI_ShowWDL` option. Runtime emission of valid WDL values still requires browser QA.

**Terminal-classification implementation investigation (2027-01-02):**
- Inspected `game.html` on the current `development` branch (branch HEAD `f10363f094e03ff7bf0853b430926ca5571eba9d`; `game.html` blob `2aad8f92bee34fe44823095ccaaf04e7e240aa49`). No application files were changed.
- Current `analysisClassifyMove(record)` requests Stockfish evaluations for both `beforeFen` and `afterFen`. For checkmate/stalemate, the after-position has no legal moves; the review worker can return `bestmove (none)` without a score, causing the query to reject and the classification to become unavailable.
- Existing local board-state helpers (`analysisWith`, `genLegalMoves`, `inCheck`) can distinguish checkmate from stalemate in the exact variation position without changing the real game state. Existing post-game review code also has terminal-score handling, but this is not currently connected to Free Move classification.
- Proposed implementation direction: detect terminal after-positions before requesting a normal after-position engine search; assign Best to a move that actually delivers checkmate; for stalemate, compare the draw result against the engine's best achievable pre-move outcome and only award Best for a defensible saving endgame. Penalize a draw that throws away a winning continuation. Keep the normal-move Brilliant heuristic unchanged.
- **Attribution decision after adopting Chess.com's Brilliant definition:** attach Brilliant to the move that makes the qualifying material sacrifice, even when the forced saving stalemate occurs later in the variation. Do not attach Brilliant automatically to the final move merely because it produces stalemate. The sacrifice must still be best/nearly best, objectively justified, leave the player not in a bad position, and not be unnecessary because the player was already completely winning.
- Initial terminal handling is implemented on `development`: checkmate is Best; stalemate is evaluated as a 0.50 Expected-Points result; winning-player stalemate is penalized by the lost Expected-Points margin. The earlier forced-mate gate for saving stalemate was logically inconsistent: an immediately available legal stalemate means the pre-move position cannot simultaneously be a forced mate against the mover. That gate has now been replaced by a search of every alternative legal move from the pre-stalemate position. The actual stalemate is compared with the best alternative's mover-perspective WDL Expected Points; it receives Best when no alternative scores above 0.50, and is penalized when an alternative offers a better result. All forced alternatives must return valid WDL at a consistent completed depth and the requested UCI; otherwise the classification remains unavailable. This is a finite-depth engine comparison, not a mathematical proof that no mating resource exists. The multi-move Brilliant sacrifice-to-stalemate detector is now implemented as a separate conservative path; see the implementation and QA-pending entry below.
 

**Multi-move Brilliant saving-sacrifice detector (2027-01-02): IMPLEMENTED ON DEVELOPMENT — QA PENDING**
- Commits: `8a86a3e1023ceebdae596ed2f29b888c9a8bc19e` — `Detect multi-move saving stalemate sacrifices`; `f9c663e4530dbe213fd3b34ac4ed3c7600d2b634` — `Attribute Brilliant to saving stalemate sacrifices`.
- Changed `game.html` only. The detector runs only after the current variation actually reaches stalemate. It scans up to six preceding plies for a candidate sacrifice and attributes Brilliant to the candidate move, not the final stalemate move.
- Conservative evidence gates: the candidate's moved non-king unit must actually be captured in the played continuation; the candidate must be Stockfish's best move; the pre-move search must report mate against the mover within five moves; the post-move WDL Expected Points for the mover must be at least 0.50; every other legal move at the candidate root must evaluate below 0.50; and every subsequent played move through the terminal stalemate must match Stockfish's best move and have valid WDL.
- Any missing/inconsistent engine evidence, stale variation, unverified capture, non-best continuation, or alternative that preserves at least a draw prevents the Brilliant label. This is a finite-depth Stockfish heuristic, not a mathematical proof of forced stalemate or exact Chess.com parity.
- The existing ordinary-move Brilliant heuristic has not yet been replaced; this new detector is an additional narrowly scoped terminal-saving path. Its precedence and interaction with ordinary Brilliant require QA before any broader change.
- **Initial independent QA (2027-01-02): FAIL.** Gemini verified all seven inline scripts parsed, but its runtime suite timed out and disconnected before results were retrieved. Source inspection identified three defects: (1) the detector mutated global `analysisCursor` across asynchronous engine waits, which could clobber user navigation and render against a stale cursor; (2) pawn promotion changed the tracked piece identity but the detector did not update it; and (3) a previously pending `analysisClassifyMove(candidate)` could overwrite a later Brilliant result.
- **Corrective implementation (2027-01-02):** commit `c2763486d795e76087324ee221c46e29f0370bc2` — `Fix Brilliant detector cursor and classification races`; changed `game.html` only. Piece tracking now restores the cursor synchronously before any engine await and never restores an old cursor after asynchronous work. The tracked identity is updated on promotion. A per-record `classificationToken` invalidates older classification tasks when the detector awards Brilliant, and ordinary classification checks its token before writing results or marking a record unavailable.
- **Current QA status:** corrective source changes are committed but have not yet received syntax or browser/runtime retesting. Re-run all three defect reproductions, including navigation while searches are pending, promoted-piece capture, and overlapping classification tasks. Also complete the real Stockfish positive fixture, runtime negative controls, failure injection, UI navigation, board/history integrity, and performance tests. Do not mark the detector verified until independent QA passes. No staging push or production deployment.

**Independent terminal-classification QA and corrective follow-up (2027-01-02):**
- User supplied independent Gemini QA on exact development HEAD `002cb927cd15501ef66a6fee514c8445ff0924f4`, application blob `044253e82480e339aeab8683d910f7922a73a9a2`. Environment: Windows 10.0.26300 x64, Node.js 24.11.1, Playwright 1.66.1, Chromium 161.0.8219.4, Stockfish 18 Lite WASM; Firefox unavailable in the sandbox. All 7 inline scripts parsed.
- **PASS:** checkmate by both colors classified Best with zero engine calls; actual drawn stalemate with 6 alternatives classified Best using real Stockfish depth 14 (401–439 ms); winning-player stalemate with 27 alternatives classified Blunder (480–515 ms); real Great positive control passed (124 ms); depth-mismatch fallback ran six real shared-worker forced searches and passed. Mocked invalid/missing WDL, negative WDL, bad WDL total, wrong forced UCI, inconsistent depth, worker rejection, and timeout cases became unavailable. Hypothetical searches preserved board/history state. No excessive latency or worker contention was observed in the two tested endgames.
- **Not directly tested:** a real losing-side saving-stalemate fixture. Miss regression, ordinary EP threshold regression, runtime variant guard, Free Move badge DOM placement, Firefox, and Sam Loyd fixture were not completed. The report's variant test failed in harness setup before exercising the application guard; the mock Miss test used an invalid/non-matching move and is inconclusive, not an application failure. The Sam Loyd fixture was not found in repository plan/commit messages.
- **Confirmed minor defect:** if forced-move depth mismatch triggered the shared-worker `sfQuery()` rerun and the variation was removed while that rerun was pending, the helper could still return a result for the orphaned record. Corrected in follow-up by checking `analysisMode` and `analysisMoves.includes(record)` after the rerun.
- **Additional cleanup:** stalemate classification previously performed an unrestricted pre-position WDL query whose `beforeEP` value was unused in the stalemate branch. This could unnecessarily make an otherwise valid terminal classification unavailable if that redundant query lacked WDL. Stalemate now skips that query and relies on the forced-move alternative comparison; non-stalemate classification retains the existing before-position evaluation.
- Corrective commit: `b4e27ad1db747e6159e4055afba3ed3db4b6c812` — `Guard stale stalemate searches and skip redundant evaluation`; changed `game.html` only. Blob: `e3f067c9b78740fb22521b81c9f87e120ed8d0d6`.
- **Current status:** original terminal implementation received **PASS WITH LIMITATIONS** on the exact target above. The two corrective changes are source-implemented but have not yet received syntax/runtime retesting. Do not mark the fix fully verified. Re-run stale-async fault injection specifically during the shared-worker rerun, verify missing pre-position WDL no longer blocks a stalemate classification, and complete the outstanding real losing-side fixture and regression tests. No staging push or production deployment.

**Terminal stalemate comparison update (2027-01-02): IMPLEMENTED ON DEVELOPMENT — QA PENDING**
- Commits: `1d927b85374f9d9f14c8ef6f12d1b76cf4f3337e` — `Compare alternatives before classifying stalemate`; `428b6b9986ebdbfbc8d9f9e572250f1ea831ab46` — `Classify stalemate against all alternatives`.
- Changed `game.html` only. Added `analysisBestAlternativeExpectedPoints()`: for an actual stalemate, it enumerates every other legal move from the pre-stalemate position and runs a forced-move Stockfish WDL search at depth 14. It validates that every result has valid WDL, the requested UCI, and a consistent completed depth; if depth differs, it retries the full comparison through the shared worker. If the comparison cannot be established, the classification remains unavailable.
- The actual stalemate is compared against the highest Expected Points available from any alternative. If no alternative exceeds 0.50 EP, the draw preserves the best available result and is classified Best. If an alternative exceeds 0.50 EP, the loss from that alternative to the actual 0.50 draw is classified using the ordinary Expected-Points thresholds. This covers saving stalemates, already-drawn positions, and winning positions without relying on the contradictory requirement that a position with an immediate legal stalemate also be scored as forced mate against the mover.
- This is a finite-depth Stockfish comparison, not a mathematical proof that no mating resource exists. It is conservative when engine evidence is missing or inconsistent. Checkmate remains locally detected and Best. The multi-move Brilliant sacrifice-to-stalemate detector is still not implemented.
- **Testing status:** source implementation only at this point. No syntax check or browser/runtime QA has yet been run on these two commits. Gemini should independently test checkmate by both colors, saving/equal/winning stalemate, alternative-move search failures and inconsistent depths, variation navigation, board-state isolation, and performance. No staging push or production deployment.

**WDL Expected-Points implementation (2027-01-02):**
- Commits: `a3b04e17b13acf5527d9b2b1571bedcefbebd78f` — `Classify Free Move using Stockfish WDL`; `3e889a2d56529802675d0599c80007e82d04d024` — `Use WDL transitions for Great and Miss labels`; `2d69ef32c80186b0003a83069dc37082c5d24218` — `Require evidence before awarding saving stalemate Best`; `346d24c5c01c329f8bf52e987d1b5898ad729ee7` — `Avoid standard WDL labels for chess variants`; `c2887be11fae5cb821683ce832079cddc07a3dc0` — `Clarify Expected Points classification logic`.
- Changed `game.html` only. Enabled `UCI_ShowWDL` on both dedicated review workers and the shared-worker fallback; parsed and validated integer WDL triplets summing to 1000; persisted WDL results in a new IndexedDB database namespace so legacy centipawn-only cache entries cannot satisfy WDL classification requests.
- Standard-chess Free Move classification explicitly bypasses cloud/Lichess results and requires local Stockfish WDL. Non-standard variants remain unavailable rather than being evaluated with standard-chess probabilities. Expected Points are computed from side-to-move WDL as Win + 0.5 × Draw, inverted for the mover when evaluating the post-move position.
- Standard Expected-Points-loss thresholds implemented: Best = 0; Excellent ≤0.02; Good ≤0.05; Inaccuracy ≤0.10; Mistake ≤0.20; otherwise Blunder. Great and Miss use WDL transitions. The existing ordinary-move Brilliant heuristic is intentionally unchanged pending stronger evidence.
- Terminal handling at this stage: checkmate is Best without requiring a post-mate engine score. The original forced-mate-evidence gate for saving stalemate was later superseded by the all-alternatives WDL comparison documented below. Winning-player stalemate remains penalized by Expected-Points loss. The special multi-move Brilliant sacrifice-to-stalemate rule remains deferred.
- Bundled `stockfish-18-lite-single.js` source contains the `UCI_ShowWDL` option string; independent browser QA subsequently confirmed actual Stockfish 18 WDL emission in Chromium (145 lines) and Firefox (146 lines), with all observed triplets summing to 1000.
- Source-level validation: all 7 inline JavaScript blocks in `game.html` parsed successfully with V8 `new Function`. Pure-function checks verified WDL parsing, white/black perspective conversion (0.75 / 0.25 for a 600/300/100 WDL triplet), and threshold boundaries. These are syntax/unit checks only, not browser/runtime QA.
- **Independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `4720c0e1c62762527b33b24de0285cdf66db4d5f`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`; desktop `1280×800`, tablet landscape `1024×768`, tablet portrait `768×1024`, and mobile `390×844`. Actual Stockfish 18 WDL output was observed in both browsers (145 Chromium lines, 146 Firefox lines; all WDL triplets summed to 1000). Parsing, perspective, and threshold tests passed (25/25). Checkmate by both colors received Best; a winning-player forced stalemate was penalized as Blunder. Same-piece badge replacement, responsive badge placement, standard-variant guard, cache namespace, and no-error checks passed. Runtime Great/Miss transitions, losing saving-stalemate cases, and live missing/malformed-WDL fault injection were not exercised. The tested implementation's material-count shortcut for saving stalemate was identified as insufficiently reliable and has been removed in follow-up commit `841d2ee87036f3e3bf1056a8828718cabde158ac`; targeted retest is pending. Gemini remained read-only. No staging push.


**Independent QA and Great-threshold refinement (2027-01-02):**
- User supplied independent read-only QA on exact development HEAD `55c0437f3a50dcfb19238d2a42989c93b1573713`, covering application commit `dea8ec832d816bb1efd721a92b7ff0cd67d58cd3`. Chromium `131.0.6778.33` and Firefox `132.0` both passed all executable A1–A5 stalemate/checkmate, B1–B5 Great, and C1–C5 Miss tests. Zero uncaught page errors and zero unhandled promise rejections. Repository clean; no deployment.
- Verified results include saving/equal/winning stalemate, checkmate by both colors, Great losing-to-equal and equal-to-winning transitions, Miss best-continuation evaluation and exact 0.70 boundary.
- QA identified that Great was awarded for a tiny `0.499 → 0.501` transition (+0.002 EP), which is likely too sensitive to WDL rounding and insufficient evidence of a genuinely critical move. QA also confirmed that the documented “only good move” Great criterion is not implemented.
- Follow-up refinement on development: require both a qualifying 0.50 boundary crossing and at least +0.05 Expected Points improvement for Great. This preserves tested +0.05 and +0.10 examples while rejecting the +0.002 boundary noise. This 0.05 buffer is a conservative local safeguard, not a published Chess.com threshold.
- Targeted QA on exact development HEAD `58c8e1d91f060e44b0e040343f15b0f1bf06dfc1` returned **FAIL**: Chromium found that nominal `0.45 → 0.50` (+0.05) was rejected because IEEE 754 subtraction produced `0.04999999999999999`. Tiny transitions (`+0.002`, `+0.04`, and `0.45 → 0.499`) were correctly rejected; other tested Great, Miss, EP threshold, variation-integrity, and error-handling cases passed. Firefox could not launch in the Windows sandbox (`NS_ERROR_FAILURE`), so no Firefox result is available for this run. The report also found that `stockfishExpectedPoints()` itself accepted a non-1000 WDL total if called directly, despite the parser rejecting such input.
- **Corrective implementation committed on development:** `d22a22381effe29d92be158592e82acbf0df73d3` — `Fix Great Expected Points floating-point boundary`. Changed `game.html` to use a `1e-9` tolerance on the minimum +0.05 EP transition and to reject any WDL total other than exactly 1000 inside `stockfishExpectedPoints()`. Targeted Chromium regression QA and Firefox QA remain pending; do not mark this fix verified until tested. “Only good move” remains deferred pending legal-alternative evaluation.
- No staging or production deployment.
 
**Classification-alignment implementation update (2027-01-02):**
- User delegated the implementation choices with the explicit goal of matching Chess.com Classification V2 as closely as the available evidence permits.
- Changed `game.html`: actual stalemate now uses the same Expected-Points-loss calculation as ordinary moves, with terminal result fixed at 0.50 EP. This removes the contradictory requirement for a pre-move forced-mate score when a legal immediate drawing move exists. A draw from a losing/equal position is not penalized; a draw that throws away a winning position is classified by the EP loss.
- Great now uses the documented critical-outcome transition (best move crossing the 0.50 losing/equal/winning boundary); removed the unsupported extra 0.05 EP minimum. The “only good move” case is not yet implemented because it requires evaluating alternatives.
- Miss now compares the played move with the engine's best continuation: when the best continuation reaches at least 0.70 EP for the mover but the played move ends at 0.50 EP or lower, classify Miss. The 0.70 threshold is a rating-independent local approximation, not a published Chess.com cutoff.
- Existing ordinary Brilliant heuristic remains unchanged for this incremental update. A robust sacrifice detector and multi-move sacrifice-to-stalemate attribution remain future work. Tricky and Book remain unavailable until rating-relative difficulty and verified opening-book evidence exist.
- **Direct WDL validation correction (2027-01-02):** Gemini's follow-up QA found that direct calls to `stockfishExpectedPoints()` accepted negative WDL components when their sum was 1000. Commit `12b35c18abb9c7c0ce3d5b4ce2182a237399ebee` adds explicit non-negative checks for `win`, `draw`, and `loss` before calculating Expected Points. Parser behavior and the exact-1000 total requirement are unchanged.
- **Independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `69eb10491faf6a85324aace295db5021d02463a3` (application fix `12b35c18abb9c7c0ce3d5b4ce2182a237399ebee`). Environment: Windows 10.0.26300 x64, Node.js `v24.11.1`, Playwright `1.66.1`, Chromium `161.0.8219.4`, Firefox `162.0.1`. Testing used an isolated read-only archive and an in-memory QA hook; no repository files were modified.
- All 7 inline script blocks passed syntax checks. Direct `stockfishExpectedPoints()` validation passed all 18 reported cases, including negative win/draw/loss values, malformed values, missing fields, non-finite values, and valid WDL triplets. `parseStockfishWdl()` passed all 9 parser cases. All 4 perspective checks passed.
- Great boundary regression passed `8/8`; ordinary Expected Points thresholds passed `11/11`; mocked Miss cases passed `5/5`; real Stockfish 18 Lite WASM integration passed `4/4` (opening move, White checkmate, Black checkmate, and winning-to-stalemate penalty). Variation integrity/stale async handling passed, both error-handling cases passed, and all 4 responsive viewports passed. Chromium reported 0 uncaught page errors and 0 unhandled promise rejections.
- **Browser limitation:** Firefox `162.0.1` could not launch a page in the Windows sandbox (`browserContext.newPage: Target page, context or browser has been closed`). Firefox runtime verification is BLOCKED, not passed. No Chromium test failures were reported.
- QA safety confirmation: Gemini reports its working tree remained clean on local `test` at `58c3a7e8615c3c45af1246bc2846ec2e9fde823d`; no files, commits, branches, pushes, staging, or production deployments were changed by QA. This feature remains on `development`; no staging or production deployment was made.

**Initial implementation (2027-01-02):**
- Commit: `98d1898386806a15508e481513c99ded2097350c` — `Classify Free Move attempts on the board`.
- Changed `game.html` only. Each variation move now retains its before/after FEN, mover, UCI, classification state, and resulting classification. Before/after positions are evaluated through the existing Stockfish review worker/cache at depth 14.
- The current position displays a compact badge on the moved piece's top-right corner; pending analysis shows an ellipsis. Classifications are stored per variation move, so navigating the variation can restore the relevant badge and moving the piece again displays the newer move's label. Moves made before Stockfish finishes initializing remain pending and are retried when the engine becomes ready.
- Added conservative heuristics for Brilliant (best move plus a non-pawn piece offer that the engine's best reply declines), Great (best move changing a materially losing evaluation to approximately equal or better), and Miss (a clear winning opportunity in the root evaluation is not retained). These are project heuristics, not Chess.com-equivalent definitions. Standard labels use the existing `classifyMove()` thresholds.
- **Initial independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `11137ae82bd696eece91b4633556125b1354c89c`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`.
- Basic classification, same-piece badge replacement, different-piece badge placement, variation navigation, branch replacement, rapid-move async handling, original-game-state integrity, four viewport sizes, and engine-unavailable behavior passed in both browsers. No uncaught page errors, unhandled promise rejections, or application console errors were reported.
- QA identified two failure-state defects: pending ellipses could remain indefinitely if Stockfish failed after a move, and unavailable classifications were silently hidden. It also noted that special moves, board flipping, light-theme contrast, and promotion badge overlap were not exercised.
- **Corrective implementation (2027-01-02):** mark every pending variation classification unavailable when Stockfish startup or a running worker fails; render a neutral em-dash badge with an accessible title explaining that Stockfish could not evaluate the move. A direct attempt to classify a move after the engine has already failed also triggers a board refresh. Brilliant heuristic intentionally unchanged pending stronger position-specific evidence.
- **Corrective independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `af9c5f1fb462c7cd56b180b9b34c320fba46dc69`, including correction `b959a29c44f97b4d63b9e785a97d359f7df457f3`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`.
- Startup failure and already-unavailable engine states rendered the neutral em-dash badge with the explanatory title/ARIA label in both browsers. Multiple pending moves all transitioned to unavailable and restored correctly while navigating backward. Normal classification regression (Best, Blunder, Good), badge replacement, branching, navigation, and original-game-state isolation passed. Four viewport sizes passed; 0 page errors, unhandled promise rejections, or application console errors were reported.
- **Historical limitations from the earlier corrective QA, superseded by the latest targeted QA below:** post-`uciok` failure timing and special-move/visual coverage were initially inconclusive or untested. The subsequent targeted QA directly verified the post-`uciok` pending-to-unavailable transition and the listed special moves, themes, and responsive layouts. Board flipping and black promotion remain outstanding.
- **Latest targeted independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `c2205ea36d7915d64b1b259e8615f1798fb19278` (this plan-only commit is the current development HEAD; application code matches `b959a29c44f97b4d63b9e785a97d359f7df457f3`). Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`; Chromium's `navigator.onLine` was overridden only to enter Review/Free Move, and external HTTPS requests were blocked so local Stockfish WASM ran in isolation.
- The post-`uciok` runtime worker-error path was directly simulated while a move classification was pending in both browsers: pending `…` changed to unavailable `—` with the expected accessible explanation. White kingside/queenside castling, black kingside/queenside castling, white queen/rook/bishop/knight promotion, en passant, captures, giving check, responding to check, checkmate/stalemate terminal UI behavior, light/dark badge visibility, and desktop/tablet/mobile responsive positioning passed in both browsers. No duplicate or misplaced badges were reported in the tested cases.
- **Terminal-position observation:** checkmate and stalemate currently display the unavailable `—` badge because Stockfish cannot return a normal legal-move search result from the terminal position. This is not yet the desired behavior: the user has since specified that checkmate should be Best and that stalemate classification must depend on whether it saves a genuinely losing endgame, whether a necessary sacrifice forces it, and whether a winning continuation was thrown away. The new rules are recorded above and remain unimplemented/unverified.
- **Remaining QA limitations:** board flipping could not be tested because `#utilityBtnRow` is hidden during Review/Free Move; black pawn promotion was not tested; Brilliant/Great/Miss special heuristic badges were not triggered. The reported checkmate/stalemate PASS verifies clean terminal UI handling only, not the desired classification semantics.
- Environment reported 0 uncaught page errors, 0 unhandled promise rejections, and 0 unexpected application console errors. Working tree was clean before and after; no files, commits, branches, pushes, staging, or production changes were made by Gemini.
- **Focused follow-up QA review (2027-01-02): PASS WITH LIMITATIONS after independent evidence review** on exact development HEAD `9cfb233a641f362eab38f6d3ff248b9b2ba1b96c` (application code unchanged at `841d2ee87036f3e3bf1056a8828718cabde158ac`). Gemini reported Chromium `131.0.6778.33` and Firefox `132.0`, Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, viewport `1280×800`, clean working tree, and zero uncaught page errors or unhandled promise rejections.
- **Verified by the report:** winning-player Sam Loyd stalemate (`10.Qe6`) was penalized as Blunder using real local Stockfish 18 WASM in both browsers; Great and Miss transitions and their negative controls passed using deterministic FEN-keyed Worker mocks; 11 Expected-Points threshold cases passed, including the deliberate `<= 0.000001` Best epsilon; the removed material-count shortcut was confirmed absent by source inspection.
- **Critical QA limitation:** the A1 and A2 saving-stalemate fixtures reused the pre-`10.Qe6` FEN and mocked `bestmove c8e6` (a move that immediately produces stalemate) while simultaneously reporting pre-move `wdl 0 0 1000` (White Expected Points 0.00), and in A1 also `score mate -3`. These are not coherent engine evaluations: if the side to move has a legal move that forces immediate stalemate, a correct search cannot simultaneously establish that the opponent has a forced mate against that side or that its best achievable Expected Points are 0.00. The mocks exercise the application's forced-mate gate, but do not prove that a real engine can produce valid forced-mate evidence for a genuine saving-stalemate position. More fundamentally, the current gate appears logically unreachable with sound engine output: if a legal move immediately produces stalemate, the side to move can avoid being mated, so the same pre-move position cannot correctly be scored as a forced mate against that side. Therefore A1/A2 semantic behavior is **INCONCLUSIVE**, and the current forced-mate-evidence rule requires design review rather than merely another mock test. A5 is source inspection only; no live lone-minor mating-net position was tested.
- B1/B2 confirm the transition logic under deterministic mocked WDL values, not live Stockfish positions. A3 is the only reported stalemate case using real local Stockfish. B3 confirms the deliberate numerical epsilon; it is a small tolerance, so positive losses up to and including `0.000001` are treated as Best.
- **Release decision:** do not treat the saving-stalemate rule as fully validated. The Great/Miss transition implementation and winning-player stalemate regression have targeted evidence, but saving-stalemate Best needs a logically coherent, reproducible position and real engine evidence (or a clearly scoped unit test of the gate without claiming a chess-position validation). No application files or branches were changed and no staging/production deployment occurred during this QA.
- **Current release decision:** keep on development. Do not stage until terminal-position classification requirements are implemented and tested, and remaining feasible coverage (especially black promotion and board orientation if a supported UI path exists) is assessed. No staging push or production change has been made.


**Great-only-good-move implementation (2027-01-02):**
- User approved the 0.05 Expected-Points margin as a clearly labelled local approximation and approved prioritizing Great before the later saving-stalemate and Brilliant work.
- Commits on `development`: `9e2df3900ce07bbf0690866bf20c6ec4f5b61b6f` — `Detect Great moves that are the only good option`; `90e2abb46957c8d0190a755856be5a1f284433e6` — `Validate forced-move Great comparison results`.
- Changed `game.html` only. When a played move is the engine's best move but does not qualify through a losing/equal/winning boundary transition, the classifier now evaluates every legal root move using Stockfish WDL with the root move constrained by UCI `searchmoves`. It awards Great only if every alternative loses more than 0.05 Expected Points compared with the selected move.
- Forced-move comparisons request the same engine depth and WDL data. If cached results have unequal completed depths, the comparison is rerun through the local Stockfish worker at one depth. Missing, malformed, mismatched, or incomplete results fail closed: no Great label is added, and ordinary Expected-Points classification continues.
- Great is evaluated before the existing Brilliant heuristic, as approved. The 0.05 EP criterion is a project approximation; it is not a published Chess.com threshold. The existing Great boundary-transition threshold remains unchanged.
- **Testing status:** implementation is committed on `development`. A V8 syntax parse of all seven inline JavaScript blocks in `game.html` passed. This is a syntax check only; browser/runtime QA has not yet been reported. Request targeted independent QA for unique-good-move positive/negative cases, forced-search depth consistency, promotion/castling legal-move enumeration, analysis-state integrity, and regression of existing Great/Brilliant/Miss classifications. No staging or production deployment.


**Independent QA — Great "only good move" classification (2027-01-02): PASS WITH LIMITATIONS**
- Exact tested `origin/development` HEAD: `9afd2e8f750a56690bc9d200259518956677c525`; application implementation commit: `90e2abb46957c8d0190a755856be5a1f284433e6`. Gemini used an isolated read-only archive snapshot and an in-memory QA hook. Its local repository remained clean on `test` at `58c3a7e8615c3c45af1246bc2846ec2e9fde823d`; no repository, branch, commit, staging, or production changes were made.
- Environment: Windows 10.0.26300 x64, Node.js `v24.11.1`, Playwright `1.66.1`, Chromium `161.0.8219.4`. Firefox `162.0.1` was BLOCKED at `browserContext.newPage` because the browser context/page closed in the Windows sandbox.
- All seven inline classic JavaScript blocks passed syntax parsing. Source inspection confirmed all legal root moves are enumerated, forced with UCI `searchmoves`, compared using WDL at consistent completed depth, and rejected if WDL is missing/invalid, returned UCI mismatches, or the selected move is not the engine's best. Great runs before Brilliant.
- Real Stockfish 18 Lite WASM positive test: FEN `6k1/6pp/8/8/8/8/5rPP/6K1 w - - 0 1`, six legal moves, selected `g1f2`, all alternatives at 0.00 EP, selected move at 0.50 EP, depth 12, elapsed 250ms; classified Great. Because this position may also satisfy the boundary-transition criterion, a separate mocked isolated positive test exercised `analysisIsOnlyGoodMove()` directly: selected EP 0.80 vs alternatives 0.74, six forced searches, Great.
- Negative controls passed 8/8: two moves within 0.05 EP; exact 0.05 boundary; selected move not engine best; missing WDL; malformed WDL; mismatched depths; wrong forced UCI; failed forced search. Ordinary EP thresholds passed 11/11. Great outcome-transition regression passed 4/4, including rejection of 0.499→0.501 and 0.47→0.51. Variation integrity passed: delayed e4 classification restored correctly after e5 and navigation, without changing actual game history.
- White kingside/queenside castling and en passant UCI enumeration passed. Promotion runtime coverage is NOT VERIFIED: the supplied FEN was invalid for promotion because the Black king occupied e8 and blocked the pawn's destination. Source inspection confirmed lowercase UCI promotion suffix formatting, but this does not replace a valid runtime promotion test.
- Responsive Chromium checks passed at 1280×800, 1024×768, 768×1024, and 390×844; no horizontal overflow. Chromium reported zero uncaught page errors and zero unhandled promise rejections.
- Performance limitation: the six-legal-move real-engine test took 250ms. The 20-legal-move test was mocked and took 63ms, so it is not a real-engine latency benchmark. The algorithm can request N depth-12 forced searches for N legal moves when the boundary-transition path does not apply; 30–50 legal moves may therefore be expensive. Real high-mobility middlegame latency remains unmeasured.
- **Disposition:** accept the Great implementation as **PASS WITH LIMITATIONS**, not full browser-matrix completion. Before staging consideration, fix the promotion fixture and run real-engine latency measurements in high-mobility positions. Do not change the 0.05 EP criterion based on this report. Firefox remains unverified due to environment blockage. No staging or production deployment.

## 6. Next planned work

### Loading-animation concepts and selection

**Status: COMPLETE — three themes, equal-probability random selection, and minimum 3,000ms display duration independently QA-passed**

**Minimum loading visibility update (2027-01-02):**
- Initial commit: `4230410340839dfc4ac21bd0d36a4ea95617420a` — `Keep Quiz loading visible for at least three seconds`.
- Changed `quiz.js` only. The loading overlay is intended to remain visible for at least 3,000ms from the time it is shown. If question loading finishes sooner, the overlay waits for the remaining minimum duration; if loading takes longer, it remains visible until the existing completion path requests hiding.
- The implementation guards against duplicate hide requests with one pending timer per loading cycle. Starting a new loading cycle clears any pending hide timer and resets the start timestamp.
- **Initial independent QA (2027-01-02): PARTIAL — timing precision correction required.** Gemini tested exact development HEAD `a6f2fbec5a6711b31abdb23bab9e0b532c98c85f` in Chromium `131.0.6778.33` and Firefox `132.0`. Syntax, slow loading, duplicate hide requests, new-cycle timer cancellation, all four operation paths, animation previews, responsive layouts, and error monitoring passed. However, fast-load measurements included `2999.3–2999.5ms` in Chromium and `2999.0ms` in some Firefox operation runs, slightly below the strict 3,000ms requirement. This is treated as a specification miss, not rounded up.
- Timing-margin correction: commit `6810ff84c96983ccfe3e5a35e38026d1f586622a` — `Add timing margin to minimum loading duration`. The delayed hide timer now adds a 50ms scheduling margin to the remaining minimum duration. The configured minimum remains 3,000ms; the margin is intended to absorb observed sub-millisecond timer/measurement jitter.
- **Independent corrective QA (2027-01-02): PASS** on exact development HEAD `3eae1c70110b220f583d8bdf8378f72a8beae219`, including timing-margin commit `6810ff84c96983ccfe3e5a35e38026d1f586622a`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, npm `9.2.0`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`; fresh read-only clone, exact remote HEAD match, clean working tree.
- `node --check quiz.js` passed (exit code 0). Fast-loading tests using a 150ms mock and MutationObserver passed all 20/20 runs: 10 Chromium measurements of `3049.2–3049.7ms` and 10 Firefox measurements of `3049–3052ms`, all above the strict 3,000ms minimum.
- Slow-loading tests using a 4,200ms mock kept the overlay visible at 3,100ms and hid at `4202.2–4203ms`, with no extra three-second delay. Three duplicate hide requests created one pending timer; new loading cycles canceled the prior timer and independently respected the minimum.
- Study, Quiz, Retry Missed, and Resume passed in both browsers. All three deterministic animation previews remained mutually exclusive and selectable. Desktop `1280×800` and mobile `390×844` had no horizontal overflow; mobile fast-load measurements were `3049.5ms` (Chromium) and `3052ms` (Firefox).
- Zero unhandled promise rejections and zero uncaught page errors. Console errors were limited to identified external AdSense/local-server test-environment noise; no unexpected application console errors.
- **Resolution:** The 50ms scheduling margin meets the strict minimum in all reported measurements while preserving immediate hide behavior after slow loading completes. Marked complete. No staging push has been made.

**Status: COMPLETE — all three loading concepts and equal-probability random selection independently QA-passed**

**The three selected themes:**
1. **Medical Pulse** — completed and QA-passed; keep as a selectable animation.
2. **Knowledge Journey** — completed and independently QA-passed.
3. **Question Cards** — current concept in development; medical-study cards are sorted into category trays.

**Confirmed design and behavior requirements (2027-01-01):**
- Each theme must have a distinct visual design while retaining the medical/educational identity.
- Use a minimal, simple, polished style; avoid unnecessary detail or visual clutter.
- Each animation loops continuously until its loading operation finishes.
- Once the concepts are completed, randomly select one of the three for each supported loading operation: Study, Quiz, Retry Missed, and Resume.
- Each concept has an equal selection probability (1/3).
- Consecutive operations may select the same animation; do not force alternation or prevent repeats.
- Keep Medical Pulse intact. Do not replace it with Knowledge Journey or Question Cards.
- Develop and polish one concept at a time. Medical Pulse and Knowledge Journey are complete; Question Cards is the current concept.

**Question Cards visual direction (confirmed 2027-01-02):**
- Use medical-study themed cards being sorted into clear category trays/slots.
- The animation should communicate sorting at a glance: a card emerges, moves into its matching category, and settles before the next card is sorted.
- Keep the visual compact and minimal, with simple medical/learning symbols and short category labels rather than dense or tiny question text.
- Loop continuously until loading ends. Under `prefers-reduced-motion`, keep Question Cards moving with restrained, gentle motion rather than replacing it with a static pose.

**Question Cards initial implementation (2027-01-02):**
- Added a compact sorting scene in `quiz.html` with three medical-study category trays: Anatomy, Physiology, and Clinical.
- Added three illustrated study cards (Bone, Heart, and Care) that appear from a central source position, move into their matching trays, settle, and fade before repeating.
- Added staggered card/bin timing to communicate sequential sorting. The reduced-motion policy is now to retain the gentle sorting loop rather than pinning opaque cards over the trays.
- Added deterministic preview selection in `quiz.js` via `?loadingAnimation=question-cards`; Knowledge Journey and Medical Pulse previews are also available.
- Application commits: `72baebc2b01658a1b3cee7b84660a16bb274bd86` (scene markup/styles), `8197544d096f119567e74f8525d1c11715821232` (preview selection), and `05f13fc2890ec89d999315bcdb0525ee8d096a59` (stagger sorting sequence).
- **Initial independent QA (2027-01-02): FAIL** on exact commit `1e7a757551a5a0f7380bae3426a2d5d41f306cae`, tested in Chromium `131.0.6778.33` and Firefox `132.0` with Playwright `1.49.0`. `node --check quiz.js` passed; the reported sorting, themes, eight viewport sizes, three-cycle looping, loading lifecycles, and Medical Pulse/Knowledge Journey regressions passed. Reproducible visual defects in both browsers: settled cards covered the category tray labels/icons (64.2%–74.3% tray overlap, fully obscuring labels in reduced-motion mode); the middle label was abbreviated to `PHYSIO`; and settled cards were 1.61–1.75px below tray center with tight tilted-corner clearance. QA also confirmed the implementation used a static reduced-motion pose, matching the previous plan text but conflicting with the user's preference to keep this loading animation moving. No staging push was made.

**Question Cards corrective implementation (2027-01-02):**
- Commit: `20932d06a72668205364af8b8968e04859732653` — `Improve Question Cards tray clarity and reduced-motion behavior`.
- Changed `quiz.html` only. Expanded the trays and reserved a dedicated upper area for each tray icon and full category label, while moving the settled card into the lower area so the label remains visible.
- Reduced card dimensions and adjusted its horizontal/vertical target to align with the tray's lower card area and improve clearance around tilted corners.
- Changed `PHYSIO` to `PHYSIOLOGY`.
- Removed the static Question Cards reduced-motion pose. The sorting animation and tray pulse now retain their gentle 5.4-second loop under `prefers-reduced-motion`; other loading-animation reduced-motion rules are unchanged.
- **Independent corrective QA (2027-01-02): PASS** on exact development commit `b9508cf577de2514e16e8b29ca3d9fcd80c2b2d7`, Chromium `131.0.6778.33`, Firefox `132.0`, Playwright `1.49.0`. `node --check quiz.js` passed. Both browsers passed tray/icon visibility, zero card-label/icon overlap, full `PHYSIOLOGY` label fit, card alignment and corner clearance, three-cycle looping, light/dark themes, all eight viewports, reduced-motion continuous animation, Study/Quiz/Resume/Retry Missed loading lifecycles, and Medical Pulse/Knowledge Journey regression checks. No uncaught page errors. No staging push was made.

**Equal-probability selection implementation (2027-01-02):**
- Commit: `f7971aaa80a7ae1b7e6403be86d7ca461f8bf439` — `Randomize completed Quiz loading animations`.
- Changed `quiz.js` only. Each call to `showQuizLoadingScreen()` now selects from `medical-pulse`, `knowledge-journey`, and `question-cards` using `Math.floor(Math.random() * 3)`, giving each entry an equal one-third interval under the standard uniform `Math.random()` contract.
- Selection occurs independently on every loading operation; consecutive repeats are allowed. Explicit `?loadingAnimation=medical-pulse`, `?loadingAnimation=knowledge-journey`, and `?loadingAnimation=question-cards` query values remain deterministic QA previews. Unrecognized or absent values use random selection.
- **Independent random-selection QA (2027-01-02): PASS** on exact development commit `96bcd3188f4660ab1e1e3da1bd69e944da1ac56d`, which includes application commit `f7971aaa80a7ae1b7e6403be86d7ca461f8bf439`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`. Remote and local HEAD matched; working tree was clean.
- Source inspection confirmed exactly three equally sized selection intervals, valid preview overrides bypassing randomness, invalid/empty/absent preview values using randomness, stale theme classes cleared on each call, and all four operation types sharing the same selection path.
- All 12 deterministic boundary tests passed in both browsers, including exact `1/3`, `2/3`, and `1 - Number.EPSILON / 2`; each selection made exactly one random call. A 30,000-draw sanity check yielded Medical Pulse 33.05%, Knowledge Journey 33.10%, and Question Cards 33.85%, all within the predefined 32%–34.7% range.
- All three valid preview values and absent, invalid, and empty query cases passed. Study, Quiz, Retry Missed, and Resume passed end-to-end loading lifecycle checks, as did rejection cleanup. Deterministic double and triple consecutive repeats passed, confirming repeats are allowed and no alternation is enforced.
- Medical Pulse, Knowledge Journey, and Question Cards regression checks passed in both browsers. `node --check quiz.js` passed (exit code 0); zero uncaught page errors were reported. External AdSense and local static-server POST failures were identified as test-environment noise, not loading-system defects.
- **No staging push has been made.**

**Knowledge Journey visual direction (confirmed 2027-01-02):**
- Depict a simple, friendly side-view stickman student.
- Use a simple illustrated winding trail; a realistic road/perspective treatment is not required.
- The stickman should briefly interact with landmarks during the journey rather than merely pass them. Keep interactions small and readable at the compact loading-visual size.
- Use a restrained narrative sequence: book (study) → medical cross (medicine) → graduation cap (completion/mastery). The graduation cap is the proposed additional final landmark, based on the QA design assessment.
- Add subtle dynamic scaling to suggest depth, with the character's feet anchored to the path. Avoid exaggerated perspective and visual clutter.

**Knowledge Journey implementation (2027-01-01):**
- Added to `quiz.html`: a side-view stickman walking along a gently winding path with two simple learning/medical milestones.
- Added looping walking limb movement and a travel cycle that fades at the end before restarting.
- Added to `quiz.js`: deterministic preview override via `?loadingAnimation=knowledge-journey`. Without the override, Medical Pulse remains the default; random selection is intentionally deferred until all three concepts are complete.
- Added a reduced-motion static pose for the stickman.
- Implementation commits: `669d578a703cc1df75daebf386e447cb76027bd2` (markup/styles), `af485149e8c0eb621e725df42470f6539120f08e` (preview selection), and `5c513a1f52e1716bf94fdc7bcd8476480c2d3dfc` (reduced-motion handling).

**Baseline QA result (2027-01-02): FAIL**
- Exact tested commit: `12bbacf2a480bd7b324c7a9330b3037c45f58c8f` (`Record Knowledge Journey perspective and landmark refinements`).
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux; headless local HTTP server.
- `node --check quiz.js` passed. This is a syntax result, not a browser pass.
- Default Medical Pulse behavior, preview selection, theme adaptation, reduced-motion animation stopping, loading lifecycle cleanup, and absence of page errors passed.
- Three reproducible visual/geometry defects were found in both browsers and all eight tested viewports:
  1. **High:** Stickman moves beyond the right edge and is fully clipped while still opaque for the final portion of the loop. The `journeyTravel` horizontal coordinates assume a wider scene than the actual `190px` visual container.
  2. **High:** Stickman's feet drift substantially below the winding path, overlap the medical-cross milestone, and remain misaligned in reduced-motion mode. The three linear vertical animation stops do not follow the SVG Bézier path.
  3. **Medium:** Circular milestone landmarks render as narrow vertical ovals because the `240×90` SVG viewBox is stretched into a `190×90px` box with `preserveAspectRatio="none"`.
- **Minor:** Reduced-motion limbs stack over the torso, so the static pose does not read clearly as a standing/walking figure.
- Card framing itself had no horizontal document overflow or card clipping at the eight tested viewport sizes. The inner-scene defects persisted at every viewport.
- Theme contrast and loading cleanup passed. CDN certificate failures and local site-presence endpoint 404/501 responses were environment limitations, not attributed to Knowledge Journey.
- Native `beforeunload` OS prompts and physical-monitor 60fps smoothness were not directly verified.

**Design assessment from QA:**
- Subtle scale ramp is feasible; keep the feet anchored to the path and use a bottom transform origin.
- Three landmarks are likely the right maximum for this compact stage. The recommended story is book → medical cross → graduation cap. A brain or DNA helix inside a tiny icon risks becoming illegible.
- A subtle path shadow/ribbon or taper could add depth, but avoid adding complexity before correcting geometry.

**First correction pass (2027-01-02):**
- Commit: `2fd5e0c3defb9e28e9335c7a028d180aa66e33b3` — `Fix Knowledge Journey path geometry and landmarks`.
- Changed `quiz.html` only. Expanded the visual stage to match the SVG's 240px coordinate width and removed the non-uniform SVG stretching.
- Replaced the independent left/top keyframes with a CSS motion path based on the illustrated winding route, anchoring the walker's bottom-center to the route. The route endpoint was moved inward to keep the full character within the scene.
- Added a third graduation-cap milestone. Added short holds at the book and medical-cross milestones, with a brief arm gesture during each hold.
- Added subtle scale variation along the journey and a clearer static limb pose for reduced-motion users.
- **Testing status:** Not yet run. These are implementation changes, not verified fixes. No syntax or browser/runtime test has been claimed.

**Second QA result (2027-01-02): FAIL**
- Exact tested commit: `90bb01e1612b162e9958588e36259c5ebae0c876`.
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux x86_64; Python `3.11.2`, Node `v18.20.4`.
- `node --check quiz.js` passed; this does not validate CSS.
- Confirmed defect: the CSS `offset-path: path(...)` used `px` units inside CSS path data. Both browsers rejected the declaration; `CSS.supports(...)` returned false and computed `offsetPath` was `none`. The walker remained at `left:0; top:0`, away from the route, with top/left clipping during scaling. Landmark interactions could not be verified.
- Confirmed passes: all three landmarks rendered as circles; the graduation cap was recognizable; light/dark theme contrast, responsive card fit at all eight viewports, Medical Pulse default, Knowledge Journey query override, loading lifecycle, and no uncaught JS errors.
- Reduced-motion limb angles formed a clearer pose, but character placement still failed because the motion path was invalid.
- Browser evidence was consistent in Chromium and Firefox. CDN and site-presence endpoint limitations were unrelated environment constraints.
- QA also noted that the limb swing keyframes span the full 6.2-second travel cycle, producing only about three full swings; walking cadence should be visually assessed after path travel is restored.

**Motion-path syntax correction (2027-01-02):**
- Commit: `7122b60c38b5941f7d51c22f9ba185d88593e1c3` — `Fix Knowledge Journey CSS motion path syntax`.
- Changed `quiz.html` only: removed `px` units from the coordinate values inside CSS `path()`, retaining the same numeric geometry.
- **Testing status:** Independent browser QA PASS on development commit `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c` (application fix commit `7122b60c38b5941f7d51c22f9ba185d88593e1c3`).

**Final QA result (2027-01-02): PASS**
- Exact tested commit: `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c`; application fix commit: `7122b60c38b5941f7d51c22f9ba185d88593e1c3`.
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux x86_64; Python `3.11.2`, Node `v18.20.4`.
- `node --check quiz.js` passed. Both browsers accepted the unitless CSS motion path; computed `offsetPath` was valid.
- Walker followed the winding route for more than two cycles, with measured foot-to-path error within `±0.1px`. No visible character clipping occurred while opaque; the invisible loop boundary briefly places the left edge at `-1px`.
- Book → medical cross → graduation cap sequence passed. The walker paused and gestured at the first two landmarks, arrived at the cap, and all landmarks remained circular.
- Reduced-motion mode displayed a clear static pose directly on the route with `0.0px` measured foot-to-path error.
- Responsive checks passed at all eight target viewports in both browsers. Light/dark themes, Medical Pulse default, Knowledge Journey query override, Quiz/Study/Resume loading cleanup, rejection/navigation cleanup, and zero uncaught page errors passed.
- **Non-blocking polish observation:** Walking cadence is deliberately slow, with approximately three half-stride swings over the 6.2-second travel cycle (roughly 0.85–0.95 seconds per swing). QA described it as a gentle stroll. No cadence change has been made; treat a faster cadence as optional visual polish, not a defect.
- Offline CDN and site-presence endpoint failures were environment limitations and not attributed to this animation.

**Next actions:**
1. Treat the three loading themes and their equal-probability random selection as complete. Reopen this work only if a new reproducible defect is reported.
2. HOME-002 saved missed-question deletion failure handling is independently QA-verified and resolved.
3. The minimum 3-second Quiz loading visibility update is independently QA-verified and resolved. Review the broader project roadmap with the user before selecting the next task. Staging pushes are authorized by the user; preserve the required version-bump and verification workflow for each deployment.

### First-paint Quiz loading visibility

**Status: RESOLVED — independent Chromium/Firefox QA PASS; approved for staging**

- User-reported defect: the Quiz/Study page briefly displayed underlying page content before the loading overlay appeared. The previous overlay markup started with the `hidden` class and only became visible when `initSession()` later called `showQuizLoadingScreen()`.
- Implementation commits:
  - `20cb0e11488145ea136aa3fa426c9a8c274b53bb` — `Show Quiz loading screen on first paint` (`quiz.html`).
  - `b7396bb1a3493ce19444c3f4a64ac594e587a55a` — `Coordinate first-paint loading and session errors` (`quiz.js`).
  - `c083f91ffc3920c5df0be2b5f56a63dbb0f1a36d` — `Preserve first-paint duration on invalid sessions` (`quiz.js`); ensures early session validation adopts the head-script start timestamp before hiding the overlay.
- Moved the loading overlay to the first element inside `body` and removed its initial `hidden` class, so it covers the page from the initial document render.
- Added a small synchronous head script that selects one of the three loading themes before the body is parsed, honors deterministic `loadingAnimation` preview parameters, records the initial start timestamp, and exposes the theme to first-paint CSS. The first `showQuizLoadingScreen()` call consumes this same selection and timestamp; subsequent loading operations continue using the existing independent equal-probability selection.
- Invalid/expired session state and question-loading failures now keep the overlay visible through the minimum duration, then show the existing localized error/toast (or an explicit invalid-session message) before redirecting, rather than redirecting underneath an opaque overlay before the user can see the message.
- Source-level checks confirmed the overlay is immediately after the body opening, is initially visible, all three themes have first-paint CSS selection, the initial animation/timestamp are consumed by JavaScript, and error branches await the visible error flow.
- **Independent QA (2027-01-02): PASS** on exact development HEAD `6cef0624e2b8d4191fbde1a7bd0bc5975d0ec00a`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`; desktop `1280×800`, mobile `390×844`. With `quiz.js` delayed `600ms` and Chromium CPU throttled `4×`, both browsers showed the full overlay on first paint with no underlying-page or blank/white flash. All three deterministic animation previews rendered exclusively and immediately; 30 random reloads per browser selected all three themes. Fast-load timing passed **40/40** runs: Chromium `3049.2–3050.3ms`, Firefox `3050–3051ms`. A mocked `4200ms` slow load hid shortly after completion (`4287.4ms` Chromium, `4331ms` Firefox), without an additional 3-second delay. Missing session, empty missed list, no questions, and repository rejection all showed visible errors after the minimum duration and before redirect. Study, Quiz, Retry Missed, and Resume passed. Desktop/mobile light/dark coverage passed; zero unhandled rejections and uncaught page errors. `node --check quiz.js` passed (exit 0). Duplicate-hide/new-cycle cancellation was not rerun on this exact HEAD; it was previously verified on the unchanged timer implementation at commit `3eae1c70110b220f583d8bdf8378f72a8beae219`.
- **Release rule:** Do not push this implementation to `test` until independent QA passes. On the eventual staging push, increment both `chess.html` and `game.html` staging patch versions and preserve production versions.

### Chess loading randomizer integration

**Status: RESOLVED — independent browser QA PASS; approved for staging**

- Independent QA passed on exact development commit 31da5aa03a619d6392b9991e5f659c5af2cf4655 in Chromium 131.0.6778.33 and Firefox 132.0.
- All three deterministic previews passed on both Chess pages; random selection passed 30,000-draw distribution checks in both browsers, and repeated selections produced no stale theme classes.
- Initial game-page loading passed all six browser/theme runs. Responsive and reduced-motion checks passed. Zero uncaught page errors and zero unexpected console errors.
- Full live Stockfish/Firebase/PeerJS preparation-stage progression was not tested because external requests were blocked in the isolated sandbox. Live staging/production deployment and pixel-by-pixel screenshot review were also not tested.
- QA report supplied by user on 2027-01-02. No implementation changes were needed after QA.
- Approved for staging. Before the staging ref update, increment the staging patch in both chess.html and game.html.

## 7. Recent decisions and history
- 2027-01-02: Inspected the current Free Move terminal-classification path on development HEAD `f10363f094e03ff7bf0853b430926ca5571eba9d`. Confirmed that terminal after-positions are currently sent to normal Stockfish review queries, which can return no score and leave the badge unavailable. Documented a design direction to detect checkmate/stalemate locally before normal evaluation; no application code changed. Brilliant stalemate sacrifice semantics need clarification before implementation.
- 2027-01-02: User clarified and approved terminal-position classification requirements for Free Move: checkmate = Best; actual saving stalemate in a genuinely losing endgame = Best; Brilliant only for an objectively necessary sacrifice that forces stalemate while facing imminent mate; speculative stalemate opportunities do not automatically earn Best; throwing away a winning continuation or allowing stalemate while winning is penalized according to evaluation loss. These requirements are documented under CHESS-ANALYSIS-001 and are not yet implemented or tested.
- 2027-01-02: Final targeted Free Move QA passed with limitations on exact development HEAD `c2205ea36d7915d64b1b259e8615f1798fb19278`. Both Chromium and Firefox passed white/black castling, all four white promotions, en passant, captures, check, check response, terminal UI handling, theme visibility, responsive positioning, and controlled post-`uciok` worker failure. Board flipping and black promotion remain untested. Checkmate/stalemate currently show unavailable badges; desired terminal classification semantics are now specified separately. No repository changes or deployments occurred during QA.
- 2027-01-02: Implemented first-paint Quiz loading visibility on development commits `20cb0e11488145ea136aa3fa426c9a8c274b53bb` (`quiz.html`), `b7396bb1a3493ce19444c3f4a64ac594e587a55a`, and `c083f91ffc3920c5df0be2b5f56a63dbb0f1a36d` (`quiz.js`). The overlay is first in the body and initially visible; the initial animation and start time are selected in the head before body parsing. Invalid-session and question-load error flows now show the error after the minimum loading visibility before redirecting; early session-validation failures adopt the initial timestamp too. Independent Chromium/Firefox QA pending; no staging push.
- 2027-01-02: First-paint Quiz loading visibility passed independent QA on exact development HEAD `6cef0624e2b8d4191fbde1a7bd0bc5975d0ec00a` in Chromium `131.0.6778.33` and Firefox `132.0`. Verified first-paint coverage under delayed JavaScript and CPU throttling, all three initial themes, 40/40 fast-load timings above 3,000ms, slow-load completion, four invalid/error paths, Study/Quiz/Retry Missed/Resume, desktop/mobile light/dark layouts, and zero uncaught page errors or unhandled rejections. `node --check quiz.js` passed. Duplicate/new-cycle timer cancellation was not rerun on this exact HEAD; it was previously verified on the unchanged implementation. Approved for staging; deployment pending.

- 2027-01-02: Minimum 3,000ms Quiz loading visibility passed corrective independent QA on exact development HEAD `3eae1c70110b220f583d8bdf8378f72a8beae219`, including timing-margin commit `6810ff84c96983ccfe3e5a35e38026d1f586622a`. All 20/20 fast-load measurements in Chromium and Firefox were `3049–3052ms`; slow-load completion, duplicate timer handling, new-cycle cancellation, all four operations, all three previews, responsive checks, and error monitoring passed. Marked complete; no staging push.
- 2027-01-02: HOME-002 passed independent QA on exact development HEAD `08b16eebbe5f439af53a8b1c843e39835e804dd2`, including application commit `d39ee5a774304299b3fc5989ecfa5607bcd7a157`. Successful deletion, false result, rejected repository promise, rejected fallback localStorage removal, mixed professor outcomes, and normal Home regression passed in Chromium and Firefox at desktop and mobile viewports. `node --check home.js` passed; zero unhandled promise rejections and zero uncaught page errors. Marked HOME-002 RESOLVED.
- 2027-01-02: HOME-001 storage-read hardening passed independent QA on exact development HEAD `3c8d9078a82ecd9d1bf00e35212fa465dfd3e6c3` in Chromium and Firefox. Normal behavior, individual and combined storage rejection scenarios, mixed success/failure, and all-read-failure scenarios passed at desktop and mobile viewports; `node --check home.js` passed, with zero unhandled promise rejections and zero uncaught page errors. Marked HOME-001 RESOLVED within its read-path scope. The separate `saveMissedQuestions(...).then(...)` write-rejection path was not in scope or tested.
- 2027-01-02: Random loading-animation selection QA passed on exact development HEAD `96bcd3188f4660ab1e1e3da1bd69e944da1ac56d` in Chromium `131.0.6778.33` and Firefox `132.0`. All 12 deterministic boundaries, 30,000-draw distribution sanity check, preview overrides/fallbacks, all four operation lifecycles, rejection cleanup, repeated selections, and three-theme regressions passed; `node --check quiz.js` passed and no uncaught page errors occurred. Loading-animation work is marked complete. No staging push.
- 2027-01-02: Question Cards initial independent QA returned FAIL on commit `1e7a757551a5a0f7380bae3426a2d5d41f306cae` in Chromium `131.0.6778.33` and Firefox `132.0`. Main defect: settled opaque cards obscured all tray labels/icons; additional minor findings were `PHYSIO` copy and 1.6–1.8px vertical offset/tight tilt clearance. Reduced-motion static pose matched the old plan but conflicted with the user's preference for continued animation.
- 2027-01-02: Implemented Question Cards corrections in `quiz.html` on commit `20932d06a72668205364af8b8968e04859732653`: larger trays with separate label/icon space, smaller lower-settling cards, full `PHYSIOLOGY` label, and a gentle continuous 5.4-second sorting loop under reduced-motion settings. Independent QA passed on `b9508cf577de2514e16e8b29ca3d9fcd80c2b2d7` in Chromium and Firefox; no staging push.
- 2027-01-02: Knowledge Journey final QA passed on development commit `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c` in Chromium `131.0.6778.33` and Firefox `132.0`. Unitless CSS motion path works; measured foot-to-path alignment stayed within `±0.1px`; landmark interactions, reduced-motion pose, eight viewports, themes, and loading lifecycle passed. Slow strolling cadence remains an optional non-blocking polish observation. No staging push has been made.
- 2027-01-02: Started Question Cards. User selected cards being sorted and confirmed a medical-study theme. Initial implementation added Anatomy, Physiology, and Clinical trays with Bone, Heart, and Care cards; sequential sorting, reduced-motion layout, and a deterministic preview override. Browser QA is pending.
- 2027-01-02: Confirmed Knowledge Journey should use a simple illustrated winding trail and have the stickman briefly interact with landmarks. Proposed three-landmark sequence: book → medical cross → graduation cap; subtle perspective scaling remains desired.
- 2027-01-01: Medical Pulse final QA passed on commit `7b5276fd3959f378df8617b5f74f2a9eb2569f3b`; animation marked complete.
- 2027-01-01: `home.js` storage-rejection observation recorded as a separate deferred reliability item. No fix has been implemented or verified.
- 2027-01-01: Confirmed the three selected loading themes are Medical Pulse, Knowledge Journey, and Question Cards. Once all three are complete, select randomly with equal 1/3 probability for Study, Quiz, Retry Missed, and Resume; consecutive repeats are allowed. Each animation loops until loading finishes.
- 2027-01-01: Agreed to use this file as the living project plan and handoff reference.

## 7. Production v2 reconciliation (2027-01-02)

**Status: PROMOTED — production v2.0 reconciliation completed; current release-notes work is on staging**

- User approved using the exact staging tree as the production release source while preserving the existing `main` history as the first parent of a reconciliation merge commit; `test` will be the second parent.
- Production Chess release label must be `v2.0` in both `chess.html` and `game.html`. Keep staging at `v1.1.64`; do not change the staging release label.
- Live HTTPS Service Worker upgrade/offline testing is not a production-promotion blocker by user decision.
- Gemini must independently test live Chess bot-start and real multiplayer functionality before production promotion. The previous staging QA did not verify live Firebase/PeerJS multiplayer or live Stockfish startup.
- Do not move `main` until targeted Gemini QA passes and the reconciled production candidate has been reviewed. No production branch changes have been authorized for this step.
- Latest verified refs: `development` = `1c4639c8435b9ee38547835cabe9e6077d79b63d`; `test` = same SHA; `main` = `b43a77038b4959cf4cabf18425643a1018b2cf7b`.
- Latest `main` vs `test` comparison: diverged; `test` ahead by 220 commits and `main` ahead by 25; merge base `4d31af7b4d0225920b2a7024f373cf8057777f1e`.

### Reconciliation candidate record

- Candidate commit: `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`.
- Parent order verified: first parent production `main` `b43a77038b4959cf4cabf18425643a1018b2cf7b`; second parent staging `test` `1c4639c8435b9ee38547835cabe9e6077d79b63d`.
- Candidate tree is based on the exact staging tree. Comparison against `test` shows only three changed files: `PROJECT_PLAN.md` (QA/reconciliation record), `chess.html`, and `game.html`.
- Both Chess files now declare production release version `2.0`; staging patch constant remains `64`.
- Candidate branch: `release/v2.0-candidate` points to `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`.
- Gemini final candidate QA: **PASS** on exact SHA `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`; parent order, version declarations, candidate diff, syntax checks, Chess lobby, loading randomizer, and Stockfish bot smoke test passed. Multiplayer was not directly retested on the candidate; its code is byte-for-byte identical to the staging parent that previously passed live two-browser testing.
- **Production promotion completed (2027-01-02):** `main` was advanced by fast-forward to the exact candidate SHA `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5` using an expected-old-SHA lease. Verified `main` points to that SHA and retains both parents in the intended order. The candidate branch was retained. Live production deployment still requires separate website verification.
- This reconciliation step is complete. The current release-notes and main-site versioning update is tracked in the `Main-site v2.0 release notes and versioning` section above. Do not change `main` for that staging update.


## 10. Patch-note heading rendering fix

- **Issue confirmed on staging screenshot:** English patch notes displayed literal `###` before section headings.
- **Root cause:** `home.js` parser only recognized exactly `## `, while both English and Khmer release-note files use `### ` for section headings.
- **Fix on development:** Update `parseSimpleMarkdown()` to recognize both `##` and `###` heading markers while retaining the existing heading presentation.
- **Scope checked:** Both `english-update.txt` and `khmer-update.txt` use consistent `###` section-heading syntax; no wording changes are required.
- **QA status:** Code change recorded; browser/runtime verification is still pending. The fix is prepared for staging with Chess staging patch `1.1.66` in both `chess.html` and `game.html`.

- User delegated the implementation choices with the explicit goal of matching Chess.com Classification V2 as closely as the available evidence permits.
- Changed `game.html`: actual stalemate now uses the same Expected-Points-loss calculation as ordinary moves, with terminal result fixed at 0.50 EP. This removes the contradictory requirement for a pre-move forced-mate score when a legal immediate drawing move exists. A draw from a losing/equal position is not penalized; a draw that throws away a winning position is classified by the EP loss.
- Great now uses the documented critical-outcome transition (best move crossing the 0.50 losing/equal/winning boundary); removed the unsupported extra 0.05 EP minimum. The “only good move” case is not yet implemented because it requires evaluating alternatives.
- Miss now compares the played move with the engine's best continuation: when the best continuation reaches at least 0.70 EP for the mover but the played move ends at 0.50 EP or lower, classify Miss. The 0.70 threshold is a rating-independent local approximation, not a published Chess.com cutoff.
- Existing ordinary Brilliant heuristic remains unchanged for this incremental update. A robust sacrifice detector and multi-move sacrifice-to-stalemate attribution remain future work. Tricky and Book remain unavailable until rating-relative difficulty and verified opening-book evidence exist.
- **Testing:** source change only at this point; independent Chromium/Firefox QA required before staging. Prior QA results remain historical evidence for the previous implementation and do not validate this update. No staging or production deployment.

**Initial implementation (2027-01-02):**
- Commit: `98d1898386806a15508e481513c99ded2097350c` — `Classify Free Move attempts on the board`.
- Changed `game.html` only. Each variation move now retains its before/after FEN, mover, UCI, classification state, and resulting classification. Before/after positions are evaluated through the existing Stockfish review worker/cache at depth 14.
- The current position displays a compact badge on the moved piece's top-right corner; pending analysis shows an ellipsis. Classifications are stored per variation move, so navigating the variation can restore the relevant badge and moving the piece again displays the newer move's label. Moves made before Stockfish finishes initializing remain pending and are retried when the engine becomes ready.
- Added conservative heuristics for Brilliant (best move plus a non-pawn piece offer that the engine's best reply declines), Great (best move changing a materially losing evaluation to approximately equal or better), and Miss (a clear winning opportunity in the root evaluation is not retained). These are project heuristics, not Chess.com-equivalent definitions. Standard labels use the existing `classifyMove()` thresholds.
- **Initial independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `11137ae82bd696eece91b4633556125b1354c89c`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`.
- Basic classification, same-piece badge replacement, different-piece badge placement, variation navigation, branch replacement, rapid-move async handling, original-game-state integrity, four viewport sizes, and engine-unavailable behavior passed in both browsers. No uncaught page errors, unhandled promise rejections, or application console errors were reported.
- QA identified two failure-state defects: pending ellipses could remain indefinitely if Stockfish failed after a move, and unavailable classifications were silently hidden. It also noted that special moves, board flipping, light-theme contrast, and promotion badge overlap were not exercised.
- **Corrective implementation (2027-01-02):** mark every pending variation classification unavailable when Stockfish startup or a running worker fails; render a neutral em-dash badge with an accessible title explaining that Stockfish could not evaluate the move. A direct attempt to classify a move after the engine has already failed also triggers a board refresh. Brilliant heuristic intentionally unchanged pending stronger position-specific evidence.
- **Corrective independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `af9c5f1fb462c7cd56b180b9b34c320fba46dc69`, including correction `b959a29c44f97b4d63b9e785a97d359f7df457f3`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`.
- Startup failure and already-unavailable engine states rendered the neutral em-dash badge with the explanatory title/ARIA label in both browsers. Multiple pending moves all transitioned to unavailable and restored correctly while navigating backward. Normal classification regression (Best, Blunder, Good), badge replacement, branching, navigation, and original-game-state isolation passed. Four viewport sizes passed; 0 page errors, unhandled promise rejections, or application console errors were reported.
- **Historical limitations from the earlier corrective QA, superseded by the latest targeted QA below:** post-`uciok` failure timing and special-move/visual coverage were initially inconclusive or untested. The subsequent targeted QA directly verified the post-`uciok` pending-to-unavailable transition and the listed special moves, themes, and responsive layouts. Board flipping and black promotion remain outstanding.
- **Latest targeted independent QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `c2205ea36d7915d64b1b259e8615f1798fb19278` (this plan-only commit is the current development HEAD; application code matches `b959a29c44f97b4d63b9e785a97d359f7df457f3`). Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`; Chromium's `navigator.onLine` was overridden only to enter Review/Free Move, and external HTTPS requests were blocked so local Stockfish WASM ran in isolation.
- The post-`uciok` runtime worker-error path was directly simulated while a move classification was pending in both browsers: pending `…` changed to unavailable `—` with the expected accessible explanation. White kingside/queenside castling, black kingside/queenside castling, white queen/rook/bishop/knight promotion, en passant, captures, giving check, responding to check, checkmate/stalemate terminal UI behavior, light/dark badge visibility, and desktop/tablet/mobile responsive positioning passed in both browsers. No duplicate or misplaced badges were reported in the tested cases.
- **Terminal-position observation:** checkmate and stalemate currently display the unavailable `—` badge because Stockfish cannot return a normal legal-move search result from the terminal position. This is not yet the desired behavior: the user has since specified that checkmate should be Best and that stalemate classification must depend on whether it saves a genuinely losing endgame, whether a necessary sacrifice forces it, and whether a winning continuation was thrown away. The new rules are recorded above and remain unimplemented/unverified.
- **Remaining QA limitations:** board flipping could not be tested because `#utilityBtnRow` is hidden during Review/Free Move; black pawn promotion was not tested; Brilliant/Great/Miss special heuristic badges were not triggered. The reported checkmate/stalemate PASS verifies clean terminal UI handling only, not the desired classification semantics.
- Environment reported 0 uncaught page errors, 0 unhandled promise rejections, and 0 unexpected application console errors. Working tree was clean before and after; no files, commits, branches, pushes, staging, or production changes were made by Gemini.
- **Focused follow-up QA review (2027-01-02): PASS WITH LIMITATIONS after independent evidence review** on exact development HEAD `9cfb233a641f362eab38f6d3ff248b9b2ba1b96c` (application code unchanged at `841d2ee87036f3e3bf1056a8828718cabde158ac`). Gemini reported Chromium `131.0.6778.33` and Firefox `132.0`, Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, viewport `1280×800`, clean working tree, and zero uncaught page errors or unhandled promise rejections.
- **Verified by the report:** winning-player Sam Loyd stalemate (`10.Qe6`) was penalized as Blunder using real local Stockfish 18 WASM in both browsers; Great and Miss transitions and their negative controls passed using deterministic FEN-keyed Worker mocks; 11 Expected-Points threshold cases passed, including the deliberate `<= 0.000001` Best epsilon; the removed material-count shortcut was confirmed absent by source inspection.
- **Critical QA limitation:** the A1 and A2 saving-stalemate fixtures reused the pre-`10.Qe6` FEN and mocked `bestmove c8e6` (a move that immediately produces stalemate) while simultaneously reporting pre-move `wdl 0 0 1000` (White Expected Points 0.00), and in A1 also `score mate -3`. These are not coherent engine evaluations: if the side to move has a legal move that forces immediate stalemate, a correct search cannot simultaneously establish that the opponent has a forced mate against that side or that its best achievable Expected Points are 0.00. The mocks exercise the application's forced-mate gate, but do not prove that a real engine can produce valid forced-mate evidence for a genuine saving-stalemate position. More fundamentally, the current gate appears logically unreachable with sound engine output: if a legal move immediately produces stalemate, the side to move can avoid being mated, so the same pre-move position cannot correctly be scored as a forced mate against that side. Therefore A1/A2 semantic behavior is **INCONCLUSIVE**, and the current forced-mate-evidence rule requires design review rather than merely another mock test. A5 is source inspection only; no live lone-minor mating-net position was tested.
- B1/B2 confirm the transition logic under deterministic mocked WDL values, not live Stockfish positions. A3 is the only reported stalemate case using real local Stockfish. B3 confirms the deliberate numerical epsilon; it is a small tolerance, so positive losses up to and including `0.000001` are treated as Best.
- **Release decision:** do not treat the saving-stalemate rule as fully validated. The Great/Miss transition implementation and winning-player stalemate regression have targeted evidence, but saving-stalemate Best needs a logically coherent, reproducible position and real engine evidence (or a clearly scoped unit test of the gate without claiming a chess-position validation). No application files or branches were changed and no staging/production deployment occurred during this QA.
- **Current release decision:** keep on development. Do not stage until terminal-position classification requirements are implemented and tested, and remaining feasible coverage (especially black promotion and board orientation if a supported UI path exists) is assessed. No staging push or production change has been made.

## 6. Next planned work

### Loading-animation concepts and selection

**Status: COMPLETE — three themes, equal-probability random selection, and minimum 3,000ms display duration independently QA-passed**

**Minimum loading visibility update (2027-01-02):**
- Initial commit: `4230410340839dfc4ac21bd0d36a4ea95617420a` — `Keep Quiz loading visible for at least three seconds`.
- Changed `quiz.js` only. The loading overlay is intended to remain visible for at least 3,000ms from the time it is shown. If question loading finishes sooner, the overlay waits for the remaining minimum duration; if loading takes longer, it remains visible until the existing completion path requests hiding.
- The implementation guards against duplicate hide requests with one pending timer per loading cycle. Starting a new loading cycle clears any pending hide timer and resets the start timestamp.
- **Initial independent QA (2027-01-02): PARTIAL — timing precision correction required.** Gemini tested exact development HEAD `a6f2fbec5a6711b31abdb23bab9e0b532c98c85f` in Chromium `131.0.6778.33` and Firefox `132.0`. Syntax, slow loading, duplicate hide requests, new-cycle timer cancellation, all four operation paths, animation previews, responsive layouts, and error monitoring passed. However, fast-load measurements included `2999.3–2999.5ms` in Chromium and `2999.0ms` in some Firefox operation runs, slightly below the strict 3,000ms requirement. This is treated as a specification miss, not rounded up.
- Timing-margin correction: commit `6810ff84c96983ccfe3e5a35e38026d1f586622a` — `Add timing margin to minimum loading duration`. The delayed hide timer now adds a 50ms scheduling margin to the remaining minimum duration. The configured minimum remains 3,000ms; the margin is intended to absorb observed sub-millisecond timer/measurement jitter.
- **Independent corrective QA (2027-01-02): PASS** on exact development HEAD `3eae1c70110b220f583d8bdf8378f72a8beae219`, including timing-margin commit `6810ff84c96983ccfe3e5a35e38026d1f586622a`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, npm `9.2.0`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`; fresh read-only clone, exact remote HEAD match, clean working tree.
- `node --check quiz.js` passed (exit code 0). Fast-loading tests using a 150ms mock and MutationObserver passed all 20/20 runs: 10 Chromium measurements of `3049.2–3049.7ms` and 10 Firefox measurements of `3049–3052ms`, all above the strict 3,000ms minimum.
- Slow-loading tests using a 4,200ms mock kept the overlay visible at 3,100ms and hid at `4202.2–4203ms`, with no extra three-second delay. Three duplicate hide requests created one pending timer; new loading cycles canceled the prior timer and independently respected the minimum.
- Study, Quiz, Retry Missed, and Resume passed in both browsers. All three deterministic animation previews remained mutually exclusive and selectable. Desktop `1280×800` and mobile `390×844` had no horizontal overflow; mobile fast-load measurements were `3049.5ms` (Chromium) and `3052ms` (Firefox).
- Zero unhandled promise rejections and zero uncaught page errors. Console errors were limited to identified external AdSense/local-server test-environment noise; no unexpected application console errors.
- **Resolution:** The 50ms scheduling margin meets the strict minimum in all reported measurements while preserving immediate hide behavior after slow loading completes. Marked complete. No staging push has been made.

**Status: COMPLETE — all three loading concepts and equal-probability random selection independently QA-passed**

**The three selected themes:**
1. **Medical Pulse** — completed and QA-passed; keep as a selectable animation.
2. **Knowledge Journey** — completed and independently QA-passed.
3. **Question Cards** — current concept in development; medical-study cards are sorted into category trays.

**Confirmed design and behavior requirements (2027-01-01):**
- Each theme must have a distinct visual design while retaining the medical/educational identity.
- Use a minimal, simple, polished style; avoid unnecessary detail or visual clutter.
- Each animation loops continuously until its loading operation finishes.
- Once the concepts are completed, randomly select one of the three for each supported loading operation: Study, Quiz, Retry Missed, and Resume.
- Each concept has an equal selection probability (1/3).
- Consecutive operations may select the same animation; do not force alternation or prevent repeats.
- Keep Medical Pulse intact. Do not replace it with Knowledge Journey or Question Cards.
- Develop and polish one concept at a time. Medical Pulse and Knowledge Journey are complete; Question Cards is the current concept.

**Question Cards visual direction (confirmed 2027-01-02):**
- Use medical-study themed cards being sorted into clear category trays/slots.
- The animation should communicate sorting at a glance: a card emerges, moves into its matching category, and settles before the next card is sorted.
- Keep the visual compact and minimal, with simple medical/learning symbols and short category labels rather than dense or tiny question text.
- Loop continuously until loading ends. Under `prefers-reduced-motion`, keep Question Cards moving with restrained, gentle motion rather than replacing it with a static pose.

**Question Cards initial implementation (2027-01-02):**
- Added a compact sorting scene in `quiz.html` with three medical-study category trays: Anatomy, Physiology, and Clinical.
- Added three illustrated study cards (Bone, Heart, and Care) that appear from a central source position, move into their matching trays, settle, and fade before repeating.
- Added staggered card/bin timing to communicate sequential sorting. The reduced-motion policy is now to retain the gentle sorting loop rather than pinning opaque cards over the trays.
- Added deterministic preview selection in `quiz.js` via `?loadingAnimation=question-cards`; Knowledge Journey and Medical Pulse previews are also available.
- Application commits: `72baebc2b01658a1b3cee7b84660a16bb274bd86` (scene markup/styles), `8197544d096f119567e74f8525d1c11715821232` (preview selection), and `05f13fc2890ec89d999315bcdb0525ee8d096a59` (stagger sorting sequence).
- **Initial independent QA (2027-01-02): FAIL** on exact commit `1e7a757551a5a0f7380bae3426a2d5d41f306cae`, tested in Chromium `131.0.6778.33` and Firefox `132.0` with Playwright `1.49.0`. `node --check quiz.js` passed; the reported sorting, themes, eight viewport sizes, three-cycle looping, loading lifecycles, and Medical Pulse/Knowledge Journey regressions passed. Reproducible visual defects in both browsers: settled cards covered the category tray labels/icons (64.2%–74.3% tray overlap, fully obscuring labels in reduced-motion mode); the middle label was abbreviated to `PHYSIO`; and settled cards were 1.61–1.75px below tray center with tight tilted-corner clearance. QA also confirmed the implementation used a static reduced-motion pose, matching the previous plan text but conflicting with the user's preference to keep this loading animation moving. No staging push was made.

**Question Cards corrective implementation (2027-01-02):**
- Commit: `20932d06a72668205364af8b8968e04859732653` — `Improve Question Cards tray clarity and reduced-motion behavior`.
- Changed `quiz.html` only. Expanded the trays and reserved a dedicated upper area for each tray icon and full category label, while moving the settled card into the lower area so the label remains visible.
- Reduced card dimensions and adjusted its horizontal/vertical target to align with the tray's lower card area and improve clearance around tilted corners.
- Changed `PHYSIO` to `PHYSIOLOGY`.
- Removed the static Question Cards reduced-motion pose. The sorting animation and tray pulse now retain their gentle 5.4-second loop under `prefers-reduced-motion`; other loading-animation reduced-motion rules are unchanged.
- **Independent corrective QA (2027-01-02): PASS** on exact development commit `b9508cf577de2514e16e8b29ca3d9fcd80c2b2d7`, Chromium `131.0.6778.33`, Firefox `132.0`, Playwright `1.49.0`. `node --check quiz.js` passed. Both browsers passed tray/icon visibility, zero card-label/icon overlap, full `PHYSIOLOGY` label fit, card alignment and corner clearance, three-cycle looping, light/dark themes, all eight viewports, reduced-motion continuous animation, Study/Quiz/Resume/Retry Missed loading lifecycles, and Medical Pulse/Knowledge Journey regression checks. No uncaught page errors. No staging push was made.

**Equal-probability selection implementation (2027-01-02):**
- Commit: `f7971aaa80a7ae1b7e6403be86d7ca461f8bf439` — `Randomize completed Quiz loading animations`.
- Changed `quiz.js` only. Each call to `showQuizLoadingScreen()` now selects from `medical-pulse`, `knowledge-journey`, and `question-cards` using `Math.floor(Math.random() * 3)`, giving each entry an equal one-third interval under the standard uniform `Math.random()` contract.
- Selection occurs independently on every loading operation; consecutive repeats are allowed. Explicit `?loadingAnimation=medical-pulse`, `?loadingAnimation=knowledge-journey`, and `?loadingAnimation=question-cards` query values remain deterministic QA previews. Unrecognized or absent values use random selection.
- **Independent random-selection QA (2027-01-02): PASS** on exact development commit `96bcd3188f4660ab1e1e3da1bd69e944da1ac56d`, which includes application commit `f7971aaa80a7ae1b7e6403be86d7ca461f8bf439`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0` (Python `3.11.2`), Chromium `131.0.6778.33`, Firefox `132.0`. Remote and local HEAD matched; working tree was clean.
- Source inspection confirmed exactly three equally sized selection intervals, valid preview overrides bypassing randomness, invalid/empty/absent preview values using randomness, stale theme classes cleared on each call, and all four operation types sharing the same selection path.
- All 12 deterministic boundary tests passed in both browsers, including exact `1/3`, `2/3`, and `1 - Number.EPSILON / 2`; each selection made exactly one random call. A 30,000-draw sanity check yielded Medical Pulse 33.05%, Knowledge Journey 33.10%, and Question Cards 33.85%, all within the predefined 32%–34.7% range.
- All three valid preview values and absent, invalid, and empty query cases passed. Study, Quiz, Retry Missed, and Resume passed end-to-end loading lifecycle checks, as did rejection cleanup. Deterministic double and triple consecutive repeats passed, confirming repeats are allowed and no alternation is enforced.
- Medical Pulse, Knowledge Journey, and Question Cards regression checks passed in both browsers. `node --check quiz.js` passed (exit code 0); zero uncaught page errors were reported. External AdSense and local static-server POST failures were identified as test-environment noise, not loading-system defects.
- **No staging push has been made.**

**Knowledge Journey visual direction (confirmed 2027-01-02):**
- Depict a simple, friendly side-view stickman student.
- Use a simple illustrated winding trail; a realistic road/perspective treatment is not required.
- The stickman should briefly interact with landmarks during the journey rather than merely pass them. Keep interactions small and readable at the compact loading-visual size.
- Use a restrained narrative sequence: book (study) → medical cross (medicine) → graduation cap (completion/mastery). The graduation cap is the proposed additional final landmark, based on the QA design assessment.
- Add subtle dynamic scaling to suggest depth, with the character's feet anchored to the path. Avoid exaggerated perspective and visual clutter.

**Knowledge Journey implementation (2027-01-01):**
- Added to `quiz.html`: a side-view stickman walking along a gently winding path with two simple learning/medical milestones.
- Added looping walking limb movement and a travel cycle that fades at the end before restarting.
- Added to `quiz.js`: deterministic preview override via `?loadingAnimation=knowledge-journey`. Without the override, Medical Pulse remains the default; random selection is intentionally deferred until all three concepts are complete.
- Added a reduced-motion static pose for the stickman.
- Implementation commits: `669d578a703cc1df75daebf386e447cb76027bd2` (markup/styles), `af485149e8c0eb621e725df42470f6539120f08e` (preview selection), and `5c513a1f52e1716bf94fdc7bcd8476480c2d3dfc` (reduced-motion handling).

**Baseline QA result (2027-01-02): FAIL**
- Exact tested commit: `12bbacf2a480bd7b324c7a9330b3037c45f58c8f` (`Record Knowledge Journey perspective and landmark refinements`).
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux; headless local HTTP server.
- `node --check quiz.js` passed. This is a syntax result, not a browser pass.
- Default Medical Pulse behavior, preview selection, theme adaptation, reduced-motion animation stopping, loading lifecycle cleanup, and absence of page errors passed.
- Three reproducible visual/geometry defects were found in both browsers and all eight tested viewports:
  1. **High:** Stickman moves beyond the right edge and is fully clipped while still opaque for the final portion of the loop. The `journeyTravel` horizontal coordinates assume a wider scene than the actual `190px` visual container.
  2. **High:** Stickman's feet drift substantially below the winding path, overlap the medical-cross milestone, and remain misaligned in reduced-motion mode. The three linear vertical animation stops do not follow the SVG Bézier path.
  3. **Medium:** Circular milestone landmarks render as narrow vertical ovals because the `240×90` SVG viewBox is stretched into a `190×90px` box with `preserveAspectRatio="none"`.
- **Minor:** Reduced-motion limbs stack over the torso, so the static pose does not read clearly as a standing/walking figure.
- Card framing itself had no horizontal document overflow or card clipping at the eight tested viewport sizes. The inner-scene defects persisted at every viewport.
- Theme contrast and loading cleanup passed. CDN certificate failures and local site-presence endpoint 404/501 responses were environment limitations, not attributed to Knowledge Journey.
- Native `beforeunload` OS prompts and physical-monitor 60fps smoothness were not directly verified.

**Design assessment from QA:**
- Subtle scale ramp is feasible; keep the feet anchored to the path and use a bottom transform origin.
- Three landmarks are likely the right maximum for this compact stage. The recommended story is book → medical cross → graduation cap. A brain or DNA helix inside a tiny icon risks becoming illegible.
- A subtle path shadow/ribbon or taper could add depth, but avoid adding complexity before correcting geometry.

**First correction pass (2027-01-02):**
- Commit: `2fd5e0c3defb9e28e9335c7a028d180aa66e33b3` — `Fix Knowledge Journey path geometry and landmarks`.
- Changed `quiz.html` only. Expanded the visual stage to match the SVG's 240px coordinate width and removed the non-uniform SVG stretching.
- Replaced the independent left/top keyframes with a CSS motion path based on the illustrated winding route, anchoring the walker's bottom-center to the route. The route endpoint was moved inward to keep the full character within the scene.
- Added a third graduation-cap milestone. Added short holds at the book and medical-cross milestones, with a brief arm gesture during each hold.
- Added subtle scale variation along the journey and a clearer static limb pose for reduced-motion users.
- **Testing status:** Not yet run. These are implementation changes, not verified fixes. No syntax or browser/runtime test has been claimed.

**Second QA result (2027-01-02): FAIL**
- Exact tested commit: `90bb01e1612b162e9958588e36259c5ebae0c876`.
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux x86_64; Python `3.11.2`, Node `v18.20.4`.
- `node --check quiz.js` passed; this does not validate CSS.
- Confirmed defect: the CSS `offset-path: path(...)` used `px` units inside CSS path data. Both browsers rejected the declaration; `CSS.supports(...)` returned false and computed `offsetPath` was `none`. The walker remained at `left:0; top:0`, away from the route, with top/left clipping during scaling. Landmark interactions could not be verified.
- Confirmed passes: all three landmarks rendered as circles; the graduation cap was recognizable; light/dark theme contrast, responsive card fit at all eight viewports, Medical Pulse default, Knowledge Journey query override, loading lifecycle, and no uncaught JS errors.
- Reduced-motion limb angles formed a clearer pose, but character placement still failed because the motion path was invalid.
- Browser evidence was consistent in Chromium and Firefox. CDN and site-presence endpoint limitations were unrelated environment constraints.
- QA also noted that the limb swing keyframes span the full 6.2-second travel cycle, producing only about three full swings; walking cadence should be visually assessed after path travel is restored.

**Motion-path syntax correction (2027-01-02):**
- Commit: `7122b60c38b5941f7d51c22f9ba185d88593e1c3` — `Fix Knowledge Journey CSS motion path syntax`.
- Changed `quiz.html` only: removed `px` units from the coordinate values inside CSS `path()`, retaining the same numeric geometry.
- **Testing status:** Independent browser QA PASS on development commit `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c` (application fix commit `7122b60c38b5941f7d51c22f9ba185d88593e1c3`).

**Final QA result (2027-01-02): PASS**
- Exact tested commit: `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c`; application fix commit: `7122b60c38b5941f7d51c22f9ba185d88593e1c3`.
- Environment: Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`, Linux x86_64; Python `3.11.2`, Node `v18.20.4`.
- `node --check quiz.js` passed. Both browsers accepted the unitless CSS motion path; computed `offsetPath` was valid.
- Walker followed the winding route for more than two cycles, with measured foot-to-path error within `±0.1px`. No visible character clipping occurred while opaque; the invisible loop boundary briefly places the left edge at `-1px`.
- Book → medical cross → graduation cap sequence passed. The walker paused and gestured at the first two landmarks, arrived at the cap, and all landmarks remained circular.
- Reduced-motion mode displayed a clear static pose directly on the route with `0.0px` measured foot-to-path error.
- Responsive checks passed at all eight target viewports in both browsers. Light/dark themes, Medical Pulse default, Knowledge Journey query override, Quiz/Study/Resume loading cleanup, rejection/navigation cleanup, and zero uncaught page errors passed.
- **Non-blocking polish observation:** Walking cadence is deliberately slow, with approximately three half-stride swings over the 6.2-second travel cycle (roughly 0.85–0.95 seconds per swing). QA described it as a gentle stroll. No cadence change has been made; treat a faster cadence as optional visual polish, not a defect.
- Offline CDN and site-presence endpoint failures were environment limitations and not attributed to this animation.

**Next actions:**
1. Treat the three loading themes and their equal-probability random selection as complete. Reopen this work only if a new reproducible defect is reported.
2. HOME-002 saved missed-question deletion failure handling is independently QA-verified and resolved.
3. The minimum 3-second Quiz loading visibility update is independently QA-verified and resolved. Review the broader project roadmap with the user before selecting the next task. Staging pushes are authorized by the user; preserve the required version-bump and verification workflow for each deployment.

### First-paint Quiz loading visibility

**Status: RESOLVED — independent Chromium/Firefox QA PASS; approved for staging**

- User-reported defect: the Quiz/Study page briefly displayed underlying page content before the loading overlay appeared. The previous overlay markup started with the `hidden` class and only became visible when `initSession()` later called `showQuizLoadingScreen()`.
- Implementation commits:
  - `20cb0e11488145ea136aa3fa426c9a8c274b53bb` — `Show Quiz loading screen on first paint` (`quiz.html`).
  - `b7396bb1a3493ce19444c3f4a64ac594e587a55a` — `Coordinate first-paint loading and session errors` (`quiz.js`).
  - `c083f91ffc3920c5df0be2b5f56a63dbb0f1a36d` — `Preserve first-paint duration on invalid sessions` (`quiz.js`); ensures early session validation adopts the head-script start timestamp before hiding the overlay.
- Moved the loading overlay to the first element inside `body` and removed its initial `hidden` class, so it covers the page from the initial document render.
- Added a small synchronous head script that selects one of the three loading themes before the body is parsed, honors deterministic `loadingAnimation` preview parameters, records the initial start timestamp, and exposes the theme to first-paint CSS. The first `showQuizLoadingScreen()` call consumes this same selection and timestamp; subsequent loading operations continue using the existing independent equal-probability selection.
- Invalid/expired session state and question-loading failures now keep the overlay visible through the minimum duration, then show the existing localized error/toast (or an explicit invalid-session message) before redirecting, rather than redirecting underneath an opaque overlay before the user can see the message.
- Source-level checks confirmed the overlay is immediately after the body opening, is initially visible, all three themes have first-paint CSS selection, the initial animation/timestamp are consumed by JavaScript, and error branches await the visible error flow.
- **Independent QA (2027-01-02): PASS** on exact development HEAD `6cef0624e2b8d4191fbde1a7bd0bc5975d0ec00a`. Environment: Linux `6.12.105+`, Node.js `v18.20.4`, Playwright `1.49.0`, Chromium `131.0.6778.33`, Firefox `132.0`; desktop `1280×800`, mobile `390×844`. With `quiz.js` delayed `600ms` and Chromium CPU throttled `4×`, both browsers showed the full overlay on first paint with no underlying-page or blank/white flash. All three deterministic animation previews rendered exclusively and immediately; 30 random reloads per browser selected all three themes. Fast-load timing passed **40/40** runs: Chromium `3049.2–3050.3ms`, Firefox `3050–3051ms`. A mocked `4200ms` slow load hid shortly after completion (`4287.4ms` Chromium, `4331ms` Firefox), without an additional 3-second delay. Missing session, empty missed list, no questions, and repository rejection all showed visible errors after the minimum duration and before redirect. Study, Quiz, Retry Missed, and Resume passed. Desktop/mobile light/dark coverage passed; zero unhandled rejections and uncaught page errors. `node --check quiz.js` passed (exit 0). Duplicate-hide/new-cycle cancellation was not rerun on this exact HEAD; it was previously verified on the unchanged timer implementation at commit `3eae1c70110b220f583d8bdf8378f72a8beae219`.
- **Release rule:** Do not push this implementation to `test` until independent QA passes. On the eventual staging push, increment both `chess.html` and `game.html` staging patch versions and preserve production versions.

### Chess loading randomizer integration

**Status: RESOLVED — independent browser QA PASS; approved for staging**

- Independent QA passed on exact development commit 31da5aa03a619d6392b9991e5f659c5af2cf4655 in Chromium 131.0.6778.33 and Firefox 132.0.
- All three deterministic previews passed on both Chess pages; random selection passed 30,000-draw distribution checks in both browsers, and repeated selections produced no stale theme classes.
- Initial game-page loading passed all six browser/theme runs. Responsive and reduced-motion checks passed. Zero uncaught page errors and zero unexpected console errors.
- Full live Stockfish/Firebase/PeerJS preparation-stage progression was not tested because external requests were blocked in the isolated sandbox. Live staging/production deployment and pixel-by-pixel screenshot review were also not tested.
- QA report supplied by user on 2027-01-02. No implementation changes were needed after QA.
- Approved for staging. Before the staging ref update, increment the staging patch in both chess.html and game.html.

## 7. Recent decisions and history
- 2027-01-02: Inspected the current Free Move terminal-classification path on development HEAD `f10363f094e03ff7bf0853b430926ca5571eba9d`. Confirmed that terminal after-positions are currently sent to normal Stockfish review queries, which can return no score and leave the badge unavailable. Documented a design direction to detect checkmate/stalemate locally before normal evaluation; no application code changed. Brilliant stalemate sacrifice semantics need clarification before implementation.
- 2027-01-02: User clarified and approved terminal-position classification requirements for Free Move: checkmate = Best; actual saving stalemate in a genuinely losing endgame = Best; Brilliant only for an objectively necessary sacrifice that forces stalemate while facing imminent mate; speculative stalemate opportunities do not automatically earn Best; throwing away a winning continuation or allowing stalemate while winning is penalized according to evaluation loss. These requirements are documented under CHESS-ANALYSIS-001 and are not yet implemented or tested.
- 2027-01-02: Final targeted Free Move QA passed with limitations on exact development HEAD `c2205ea36d7915d64b1b259e8615f1798fb19278`. Both Chromium and Firefox passed white/black castling, all four white promotions, en passant, captures, check, check response, terminal UI handling, theme visibility, responsive positioning, and controlled post-`uciok` worker failure. Board flipping and black promotion remain untested. Checkmate/stalemate currently show unavailable badges; desired terminal classification semantics are now specified separately. No repository changes or deployments occurred during QA.
- 2027-01-02: Implemented first-paint Quiz loading visibility on development commits `20cb0e11488145ea136aa3fa426c9a8c274b53bb` (`quiz.html`), `b7396bb1a3493ce19444c3f4a64ac594e587a55a`, and `c083f91ffc3920c5df0be2b5f56a63dbb0f1a36d` (`quiz.js`). The overlay is first in the body and initially visible; the initial animation and start time are selected in the head before body parsing. Invalid-session and question-load error flows now show the error after the minimum loading visibility before redirecting; early session-validation failures adopt the initial timestamp too. Independent Chromium/Firefox QA pending; no staging push.
- 2027-01-02: First-paint Quiz loading visibility passed independent QA on exact development HEAD `6cef0624e2b8d4191fbde1a7bd0bc5975d0ec00a` in Chromium `131.0.6778.33` and Firefox `132.0`. Verified first-paint coverage under delayed JavaScript and CPU throttling, all three initial themes, 40/40 fast-load timings above 3,000ms, slow-load completion, four invalid/error paths, Study/Quiz/Retry Missed/Resume, desktop/mobile light/dark layouts, and zero uncaught page errors or unhandled rejections. `node --check quiz.js` passed. Duplicate/new-cycle timer cancellation was not rerun on this exact HEAD; it was previously verified on the unchanged implementation. Approved for staging; deployment pending.

- 2027-01-02: Minimum 3,000ms Quiz loading visibility passed corrective independent QA on exact development HEAD `3eae1c70110b220f583d8bdf8378f72a8beae219`, including timing-margin commit `6810ff84c96983ccfe3e5a35e38026d1f586622a`. All 20/20 fast-load measurements in Chromium and Firefox were `3049–3052ms`; slow-load completion, duplicate timer handling, new-cycle cancellation, all four operations, all three previews, responsive checks, and error monitoring passed. Marked complete; no staging push.
- 2027-01-02: HOME-002 passed independent QA on exact development HEAD `08b16eebbe5f439af53a8b1c843e39835e804dd2`, including application commit `d39ee5a774304299b3fc5989ecfa5607bcd7a157`. Successful deletion, false result, rejected repository promise, rejected fallback localStorage removal, mixed professor outcomes, and normal Home regression passed in Chromium and Firefox at desktop and mobile viewports. `node --check home.js` passed; zero unhandled promise rejections and zero uncaught page errors. Marked HOME-002 RESOLVED.
- 2027-01-02: HOME-001 storage-read hardening passed independent QA on exact development HEAD `3c8d9078a82ecd9d1bf00e35212fa465dfd3e6c3` in Chromium and Firefox. Normal behavior, individual and combined storage rejection scenarios, mixed success/failure, and all-read-failure scenarios passed at desktop and mobile viewports; `node --check home.js` passed, with zero unhandled promise rejections and zero uncaught page errors. Marked HOME-001 RESOLVED within its read-path scope. The separate `saveMissedQuestions(...).then(...)` write-rejection path was not in scope or tested.
- 2027-01-02: Random loading-animation selection QA passed on exact development HEAD `96bcd3188f4660ab1e1e3da1bd69e944da1ac56d` in Chromium `131.0.6778.33` and Firefox `132.0`. All 12 deterministic boundaries, 30,000-draw distribution sanity check, preview overrides/fallbacks, all four operation lifecycles, rejection cleanup, repeated selections, and three-theme regressions passed; `node --check quiz.js` passed and no uncaught page errors occurred. Loading-animation work is marked complete. No staging push.
- 2027-01-02: Question Cards initial independent QA returned FAIL on commit `1e7a757551a5a0f7380bae3426a2d5d41f306cae` in Chromium `131.0.6778.33` and Firefox `132.0`. Main defect: settled opaque cards obscured all tray labels/icons; additional minor findings were `PHYSIO` copy and 1.6–1.8px vertical offset/tight tilt clearance. Reduced-motion static pose matched the old plan but conflicted with the user's preference for continued animation.
- 2027-01-02: Implemented Question Cards corrections in `quiz.html` on commit `20932d06a72668205364af8b8968e04859732653`: larger trays with separate label/icon space, smaller lower-settling cards, full `PHYSIOLOGY` label, and a gentle continuous 5.4-second sorting loop under reduced-motion settings. Independent QA passed on `b9508cf577de2514e16e8b29ca3d9fcd80c2b2d7` in Chromium and Firefox; no staging push.
- 2027-01-02: Knowledge Journey final QA passed on development commit `3fa9c8670bf2a6fd2ce8fd9e9ae89b822a13c99c` in Chromium `131.0.6778.33` and Firefox `132.0`. Unitless CSS motion path works; measured foot-to-path alignment stayed within `±0.1px`; landmark interactions, reduced-motion pose, eight viewports, themes, and loading lifecycle passed. Slow strolling cadence remains an optional non-blocking polish observation. No staging push has been made.
- 2027-01-02: Started Question Cards. User selected cards being sorted and confirmed a medical-study theme. Initial implementation added Anatomy, Physiology, and Clinical trays with Bone, Heart, and Care cards; sequential sorting, reduced-motion layout, and a deterministic preview override. Browser QA is pending.
- 2027-01-02: Confirmed Knowledge Journey should use a simple illustrated winding trail and have the stickman briefly interact with landmarks. Proposed three-landmark sequence: book → medical cross → graduation cap; subtle perspective scaling remains desired.
- 2027-01-01: Medical Pulse final QA passed on commit `7b5276fd3959f378df8617b5f74f2a9eb2569f3b`; animation marked complete.
- 2027-01-01: `home.js` storage-rejection observation recorded as a separate deferred reliability item. No fix has been implemented or verified.
- 2027-01-01: Confirmed the three selected loading themes are Medical Pulse, Knowledge Journey, and Question Cards. Once all three are complete, select randomly with equal 1/3 probability for Study, Quiz, Retry Missed, and Resume; consecutive repeats are allowed. Each animation loops until loading finishes.
- 2027-01-01: Agreed to use this file as the living project plan and handoff reference.

## 7. Production v2 reconciliation (2027-01-02)

**Status: PROMOTED — production v2.0 reconciliation completed; current release-notes work is on staging**

- User approved using the exact staging tree as the production release source while preserving the existing `main` history as the first parent of a reconciliation merge commit; `test` will be the second parent.
- Production Chess release label must be `v2.0` in both `chess.html` and `game.html`. Keep staging at `v1.1.64`; do not change the staging release label.
- Live HTTPS Service Worker upgrade/offline testing is not a production-promotion blocker by user decision.
- Gemini must independently test live Chess bot-start and real multiplayer functionality before production promotion. The previous staging QA did not verify live Firebase/PeerJS multiplayer or live Stockfish startup.
- Do not move `main` until targeted Gemini QA passes and the reconciled production candidate has been reviewed. No production branch changes have been authorized for this step.
- Latest verified refs: `development` = `1c4639c8435b9ee38547835cabe9e6077d79b63d`; `test` = same SHA; `main` = `b43a77038b4959cf4cabf18425643a1018b2cf7b`.
- Latest `main` vs `test` comparison: diverged; `test` ahead by 220 commits and `main` ahead by 25; merge base `4d31af7b4d0225920b2a7024f373cf8057777f1e`.

### Reconciliation candidate record

- Candidate commit: `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`.
- Parent order verified: first parent production `main` `b43a77038b4959cf4cabf18425643a1018b2cf7b`; second parent staging `test` `1c4639c8435b9ee38547835cabe9e6077d79b63d`.
- Candidate tree is based on the exact staging tree. Comparison against `test` shows only three changed files: `PROJECT_PLAN.md` (QA/reconciliation record), `chess.html`, and `game.html`.
- Both Chess files now declare production release version `2.0`; staging patch constant remains `64`.
- Candidate branch: `release/v2.0-candidate` points to `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`.
- Gemini final candidate QA: **PASS** on exact SHA `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5`; parent order, version declarations, candidate diff, syntax checks, Chess lobby, loading randomizer, and Stockfish bot smoke test passed. Multiplayer was not directly retested on the candidate; its code is byte-for-byte identical to the staging parent that previously passed live two-browser testing.
- **Production promotion completed (2027-01-02):** `main` was advanced by fast-forward to the exact candidate SHA `6ad7b70826cc1fbe72a3ea2ed455ad90135abfa5` using an expected-old-SHA lease. Verified `main` points to that SHA and retains both parents in the intended order. The candidate branch was retained. Live production deployment still requires separate website verification.
- This reconciliation step is complete. The current release-notes and main-site versioning update is tracked in the `Main-site v2.0 release notes and versioning` section above. Do not change `main` for that staging update.


## 10. Patch-note heading rendering fix

- **Issue confirmed on staging screenshot:** English patch notes displayed literal `###` before section headings.
- **Root cause:** `home.js` parser only recognized exactly `## `, while both English and Khmer release-note files use `### ` for section headings.
- **Fix on development:** Update `parseSimpleMarkdown()` to recognize both `##` and `###` heading markers while retaining the existing heading presentation.
- **Scope checked:** Both `english-update.txt` and `khmer-update.txt` use consistent `###` section-heading syntax; no wording changes are required.
- **QA status:** Code change recorded; browser/runtime verification is still pending. The fix is prepared for staging with Chess staging patch `1.1.66` in both `chess.html` and `game.html`.

### Free Move promotion coverage and Great-comparison performance QA (2027-01-02)

**Status: PASS WITH LIMITATIONS — preserve current classification implementation; no optimization justified by current measurements.**

- Independent QA tested exact development HEAD `a606bda683e56228d02df44e30fd5ac11a8725c6`; `game.html` blob `d9435ef575b448502f9b30d9743f21a825f291e9`.
- QA used an isolated read-only `git archive` snapshot and an in-memory HTTP-response-only hook. No repository files, refs, commits, or deployments changed during QA.
- **Promotion runtime coverage:** Real Stockfish 18 Lite WASM in Chromium `161.0.8219.4`. Corrected white fixture `k7/4P3/8/8/8/8/8/4K3 w - - 0 1` and separate black fixture `4k3/8/8/8/8/8/4p3/K7 b - - 0 1` were reported valid. All eight promotions (Q/R/B/N for both colors) applied correctly, produced the expected piece, restored accurately on backward/forward analysis navigation, and completed classification without move-record or variation corruption.
- **Performance benchmark:** Real `stockfish-18-lite-single` WASM, depth 12, five cold trials each, fresh browser context/worker and cleared review cache. Exact legal-move counts were reported as 20, 30, and 40. Comparison times (ms):
  - 20 moves: 445, 457, 462, 448, 432; median 448; max 462; median startup 277.
  - 30 moves: 404, 369, 415, 409, 430; median 409; max 430; median startup 268.
  - 40 moves: 584, 608, 621, 543, 601; median 601; max 621; median startup 271.
- All 15 trials reportedly completed at depth 12 with valid WDL and matching forced UCI results; zero timeouts, worker errors, or depth reruns.
- **Observed nondeterminism:** The 30-move position's `isOnlyGood` result differed in one of five cold trials (false once, true four times), attributed in the QA report to Stockfish WASM search variation near the 0.05 Expected-Points threshold. This is a known observation, not proof of a defect; the threshold remains a local approximation and classification may be sensitive near its boundary.
- Regression checks for EP thresholds, Great transitions, invalid WDL, wrong forced UCI, inconsistent depth, variation integrity, and history isolation were not rerun in this benchmark session; QA reports prior runtime verification against the identical `game.html` blob SHA.
- Chromium runtime passed with zero uncaught page errors and zero unhandled rejections. Firefox runtime remained blocked by the Windows sandbox failing at `browserContext.newPage()`.
- Benchmark limitations: one modern desktop Windows host, headless Chromium, selected opening/early-middlegame positions only. Low-end/mobile hardware and complex tactical middlegames were not measured.
- **Historical decision (superseded by the 10-run follow-up below):** Keep the current classification logic unchanged. The initial five-run observation was treated as possible Stockfish search variation near the 0.05 Expected-Points threshold. No move-count cap or depth reduction was warranted by the desktop performance measurements.
- No application code was changed during that initial benchmark session, and no staging or production deployment was performed.

**Follow-up nondeterminism investigation (2027-01-02): CONFIRMED DEFECT**
- User-provided independent QA tested exact development HEAD `2da55695e3f9a3f2889d7483843b75834eaee517`, `game.html` blob `d9435ef575b448502f9b30d9743f21a825f291e9`, using Chromium `161.0.8219.4`, Playwright `1.66.1`, Node.js `v24.11.1`, Windows x64, and Stockfish 18 Lite WASM.
- On the 30-legal-move fixture `rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq d3 0 2`, 10 genuinely cold trials returned `analysisIsOnlyGoodMove() = true` six times and `false` four times. All forced searches completed at depth 12 with valid WDL, matching forced UCI, zero persisted/in-memory cache hits, and no timeouts or runtime errors.
- The Expected-Points margin varied from 0.0430 to 0.0760, crossing the unchanged 0.05 local threshold. A 40-move fixture also showed evaluation drift.
- Root cause was demonstrated by an in-memory causal test: reused review workers retained transposition-table state across jobs. Sending `setoption name Clear Hash` followed by `ucinewgame` before each search produced bit-for-bit identical results in 5/5 trials on the primary fixture (margin 0.0375; `onlyGood = false`). The 0.05 threshold is not changed.
- **Corrective implementation (2027-01-02):** commit `1a18dc67acc8216d364b6f17d296bc94713c2228` — `Clear Stockfish hash between review searches`. Changed `game.html` only. Both the dedicated review-worker job path (`pumpReviewWorkers()`) and shared-worker fallback/rerun path (`sfQuery()`) now send `setoption name Clear Hash` and `ucinewgame` before setting the position and starting a search. This isolates each evaluation from prior transposition-table contents while preserving search depth, WDL requirements, and the 0.05 threshold.
- **Independent corrective QA (2027-01-02): PASS WITH LIMITATIONS** on exact development HEAD `465971d22117ce3fdd99d29dcaa789de80a20e68`, application commit `1a18dc67acc8216d364b6f17d296bc94713c2228`, and `game.html` blob `6b56d167e99576262935050baf725dbfdce2d84c`. Environment: Windows 10.0.26300 x64, Node.js `v24.11.1`, Playwright `1.66.1`, Chromium `161.0.8219.4`, Stockfish 18 Lite WASM; reviewWorkerLimit = 3. QA used an isolated `git archive` snapshot; the user's local working tree remained clean on `test`, with no repository/deployment changes.
- **Primary determinism test: PASS.** Ten independent cold Chromium contexts on the 30-legal-move fixture `rnbqkbnr/pppp1ppp/8/4p3/3PP3/8/PPP2PPP/RNBQKBNR b KQkq d3 0 2` each cleared in-memory and IndexedDB caches. Every trial had zero cache/IDB hits and returned identical forced-move results: selected `e5d4` = 0.4825 EP (WDL 10/945/45; 21 cp), closest alternative `d7d6` = 0.4450 EP (WDL 4/882/114; 47 cp), margin 0.0375, and `onlyGood = false`. All 10/10 trials completed at depth 12, with 31 jobs per trial, correct UCI sequencing, zero overlapping searches, and zero errors. This resolves the prior 6 true / 4 false nondeterminism on this fixture.
- **UCI sequencing: PASS.** Source and runtime traces confirmed Clear Hash and `ucinewgame` precede position/go commands in both `pumpReviewWorkers()` and `sfQuery()`; no cross-job response overlap/attribution was observed.
- **Fallback: PASS.** The forced depth-mismatch rerun exercised six `sfQuery()` fallback jobs; every job cleared the hash, returned the requested UCI at consistent depth, and passed WDL/depth validation. Invalid UCI, missing WDL, and bad-depth controls were rejected.
- **Regression: PASS WITH LIMITATIONS.** Ordinary Expected-Points thresholds passed 10/10; WDL validation rejected negative and non-1000 totals and accepted valid WDL; a real-Stockfish Great positive control returned `onlyGood = true` with 0.5 EP margin and intact analysis state; two-good-move and worker-error negative controls returned false. However, a compound assertion over every sub-field across all 10 trials returned false without identifying the failing sub-field. Also, the harness observed `analysisClassifyMove()` still pending even though `analysisIsOnlyGoodMove()` completed; QA attributed this to the wrapper/harness but did not conclusively isolate the cause. Treat these as outstanding verification limitations, not proof of application defects or proof that all full UI classification paths passed.
- **Performance:** on the 30-move fixture, baseline (10 runs) was 458/528/578 ms min/median/max; hash-isolated implementation was 634/687.5/759 ms. Added median latency was approximately 159.5 ms; maximum observed comparison remained below 0.8 s. No depth reduction or threshold change is justified by this desktop result.
- **Browser limitation:** Firefox remained blocked by the Windows sandbox and was not tested. QA reported all seven inline script blocks parsed with zero errors.
- **Disposition:** accept the transposition-table isolation fix and mark the observed nondeterminism resolved for the tested Chromium/Stockfish fixture. Keep the two harness-level assertion/classification-state limitations visible for any subsequent full-flow QA. No staging push or production deployment.

**Miss terminal-continuation guard (2027-01-02): IMPLEMENTED ON DEVELOPMENT — QA PENDING**
- Independent Gemini follow-up QA on exact prior HEAD `569752bbfc405b5baa87197fce70b74cae5d9cb4` confirmed a medium-severity defect in `analysisClassifyMove()`: the Miss branch queried Stockfish on `bestAfterFen` even when the best continuation ended immediately in checkmate or stalemate. Stockfish returned insufficient depth for the terminal position, causing the played move's classification to become unavailable.
- Reproduction: FEN `k7/P7/2K5/8/8/8/8/8 w - - 0 1`, played `Kd6` (`c6d6`), while the engine's best move `Kb6` (`c6b6`) produced stalemate. Before and after WDL were valid at depth 14 with 0.50 EP, but the third query on the terminal best-continuation position failed. Expected classification is Best, not unavailable. The same local terminal handling must also recognize a best continuation that produces checkmate as 1.00 EP for the mover.
- **Implementation:** commit `9f548f221d2e03ca52863aa42be248ef2d6189e8` — `Handle terminal best continuations in Miss classification`; changed `game.html` only. The Miss branch now applies the engine's best move inside `analysisWith()`, checks legal replies and check status locally, and assigns terminal continuation EP as 1.00 for checkmate or 0.50 for stalemate. It calls `reviewQuery()` only for non-terminal best continuations. Existing Miss threshold (>=0.70 EP) and classification precedence are unchanged.
- The strict saving-stalemate fixture requirement remains open: Gemini verified a down-a-pawn actual stalemate classified Best, but three alternatives also held draws, so it did not prove every alternative was losing. Keep that fixture-discovery gap open.
- **Testing status:** implementation only. Syntax and browser/runtime QA have not yet been run on commit `9f548f221d2e03ca52863aa42be248ef2d6189e8`. Required independent QA: reproduce the B2 `Kd6` case and confirm Best with no terminal Stockfish query; test a best continuation that produces checkmate and ensure Miss threshold behavior remains correct; test non-terminal best continuations still use Stockfish; rerun ordinary Miss, EP, terminal, variation-integrity, and error-handling regressions. No staging push or production deployment.

**Miss terminal-continuation guard independent QA (2027-01-02): PASS WITH LIMITATIONS**
- User supplied Gemini's read-only QA report on exact development HEAD `5d38b98add9f2746d3991859a62b6278ba66d3d7`; `game.html` blob `1ef8da40a137b04987f3217be73db0b4a6d987f7`; `PROJECT_PLAN.md` blob `106ca8212e8cdd74820011f78cfe4d1c77e224f5`. The tested snapshot exactly matched these identifiers. Environment: Windows 10.0.26300 x64, Node.js `v24.11.1`, Playwright `1.66.1`, Chromium `161.0.8219.4`, Stockfish 18 Lite WASM, reviewWorkerLimit 3. Firefox was blocked by a Windows sandbox registry error and was not tested.
- **Original B2 defect: PASS with real Stockfish.** Fixture `k7/P7/2K5/8/8/8/8/8 w - - 0 1`, played `Kd6` (`c6d6`), engine best `Kb6` (`c6b6`) leading to stalemate. Result `ready / best`, badge on destination square, 262 ms. The trace contained before/after WDL queries and a background depth-6 evaluation, but no terminal `bestAfter` query, no fallback search, and no insufficient-depth error. Board, history, and cursor were unchanged.
- **Best continuation checkmate: PASS.** A legal fixture tested with both real Stockfish and mocked responses. The best continuation was detected locally as checkmate (1.00 EP), no terminal best-after query occurred, and the played non-best move was classified `ready / miss` as expected.
- **Non-terminal Miss: PASS.** The non-terminal best-after path still queried Stockfish. Mocked threshold checks: 0.70 and 0.80 EP produced Miss; 0.69 and 0.65 did not. Ordinary played-move EP was 0.30 in the boundary fixture.
- **Terminal and state regressions: PASS.** White and Black checkmate each classified Best with zero engine queries. Actual drawn stalemate classified Best; winning-player stalemate was penalized as Blunder. Hypothetical classification preserved board/history/cursor. Removing a record during a pending non-terminal best-after query prevented stale badge updates. No page errors or unhandled rejections.
- **Engine error handling:** worker rejection, timeout, and insufficient depth correctly became unavailable. Missing or malformed WDL in a non-terminal best-after result (null, negative values, or total 999) fell through to the ordinary before/after Expected-Points-loss classification, yielding Blunder in the tested fixture. **Disposition:** retain this behavior. The ordinary move classification still has valid before/after WDL evidence; missing best-continuation WDL means only the special Miss label cannot be established. Do not convert an otherwise evidence-supported ordinary classification to unavailable solely because the optional Miss refinement lacks valid WDL. Revisit only if a concrete incorrect classification is demonstrated.
- **Coverage limitations:** Firefox not run; strict saving-stalemate fixture where every alternative is strictly losing (<0.50 EP) remains undiscovered; threshold and fault-injection cases were mocked rather than naturally occurring Stockfish outputs. These limitations do not invalidate the verified B2 correction, but keep the strict saving-stalemate case on the regression backlog.
- **Disposition:** accept the Miss terminal-continuation guard as functionally verified in Chromium and mark the original B2 defect resolved. No source changes, commits, pushes, or deployments were made during QA. The local repository remained clean on `test`; `origin/development` remained at the tested HEAD.
- **Next development focus:** proceed to design/implementation of the Brilliant sacrifice-to-stalemate detector on `development`, retaining the strict saving-stalemate fixture and Firefox runtime checks as explicit QA follow-ups. Do not claim full Chess.com Brilliant parity; require objective evidence for imminent mate, necessity of the actual sacrifice, and a forced saving stalemate, and keep the Brilliant badge attributed to the sacrifice move rather than the later terminal move.


**Brilliant saving-sacrifice detector mate-gate redesign (2027-01-02): IMPLEMENTED ON DEVELOPMENT — QA PENDING**
- User approved replacing the contradictory requirement that the unrestricted pre-move search simultaneously select the sacrifice as best and report forced mate against the sacrificing player.
- Commit `ae62cd1c44762d3e57de7c1ace5d70f7948e7d2e` — `Verify imminent mate through best alternative moves`; changed `game.html` only.
- The detector still requires the candidate sacrifice to be Stockfish's unrestricted best move, the resulting position to provide at least 0.50 Expected Points for the mover, and every other legal root move to evaluate below 0.50 EP.
- The alternative-move helper can now return detailed evidence for the strongest non-sacrifice alternative (highest Expected Points), including its mate score and completed depth. The detector requires that strongest alternative to show mate against the mover within five moves. This retains an explicit imminent-mate condition while avoiding the prior contradiction: the unrestricted root search evaluates the saving sacrifice as best, while the forced-move search evaluates the best alternative as losing by mate.
- Existing capture tracking, promotion identity tracking, continuation-best checks, depth/WDL validation, cursor isolation, and classification-token race protection are unchanged.
- This is still a finite-depth Stockfish heuristic, not mathematical proof of forced mate/stalemate or exact Chess.com parity. A strongest alternative with no explicit mate score, mate beyond five moves, invalid WDL, or incomplete evidence must not earn Brilliant.
- **Required QA:** independently test a genuine positive fixture using real Stockfish 18 Lite WASM; verify the strongest alternative's forced-mate evidence and every alternative's EP; retest all three prior defects, negative controls, fault injection, UI attribution, state integrity, and performance. The prior Gemini positive fixture was not achieved, so this implementation is not yet runtime-verified.
- No changes to `main` or `test`; no staging push or production deployment.


**Brilliant detector tied-alternative robustness correction (2027-01-02): IMPLEMENTED ON DEVELOPMENT — TARGETED QA PENDING**
- User approved a conservative correction after review of Gemini's positive QA report: when multiple legal alternatives tie for the highest mover-perspective Expected Points, every equally strong alternative must independently show mate against the sacrificing player within five moves. A single first-match mate result is insufficient because another equally strong alternative could be a drawing or non-mating resource.
- Commit `335c404ac15f52f60fd8a181d4fce168a71ae7fc` — `Require all tied strongest alternatives to confirm mate`; changed `game.html` only.
- `analysisBestAlternativeExpectedPoints()` now collects every alternative whose Expected Points exactly equals the maximum and returns evidence for all of them when detailed evidence is requested. The Brilliant detector rejects the candidate unless the tied strongest set is non-empty and every member has a finite mate score, the correct losing sign for the mover, and mate distance no greater than five.
- A detailed-evidence request with no alternative legal moves now returns `null`; the existing non-detailed numeric helper behavior remains `0.5`.
- Prior Gemini report on parent commit `d09fdd604c5297a6a5fc0bf2bd2c04544a65fb91` demonstrated a genuine real-Stockfish positive fixture and passed the prior detector's Chromium E2E, three real-Stockfish regressions, mocked tie-unrelated gates, and prior cursor/promotion/classification-race retests. That report did **not** test this new tied-alternative correction.
- **Required targeted QA:** rerun the real-Stockfish positive fixture and confirm the existing single-strongest-alternative case still awards Brilliant to the sacrifice; add mocked controls where the strongest alternatives tie and (a) all show mate within five, (b) one has no mate score, (c) one shows mate beyond five, and (d) tied alternatives disagree on mate direction. Confirm any failed tied member suppresses Brilliant. Also test no-alternative detailed return, ordinary numeric return, WDL/depth/UCI validation, badge attribution/navigation, cursor/promotion/classification races, and no page errors/unhandled rejections.
- The previous Gemini environment could not run Firefox; retain that browser limitation. The earlier positive fixture and regression results apply to parent commit only, not this correction. No syntax/runtime QA has yet been run on `335c404ac15f52f60fd8a181d4fce168a71ae7fc`.
- No changes to `main` or `test`; no staging push or production deployment.
