import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { report } from '../src/report.mjs';

const cli = fileURLToPath(new URL('../bin/repobrief.mjs', import.meta.url));
function fixture(t) {
  const root = mkdtempSync(path.join(tmpdir(), 'repobrief-report-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  execFileSync('git', ['init', '-q', root], { windowsHide: true });
  return root;
}
const run = args => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8', windowsHide: true });

test('discovers commands without copying their bodies or other file contents', t => {
  const root = fixture(t);
  writeFileSync(path.join(root, 'package.json'), JSON.stringify({ scripts: { test: 'SECRET_SCRIPT', 'x;echo bad': 'bad' } }));
  writeFileSync(path.join(root, 'README.md'), 'PRIVATE_DOCUMENT');
  const output = report(root);
  assert.match(output, /npm run test/);
  assert.doesNotMatch(output, /SECRET_SCRIPT|PRIVATE_DOCUMENT|x;echo bad/);
  assert.doesNotMatch(output, /C:\\|\/Users\/|\/home\//);
  assert.equal(report(root), output);
});

test('invalid manifest produces a useful partial report', t => {
  const root = fixture(t);
  writeFileSync(path.join(root, 'package.json'), '{broken');
  assert.match(report(root), /script discovery skipped/);
});

test('oversized manifest is not included in the report', t => {
  const root = fixture(t);
  writeFileSync(path.join(root, 'package.json'), 'x'.repeat(262145));
  assert.match(report(root), /exceeded 256 KiB/);
});

test('file map limits are enforced and truncation is disclosed', t => {
  const root = fixture(t);
  for (const name of ['a.js', 'b.js', 'c.js']) writeFileSync(path.join(root, name), '');
  assert.match(report(root, 1), /2 additional files omitted/);
  for (const limit of [0, -1, 1001, 1.5, NaN]) assert.throws(() => report(root, limit), /integer/);
});

test('Markdown metacharacters in paths are escaped', t => {
  const root = fixture(t);
  writeFileSync(path.join(root, '[click](evil).js'), '');
  assert.ok(report(root).includes('\\[click\\]\\(evil\\)\\.js'));
});

test('CLI writes new output and refuses to replace an existing file', t => {
  const root = fixture(t);
  const output = path.join(root, 'brief.md');
  const first = run([root, '--output', output]);
  assert.equal(first.status, 0, first.stderr);
  const original = readFileSync(output, 'utf8');
  const second = run([root, '--output', output]);
  assert.equal(second.status, 1);
  assert.match(second.stderr, /already exists/);
  assert.equal(readFileSync(output, 'utf8'), original);
});

test('CLI exposes help, stdout and actionable failures', t => {
  const root = fixture(t);
  assert.match(run(['--help']).stdout, /Usage:/);
  assert.match(run([root]).stdout, /# Repository brief/);
  assert.equal(run([root, '--max-files', 'bad']).status, 1);
  assert.equal(run([root, '--unknown']).status, 1);
  assert.equal(run([root, 'second-path']).status, 1);
  assert.equal(run([path.join(root, 'missing')]).status, 1);
});
