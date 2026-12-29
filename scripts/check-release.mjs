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
  // The policy must be built from the current fields, not from an earlier build.
  const escaped = value => value.trim().replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const rendered = {
    controller: v => `<p>${v} is the data controller`,
    contactEmail: v => `<a href="mailto:${v}">${v}</a>`,
  };
  for (const [key, value] of Object.entries(fields))
    assert.ok(policy.includes((rendered[key] || (v => `<p>${v}.</p>`))(escaped(value))), `Rebuild: the policy does not contain the current ${key}`);
  console.log('Privacy fields complete, ads disabled. Owner approval still required.');
}
