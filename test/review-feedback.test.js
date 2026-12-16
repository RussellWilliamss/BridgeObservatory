import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';
import { questions, buildFeedback, feedbackMarkdown, validateFeedback, assertExportable } from '../web/review-model.js';
import { buildFailureFeedback, validateFailureFeedback, failureMarkdown } from '../web/failure-model.js';
const run = { id: '01234567-89ab-4cde-8f01-23456789abcd', mode: 'demo', configFingerprint: 'a'.repeat(64),
  startedAt: '2026-12-16T00:00:00.000Z', finishedAt: '2026-12-16T00:00:01.000Z', privateData: 'excluded-data' };
const input = { reviewBasis: 'synthetic-demo', steps: 'Started the platform and inspected provider health.',
  observed: 'Both providers passed all configured synthetic quote checks.', answers: { fees: { status: 'confirmed', comment: 'Checked' } } };
const failure = { stage: 'installation', os: 'Windows 11', nodeVersion: 'unavailable', command: 'npm ci --ignore-scripts', errorOutput: 'npm was not found on PATH.' };

test('execution review exports required observations and allowlisted completed-run evidence', () => {
  const result = validateFeedback(buildFeedback({ ...input, reviewer: ' Reviewer ' }, run));
  assert.equal(result.progress.answered, 1); assert.equal(result.complete, false);
  assert.equal(result.answers.length, questions.length); assert.equal(result.reviewer, 'Reviewer');
  assert.equal(result.schemaVersion, 2); assert.equal(result.kind, 'execution-review');
  assert.ok(!JSON.stringify(result).includes('excluded-data'));
  assert.match(feedbackMarkdown(result), /Run ID: 01234567/);
  assert.match(feedbackMarkdown(result), /Both providers passed/);
});
test('execution export requires a run, valid Run ID, matching mode and completion metadata', () => {
  assert.throws(() => assertExportable(buildFeedback(input)), /Run ID/);
  for (const bad of [{ ...run, id: 'made-up' }, { ...run, mode: 'live' }, { ...run, finishedAt: undefined }, { ...run, configFingerprint: '' }]) {
    assert.throws(() => validateFeedback(buildFeedback(input, bad)));
  }
  assert.throws(() => validateFeedback(buildFeedback({ ...input, reviewBasis: 'source-code' }, run)), /execution review basis/);
  assert.throws(() => validateFeedback({ ...buildFeedback(input, run), schemaVersion: 1 }), /version 2/);
});
test('execution export rejects absent review steps, empty or too-short observations', () => {
  for (const patch of [{ steps: '' }, { observed: '' }, { observed: 'Looks good' }]) assert.throws(() => validateFeedback(buildFeedback({ ...input, ...patch }, run)));
  assert.throws(() => validateFeedback({ ...buildFeedback(input, run), observations: { steps: 'Reviewed', observed: 'x'.repeat(6001) } }), /Observed behavior/);
});
test('topic corrections, progress and empty-answer validation remain enforced', () => {
  assert.throws(() => buildFeedback({ ...input, answers: { fees: { status: 'changes-required' } } }, run), /Add a correction/);
  assert.throws(() => validateFeedback(buildFeedback({ ...input, answers: {} }, run)), /at least one/);
  const valid = buildFeedback(input, run);
  assert.throws(() => validateFeedback({ ...valid, progress: { answered: 6, total: 6 } }), /inconsistent/);
  const all = buildFeedback({ ...input, answers: Object.fromEntries(questions.map((q) => [q.id, { status: 'confirmed' }])) }, run);
  assert.equal(validateFeedback(all).complete, true);
});
test('installation failures require stage, environment, command and logs without a Run ID', () => {
  const report = validateFailureFeedback(buildFailureFeedback(failure));
  assert.equal(report.kind, 'installation-failure'); assert.equal(report.evidence, null);
  assert.match(failureMarkdown(report), /npm was not found/);
  for (const field of ['stage', 'os', 'nodeVersion', 'command', 'errorOutput']) assert.throws(() => validateFailureFeedback(buildFailureFeedback({ ...failure, [field]: '' })));
  assert.throws(() => validateFailureFeedback({ ...report, evidence: { runId: run.id } }), /must not claim/);
  assert.throws(() => validateFeedback(report), /execution-review/);
  assert.throws(() => validateFailureFeedback(buildFeedback(input, run)), /installation-failure/);
});
test('standalone failure form bundles its scripts and valid CSP hashes without network assets', async () => {
  const html = await readFile(new URL('../web/startup-failure.html', import.meta.url), 'utf8');
  assert.ok(!/<script[^>]+src=|<link|type="module"|fetch\(/i.test(html));
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const style = html.match(/<style>([\s\S]*?)<\/style>/)[1];
  new Script(script);
  const model = (await readFile(new URL('../web/failure-model.js', import.meta.url), 'utf8')).replace(/^export /gm, '');
  assert.ok(script.startsWith(model));
  for (const value of [script, style]) assert.ok(html.includes('sha256-' + createHash('sha256').update(value).digest('base64')));
});
test('normalized received feedback preserves nine replies without asserting team approval', async () => {
  const record = JSON.parse(await readFile(new URL('../docs/feedback/bridgers-2026-12-16.json', import.meta.url), 'utf8'));
  assert.equal(record.items.length, 9); assert.equal(record.reviewerApprovalOfChanges, false);
  assert.equal(record.sourceFormat, 'markdown-text'); assert.equal(record.items[8].implementationStatus, 'deferred');
});

test('CLI accepts both report types and rejects missing required execution or failure data', async (t) => {
  const { mkdtemp, writeFile, rm } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join, resolve, relative, isAbsolute } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { spawnSync } = await import('node:child_process');
  const tempRoot = resolve(tmpdir());
  const directory = await mkdtemp(join(tempRoot, 'bridge-feedback-cli-'));
  t.after(async () => {
    const child = relative(tempRoot, resolve(directory));
    if (!child || child.startsWith('..') || isAbsolute(child)) throw new Error('Invalid cleanup path');
    await rm(directory, { recursive: true, force: true });
  });
  const script = fileURLToPath(new URL('../scripts/validate-feedback.js', import.meta.url));
  const goodRun = buildFeedback(input, run), goodFailure = buildFailureFeedback(failure);
  for (const [index, value, expectedStatus, expectedMessage] of [
    [0, goodRun, 0, /Valid execution review/],
    [1, goodFailure, 0, /Valid installation/],
    [2, { ...goodRun, evidence: null }, 1, /Run ID/],
    [3, { ...goodRun, observations: { steps: 'Tested', observed: '' } }, 1, /Observed behavior/],
    [4, { ...goodFailure, errorOutput: '' }, 1, /Error output/]
  ]) {
    const filename = join(directory, String(index) + '.json');
    await writeFile(filename, JSON.stringify(value));
    const result = spawnSync(process.execPath, [script, filename], { encoding: 'utf8' });
    assert.equal(result.status, expectedStatus); assert.match(result.stdout + result.stderr, expectedMessage);
  }
});
