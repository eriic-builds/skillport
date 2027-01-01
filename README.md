<h1 align="center">Skillport</h1>

<p align="center">
  <strong>One skill library. Every AI tool.</strong><br>
  Keep your Agent Skills in one folder, link them into Claude Code, Codex, Copilot and more, and shelve the ones you rarely use.
</p>

<p align="center">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Node 20 or newer" src="https://img.shields.io/badge/node-%E2%89%A520-339933">
  <img alt="macOS and Windows" src="https://img.shields.io/badge/platform-macOS%20%7C%20Windows-lightgrey">
  <img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-brightgreen">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#everyday-commands">Commands</a> ·
  <a href="#security">Security</a> ·
  <a href="GUIDE.md">Guide</a> ·
  <a href="HOW_TO_USE.html">Illustrated how-to</a>
</p>

## Why Skillport

- **One copy, every tool.** Claude Code, Codex, Copilot CLI, VS Code and
  Antigravity read the same folder through links. Edit a skill once and every
  tool sees it.
- **A shelf for the rest.** AI clients advertise every installed skill at
  startup. Shelved skills stay on disk but out of view until you ask for one, so
  your AI's context stays small.
- **Checked on the way in.** Every route a skill takes into your library is
  scanned for hidden text, download-and-run commands and leaked credentials
  before it goes live.
- **Tiny and portable.** The only requirement is Node.js 20 or newer: no
  `npm install`, no dependencies, no admin rights. The same commands run on
  macOS and Windows.
- **Sync if you want it.** Keep the library in your own private Git repository
  and pull it onto your other computers.

## Quick start

