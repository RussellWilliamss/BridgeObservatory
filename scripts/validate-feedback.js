import { readFile } from 'node:fs/promises';
import { validateFeedback } from '../web/review-model.js';
try {
  const filename = process.argv[2];
  if (!filename) throw new Error('Usage: npm run feedback:validate -- FILE');
  let value;
  try { value = JSON.parse(await readFile(filename, 'utf8')); }
  catch { throw new Error('Cannot read valid JSON. A .json extension does not convert Markdown or text.'); }
  validateFeedback(value);
  console.log('Valid reviewer feedback: ' + value.progress.answered + '/' + value.progress.total + ' answered; basis=' + value.reviewBasis);
} catch (error) { console.error(error.message); process.exitCode = 1; }
