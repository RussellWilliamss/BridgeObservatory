import test from 'node:test';
import assert from 'node:assert/strict';
import { questions, buildFeedback, feedbackMarkdown } from '../web/review-model.js';
test('partial reviews preserve pending items and allowlist run metadata', () => {
  const result = buildFeedback({ reviewer: ' Reviewer ', answers: { fees: { status: 'confirmed', comment: 'Checked' } } }, { id: 'run-1', mode: 'demo', configFingerprint: 'abc', privateData: 'excluded' });
  assert.equal(result.progress.answered, 1); assert.equal(result.complete, false);
  assert.equal(result.answers.length, questions.length); assert.equal(result.reviewer, 'Reviewer');
  assert.ok(!JSON.stringify(result).includes('excluded')); assert.match(feedbackMarkdown(result), /Run: run-1/);
});
test('corrections require comments and invalid statuses stay pending', () => {
  assert.throws(() => buildFeedback({ answers: { fees: { status: 'changes-required' } } }), /Add a correction/);
  const result = buildFeedback({ answers: { fees: { status: 'unexpected' } } });
  assert.equal(result.progress.answered, 0); assert.equal(result.evidence, null);
});
test('all reviewed answers produce a complete export with bounded text', () => {
  const answers = Object.fromEntries(questions.map((q) => [q.id, { status: 'confirmed', comment: 'x'.repeat(4000) }]));
  const result = buildFeedback({ answers }); assert.equal(result.complete, true);
  assert.equal(result.answers[0].comment.length, 3000); assert.ok(feedbackMarkdown(result).includes('Status: confirmed'));
});

 test('empty exports are rejected and source-only review is explicit', async () => {
 const { assertExportable } = await import('../web/review-model.js');
 assert.throws(() => assertExportable(buildFeedback({})), /at least one/);
 const feedback = buildFeedback({ answers: { fees: { status: 'confirmed' } }, reviewBasis: 'source-code' });
 assert.equal(assertExportable(feedback).reviewBasis, 'source-code');
 });

test('feedback validator rejects inconsistent progress and accepts source review', async () => {
  const { validateFeedback } = await import('../web/review-model.js');
  const valid = buildFeedback({ reviewBasis: 'source-code', answers: { fees: { status: 'confirmed' } } });
  assert.equal(validateFeedback(valid).progress.answered, 1);
  assert.throws(() => validateFeedback({ ...valid, progress: { answered: 6, total: 6 } }), /inconsistent/);
  assert.throws(() => validateFeedback({ ...valid, reviewBasis: undefined }), /review basis/);
});
test('normalized received feedback preserves nine replies without asserting team approval', async () => {
  const { readFile } = await import('node:fs/promises');
  const record = JSON.parse(await readFile(new URL('../docs/feedback/bridgers-2026-12-16.json', import.meta.url), 'utf8'));
  assert.equal(record.items.length, 9); assert.equal(record.reviewerApprovalOfChanges, false);
  assert.equal(record.sourceFormat, 'markdown-text'); assert.equal(record.items[8].implementationStatus, 'deferred');
});
