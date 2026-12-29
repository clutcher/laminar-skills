# The form of a wording-test record

Contents: 1. The name of the file · 2. The lines of a body record · 3. The arms · 4. The role record of a default · 5. The hash method · 6. A record that no longer stands

The rules check `wording-test-records` of `.claude/skills/run-checklist/scripts/check.mjs` reads every record of the folders of `wordingTests.folders` in `.claude/maintainer-settings.json` when a commit stages an agent file or a workflow: the tracked folder `.claude/skills/test-agent-wording/records/`, where every new record goes, and the older local records under `.workspace/wording-tests/`. It is mechanical on the existence of a record and on its hashes, and the skill `audit-agent-bodies` judges the quality of a record.

## 1. The name of the file

Name the file `<date>-<stem of the agent file>-<short word>.md`, as `2026-10-29-judge-variable-drop-two-lists.md`. Write 1 file per body change.

## 2. The lines of a body record

Each line has the form `- <Name>: <value>`. A value in backticks is read without them, a note in brackets after the name of a line is dropped, and the first line of a name wins. These lines are required:

- `File`: the path of the agent file, such as `plugins/laminar/agents/review/simplicity/judge-variable.md`, also the agent file of a question, such as `plugins/laminar/agents/abstraction-review/analyse-abstractions/simplicity/unnamed-part-failure/UP1-which-are-together.md`.
- `Old body hash` and `New body hash`: the sha256 of the body before and after the change, by section 5. A note after the hash, such as `(v2)`, is allowed.
- `Old behaviour hash` and `New behaviour hash`: the sha256 of the model, the effort and the tools, by section 5.
- `Kind`: `A/B`; `A/B, targets only; the suite of the release is the control` for a body edit of a batched release; or `no A/B: <reason>`.
- `Harness`: F4a, with the agent types of the arms, the judge message of the case, the model and the effort of the frontmatter; for a question agent, the plugin copies and the session of `question-agents.md`, section 2, and the model and the effort of its step.
- `Arms and counts`: the counts of each arm on the target lines.
- `Controls and counts`: the counts of each arm on the controls.
- `Reading`: 1 line, the reading of the A/B by section 6 of the skill `test-agent-wording`. A record written before 2026-10-29 names this line `Verdict`, and the rules check accepts both.
- `Run folder`: where the runs of the A/B stand, as a path relative to the gate folder or another folder of your local settings, never with your home folder, because the record publishes.
- `Date`: in the form `YYYY-MM-DD`.

Other lines, such as `Change`, `Why`, `Output cost` or `Verify stage`, are allowed. A record matches a staged agent file where `File` is its path and `New body hash` and `New behaviour hash` equal the hashes of the staged file. A record is needed where either hash changed. The scripts of failures are not hashed, so a change of `sees`, `answer`, `when`, `model` or `effort` of a step is measured as a change of the question of that step, and its record names the agent file of that question and the change on a line `Change`.

## 3. The arms

Where `Kind` is 1 of the 2 A/B forms, write the line `- Arm body hashes (sha256, frontmatter stripped): <arm> <hash>; <arm> <hash>`, with 2 or more arms separated by `;`. Each arm names the sha256 of the body it ran, and 1 arm names the `New body hash`, so the body that ships is a body that was tested. `Arms and counts` may then hold counts only. Without that line, the arms and their hashes stand in `Arms and counts` in the same form.

## 4. The role record of a default

A change of `model` or `effort` in `plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json` needs 1 record per role that changed, was added or was removed. It keeps the lines of a body record and puts these lines in place of the 4 hashes, both settings always written, and `none` for a role that was added or removed:

```
- File: plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json
- Role: verifier
- Old model: opus
- New model: opus
- Old effort: medium
- New effort: high
```

A record matches where `File`, `Role`, `New model` and `New effort` equal the staged settings. The arm rule is the same, except that no arm must name a staged body.

## 5. The hash method

The body hash is the sha256 of the file text after the closing `---` line of the frontmatter, exactly as stored: the line break after `---` is dropped, the blank line under the frontmatter stays, and the last line break of the file stays. The hash of the lines `Old behaviour hash` and `New behaviour hash` is the sha256 of the frontmatter fields `model`, `effort`, `omitClaudeMd`, `tools`, in that order. A field is its line and each indented line or list item under it, up to the next field. Each line keeps its line break, the hash takes nothing else, and a missing field is left out. The fields and their order are `wordingTests.behaviourFields` of `.claude/maintainer-settings.json`. Run from the repository root, for a file on disk:

```bash
awk 'started; /^---$/ { count++; if (count == 2) started = 1 }' <agent file> | sha256sum
awk '/^---$/ { count++; next } count != 1 { next } /^[^ \t#-][^:]*:/ { kept = /^(model|effort|omitClaudeMd|tools):/; if (kept) print; next } kept && /^[ \t-]/' <agent file> | sha256sum
```

For the staged text, put `git show :<agent file> |` before `awk` and leave out the file argument. The second command keeps the order of the file, and every agent file today holds model, effort, `omitClaudeMd` and tools in that order, where it holds them. Read the hash of an arm at run time, from the file the arm ran.

A question stands in its agent file, so the 2 commands above read that file, and the record names it.

## 6. A record that no longer stands

Where a ruling withdraws a body after its record, add the line `- Superseded (<date>, <id of the ruling in the decisions record>): <reason>`. A record with that line admits no commit of its new body, so a withdrawn body cannot come back on its old record.
