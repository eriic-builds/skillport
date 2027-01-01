# Changelog

All notable changes to this template are documented here. This is the
**repository's own version** (`package.json`), not the Claude plugin
version in `.claude-plugin/plugin.json` — that one tracks the marketplace
plugin separately and is bumped automatically by `skills sync` whenever
`skills/` changes.

There is no update-pulling tool in this template by design (see `GUIDE.md`):
if you forked this repo earlier, use this file to see what changed upstream
and hand-apply anything you want.

## [0.4.0] — 2026-12-31

### Added
- `skills scan [name]... [--reviewed <token>]` runs the security check on active
  and shelved skills and records an acceptance on the current machine
  (`~/.skillport/reviews.json`, outside the library).
- The same check now guards every way a skill arrives, not only `import` and
  `unshelve`: `doctor` reports a failing active skill as an error and a failing
  shelved skill as a warning; `link`, `install`, `unshelve` and `use` refuse;
  `sync` refuses to publish, and moves a failing skill it pulled to `shelf/`.
- The check reads every file (scripts, `.bat`, files with no extension), blocks
  compiled files, files over 5 MB, symbolic links, bundled `node_modules`,
  Unicode tag characters and
  Windows download-and-run patterns (encoded PowerShell, `iex` on web content,
  `certutil -urlcache`, `bitsadmin /transfer`, `mshta`), and notes package-install
  commands and startup entries without blocking.
- `sync` lists the files it will publish, asks for confirmation (`--yes` for
  scripts), and refuses private-looking paths (`.env*`, `*.pem`, `*.key`, `*.p12`,
  `*.pfx`, SSH key files, `.skillport/`, half-finished import folders).
- `skills list` leaves skills marked `disable-model-invocation: true` out of the
  startup-budget figure.
- INSTALL.md section "Windows and work laptops" and a broader `.gitignore`.

### Changed
- Security rules were tuned against 76 real skills: the previous credential,
  concealment and Unicode rules blocked 6 of them for no good reason (for example
  on the word "token" plus any link, "silently" on its own, or an emoji joiner).
  The new rules block 1, a skill that quotes attack phrases in its documentation.
  Detection of the attacks the rules target is covered by tests.
- The ruleset is now `skillport-security-v2`. Approvals recorded under v1 must be
  repeated once.
- `.source.json` no longer counts as an approval. It only records where a skill
  came from, so a skill accepted at import by an older version needs one local
  `skills scan <name> --reviewed <token>`.
- `skills sync` in a script now needs `--yes`.
- Review tokens use code-unit file ordering, so they are identical on every
  machine and locale.
- Security code moved to `bin/security.mjs`.

## [0.3.0] — 2026-08-23

### Added
- Added a deterministic import safety gate to `bin/skills.mjs`.
- Imports now stage untrusted skill content off-tree, scan it for block-listed
  malicious patterns, and refuse to move anything live if security findings are
  present.
- Added `--reviewed <token>` support so a previously reviewed import can be
  re-verified against the same content and then installed intentionally.
- `unshelve` now reuses the same import review before moving a skill back into
  the active library.

### Fixed
- Fixed the pre-existing risk of staging a skill inside the live `skills/`
  directory, where clients could discover it before approval.
- Kept setup warnings for executable or install scripts while making the actual
  import gate deterministic and explicit.

## [0.2.0] — 2026-08-22

### Changed
- Rebuilt `HOW_TO_USE.html` for real client parity. The guide previously
  gave a full panel to Claude Code / Cowork / Desktop Chat while GitHub
  Copilot CLI, VS Code, Codex, and Antigravity only got a one-line mention.
  The "Add to Claude" panel is now "Connect clients": a parity table
  covering all seven surfaces up front, then a dedicated walkthrough for
  the five local clients that one `skills link` wires together, correctly
  scoped to "whichever are installed" rather than an unconditional promise.
- Fixed several leftover inaccuracies from the original private-repo
  genericization pass in `HOW_TO_USE.html`: job-search-flavored example
  text, a mislabeled "private" marketplace, an inaccurate worked shelf
  example, a wrong claim about internet/hosting requirements, and a
  `skills list` output example missing a field the CLI always prints.
- Added a missing onboarding step: Setup now walks through aliasing
  `skills` to the repo's `bin/skills`, since every later command in the
  guide assumes the short form works.

### Fixed
- `README.md` and `GUIDE.md` both had a literal personal path
  (`/Users/ericlam/skillport`) baked into the Copilot CLI `--add-dir`
  alias example. Replaced with `~/skillport` so the example is correct
  for anyone who clones the template.

## [0.1.0] — 2026-08-22

### Added
- Initial public release: forked from a private skills library into a
  clean, template-flagged repository.
- `bin/skills` (Node.js CLI): `link`, `doctor`, `list`, `sync`, `use`,
  `unuse`, `import`, `usecases`, `shelf`, `shelve`, `unshelve`, `new`.
- Starter skills: `commit-message` (worked example), `skill-shelf`
  (meta-skill for the shelf), `universal-skill-probe` (client wiring
  check).
- `README.md`, `GUIDE.md`, and an interactive `HOW_TO_USE.html` guide,
  published live via GitHub Pages.
- `.claude-plugin/plugin.json` and `marketplace.json` so the library can
  also be installed as a Claude Cowork plugin.
- MIT license.
