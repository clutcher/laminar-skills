---
name: set-up-clone
description: "Sets up a clone or a worktree of this repository for maintainer work: installs the node packages, writes the local maintainer settings with the values you give, registers a project, builds the glossary slice from the book and checks that every hook script resolves; use on a fresh clone or worktree, or when a hook or the checklist says the setup is missing."
disable-model-invocation: true
---

# The setup of a clone

Contents: 1. When to run it · 2. The first steps in a clone · 3. The command · 4. What it writes and what it never writes · 5. The output · 6. The parts alone

The setup prepares 1 clone or 1 worktree, so that the guards, the checklist and the other maintainer skills can run. It runs once per clone and once per new worktree, so a person starts it (`/set-up-clone`), and the model never loads it by itself.

## 1. When to run it

- On a fresh clone, before the first edit, by section 2.
- In each new worktree, because each worktree has its own node packages and its own glossary slice.
- When a guard, the checklist or a check names `/set-up-clone`, such as when a hook script does not resolve.
- When you register a project or change the root of the book.

Every hook command ends in `|| exit 2`, so a guard that cannot run blocks the call. In a clone with no node, every Bash call is blocked: install node outside the session, and then run the setup.

## 2. The first steps in a clone

1. Have the tools installed outside the session, because the setup only checks them: node 22 or later, `python3` 3.11 or later, `uv` (the scripts under `_bmad/scripts/` run with `uv run`), `git`, and Claude Code 2.1.277 or later. `gh` is not needed by this skill; only a push and a pull request use it, by the skills that name it. The machine needs access to the GitHub marketplace of BMad, `bmad-code-org/bmad-plugins`, named in `extraKnownMarketplaces` of `.claude/settings.json`, because Claude Code clones it; check it over https first, such as with `git ls-remote https://github.com/bmad-code-org/bmad-plugins`.
2. Install the plugin laminar from its marketplace in your Claude profile, because the work in this repository uses its skills `code-style`, `review` and `design`: `claude plugin marketplace add clutcher/laminar-skills` where the marketplace is not known, then `claude plugin install laminar@laminar-skills --scope user`, and `/reload-plugins` or a new session. A plugin that is installed on the machine loads; one that is not installed does not.
3. Install the 2 BMad plugins, because a plugin that is enabled only in the committed `.claude/settings.json` does not load until it is installed on the machine, and a headless `claude -p` never installs it. In each clone, run `claude plugin marketplace add bmad-code-org/bmad-plugins` where the marketplace is not known, then `claude plugin install bmad-core-tools@bmad --scope project` and `claude plugin install bmad-method@bmad --scope project` (`--scope user` installs them once for every folder), and then `/reload-plugins` or a new session in this folder, which Claude Code trusts. Check `git status` after, because the docs do not say whether the install rewrites `.claude/settings.json`; keep the committed settings as they are. The setup reports each enabled plugin as installed or not, from `claude plugin list --json`.
4. Run the setup of BMad, `/bmad setup` (the skill `bmad-core-tools:bmad`), once in each clone, after the plugins are installed. It is the default install of BMad and installs the ignored part of `_bmad/`. Git tracks `_bmad/` as BMad lays it out, so the setup only refreshes it. Only the plugins `bmad-core-tools` and `bmad-method` of BMad are installed, from the marketplace `bmad-code-org/bmad-plugins`, and the marketplace entry in `.claude/settings.json` has no `ref`, so the latest version always installs.
5. Clone the book repository beside this repository, such as into `../laminar-software-design`, only if you will commit a book quote in shipped prose. The book is a private repository, and the team has access to it. Only the checks that read the manuscript text, such as the check of the book quotes, need the clone. Without it, the checklist still writes the stamp, and the commit gate refuses only a staged change that adds or edits a book quote, by the skill `run-checklist`, sections 4 and 5. Its root may be a repository of flat `.md` files, where the folder itself is the manuscript, or a book project, where every other path of the book is read from its `book.yaml`.
6. Run this setup, by section 3. Give `--book-root` where you cloned the book; without it, the checklist reports only the checks that read the manuscript text as `SKIPPED`.
7. Register a private project only where you measure the skill on one, with `--project`, by `.claude/rules/projects.md`.
8. Run the checklist in the background, because it takes about 3 to 4 minutes, and the default limit of a tool call is 2 minutes.

