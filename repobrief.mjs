#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { writeFileSync } from 'node:fs';
import { report } from '../src/report.mjs';

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { help: { type: 'boolean', short: 'h' }, output: { type: 'string', short: 'o' }, 'max-files': { type: 'string' } },
  });
  if (values.help) {
    console.log('Usage: node bin/repobrief.mjs [repository-root] [--output FILE] [--max-files 120]\n\nDefaults to the current directory and stdout. Output files must not already exist.\nRequires Node.js 22+ and Git. No dependencies, API keys, or network calls.');
  } else {
    if (positionals.length > 1) throw new Error('Provide exactly one repository path, or omit it for the current directory.');
    const markdown = report(positionals[0] ?? '.', values['max-files'] === undefined ? 120 : Number(values['max-files']));
    if (values.output !== undefined) {
      writeFileSync(values.output, markdown, { encoding: 'utf8', flag: 'wx' });
      console.error('Report saved. Review its metadata before sharing.');
    } else {
      process.stdout.write(markdown);
    }
  }
} catch (error) {
  const message = error.code === 'EEXIST' ? 'Output already exists; choose a new filename.'
    : error.code === 'ENOENT' ? 'Repository or output directory does not exist.'
    : error.code === 'EACCES' || error.code === 'EPERM' ? 'Permission denied; check repository and output access.'
    : error.message;
  console.error(`RepoBrief: ${message}`);
  process.exitCode = 1;
}
