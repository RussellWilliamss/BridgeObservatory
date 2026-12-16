# SWFT review evidence

Evidence ID: fcd221d9-6a6f-4329-a583-cc38bea5edcd
Generated: 2026-12-16T13:13:22.839Z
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

Dependency lock SHA-256: 2b5f3b3d1f972980cebe2104c81a7d322b20bb407b8c764c6116e79d2667f02e
