---
paths:
  - ".workspace/projects/**"
  - "docs/records/**"
  - "_bmad-output/**"
  - "plugins/laminar/evals/**"
---

# Rules for the private projects

Contents: 1. A registered project · 2. The client words · 3. What stays in the project folder · 4. The eval suite

The skill is measured on private projects, and each person registers their own. These rules hold where a file of a project, a record, a planning file of BMad or an eval case is read or written.

## 1. A registered project

- A project is registered when the ignored folder `.workspace/projects/<name>/` exists and `<projectsRoot>/<name>` is a git repository or a folder that holds git repositories, or when its `project.json` gives its path. `projectsRoot` stands in `.claude/maintainer-settings.json` as `../projects`, which resolves from the main worktree, and the local settings may override it.
- A project is 1 repository where its target is a git repository. Where its target is a client folder, every repository below it, at any depth and down to the first `.git` of each branch, belongs to the project. A command that takes `--project` names 1 repository of such a project as `<name>/<repo>`, by the skill `run-eval`, section 9.
- Register a private project only where you measure the skill on one; the setup registers it, by the skill `set-up-clone`.

## 2. The client words

- The client words of a project are its folder name, the names of its repositories, the owner and the name of the git remote of each repository, and the words of its `words.txt`. They may stand only under `.workspace/projects/`, and the check `client-words` reports them in every other file, tracked or not, except the scratch folder `.workspace/tmp/` and the `.jsonl` files under `.workspace/`, the raw logs of the runs, which every check of ignored files leaves out by `scopes.maintainerFilesLeftOut`. A person with no project folder has 0 client words, and the check passes.
- A tracked file names a project only by its project alias, from its `project.json`, else as the project.

## 3. What stays in the project folder

- Everything stored for a project stays in its project folder: the output of its runs, its consistency and churn rows, and the notes on it. Write the analysis of real reviewed code there.
- The measurement set of a project stays outside this repository, in the folder that the local setting `measurementSetFolder` names, until the checks skip a measurement set, because the checks read every file of `.workspace/` and a measurement set holds whole clones of project repositories.
- A tracked file keeps no code of a project: a record keeps defect classes and which rules held.

## 4. The eval suite

- A case of the published eval suite is written fresh in a fictional domain, or taken from the book as the book prints it with the answer the book states; `plugins/laminar/evals/README.md`, *Where the code came from*, names the 1 exception.
- A real change of a project enters only the measurement set of the project.
- A real change of a project keeps its code, and only its client words are replaced. Before a case leaves the project folder, a case-insensitive grep of its folder for each client word, given on the command line only, returns nothing.
