# Install Skillport

## Minimal standalone library

Skillport is the `bin/` folder of this repository: the CLI, its license, and a
small optional shelf-manager template. It does not include an AI application.
Node.js 20 or newer must already be installed. There is no `npm install` step
and no third-party runtime dependency.

Clone the repository or download its ZIP (**Code → Download ZIP**), then run from
that folder on macOS:

```sh
node bin/skills.mjs install --library "$HOME/skillport" --clients codex --yes
```

On Windows PowerShell:

```powershell
node .\bin\skills.mjs install --library "$HOME\skillport" --clients codex --profile $PROFILE --yes
```

The Windows `bin\skills.cmd` launcher also works from Command Prompt without
changing PowerShell execution policy. `bin\skills.ps1` supplies the invoking
PowerShell edition's profile automatically. Node invocation is available if
your policy prevents running unsigned PowerShell scripts.

Install deletes the launcher scripts your system does not use (the two Windows
ones on macOS and Linux, `bin/skills` on Windows) from a downloaded or extracted
copy. A Git clone keeps them: they are tracked files, and deleting them would
appear as changes that `skills sync` publishes to your other computers. If a
launcher is missing, `node bin/skills.mjs <command>` does the same thing.

Choose `--clients none` for a library without client integration, `--clients auto`
for detected clients, or a comma-separated selection of `claude,codex,copilot,vscode,antigravity`.
Selections are saved per machine. Existing client folders are checked before
linking; conflicts must be resolved without overwriting personal skills.
Add `--no-shell` to skip shell setup, or `--dry-run` to preview without writes.

The empty standalone library starts with no active examples. Add your own skill
with `node bin/skills.mjs --library "$HOME/skillport" new my-skill`.
Add `--starter shelf` to the install command to activate only the shelf manager.
It helps find shelved skills on demand without listing every skill to the AI at
startup. Existing custom shelf managers are never overwritten. Client discovery
may require a restart; shelving does not erase content from an ongoing chat or
remove independent project-local copies.
Git is needed for imports and for Git-backed sync, but not for standalone
listing, linking, shelving, or health checks. GitHub CLI is optional.
`new` creates only `SKILL.md` by default. Add `--use-cases` to `new` or `import`
when you want an extra HTML usage guide; supporting assets from imported skills
are preserved regardless of extension.

## Git-backed library

Use a clone of your own GitHub repository if you want to push and sync changes.
Cloning the public template does not grant permission to push to its owner's
repository. This workflow keeps the guides and Git history in your library; use
a separate `--library` (above) when you only want the CLI and a folder of skills.

Use this when the library is not installed on the current machine yet.

```sh
git clone <your-repo-url> ~/skillport
cd ~/skillport
./bin/skills install --yes
./bin/skills doctor
```

For a Git-backed library, installation performs these steps:

1. matches the library metadata to the GitHub origin;
2. links the library into selected clients;
3. configures the `skills` command in the selected shell profile unless disabled.

If you are testing a fresh machine, run the dry run first:

```sh
cd ~/skillport
./bin/skills install --dry-run
```

Then restart your AI clients so they pick up the new library links. For multi-file
skills, the shell alias and Copilot allowlist are what make the library readable.

Cowork marketplace installation and updates are separate manual steps. Claude
Desktop Chat uploads and project-local skill copies do not automatically change
when a global skill is shelved. See GUIDE.md for those workflows.

## Windows and work laptops

None of these steps needs administrator rights, changes PowerShell's execution
policy, or runs a downloaded installer. Directory links are created as
junctions, which a normal Windows account may create.

1. **Node.js 20 or newer.** Check with `node --version`. If you cannot run the
   installer, the Windows `.zip` from nodejs.org works without admin rights:
   extract it and add its folder to your *user* `Path` (Settings, then
   *Edit environment variables for your account*).
2. **Get Skillport.** Either `git clone https://github.com/<you>/skillport "$HOME\skillport-src"`
   or, with no Git, **Code → Download ZIP** on GitHub and extract it. Git is
   needed later only for `import` and `sync`.
3. **Preview, then install**, from that folder in PowerShell:

   ```powershell
   .\bin\skills.cmd install --dry-run --library "$HOME\skillport" --clients auto --profile $PROFILE
   .\bin\skills.cmd install --library "$HOME\skillport" --clients auto --starter shelf --profile $PROFILE --yes
   ```

   `skills.cmd` is not affected by PowerShell's execution policy. It cannot see
   your PowerShell profile path, which is why `--profile $PROFILE` is there; in
   Command Prompt leave it out and Skillport prints the `skills` function for you
   to add by hand. Where scripts are allowed, `.\bin\skills.ps1` supplies the
   profile path itself.
4. **Check it.** Name the library every time you run a command from the source
   folder; the source folder has skills of its own, and without `--library` the
   command would look at those instead. (Once your profile loads, the `skills`
   function it adds names the library for you.) All three should succeed; then
   restart your AI client:

   ```powershell
   .\bin\skills.cmd doctor --library "$HOME\skillport"   # ends with: All checks passed.
   .\bin\skills.cmd scan --library "$HOME\skillport"     # ends with: Scanned N: N clean, 0 accepted by you, 0 blocked.
   .\bin\skills.cmd list --library "$HOME\skillport"     # the skills your AI tools will see
   ```

If the laptop is managed, these are the usual snags:

- **Profile scripts are blocked.** The `skills` shortcut lives in your
  PowerShell profile. If your company stops profiles from loading, keep calling
  `.\bin\skills.cmd <command> --library "$HOME\skillport"` from the source folder.
- **Documents is redirected to OneDrive.** `$PROFILE` already points at the real
  location, so passing it (as above) is enough. If Skillport wrote to the wrong
  file, rerun with `--profile <path>`.
- **`git clone` fails behind a proxy or TLS inspection.** Configure the proxy
  (`git config --global http.proxy ...`) or ask IT for the company certificate
  (`git config --global http.sslCAInfo <file>`). Do not turn certificate checks off.
- **"Filename too long".** Run `git config --global core.longpaths true` and keep
  the library near the top of a drive.
- **Publishing.** `skills sync` pushes to your GitHub repository. Use a private
  repository on a work machine, and keep company information out of skills you
  publish. Check your employer's policy on personal AI tools and skills first.

Every skill is security-checked on the way in. See the README section "Every
skill is checked on the way in", or run `skills scan`. Approvals you made on
another computer do not carry over: a flagged skill has to be read and accepted
again on this one.
