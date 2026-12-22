const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname,'../src/index.template.html'), 'utf8');
test('setup starts before optional presentation and sound controls', () => {
  const setup = src.split('id="setupView"')[1].split('id="operatorView"')[0];
  assert.ok(setup.indexOf('type="submit"') < setup.indexOf('id="soundEnabled"'));
  assert.ok(setup.indexOf('id="counterCount"') < setup.indexOf('type="submit"'));
  assert.match(setup, /<details class="setup-options">/);
});
test('version belongs in Help and the desktop footer, not in the header', () => {
  const header = src.split('<header')[1].split('</header>')[0];
  assert.doesNotMatch(header, /versionBadge/);
  assert.match(src, /id="footerVersion"/);
  assert.match(src, /id="builtAt"/);
  assert.match(src, /BUILD_MANIFEST\.generatedAtUtc/);
});
