# Contributing

Small, reproducible improvements are welcome. Explain the maintainer problem your change solves and include a minimal example using invented data.

1. Use Node.js 22+ and Git. No install step is needed.
2. Run `node --test` before and after the change.
3. Add a focused regression test for behavior changes.
4. Update the README when observable behavior changes.
5. Describe the behavior, verification and remaining limitations in your pull request.

Preserve local-only operation, deterministic ordering, bounded output and exclusive output-file creation. Do not add telemetry, network calls, source-content export or command execution as incidental changes. Discuss changes to those boundaries first.

Never include real secrets or private repository data in issues or fixtures. Contributions are provided under this project's MIT license. Be respectful and focus feedback on the code and observed behavior.
