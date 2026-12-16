import { questions, statuses, buildFeedback, feedbackMarkdown, assertExportable } from '/review-model.js';
const byId = (id) => document.getElementById(id);
const fields = new Map();
let runs = [];
let dirty = false;
const labels = { pending: 'Not reviewed yet', confirmed: 'Confirmed', 'changes-required': 'Changes required', 'not-applicable': 'Not applicable', 'unable-to-review': 'Unable to review' };
function node(tag, text) { const result = document.createElement(tag); if (text) result.textContent = text; return result; }
for (const question of questions) {
  const card = node('section'); card.className = 'panel review-question';
  card.append(node('h2', question.title), node('p', question.assumption), node('p', question.prompt));
  const label = node('label', 'Review status');
  const select = node('select');
  for (const status of statuses) { const option = node('option', labels[status]); option.value = status; select.append(option); }
  label.append(select); card.append(label);
  const commentLabel = node('label', 'Correction, documentation link or sanitized example');
  const comment = node('textarea'); comment.maxLength = 3000; commentLabel.append(comment); card.append(commentLabel);
  fields.set(question.id, { select, comment }); byId('questions').append(card);
}
function progress() {
  let answered = 0;
  for (const { select, comment } of fields.values()) { if (select.value !== 'pending') answered++; comment.required = select.value === 'changes-required'; }
  byId('progress').textContent = answered + ' / ' + questions.length + ' items reviewed';
}
byId('review-form').addEventListener('submit', (event) => event.preventDefault());
byId('review-form').addEventListener('input', () => { dirty = true; progress(); });
byId('review-form').addEventListener('change', () => { dirty = true; progress(); });
function download(format) {
  try {
    const answers = Object.fromEntries([...fields].map(([id, field]) => [id, { status: field.select.value, comment: field.comment.value }]));
    const run = runs.find((entry) => entry.id === byId('evidence').value) ?? null;
    if (!byId('review-form').reportValidity()) return;
    if (!run) throw new Error('Select a completed run from local history.');
    const feedback = buildFeedback({ reviewer: byId('reviewer').value, team: byId('team').value, reviewBasis: byId('review-basis').value, steps: byId('steps').value, observed: byId('observed').value, expected: byId('expected').value, answers }, run);
    assertExportable(feedback);
    const content = format === 'json' ? JSON.stringify(feedback, null, 2) + '\n' : feedbackMarkdown(feedback);
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = node('a'); link.href = url; link.download = 'swft-feedback-' + new Date().toISOString().replace(/[:.]/g, '-') + '.' + (format === 'json' ? 'json' : 'md');
    document.body.append(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    dirty = false;
    byId('feedback-status').textContent = 'Download requested. Check your downloads, then send the file through the integration group. Pending items remain explicitly marked.';
  } catch (error) { byId('feedback-status').textContent = error.message; }
}
byId('json').onclick = () => download('json'); byId('markdown').onclick = () => download('md');
window.addEventListener('beforeunload', (event) => { if (dirty) { event.preventDefault(); event.returnValue = ''; } });
progress();
try {
  const response = await fetch('/api/runs'); if (!response.ok) throw new Error('History unavailable.');
  runs = (await response.json()).runs.filter((run) => run.finishedAt && ['demo', 'live'].includes(run.mode));
  for (const run of runs) { const option = node('option', run.startedAt + ' / ' + run.mode + ' / ' + run.id); option.value = run.id; byId('evidence').append(option); }
  byId('json').disabled = byId('markdown').disabled = runs.length === 0;
  byId('evidence-status').textContent = runs.length ? 'Select the completed run you actually inspected. The full Run ID is included in the export.' : 'No completed runs found. Start npm run platform and wait for a diagnostic cycle, or use the failure report.';
} catch { byId('evidence-status').textContent = 'Run history is unavailable. Execution feedback requires a completed run. Use the separate installation / startup failure report if blocked.'; }

byId('evidence').addEventListener('change', () => {
  const run = runs.find((entry) => entry.id === byId('evidence').value);
  byId('review-basis').value = run ? (run.mode === 'demo' ? 'synthetic-demo' : 'live-api') : '';
});
