# diffproof demo app

Two pages, Reports and Invoices, each with an Export button.
On `main`, the Invoices export is broken. Run with `PORT=3000 npm start`.

`page()` in `server.js` is not exported, so it can't be unit-tested without changing app code.
