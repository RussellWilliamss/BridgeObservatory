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
export function buildFeedback(input, run = null) {
  const answers = questions.map((question) => {
    const answer = input.answers?.[question.id] ?? {};
    const status = statuses.includes(answer.status) ? answer.status : 'pending';
    const comment = limited(answer.comment, 3000);
    if (status === 'changes-required' && !comment) throw new Error('Add a correction for: ' + question.title);
    return { questionId: question.id, title: question.title, status, comment };
  });
  const answered = answers.filter((answer) => answer.status !== 'pending').length;
  return { schemaVersion: 1, project: 'Bridge Observatory', contractRevision: 'bridgers-correction-2026-12-16', generatedAt: new Date().toISOString(),
    reviewer: limited(input.reviewer, 120), team: limited(input.team, 120),
    reviewBasis: ['source-code', 'synthetic-demo', 'live-api'].includes(input.reviewBasis) ? input.reviewBasis : 'source-code',
    evidence: run ? { runId: limited(run.id, 100), mode: limited(run.mode, 40), configFingerprint: limited(run.configFingerprint, 100) } : null,
    progress: { answered, total: questions.length }, complete: answered === questions.length, answers };
}
export function feedbackMarkdown(feedback) {
  const clean = (value) => String(value).replace(/[\r\n]/g, ' ');
  return ['# SWFT technical feedback', '', 'Generated: ' + feedback.generatedAt,
    'Reviewer: ' + clean(feedback.reviewer), 'Team: ' + clean(feedback.team), 'Review basis: ' + feedback.reviewBasis,
    'Run: ' + (feedback.evidence?.runId ?? 'No run selected'),
    'Mode: ' + (feedback.evidence?.mode ?? 'Not specified'),
    'Progress: ' + feedback.progress.answered + '/' + feedback.progress.total, '',
    ...feedback.answers.flatMap((answer) => ['## ' + answer.title, '', 'Status: ' + answer.status, '', answer.comment || 'No comment.', ''])].join('\n');
}

export function assertExportable(feedback) {
  if (!feedback.progress?.answered) throw new Error('Review at least one item before downloading feedback.');
  return feedback;
}

export function validateFeedback(value) {
  if (!value || value.schemaVersion !== 1 || value.project !== 'Bridge Observatory' || !Array.isArray(value.answers)) throw new Error('Expected Bridge Observatory feedback JSON.');
  if (!['source-code', 'synthetic-demo', 'live-api'].includes(value.reviewBasis)) throw new Error('Choose an explicit review basis and export again.');
  if (value.answers.length !== questions.length) throw new Error('Unexpected question count.');
  const ids = new Set();
  for (const answer of value.answers) {
    if (!questions.some((q) => q.id === answer.questionId) || ids.has(answer.questionId) || !statuses.includes(answer.status) || typeof answer.comment !== 'string' || answer.comment.length > 3000) throw new Error('Invalid feedback answer.');
    if (answer.status === 'changes-required' && !answer.comment.trim()) throw new Error('A correction comment is required.');
    ids.add(answer.questionId);
  }
  const answered = value.answers.filter((answer) => answer.status !== 'pending').length;
  if (value.progress?.answered !== answered || value.progress?.total !== questions.length || value.complete !== (answered === questions.length)) throw new Error('Feedback progress is inconsistent.');
  assertExportable(value);
  return value;
}
