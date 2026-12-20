# Code0 usage log: StockPilot

The assessment asks for **3–5 development activities** where Code0 was used, each covering *how it helped*, *what you independently verified*, and *the final outcome*. Fill this in **as you actually use Code0**: write down the prompt you gave and what it answered, and take a screenshot of the Code0 panel for each activity. Reviewers will ask you about these, so they need to be real.

Install the extension: <https://marketplace.visualstudio.com/items?itemName=frigga.code0>

---

## Template (copy once per activity)

### Activity N: \<short title\>

- **Area:** understanding, component, API, database, debugging, refactoring, or testing
- **File(s):** `path/to/file.js`
- **What I asked Code0:** paste or paraphrase your prompt
- **What Code0 suggested:** a short summary, or a screenshot at `docs/screenshots/code0-N.png`
- **What I verified myself:** tests run, manual steps, docs checked, edge cases tried
- **What I changed or rejected:** where the suggestion was wrong, incomplete, or didn't fit the codebase
- **Outcome:** the final result, with a commit link if you have one

---

## Suggested activities for this codebase

Pick 3–5 that you actually do with Code0. Each one maps to a real part of the project that you should be able to explain.

1. **Database integration and concurrency.** Ask Code0 how to stop two simultaneous sales from overselling. Compare its answer (transactions? optimistic locking? conditional `$inc`?) with `stockService.applyToStock`. Verify with the "never oversells under concurrent requests" test, and see it fail if you replace the atomic update with a read-check-save version.

2. **API creation and validation.** Ask Code0 to help design the movement payload with a Zod discriminated union, where an ADJUST requires a reason and allows quantity 0. Verify with the "validates movement payloads" test and with curl requests.

3. **Aggregation queries.** Ask Code0 to write or explain the dashboard pipeline in `dashboardService.js` (stock value = Σ quantity × costPrice, low and out counts with `$cond`). Verify the numbers by hand against the seed data.

4. **Debugging.** Use a real bug you hit, or examine one of these:
   - The duplicate SKU test could fail intermittently because the unique index wasn't built yet when the test ran. The fix was `Model.init()` in the test setup.
   - The ADJUST branch needing the previous quantity atomically. The fix was `findByIdAndUpdate(..., { new: false })`.

   Ask Code0 to explain the cause and verify the fix.

5. **Component development.** Ask Code0 to help build `MovementForm` with the live "New balance" preview and client-side oversell check, or the `useUrlFilters` hook that keeps filters in the query string. Verify with `MovementForm.test.jsx` and manual testing.

6. **Testing.** Ask Code0 for edge cases you hadn't considered (decimal quantities, string quantities, deleting a product with history) and add the useful ones.

---

## Activities

### Activity 1: …

### Activity 2: …

### Activity 3: …