You need [Node.js 20 or newer](https://nodejs.org) (`node --version`). Git is
only needed later, to import skills and to sync.

**macOS**

```sh
git clone https://github.com/eriic-builds/skillport skillport-src
cd skillport-src
node bin/skills.mjs install --library "$HOME/skillport" --clients auto --starter shelf --yes
```

**Windows (PowerShell)**

```powershell
git clone https://github.com/eriic-builds/skillport "$HOME\skillport-src"
cd "$HOME\skillport-src"
node .\bin\skills.mjs install --library "$HOME\skillport" --clients auto --starter shelf --profile $PROFILE --yes
```

No Git? Use **Code → Download ZIP** on GitHub, extract it, and run the `node`
line from that folder. Replace `--yes` with `--dry-run` to preview everything
first. On a managed work laptop, read
[Windows and work laptops](GUIDE.md#windows-and-work-laptops).

Then open a new terminal (so the `skills` command exists), restart your AI
client, and try it:

```sh
skills list                        # what your AI tools can see
skills new my-skill                # scaffold skills/my-skill/SKILL.md, then edit it
skills link                        # connect new skills to your AI tools
skills doctor                      # confirm everything is wired
```

To add someone else's skill instead of writing one, use
`skills import https://github.com/OWNER/REPO my-skill`. Import scans the skill
and links it for you.

`--clients auto` links the AI tools it finds on your machine. Name them instead
with `--clients claude,codex,copilot,vscode,antigravity`, or use `none` to set up
storage only. `--starter shelf` adds the small skill that lets your AI find and
activate shelved skills; leave it out to start with none.

## How it works

Your library is a plain folder. Skillport links it into your AI tools and keeps
the skills you rarely use out of their startup listing.

```text
~/skillport/
├── skills/       active skills: one real copy of each, linked into your AI tools
├── shelf/        stored skills: on disk, but not shown to your AI
└── .skillport/   this machine's client choices (never synced)
```

1. **Add** a skill with `skills new`, `skills import`, or by dropping a folder
   into `skills/`.
2. **Check** it. Every route is security-scanned, and a flagged skill waits until
   you have read it.
3. **Link** it. `install` and `skills link` wire the active skills into the tools
   you chose.
4. **Use** it. Restart the client, then describe the task or name the skill.
5. **Shelve** what you rarely need, and `unshelve` it (or ask the shelf manager)
   when you do.
6. **Sync** it, optionally, to your own repository and onto other computers.

A client loads only each skill's name and description at startup, roughly 50 to
100 tokens each, and reads the full `SKILL.md` when the skill applies. The shelf
keeps rarely used skills out of even that listing.

### Supported tools

| Tool | How it reaches your skills |
| --- | --- |
| Claude Code | `~/.claude/skills` links to your `skills/` folder |
| VS Code (Copilot) | The same `~/.claude/skills` link |
| Codex | One link per skill in `~/.agents/skills` and `~/.codex/skills`; Codex's own `.system/` is left alone |
| Copilot CLI | The library is registered with `copilot skill add` |
| Antigravity | `~/.gemini/config/skills` links to your `skills/` folder |
| Claude Desktop (Cowork) | Manual: add your repository as a plugin marketplace after `skills sync` |
| Claude Desktop Chat and claude.ai | Manual: upload a ZIP of one skill |

On Windows, folder links are junctions, which a normal account can create. An
existing real folder or foreign link is reported as a conflict and never
overwritten.

### What install changes

| Where | What |
| --- | --- |
| Your library folder | `skills/`, `shelf/` and `.skillport/local.json` (your client choices) |
| `~/.skillport/` | `config.json` (which library to use) and, once you accept a flagged skill, `reviews.json` |
| AI client folders | The links in the table above |
| Shell profile | One `skills` function between `# >>> Skillport managed setup >>>` markers, after saving a `.skills-backup` copy. Skip it with `--no-shell` |
| Copilot CLI settings | The library path, only if you select Copilot |

Skillport never changes PowerShell's execution policy, asks for administrator
rights, or runs a skill's setup scripts. It makes no network calls of its own;
only the `git` commands behind `import` and `sync` reach the network.

## Everyday commands

```sh
skills list                  # skills your AI tools can see now
skills new my-skill          # scaffold a skill
skills import <GitHub URL> [name]   # import one skill, or --all, at a pinned commit
skills scan [name]           # security-check active and shelved skills
skills shelf                 # list stored skills
skills unshelve <name>       # activate one   (skills shelve <name> puts it away)
skills link                  # re-link after you add or change skills
skills doctor                # check skills, links, security and Git state
skills sync "message"        # commit, rebase-pull and push your library
skills use <name>            # copy a skill into the current project
```

If you skipped shell setup, run `node /path/to/skillport-src/bin/skills.mjs
<command> --library ~/skillport` instead. The [Guide](GUIDE.md#command-reference)
lists every command and option.

## Security

A skill is text your AI will follow, so treat an unfamiliar one like a script you
downloaded. Skillport scans every file in a skill, not just Markdown, on each
route into the library: `import`, `unshelve`, `link`, `install`, `sync` and
`doctor`. It flags:

- hidden or direction-changing Unicode;
- instructions that tell the agent to ignore its rules or hide actions from you;
- download-and-run commands for macOS, Linux and Windows PowerShell;
- credentials sent somewhere else;
- compiled files, oversized files and symbolic links.

A flagged skill is never activated or published, and nothing is deleted. Read it,
then accept it on this machine with `skills scan <name> --reviewed <token>`. The
approval covers those exact files, lives in `~/.skillport/reviews.json` outside
your library, and never travels with a skill. This is pattern matching, not a
guarantee: read any skill you did not write. Details are in
[the Guide](GUIDE.md#every-skill-is-checked-on-the-way-in).

## Sync across computers

Optional, and only for a repository you own. Use this repository as a GitHub
template (**Use this template**, then choose private), clone your copy, and
install from inside it:

```sh
git clone https://github.com/YOU/YOUR-LIBRARY skillport
cd skillport
node bin/skills.mjs install --clients auto --yes
node bin/skills.mjs sync "add my first skill"
```

On PowerShell, add `--profile $PROFILE` to the `install` line. After `install`, a
new terminal has the `skills` shortcut.

`sync` lists what it is about to publish and asks first. It refuses to continue
while a skill fails the security check or while `.env`, `*.pem`, `*.key` or
`.skillport/` files are waiting to be committed. Then it commits, rebase-pulls
and pushes. Use a private repository if the library holds anything from work.

## FAQ

**Does Skillport install Claude, Codex or Copilot?** No. It links your skills
into tools you already have.

**I shelved a skill but my open chat still uses it.** Shelving does not erase
instructions a chat has already loaded. Restart the client. Project copies from
`skills use`, marketplace installs and uploaded ZIPs are separate and need their
own update.

**How do I update Skillport?** Run `git pull` in the Skillport folder, or replace
it with a fresh ZIP. Your skills live in the separate library, so they are not
touched. If you moved the folder, run `install` again.

**Is this safe on a work laptop?** It needs no admin rights and changes no
policy, but check your employer's rules on personal AI tools first, and publish
only to a private repository.

## Documentation

- [GUIDE.md](GUIDE.md): every workflow and command, including project copies,
  client details, troubleshooting, and Windows and work laptops.
- [HOW_TO_USE.html](HOW_TO_USE.html): an illustrated walkthrough. Open it in a
  browser after you clone or download the repository.

## Author and license

Built by [Eric Lam](https://www.linkedin.com/in/ericxlam/). Released under the
[MIT License](LICENSE).
