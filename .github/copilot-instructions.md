# Copilot instructions for Skillport

## First-run bootstrap

If this library is not installed on this machine yet, follow `INSTALL.md` first:

```sh
git clone <your-repo-url> ~/skillport
cd ~/skillport
./bin/skills install --yes
```

## Repository purpose and architecture

This repository is a cross-client AI skills library. The canonical
inventory is `skills/`: each immediate child directory containing `SKILL.md` is
one skill. Supporting resources stay beside that file. Do not add category
directories under `skills/`, because clients scan only the immediate children.

`bin/skills.mjs` is the Node.js ESM CLI and the source of truth for operational
behavior; it is split across small modules in `bin/` (`security.mjs` for the
skill security check and review records, `clients.mjs`, `managed-links.mjs`,
`transaction.mjs`, `command.mjs`, `profile.mjs`, `library.mjs`). `bin/skills`,
`bin/skills.cmd` and `bin/skills.ps1` are thin launchers. The CLI:

- validates skill frontmatter, references, use-case pages, links, client
  integration, the security check, and Git state (`doctor`);
- runs the deterministic security check on active and shelved skills (`scan`),
  and on every path a skill arrives by (`import`, `unshelve`, `link`, `install`,
  `sync`, `doctor`);
- links the canonical library into Claude Code, Codex, shared `~/.agents`,
  optional Antigravity, and Copilot;
- copies selected skills into another project's `.claude/skills/` and
  `.agents/skills/` (`use`/`unuse`);
- imports GitHub skills at a pinned commit and records `.source.json`;
- publishes changes through `sync`, which lists what it will publish, asks for
  confirmation, refuses private-looking paths and failing skills, and versions
  `.claude-plugin/plugin.json` when skill content changes.

`.claude-plugin/plugin.json` and `marketplace.json` publish the inventory to
Claude Desktop Cowork. `README.md` is the setup overview; `GUIDE.md` is the
detailed command and workflow reference. Keep both aligned when delivery paths
or CLI behavior changes.

## Commands and validation

Node.js 20 or newer is required. There are no dependencies and no build step.
Tests use the Node built-in runner in isolated temporary homes, and CI runs them
on macOS and Windows with Node 20 and 24.

```sh
# Full test suite
npm test

# One test file
node --test test/scan.test.mjs

# Integration validation: skills, links, security checks, and Git state
npm run doctor

# Syntax validation
node --check bin/skills.mjs

# Read-only CLI smoke checks
./bin/skills --help
./bin/skills list
./bin/skills scan
```

Do not use `link`, `use`, `unuse`, `import`, or `sync` as validation against the
real library: they modify client configuration, another project, the working
tree, or remote Git. Exercise them only through the test helpers, which set
`HOME`, `USERPROFILE` and a temporary library.

## Skill conventions

- A skill folder and its frontmatter `name` must match and use lowercase
  hyphenated names. Frontmatter must include a trigger-oriented `description`;
  this description is the only content loaded at startup.
- A `USE_CASES.html` page beside `SKILL.md` is optional human documentation.
  Add one with `./bin/skills usecases <name>` (or `--use-cases` on `new` and
  `import`) and replace the generated starter prompts with real prompts. Never
  reference `USE_CASES.html` from `SKILL.md`; it is human-facing documentation
  and is excluded from multi-file detection.
- Keep Markdown resources referenced by `SKILL.md` inside the same skill
  directory, using relative paths that cannot escape it. Do not use names
  reserved by Codex built-ins: `imagegen`, `openai-docs`, `plugin-creator`,
  `skill-creator`, and `skill-installer`.
- Imported skills are pinned with `.source.json`. Review imported content, but
  never execute setup scripts or dependency files without explicit approval;
  the importer only warns when these files are present.
- Never accept a flagged skill on the user's behalf. `skills scan <name>
  --reviewed <token>` is a decision for the person who has read the files; show
  the findings and let them run it.
- A skill with supporting files is a multi-file skill. Copilot CLI needs the
  library path allowed with `--add-dir` when such a skill is used outside the
  repository; project copies made by `use` avoid that boundary.
- Preserve refusal and safety semantics: managed links must not overwrite real
  directories; imports and project copies reject symlinks; `unuse` removes only
  `.from-library.json`-marked copies; path checks must continue preventing
  writes outside intended roots.
- Reusable personal skills belong directly under `skills/`, not in this
  repository's `.claude/skills/`. Preserve Codex's client-owned
  `~/.codex/skills/.system/` directory.

## Change guidance

Read the relevant sections of `GUIDE.md` (including the shelf commands `shelve`,
`unshelve`, and `shelf`) and the implementation in `bin/skills.mjs` before changing
command behavior. Prefer existing helpers and preserve actionable error messages and
refusal behavior. When changing a delivery path, command, or publishing rule, update
`README.md` and `GUIDE.md` as well as this file if the Copilot workflow is affected.
