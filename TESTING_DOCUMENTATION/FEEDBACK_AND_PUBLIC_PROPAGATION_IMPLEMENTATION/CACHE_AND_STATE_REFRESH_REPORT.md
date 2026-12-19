# NutanCollegeCMS — Cache & State Refresh Report

- `client/src/services/dedupePendingRequest.js` only deduplicates concurrent in-flight promises and deletes them in `.finally()`, so subsequent navigations/refreshes always fetch fresh data from the backend.
