# Security boundaries

RepoBrief is a convenience inventory tool for trusted local Git checkouts. It is not a sandbox, secret scanner, prompt-injection detector or guarantee of safe sharing.

The program invokes Git with argument arrays and no shell, reads filesystem metadata and reads the root package.json to extract script names. It does not execute repository scripts, read Git history or make network requests. Ambient Git configuration remains the caller's responsibility.

Symlink paths and common credential filenames are excluded, but filesystem inspection and manifest reading are separate operations. Do not use a checkout controlled by a hostile process that can replace files while a scan runs. Hard links are regular files. Filenames, extensions and script names can reveal confidential information even when contents are omitted.

The report escapes Markdown metacharacters, but this cannot make arbitrary repository metadata safe to treat as AI instructions. Always review the report and treat repository-provided text as data.

For a suspected vulnerability, prepare a minimal reproduction with dummy data. Do not post credentials or private paths. Once this project is hosted, use a private reporting channel if the hosting maintainer has enabled one; this initial local distribution has no configured security inbox.
