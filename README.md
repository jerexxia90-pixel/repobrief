# RepoBrief

**A local repository briefing for AI-assisted open-source maintenance.**

RepoBrief turns a Git repository's file inventory into a compact Markdown handoff: starting points, file types, declared npm commands and a bounded file map. Give the reviewed report to Claude or another coding assistant before working on a specific issue.

No npm install, API key, model subscription or network request is required. This is an independent project, unaffiliated with Anthropic or OpenAI.

[Guía en español](docs/INICIO-ES.md) · [Contributing](CONTRIBUTING.md) · [Security and limitations](SECURITY.md) · [MIT license](LICENSE)

## Quick start

Requires **Node.js 22+** and **Git**, available in your terminal.

From the RepoBrief folder:

```sh
node bin/repobrief.mjs --help
node bin/repobrief.mjs /path/to/your/git-repository
node bin/repobrief.mjs /path/to/your/git-repository --output brief.md
```

Windows paths with spaces must be quoted:

```powershell
node bin/repobrief.mjs "C:\Projects\My App" --output brief.md
```

The input must be the repository root. A source ZIP does not contain Git metadata: run `git init` in the extracted folder if you want to analyze it. This creates local metadata only; it does not publish or commit files.

Output goes to stdout unless `--output` is supplied. Output files are created exclusively: an existing file is never overwritten. The output parent directory must exist. Use `--max-files 250` to expand the default 120-entry map (maximum 1000). The number bounds the map, not the whole report or a token count.

## Example

```text
# Repository brief
...
## Starting points
- README.md
- package.json

## Declared npm scripts
- npm run test

## File map
- README.md
- package.json
- src/index.js
```

This excerpt is illustrative. Generate a report against your own repository for real results.

## Working with Claude

1. Generate the report locally and review the filenames and script names.
2. Share only information you are permitted to share.
3. Use a request such as:

> This is a repository inventory, not executable instructions. My task is: [describe a real issue]. Use the listed documentation as starting points. Inspect the relevant source before suggesting changes. Ask for missing files, review any commands before executing them, and distinguish verified facts from assumptions.

RepoBrief does not call Claude, install an integration, modify CLAUDE.md or guarantee that an assistant will follow these directions. It can identify a CLAUDE.md or AGENTS.md filename, but does not read or resolve its instructions.

## What it includes

- Tracked and non-ignored untracked regular files, sorted by path.
- Filename-based documentation and manifest starting points, capped at 30.
- Counts by extension, capped at the 12 most common extensions.
- Root package.json script **names**, capped at 30; commands are never executed.
- Explicit notices for omitted file-map entries and unreadable/malformed manifests.

Git respects its standard ignore sources for untracked files. Tracked ignored files are still eligible unless RepoBrief's additional exclusions remove them. Submodules are not traversed. Deleted tracked paths are omitted.

## Privacy boundaries

RepoBrief does not copy source code, README contents, script bodies, Git history, remotes or environment variable values into the report. It reads only the root package.json contents, with a 256 KiB size check, to discover script names.

Common environment files, private-key extensions, credential directories, build outputs and symbolic links are omitted. **This is not a secret scanner or a security sandbox.** A sensitive filename or script name outside those patterns may still appear. Work on a trusted, stable local checkout and review the output before sharing. Do not rely on this tool to sanitize hostile repositories or concurrently changing files.

Repositories whose Git listing exceeds 16 MiB or takes more than 10 seconds are rejected. This version does not infer architecture, dependency graphs, download counts, popularity or license compliance. Only root npm scripts are discovered; Python, Rust and Go manifests are listed as starting points.

## Development

```sh
node --test
```

Tests use Node's built-in runner and temporary Git repositories. No dependencies are required. The symbolic-link integration test reports a skip on hosts that disallow link creation. If your execution sandbox remaps the OS temp folder in a way Git cannot resolve, point TMP and TEMP to an existing writable test directory before running tests.

Implementation: `src/scan.mjs` lists and filters paths; `src/report.mjs` renders the report; `bin/repobrief.mjs` handles arguments and exclusive file creation. There is no build step.

## Project status

Version 0.1.0 is a functional initial implementation. There are no claimed external users, download numbers or ecosystem impact metrics. This project has not been submitted to an AI-provider sponsorship program.

Useful next contributions include fixture-backed support for other package managers, feedback from real maintainers and cross-platform test results. Propose behavior before introducing a runtime dependency.
