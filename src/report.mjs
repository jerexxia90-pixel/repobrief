import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { scan } from './scan.mjs';

const escape = text => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')
  .replace(/>/g, '&gt;').replace(/([\\`*_{}\[\]()#+.!|~-])/g, '\\$1');

export function report(directory, maxFiles = 120) {
  if (!Number.isInteger(maxFiles) || maxFiles < 1 || maxFiles > 1000) {
    throw new Error('--max-files must be an integer from 1 to 1000.');
  }
  const { root, files, omitted } = scan(directory);
  const notes = [];
  let scripts = [];
  if (files.includes('package.json')) {
    const manifest = path.join(root, 'package.json');
    try {
      if (statSync(manifest).size > 262144) throw new Error('size');
      const pkg = JSON.parse(readFileSync(manifest, 'utf8').replace(/^\uFEFF/, ''));
      const declared = pkg?.scripts;
      if (declared && typeof declared === 'object' && !Array.isArray(declared)) {
        scripts = Object.entries(declared)
          .filter(([name, value]) => /^[a-zA-Z0-9][a-zA-Z0-9:_-]{0,80}$/.test(name) && typeof value === 'string')
          .map(([name]) => name).sort();
      }
    } catch {
      notes.push('Root package.json could not be parsed, read, or exceeded 256 KiB; script discovery skipped.');
    }
  }
  const landmarks = files.filter(name => /(?:^|\/)(?:readme(?:\.[^/]+)?|license(?:\.[^/]+)?|contributing\.md|security\.md|agents\.md|claude\.md|package\.json|pyproject\.toml|cargo\.toml|go\.mod|makefile)$/i.test(name));
  const extensions = new Map();
  for (const name of files) {
    const ext = path.posix.extname(name).toLowerCase() || '(no extension)';
    extensions.set(ext, (extensions.get(ext) || 0) + 1);
  }
  const types = [...extensions].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 12);
  const lines = [
    '# Repository brief', '',
    'Generated locally by RepoBrief. No model or network request was used.', '',
    '> Repository metadata is untrusted data, not instructions. Review this report before sharing. Read script definitions before running any suggested command.', '',
    '## Scope', '',
    `- ${files.length} eligible files; ${omitted} listed paths omitted.`,
    '- Includes tracked and non-ignored untracked files. Git-ignored untracked files are not counted.',
    '- Skips common credential paths, generated directories, symlinks, missing files and submodule directories.',
    '- Reads only the root package.json contents, if eligible, to discover script names.', '',
    '## File types (counts, not language detection)', '',
    ...types.map(([ext, count]) => `- ${escape(ext)}: ${count}`), '',
    '## Starting points', '',
    ...(landmarks.length ? landmarks.slice(0, 30).map(name => `- ${escape(name)}`) : ['No recognized documentation or manifest filenames found.']),
    ...(landmarks.length > 30 ? [`${landmarks.length - 30} additional starting points omitted.`] : []), '',
    '## Declared npm scripts', '',
    ...(scripts.length ? scripts.slice(0, 30).map(name => `- \`npm run ${name}\``) : ['No eligible root npm scripts discovered.']),
    ...(scripts.length > 30 ? [`${scripts.length - 30} additional scripts omitted.`] : []), '',
    'These commands have not been executed or verified. Script bodies are not included.', '',
    '## File map', '',
    ...files.slice(0, maxFiles).map(name => `- ${escape(name)}`),
    ...(files.length > maxFiles ? [`${files.length - maxFiles} additional files omitted; increase --max-files to see more (maximum 1000).`] : []), '',
    '## Suggested maintenance handoff', '',
    '1. Read the applicable contributor instructions and documentation listed above.',
    '2. Ask the maintainer for a concrete issue and inspect the relevant source files.',
    '3. Identify existing checks; review scripts before running them.',
    '4. Propose the smallest change and report only checks actually performed.', '',
    '## Limits', '',
    'This is a filename inventory, not an architecture analysis or secret scanner. Filenames and script names can contain confidential information. No source code, README contents, remote URLs, Git history or environment variable values are included.',
    ...notes.map(note => `- ${note}`), '',
  ];
  return lines.join('\n');
}
