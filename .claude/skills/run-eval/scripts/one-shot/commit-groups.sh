#!/usr/bin/env bash
# Commits each finished group of the writer return of 1 one-shot run whose build did not fail, in the order of the group numbers, with its files and its commit message, on the branch change of the fixture; 2 groups that share a file go into 1 commit. A stopped group stays uncommitted, and a group whose files hold no change against HEAD counts as committed already, so a second call after a stop commits only the rest. A writer may name a file by its absolute path or by its path relative to the fixture root. git runs only inside the fixture.
# Usage: commit-groups.sh run-NNN [--dry-run]
#   --dry-run prints each commit it would make, with its files, and changes nothing.
set -euo pipefail
# The local file one-shot-env.sh holds the paths of the machine and is never tracked; ONE_SHOT_ENV names it.
source "${ONE_SHOT_ENV:?set ONE_SHOT_ENV to the local one-shot-env.sh}"
RUN=$ONE_SHOT_WORK/$1
refuse_linked_folder "$RUN"
FIXTURE=$RUN/repo
DRY_RUN=${2:-}
if [ -n "$DRY_RUN" ] && [ "$DRY_RUN" != --dry-run ]; then echo "unknown option $DRY_RUN; stop"; exit 1; fi
if [ "$(git -C "$FIXTURE" branch --show-current)" != change ]; then echo "the fixture is not on the branch change; stop"; exit 1; fi

# 1 line per commit: the message, a tab, and the files relative to the fixture, separated by spaces.
COMMIT_PLAN=$(python3 - "$RUN/results/writers-return.json" "$FIXTURE" <<'EOF'
import json, os, sys
return_file, fixture = sys.argv[1:]
groups = sorted(json.load(open(return_file)).get("groups", []), key=lambda group: group["group"])

def get_path_in_fixture(file_path):
    relative_path = os.path.relpath(os.path.normpath(os.path.join(fixture, file_path)), fixture)
    if relative_path == ".." or relative_path.startswith("../"):
        sys.exit(f"the writer return names {file_path}, which lies outside the fixture {fixture}; stop")

    return relative_path

committed = [group for group in groups if group.get("outcome") == "finished" and group.get("build", {}).get("result") != "failed"]
commits = []
for group in committed:
    files = {get_path_in_fixture(file_path) for file_path in group.get("files", [])}
    message = group.get("commitMessage") or f"migration group {group['group']}"
    if commits and commits[-1]["files"] & files:
        commits[-1]["files"] |= files
        commits[-1]["messages"].append(message)
        continue
    commits.append({"files": files, "messages": [message]})
for commit in commits:
    print("; ".join(commit["messages"]) + "\t" + " ".join(sorted(commit["files"])))
EOF
)
if [ -z "$COMMIT_PLAN" ]; then echo "no finished group to commit"; exit 0; fi

# Each commit holds only the files of its groups, whatever a writer staged: git add stages the files that exist, which a new file needs, and commit --only takes every file of the group from the work tree, a deleted one too, whether a writer removed it with git rm or with rm, and leaves every other staged change in the index.
while IFS=$'\t' read -r MESSAGE FILES; do
  read -r -a GROUP_FILES <<< "$FILES"
  if [ -z "$(git -C "$FIXTURE" status --porcelain -- "${GROUP_FILES[@]}")" ]; then echo "committed already: $MESSAGE"; continue; fi
  if [ "$DRY_RUN" = --dry-run ]; then printf 'would commit: %s\n' "$MESSAGE"; printf '  %s\n' "${GROUP_FILES[@]}"; continue; fi
  EXISTING_FILES=()
  for FILE in "${GROUP_FILES[@]}"; do
    if [ -e "$FIXTURE/$FILE" ]; then EXISTING_FILES+=("$FILE"); fi
  done
  if [ ${#EXISTING_FILES[@]} -gt 0 ]; then git -C "$FIXTURE" add -- "${EXISTING_FILES[@]}"; fi
  git -C "$FIXTURE" -c user.name=fixture -c user.email=fixture@example.com -c commit.gpgsign=false -c core.hooksPath=/dev/null commit --quiet --only -m "$MESSAGE" -- "${GROUP_FILES[@]}"
  echo "committed: $MESSAGE"
done <<< "$COMMIT_PLAN"
if [ "$DRY_RUN" = --dry-run ]; then exit 0; fi
git -C "$FIXTURE" status --short
git -C "$FIXTURE" log --oneline main..change
