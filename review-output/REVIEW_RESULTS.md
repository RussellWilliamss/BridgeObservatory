# SWFT review evidence

Evidence ID: bc0b6865-5802-4d1f-a813-b41554ee761f
Generated: 2026-12-16T07:54:43.180Z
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

Dependency lock SHA-256: de2ae5b230a958e36471cd9b9c26d6d6f93ddf1f201079ad239fbd5e1a67a15a
