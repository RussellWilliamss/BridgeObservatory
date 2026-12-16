export const questions = [
  { id: 'api-product', title: 'API product and endpoints', assumption: 'Separate SWFT v1 and Bridgers adapters use the endpoints in API_CONTRACT_REVIEW.md.', prompt: 'Do these diagnostic endpoints match the completed Exodus integration?' },
  { id: 'identity', title: 'Token identity and precision', assumption: 'Provider codes and chain/address identity are exact; input amounts use explicit token decimals.', prompt: 'Which native-token sentinels, casing rules or availability flags need correction?' },
  { id: 'amount-units', title: 'Quote amount units', assumption: 'Bridgers amountOutMin is integer receive-token base units; toTokenAmount is whole-token decimal text.', prompt: 'Which output field is authoritative, and is it in base units or whole tokens?' },
  { id: 'fees', title: 'Fee interpretation', assumption: 'Fee fields are recorded separately; no final receive amount is calculated.', prompt: 'What units and fee application rules should the diagnostic validate?' },
  { id: 'optional-fields', title: 'Optional fields and success codes', assumption: 'SWFT expects resCode=800; Bridgers requires resCode=100. Amounts are strings; fee and recommendedSlippage are numeric ratios.', prompt: 'Which codes, field types or missing fields are valid for this integration?' },
  { id: 'rate-limits', title: 'Monitoring and retry limits', assumption: 'The live transport uses a request queue, one transient retry and a circuit breaker.', prompt: 'What call rate, timeout and retry rules should both teams agree on?' }
];
export const statuses = ['pending', 'confirmed', 'changes-required', 'not-applicable', 'unable-to-review'];

const limited = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const requireText = (value, min, max, label) => {
  if (typeof value !== 'string' || value.trim().length < min || value.length > max) throw new Error(label + ' must contain ' + min + ' to ' + max + ' characters.');
};
export function buildFeedback(input, run = null) {
  const answers = questions.map((question) => {
    const answer = input.answers?.[question.id] ?? {};
    const status = statuses.includes(answer.status) ? answer.status : 'pending';
    const comment = limited(answer.comment, 3000);
    if (status === 'changes-required' && !comment) throw new Error('Add a correction for: ' + question.title);
    return { questionId: question.id, title: question.title, status, comment };
  });
  const answered = answers.filter((answer) => answer.status !== 'pending').length;
  return { schemaVersion: 2, kind: 'execution-review', project: 'Bridge Observatory',
    contractRevision: 'bridgers-correction-2026-12-16', generatedAt: new Date().toISOString(),
    reviewer: limited(input.reviewer, 120), team: limited(input.team, 120),
    reviewBasis: input.reviewBasis ?? '',
    evidence: run ? { runId: limited(run.id, 100), mode: limited(run.mode, 40), configFingerprint: limited(run.configFingerprint, 100), startedAt: run.startedAt, finishedAt: run.finishedAt } : null,
    observations: { steps: limited(input.steps, 3000), observed: limited(input.observed, 6000), expected: limited(input.expected, 3000) },
    progress: { answered, total: questions.length }, complete: answered === questions.length, answers };
}
export function validateFeedback(value) {
  if (!value || value.schemaVersion !== 2 || value.kind !== 'execution-review' || value.project !== 'Bridge Observatory' || !Array.isArray(value.answers)) throw new Error('Expected version 2 execution-review JSON. Legacy source reviews are not execution evidence.');
  if (!['synthetic-demo', 'live-api'].includes(value.reviewBasis)) throw new Error('Choose an execution review basis. Source-code-only review is not accepted by this form.');
  if (!uuid.test(value.evidence?.runId ?? '')) throw new Error('Select a diagnostic run with a valid Run ID.');
  const expectedMode = value.reviewBasis === 'synthetic-demo' ? 'demo' : 'live';
  if (value.evidence.mode !== expectedMode) throw new Error('The review basis must match the selected run mode.');
  if (!/^[a-f0-9]{64}$/i.test(value.evidence.configFingerprint ?? '')) throw new Error('Run configuration fingerprint is missing.');
  const start = Date.parse(value.evidence.startedAt), finish = Date.parse(value.evidence.finishedAt);
  if (!Number.isFinite(start) || !Number.isFinite(finish) || finish < start) throw new Error('Select a completed diagnostic run.');
  requireText(value.observations?.steps, 1, 3000, 'Review steps');
  requireText(value.observations?.observed, 20, 6000, 'Observed behavior');
  if (value.answers.length !== questions.length) throw new Error('Unexpected question count.');
  const ids = new Set();
  for (const answer of value.answers) {
    if (!questions.some((q) => q.id === answer.questionId) || ids.has(answer.questionId) || !statuses.includes(answer.status) || typeof answer.comment !== 'string' || answer.comment.length > 3000) throw new Error('Invalid feedback answer.');
    if (answer.status === 'changes-required' && !answer.comment.trim()) throw new Error('A correction comment is required.');
    ids.add(answer.questionId);
  }
  const answered = value.answers.filter((answer) => answer.status !== 'pending').length;
  if (!answered) throw new Error('Review at least one item before downloading feedback.');
  if (value.progress?.answered !== answered || value.progress?.total !== questions.length || value.complete !== (answered === questions.length)) throw new Error('Feedback progress is inconsistent.');
  return value;
}
export const assertExportable = validateFeedback;
export function feedbackMarkdown(feedback) {
  const clean = (value) => String(value).replace(/[\r\n]/g, ' ');
  return ['# SWFT execution feedback', '', 'Generated: ' + feedback.generatedAt,
    'Reviewer: ' + clean(feedback.reviewer), 'Team: ' + clean(feedback.team), 'Review basis: ' + feedback.reviewBasis,
    'Run ID: ' + (feedback.evidence?.runId ?? 'Missing'), 'Mode: ' + (feedback.evidence?.mode ?? 'Missing'),
    'Progress: ' + feedback.progress.answered + '/' + feedback.progress.total, '',
    '## Review steps', '', feedback.observations?.steps ?? '', '',
    '## Observed behavior', '', feedback.observations?.observed ?? '', '',
    '## Expected behavior', '', feedback.observations?.expected || 'Not specified.', '',
    ...feedback.answers.flatMap((answer) => ['## ' + answer.title, '', 'Status: ' + answer.status, '', answer.comment || 'No comment.', ''])].join('\n');
}
