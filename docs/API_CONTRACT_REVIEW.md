# API contract review matrix

Status: implementation assumptions awaiting SWFT technical confirmation.
These are descriptions of this prototype, not an authoritative SWFT specification.

## Product and transport

| Topic | Current behavior | Requested confirmation |
| --- | --- | --- |
| API product | Separate SWFT cross-chain v1 and Bridgers DeFi adapters | Which product(s) apply to Exodus? |
| Host | Explicit environment variables; no production host default in the platform | Correct partner host and any sandbox host |
| Encoding | HTTPS POST, application/json; redirects rejected | Headers, signing/authentication and transport requirements |
| Source attribution | Explicit SWFT_SOURCE_FLAG / BRIDGERS_SOURCE_FLAG | Required fields per endpoint and how values are issued |
| Retry | Read-only allowlist; one transient retry; shared request deadline | Allowed POST retries, rate limits and Retry-After rules |
| Circuit | Three network/429/5xx failures trigger a 30-second cooldown | Whether these defaults are suitable |

## SWFT cross-chain candidate

Implementation: `src/lab.js`, `SwftClient`, `validateMappings`, `validateQuote`.

| Endpoint / fields | Current assumption | Questions for SWFT |
| --- | --- | --- |
| POST /api/v1/queryCoinList | Sends supportType=advanced and sourceFlag; data is an array | Correct endpoint, required request fields and pagination? |
| Token identity | Exact coinCode; optional mainNetwork/contact checks | Canonical native-token identity and contract normalization? |
| Catalog availability | Membership is checked; per-route support flags are not interpreted | Correct use of isSupportAdvanced, noSupportCoin and other flags? |
| POST /api/v1/getBaseInfo | Sends depositCoinCode and receiveCoinCode | Are amount, sourceFlag or wallet fields needed for this integration? |
| Response envelope | resCode=800; data contains the result | Correct success and error codes? |
| Quote values | depositMin, depositMax, instantRate, minerFee, receiveCoinFee must be nonnegative decimal strings; rate must be positive | Which fields are optional, number-valued, zero or absent? |
| Fees | Stored as separate fields; no net amount or fee formula computed | Units and fee application order; partner-specific fee rules? |

## Bridgers corrections after technical feedback

Implementation: src/bridgers.js. Reference: https://docs-bridgers-en.bridgers.xyz/bridgers-api-endpoints/request-quote

- Catalog: omit chain for all networks; require data.tokens.
- Availability: isCrossEnable accepts 1/0 and documented string equivalents.
- Quote: documented request fields only; no slippage or from/toCoinCode.
- Success: resCode 100 only, numeric or string; data.txData is required for quotes.
- Input: quantity multiplied by 10^decimals, with exact BigInt conversion.
- Output: amountOutMin is integer receive-token base units; toTokenAmount is whole-token decimal text.
- fromTokenDecimal/toTokenDecimal must match catalog precision. Echoed fromTokenAmount must match the request.
- fee and recommendedSlippage are numeric ratios. No net receive calculation is made.
- Deposit range denomination, fee settlement details and production timing remain open questions.
- Swap submission and order inquiry are future lifecycle work; they are not implemented by this diagnostic tool.

See feedback/bridgers-2026-12-16.json for the project-authored normalization of the supplied text feedback. This is not a reviewer-generated JSON export.

## Known review limits

- Fixtures prove application behavior against assumed schemas, not API compliance.
- Catalog aliases are not guessed; unexpected schema variants fail validation.
- A passed result confirms configured checks only, not universal tradability.
- Response drift compares allowlisted report fields rather than full raw schemas.
- Wallet public-key format checks are an independent Exodus dependency example.
- Default monitor interval and timeout are prototype settings, not agreed limits.

For each correction, please provide an endpoint, sanitized request/response,
expected units/type and documentation link or specification version where possible.
