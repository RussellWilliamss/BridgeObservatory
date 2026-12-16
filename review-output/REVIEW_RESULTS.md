# SWFT review evidence

Evidence ID: 1edcb50c-e9b3-467e-bd37-add5a2ee0665
Generated: 2026-12-16T12:49:26.468Z
Node: v24.16.0 (win32)
Mode: synthetic-only; no provider requests.

| Check | Expected | Observed |
| --- | --- | --- |
| Automated tests | Pass | Pass |
| Healthy scenario | Pass | Pass |
| Schema-drift scenario | Fail validation | Fail validation |
| Removed-field alert | Detected | Detected |

The review workflow passed because both normal and intentionally failing behavior matched expectations.

This result does not verify live SWFT or Bridgers compatibility. Review docs/API_CONTRACT_REVIEW.md and return docs/FEEDBACK.md.

Dependency lock SHA-256: b5819c81a576a3014c4a3ed2ad3330f71d0f964d877d4b5c6c8539fda10c9d22