`.claude/maintainer-settings.json` holds the shared maintainer settings: the shipped paths, the forbidden references, the limits, the subagent models and the shared spending defaults. Your local settings, `.claude/maintainer-settings.local.json`, override them and hold what belongs to you: the book root, the projects root, your spending limits and the excluded list.

## 3. The command

Run it from the root of the clone or the worktree:

```bash
node .claude/skills/set-up-clone/scripts/setup.mjs [--book-root <folder>] [--projects-root <folder>] [--gate-folder <folder>] [--measurement-set-folder <folder>] [--decider-records-folder <folder>] [--excluded-folder <folder>] [--project <name>=<path>] [--skip-packages] [--skip-slice]
```

- `--book-root`: your clone of the book repository. Without it the setup uses the tracked slice, and the checks that read the manuscript report that they cannot run. A book root that holds only `.md` files, with no `book.yaml` and no `manuscript` folder, is read as the manuscript folder itself.
- `--projects-root`: the folder under which your project repositories stand, where it differs from `projectsRoot` of `.claude/maintainer-settings.json`.
- `--gate-folder`: the folder of the stored suites that the integrity pass of the skill `run-eval` reads.
- `--measurement-set-folder` and `--decider-records-folder`: the local folders of a measurement set and of the log of a decider, where they stand outside a project folder.
- `--excluded-folder`: the folder of the excluded list, `excluded` of the local settings, which names files that may never enter this tree in any form; the commit gate and the publish check block their names and their marker strings.
- `--project <name>=<path>`: registers a project whose repository, or whose folder of repositories, stands outside the projects root, and writes `.workspace/projects/<name>/project.json` with that path. Give it once per project. A project under the projects root needs only its folder `.workspace/projects/<name>/`. The path may be 1 git repository, or a client folder that holds several, at any depth below it, and then every repository below it belongs to the project.
- `--skip-packages` and `--skip-slice`: leave out the install of the packages or the build of the slice, such as on a second run that only registers a project.

Ask the person who runs the session for each value, and never guess a path of their machine.

## 4. What it writes and what it never writes

- It checks that node, `python3` and `uv` are installed, and that each plugin enabled in `.claude/settings.json` is installed on the machine, and runs `npm ci --prefix .claude`, which installs the packages of `.claude/package.json` into `.claude/node_modules/`. `python3` runs the cost scripts of the skill `run-eval` and the reader of the decisions record.
- It checks that `claude --version` gives Claude Code 2.1.277 or later, because an older Claude Code does not read `AGENTS.md` by default, and a session then starts without the rules of this repository.
- It writes `.claude/maintainer-settings.local.json` in the main worktree only where the file is absent, and only with the keys that you gave a value for. The local settings override the shared settings, so the setup never copies a shared default, such as `spending`, into them, because a copy would hide a later change of the shared default.
- It never overwrites an existing local settings file or `project.json`. Edit them by hand to change a value. `.claude/maintainer-settings.local.example.json` shows every key, and the loader checks every key strictly. Set your own spending limits there by hand, by `.claude/rules/session-work.md`, section 3.
- It lists the registered projects, each with the repositories it finds, which a command that takes a project names as `<name>/<repo>`.
- It builds the glossary slice `.claude/skills/run-checklist/data/book-glossary-slice.md` from the glossary of the book, where a glossary file is found. The slice is tracked and published, because the book is published. Where no glossary file is found, it reports the tracked slice as READY and skips the build with 1 note.
- It runs the hook check of section 6.

The local settings and the project folders are read from the main worktree, so a worktree needs no copy of them.

## 5. The output

Each line starts with `READY`, `MISSING` or `NOTE`. A `MISSING` line names what is still missing and how to give it, and a `NOTE` line says what the setup left as it was. The last line says `Setup is complete.` or how many items are still missing. Run the setup again after you fix a `MISSING` line; a second run writes nothing that already exists.

## 6. The parts alone

- The hook check: `node .claude/skills/set-up-clone/scripts/check-hooks.mjs`. It reads the hook commands of `.claude/settings.json`, and checks that each script resolves, that each command ends in `|| exit 2` and that each answers a harmless input. It checks that the git guard denies a force push, and a push to `main` where `hooks.git.pushRule` is `pull-request`.
- The glossary slice: `node .claude/skills/set-up-clone/scripts/build-book-slice.mjs`. The maintainer runs it after a change to the glossary of the book and commits the slice; it needs the full book project or `--glossary <file>`. The check `book-slice` reports a slice that differs from the book.
- The tests stand under `.claude/skills/set-up-clone/tests/`, and the checklist runs them.
