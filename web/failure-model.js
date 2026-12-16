const failureText = (value, max) => typeof value === 'string' ? value.trim().slice(0, max) : '';
export function buildFailureFeedback(input) {
  return { schemaVersion: 2, kind: 'installation-failure', project: 'Bridge Observatory', generatedAt: new Date().toISOString(),
    reviewer: failureText(input.reviewer, 120), team: failureText(input.team, 120), evidence: null,
    stage: input.stage, environment: { os: failureText(input.os, 200), nodeVersion: failureText(input.nodeVersion, 100), npmVersion: failureText(input.npmVersion, 100) },
    command: failureText(input.command, 2000), errorOutput: failureText(input.errorOutput, 12000), notes: failureText(input.notes, 3000) };
}
export function validateFailureFeedback(value) {
  if (!value || value.schemaVersion !== 2 || value.kind !== 'installation-failure' || value.project !== 'Bridge Observatory') throw new Error('Expected version 2 installation-failure JSON.');
  if (!['installation', 'startup', 'review-command'].includes(value.stage)) throw new Error('Select the failing stage.');
  for (const [label, text, max] of [['Operating system', value.environment?.os, 200], ['Node.js version (or unavailable)', value.environment?.nodeVersion, 100], ['Command', value.command, 2000], ['Error output', value.errorOutput, 12000]]) {
    if (typeof text !== 'string' || !text.trim() || text.length > max) throw new Error(label + ' is required and must be within its length limit.');
  }
  if (value.evidence !== null) throw new Error('Setup failures must not claim completed-run evidence.');
  return value;
}
export function failureMarkdown(value) {
  return ['# Installation / startup failure', '', 'Generated: ' + value.generatedAt, 'Stage: ' + value.stage,
    'Operating system: ' + value.environment.os, 'Node.js: ' + value.environment.nodeVersion,
    'npm: ' + (value.environment.npmVersion || 'Not provided'), '', '## Command', '', value.command,
    '', '## Error output', '', value.errorOutput, '', '## Notes', '', value.notes || 'No notes.', ''].join('\n');
}
