import { readFile } from 'node:fs/promises';
import { validateFeedback } from '../web/review-model.js';
import { validateFailureFeedback } from '../web/failure-model.js';
try {
  const filename = process.argv[2];
  if (!filename) throw new Error('Usage: npm run feedback:validate -- FILE');
  let value;
  try { value = JSON.parse(await readFile(filename, 'utf8')); }
  catch { throw new Error('Cannot read valid JSON. A .json extension does not convert Markdown or text.'); }
  if (value.kind === 'installation-failure') {
    validateFailureFeedback(value);
    console.log('Valid installation/startup failure report; stage=' + value.stage);
  } else {
    validateFeedback(value);
    console.log('Valid execution review: ' + value.progress.answered + '/' + value.progress.total + ' answered; Run ID=' + value.evidence.runId);
  }
} catch (error) { console.error(error.message); process.exitCode = 1; }
