import { execFileSync } from 'node:child_process';
import { lstatSync, realpathSync } from 'node:fs';
import path from 'node:path';

const excluded = /^(?:\.git|node_modules|vendor|dist|build|coverage|\.venv|venv|__pycache__|\.next|\.aws|\.ssh|secrets?|credentials?)$/i;
const sensitive = /(?:^\.env(?:\.|$)|\.(?:pem|key|p12|pfx|keystore)$|^(?:id_rsa|id_ed25519|\.npmrc|\.pypirc|\.netrc|REPOBRIEF\.md)$)/i;

export function eligible(name) {
  const parts = name.split('/');
  return !/[\\\x00-\x1f\x7f]/.test(name) && parts.every(part =>
    part && part !== '.' && part !== '..' && !excluded.test(part) && !sensitive.test(part));
}

function regularFile(root, name) {
  let current = root;
  const parts = name.split('/');
  for (let i = 0; i < parts.length; i++) {
    current = path.join(current, parts[i]);
    const stat = lstatSync(current);
    if (stat.isSymbolicLink() || (i < parts.length - 1 && !stat.isDirectory())) return false;
    if (i === parts.length - 1) return stat.isFile();
  }
  return false;
}

export function scan(directory) {
  const root = realpathSync(directory);
  const git = args => execFileSync('git', ['-C', root, ...args], {
    encoding: 'utf8', timeout: 10000, maxBuffer: 16 * 1024 * 1024,
    windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let names;
  try {
    const top = realpathSync(git(['rev-parse', '--show-toplevel']).trim());
    if (path.relative(top, root) !== '') throw new Error('root');
    names = git(['ls-files', '-z', '--cached', '--others', '--exclude-standard']).split('\0').filter(Boolean);
  } catch {
    throw new Error('Use the root of a Git repository; Git must be installed. Listing limit: 16 MiB / 10 seconds.');
  }
  const files = [];
  let omitted = 0;
  for (const name of [...new Set(names)].sort()) {
    if (!eligible(name)) { omitted++; continue; }
    try {
      if (regularFile(root, name)) files.push(name);
      else omitted++;
    } catch (error) {
      if (error.code === 'ENOENT') omitted++;
      else throw new Error('A listed path could not be inspected. Check repository permissions.');
    }
  }
  return { root, files, omitted };
}
