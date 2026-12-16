# Bridgers feedback implementation

The received Markdown/text feedback is a valid review. A .json filename does not convert Markdown into JSON. A separate returned JSON form contained zero answered items and is not substantive feedback.

The project normalizes the nine text replies in docs/feedback/bridgers-2026-12-16.json. Its provenance explicitly identifies project-authored transcription, not reviewer approval. Raw replies remain unchanged; implementation status records our work only.

Applied: resCode 100 only; omitted chain filter; data.tokens catalog; isCrossEnable; documented quote request fields; no slippage input; exact quantity * 10^decimals conversion; typed output units and response validation.

Not added: transaction submission or order inquiry. The lifecycle comment is retained as future scope. Full live compatibility remains unverified.

Execution feedback now uses /review: select a completed Run ID, describe review steps and observations, answer at least one topic and download version 2 JSON. Source-only review remains historical feedback; setup failures use web/startup-failure.html. Partially completed forms remain supported; entirely empty forms cannot be exported.

The existing six-question panel is for contract review. Architecture and product suggestions can still be recorded in comments or docs/FEEDBACK.md.

Validate returned JSON with npm run feedback:validate -- PATH_TO_FILE. This command checks reviewer exports, not the separate project-authored transcription format. The supplied empty legacy form is preserved in Downloads and is not treated as an approval.
