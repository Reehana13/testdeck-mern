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

## Note on Chat-based features

Code0's Chat, Code Graph and Functions views need a signed-in Frigga account, which wasn't available during development. The three activities above use Code0's code-intelligence index, the same catalog those views reason over. All results were checked independently.
