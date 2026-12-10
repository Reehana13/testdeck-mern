# Testing & Debugging

## Strategy

| Level | Scope | Why |
| --- | --- | --- |
| API integration (29) | Real Express app + real MongoDB (in-memory) through HTTP | Tests the validation, error mapping, DB constraints and aggregations together, the way clients use them |
| UI (9) | Components and forms with mocked `fetch` | Fast checks of validation, error display and the API client |
| End-to-end (5) | Production build + isolated API/DB, Chromium | The workflows a QA engineer actually follows |

Run everything: `npm test && npm run e2e`. Lint: `npm run lint`.

## Bugs found and fixed during development

| # | Found by | Problem | Fix | Regression test |
| --- | --- | --- | --- | --- |
| 1 | API test `registers a user…` | `' ADA@Example.com '` was rejected: Zod's `z.email()` validated **before** `.trim()/.toLowerCase()`, so pasted emails with whitespace failed | Normalise first, then `.pipe(z.email())` | `auth.test.js` |
| 2 | Manual curl smoke test | A missing required field returned Zod's raw `"Invalid input: expected string, received undefined"` | `requiredText()` gives the same message for missing and blank fields | `Validation messages` in `testCases.test.js` |
| 3 | Playwright screenshot at 390 px | The coverage-matrix card overflowed the viewport on phones; grid children default to `min-width: auto` | `min-width: 0` on grid children so the table scrolls inside its card | `10-dashboard-mobile.png` recapture |
| 4 | ESLint `react-hooks/set-state-in-effect` | `useAsync` and `AuthContext` set state synchronously inside effects (extra renders) | Derive `loading` from a request key; lazy initial state for `ready` | Lint + UI tests |
| 5 | E2E flake investigation | "Verified" seemed not to save. The Playwright trace showed the test's `getByLabel('Status')` also matched the detail page's *Change status* dropdown during navigation, which sent an early (correctly rejected) PATCH | Test waits for the edit form and uses an exact label. App behaviour confirmed correct (API returns 400 without retest notes, 200 with them) | `workflows.spec.js`, passed on 3 consecutive runs |
| 6 | Mongoose warning | `findOneAndUpdate({ new: true })` deprecated | `returnDocument: 'after'` | all tests |

## Validated API behaviour (examples)

| Request | Expected | Verified |
| --- | --- | --- |
| No/invalid/`Basic` token | 401 `{error:{message}}` | ✔ |
| Other user's project / malformed id | 404 "Project not found" | ✔ |
| Duplicate project key (same owner) | 409 "A record with this key already exists" | ✔ |
| 10 concurrent test-case creates | 10 unique codes | ✔ |
| Search `(.*` | 0 results, no regex error | ✔ |
| Run `Fail` without actual result | 400 on `actualResult` | ✔ |
| Bug `Verified` without retest notes | 400 on `retestNotes` | ✔ |
| Link to another project's test case | 400 on `linkedTestCases` | ✔ |
| CSV cell `=HYPERLINK("x")` | Exported as `'=HYPERLINK(""x"")` | ✔ |
| Malformed JSON body | 400 "Malformed JSON body" | ✔ |
