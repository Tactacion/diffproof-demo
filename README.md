# diffproof demo app

A small fixture app for differential browser proof verification. Run with `PORT=3000 npm start`.

| Route | Expected behavior |
| --- | --- |
| `/reports` | Downloads `reports.csv` with deterministic CSV contents and displays the existing success status. |
| `/invoices` | Intentional regression on `main`: export throws because `exportInvoices` is undefined. |
| `/fixtures/false-export` | Displays the exact same report success status without requesting any file. |

The false-success fixture demonstrates why a status assertion alone is not evidence of a successful export. A stronger verifier should observe the download and check the file contents. Preserve the deliberate regressions when extending the fixtures.

Run `npm test` with Node 18+ for HTTP attachment and inline click-handler regression checks. The click-handler tests use a minimal DOM double, not a real browser.
