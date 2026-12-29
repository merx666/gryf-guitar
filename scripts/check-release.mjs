// Run on the final first-release build, before any production transfer.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const text = file => readFileSync(file, 'utf8');
const policy = text('dist/privacy/index.html');
const config = JSON.parse(text('dist/gryf-ads.json'));
assert.equal(config.enabled, false, 'First release must have advertising disabled');
assert.equal(text('dist/gryf-ads.json'), text('public/gryf-ads.json'), 'Rebuild with current configuration');
assert.deepEqual(readFileSync('dist/sw.js'), readFileSync('public/sw.js'));
const fields = JSON.parse(text('scripts/privacy.json'));
const missing = Object.keys(fields).filter(key => !fields[key].trim());
if (missing.length || policy.includes('data-policy-draft') || policy.includes('data-missing=')) {
  console.error('Release blocked. Complete scripts/privacy.json and rebuild:', missing.join(', '));
  process.exitCode = 1;
} else {
  console.log('Privacy fields complete, ads disabled. Owner approval still required.');
}
