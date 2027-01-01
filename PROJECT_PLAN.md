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

## 5. Active backlog

### HOME-001 — Handle storage rejections in `home.js`

**Status:** OPEN — deferred, not yet reproduced as a normal-user failure  
**Priority:** Low / reliability hardening  
**Affected file:** `home.js`

**Observation:** During Medical Pulse fault-injection tests, the test harness kept the `storage.js` rejection override active after the Quiz page redirected to Home. Home-page calls to `StudyRepository.getStudyProgress()` and `StudyRepository.getMissedQuestions()` then produced unhandled promise rejections. The missed-question rejection was observed repeatedly while Home fetched counts for multiple professors.

**Important limitation:** These errors occurred under an intentionally injected storage failure that remained active across navigation. The supplied QA report did not establish that ordinary Home-page operation is broken. Treat this as a potential reliability weakness, not a confirmed normal-operation defect.

**Potential user impact if storage genuinely fails:** Study progress or missed-question counts may fail to load, and unhandled promise rejections may appear in the console.

**Next action when prioritized:** Inspect the current `home.js` call sites and surrounding UI behavior. Design narrow, safe error handling so a failed storage read does not break unrelated Home-page content. Preserve existing behavior on successful reads. Then test normal operation and controlled rejection cases in Chromium and Firefox.

**Completion criteria:**
- Storage read failures are handled without unhandled promise rejections.
- A failure in one progress/count request does not unnecessarily break unrelated Home-page content.
- Existing successful progress and missed-count rendering remains unchanged.
- Runtime tests cover both success and rejection paths.
- Update this entry to RESOLVED only after verification.

## 6. Next planned work

### Loading-animation concepts and selection

**Status:** IN PROGRESS — Knowledge Journey baseline QA FAILED; defects require correction

**The three selected themes:**
1. **Medical Pulse** — completed and QA-passed; keep as a selectable animation.
2. **Knowledge Journey** — current work; baseline implementation requires geometry and animation fixes before design refinements can be considered complete.
3. **Question Cards** — selected concept to develop after Knowledge Journey.

**Confirmed design and behavior requirements (2027-01-01):**
- Each theme must have a distinct visual design while retaining the medical/educational identity.
- Use a minimal, simple, polished style; avoid unnecessary detail or visual clutter.
- Each animation loops continuously until its loading operation finishes.
- Once the concepts are completed, randomly select one of the three for each supported loading operation: Study, Quiz, Retry Missed, and Resume.
- Each concept has an equal selection probability (1/3).
- Consecutive operations may select the same animation; do not force alternation or prevent repeats.
- Keep Medical Pulse intact. Do not replace it with Knowledge Journey or Question Cards.
- Develop and polish one concept at a time, starting with Knowledge Journey.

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

**Next actions:**
1. Fix scene geometry so the SVG and character share a consistent coordinate system; eliminate horizontal clipping and landmark distortion.
2. Rework character travel so the feet follow the actual winding path throughout the full loop, including a clear reduced-motion standing pose.
3. Add the graduation-cap destination landmark and implement brief, simple character interactions with the landmarks.
4. Add restrained perspective scaling only after path alignment is stable; preserve legibility at narrow viewports.
5. Re-run browser QA in Chromium and Firefox, covering the same eight viewport sizes, themes, reduced motion, three or more loops, and loading lifecycle. Ask Gemini to verify only; do not ask it to implement changes.
6. Keep the deterministic preview override and Medical Pulse default intact. Do not enable random selection until all three concepts are complete.

## 7. Recent decisions and history

- 2027-01-02: Knowledge Journey baseline QA reported FAIL on commit `12bbacf2a480bd7b324c7a9330b3037c45f58c8f`; three reproducible geometry defects and a minor reduced-motion pose issue were documented. No fixes or staging push have been made.
- 2027-01-02: Confirmed Knowledge Journey should use a simple illustrated winding trail and have the stickman briefly interact with landmarks. Proposed three-landmark sequence: book → medical cross → graduation cap; subtle perspective scaling remains desired.
- 2027-01-01: Medical Pulse final QA passed on commit `7b5276fd3959f378df8617b5f74f2a9eb2569f3b`; animation marked complete.
- 2027-01-01: `home.js` storage-rejection observation recorded as a separate deferred reliability item. No fix has been implemented or verified.
- 2027-01-01: Confirmed the three selected loading themes are Medical Pulse, Knowledge Journey, and Question Cards. Once all three are complete, select randomly with equal 1/3 probability for Study, Quiz, Retry Missed, and Resume; consecutive repeats are allowed. Each animation loops until loading finishes.
- 2027-01-01: Agreed to use this file as the living project plan and handoff reference.
