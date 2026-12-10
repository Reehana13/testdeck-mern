# Code0 usage during development

Extension: **Code0 / CodeZero AI IDE v2.3.0** (`frigga.code0`), VS Code 1.147.0, macOS. Every Code0 output below was checked against the source.

## 1. Verifying the API map

* **Task:** Make sure the README's API table matches the routes actually registered.
* **Code0 use:** Indexed the repository; read the route catalog Code0 builds.
* **Result:** 22/22 routes with full mounted paths (e.g. `POST /api/projects/:projectId/test-cases/:id/runs`, resolved through `router.use('/:projectId', loadProject)`).
* **Independent check:** `grep -nE "^router\.(get|post|patch|delete)" server/src/routes/*.js` + `/api/health` = 22.
* **Outcome:** API table confirmed complete.

## 2. Model and controller discovery

* **Code0 result:** 4 Mongoose models (users, projects, testcases, bugs) and all 25 controller functions with file:line.
* **Independent check:** `server/src/models/*.js`, controller exports.
* **Outcome:** Matched exactly.

## 3. Finding what Code0 can't see

* **Code0 result:** 8 arrow-function helpers were not indexed: `validate` (guards 11 routes), `requiredText`, `text`, `pageNumber`, `escapeRegex` ×2, `formatCode`, `zeroCounts`.
* **Independent check:** grep for `const x = (` definitions.
* **Outcome:** Reported as BUG-001 in my Code0 QA assessment. I verify middleware/validation answers against the source.

Evidence: `code0-qa-assessment/evidence/IDX-06-testdeck-crosscheck.log`.

## 4–5. Chat sessions (component understanding, debugging)

To be completed in Code0 Chat after signing in. Suggested prompts, with the answer to check against:

| Prompt | Verify against |
| --- | --- |
| "Trace what happens when a failed test case is turned into a bug." | `TestCaseDetailPage` → `/bugs/new?testCase=` → `BugFormPage` prefill → `POST /bugs` → `assertLinksInProject` → `Project.nextSequence` |
| "Why can't a bug be set to Verified from the status dropdown?" | `assertRetestNotes` in `bugController.js` and the UI check in `BugFormPage` |
| "How are TC-### codes kept unique under concurrent requests?" | `Project.nextSequence` atomic `$inc` + unique `(project, code)` index; concurrency test |

Record for each: prompt, Code0's answer, what you verified and the outcome.
