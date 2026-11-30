import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eligible, scan } from '../src/scan.mjs';

export function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'repobrief-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', root], { windowsHide: true });
  return root;
}

test('excludes common sensitive paths and unsafe path segments', () => {
  for (const name of ['.env', '.env.local', 'a/private.pem', 'secrets/data', '../x', '/x', 'a\\b', 'a\nb']) {
    assert.equal(eligible(name), false, name);
  }
  assert.equal(eligible('src/café.js'), true);
});

test('includes tracked and untracked files, honors Git ignores and filters tracked secrets', t => {
  const root = fixture(t);
  for (const [name, content] of Object.entries({ '.gitignore': 'ignored.txt\n', 'ignored.txt': 'x', '.env': 'SECRET', 'README.md': 'hello', 'new.js': '' })) {
    writeFileSync(path.join(root, name), content);
  }
  execFileSync('git', ['-C', root, 'add', '.env', 'README.md'], { windowsHide: true });
  assert.deepEqual(scan(root).files, ['.gitignore', 'README.md', 'new.js']);
});

test('requires a repository root', t => {
  const root = fixture(t);
  mkdirSync(path.join(root, 'nested'));
  assert.throws(() => scan(path.join(root, 'nested')), /root of a Git/);
});

test('omits links to directories outside the repository', t => {
  const root = fixture(t);
  const external = mkdtempSync(path.join(tmpdir(), 'repobrief-external-'));
  t.after(() => rmSync(external, { recursive: true, force: true }));
  writeFileSync(path.join(external, 'private.txt'), 'PRIVATE');
  try {
    symlinkSync(external, path.join(root, 'linked'), process.platform === 'win32' ? 'junction' : 'dir');
  } catch (error) {
    if (error.code === 'EPERM') { t.skip('This environment does not permit symbolic links.'); return; }
    throw error;
  }
  assert.deepEqual(scan(root).files, []);
});
