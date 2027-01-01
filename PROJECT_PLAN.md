# TestforUHS — Project Plan

> Living project tracker. Update this file whenever project priorities, decisions, QA status, or known issues change.

**Last updated:** 2027-01-01  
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

### Next loading-animation concept

**Status:** DESIGN — direction confirmed; visual concept not yet created

**Confirmed direction (2027-01-01):**
- The new concept must have a distinct visual design from Medical Pulse.
- Retain the medical/educational theme.
- Use a minimal, simple, polished visual style; avoid unnecessary detail or visual clutter.
- The animation should loop continuously until loading finishes.
- The eventual loading system will randomly select from the completed animation concepts. The new concept is an additional option, not a permanent replacement for Medical Pulse.
- Keep Medical Pulse intact.
- Develop and polish each concept independently before implementation; do not combine multiple concepts into one implementation task.

**Design requirements before implementation:**
- Define visual behavior and animation sequence.
- Define accessibility and reduced-motion behavior.
- Check responsive behavior.
- Define loading, cancellation, and error cleanup requirements.
- Decide how random selection among completed concepts will work without compromising consistency or testability.

## 7. Recent decisions and history

- 2027-01-01: Medical Pulse final QA passed on commit `7b5276fd3959f378df8617b5f74f2a9eb2569f3b`; animation marked complete.
- 2027-01-01: `home.js` storage-rejection observation recorded as a separate deferred reliability item. No fix has been implemented or verified.
- 2027-01-01: Confirmed the next loading-animation concept will have a distinct, minimal design while retaining the medical/educational theme; it will loop until loading finishes, and the eventual system will randomly select among completed concepts.
- 2027-01-01: Agreed to use this file as the living project plan and handoff reference.
