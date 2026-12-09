"""List, for each entry of the decisions record and its archive, the other entries and the tracked files that cite its id.

The test folders of the skills hold fixture ids, so their files are never counted as citations.

A drop or a merge must never break a citation, so the records review reads this list before it classes an entry.
It runs only `git ls-files`, reads local files and makes no network call.
"""
import argparse
import subprocess
import sys
from dataclasses import dataclass
from pathlib import Path

from decisions import CITED_ID, DecisionRecord, get_entry_text, read_record
from decisions_settings import SettingsError, add_settings_arguments, find_root, get_archive_path, get_decisions_path

NO_FILES = "-"
SKILL_TESTS_ROOT = (".claude", "skills")
TESTS_FOLDER = "tests"
LISTED_PATHS_LIMIT = 5


@dataclass
class IdReferences:
    entry_id: str
    file_label: str
    citing_entry_ids: list
    citing_paths: list

    @property
    def is_cited_nowhere(self) -> bool:
        return not self.citing_entry_ids and not self.citing_paths


def list_id_references(root: Path, record_path: Path, archive_path: Path | None, chosen_ids: set) -> list:
    record = read_record(record_path, archive_path)
    entry_ids_by_cited_id = get_citing_entry_ids_by_cited_id(record)
    record_files = {path.resolve() for path in (record_path, archive_path) if path is not None}
    paths_by_cited_id = get_citing_paths_by_cited_id(root, record_files)
    references = []
    for label, decisions in record.get_parts():
        for entry in decisions.entries:
            if chosen_ids and entry.id not in chosen_ids:
                continue
            citing_entry_ids = sorted(entry_ids_by_cited_id.get(entry.id, set()) - {entry.id})
            references.append(IdReferences(entry.id, label, citing_entry_ids, sorted(paths_by_cited_id.get(entry.id, set()))))
    return references


def get_citing_entry_ids_by_cited_id(record: DecisionRecord) -> dict:
    citing_by_cited = {}
    for _, decisions in record.get_parts():
        for entry in decisions.entries:
            for cited_id in CITED_ID.findall(get_entry_text(decisions, entry)):
                citing_by_cited.setdefault(cited_id, set()).add(entry.id)
    return citing_by_cited


def get_citing_paths_by_cited_id(root: Path, record_files: set) -> dict:
    paths_by_cited = {}
    for tracked_path in list_tracked_paths(root):
        file_path = root / tracked_path
        if file_path.resolve() in record_files or is_skill_test_path(tracked_path):
            continue
        text = read_text_or_none(file_path)
        if text is None:
            continue
        for cited_id in set(CITED_ID.findall(text)):
            paths_by_cited.setdefault(cited_id, set()).add(tracked_path)
    return paths_by_cited


def is_skill_test_path(tracked_path: str) -> bool:
    parts = Path(tracked_path).parts
    return parts[:2] == SKILL_TESTS_ROOT and TESTS_FOLDER in parts[2:-1]


def list_tracked_paths(root: Path) -> list:
    listed = subprocess.run(["git", "-C", str(root), "ls-files", "-z"], capture_output=True, check=True)
    return [path for path in listed.stdout.decode("utf-8").split("\0") if path]


def read_text_or_none(file_path: Path) -> str | None:
    try:
        return file_path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None


def format_references_line(references: IdReferences) -> str:
    paths = ", ".join(references.citing_paths[:LISTED_PATHS_LIMIT]) or NO_FILES
    unlisted_count = len(references.citing_paths) - LISTED_PATHS_LIMIT
    if unlisted_count > 0:
        paths += f", +{unlisted_count} more"
    entries = ", ".join(references.citing_entry_ids) or NO_FILES
    return (f"{references.entry_id}\t{references.file_label}\tentries={len(references.citing_entry_ids)} ({entries})"
            f"\tfiles={len(references.citing_paths)} ({paths})")


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="For each entry of the decisions record and its archive, "
                                                 "the other entries and the tracked files that cite its id.")
    add_settings_arguments(parser)
    parser.add_argument("--file", help="decisions record to use (default: records.decisions of .claude/maintainer-settings.json)")
    parser.add_argument("--ids", default="", help="comma-separated ids to list; default: every entry")
    args = parser.parse_args(argv)
    try:
        root = find_root(args.root)
        record_path = get_decisions_path(args)
        archive_path = get_archive_path(args)
    except SettingsError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2
    chosen_ids = {entry_id.strip() for entry_id in args.ids.split(",") if entry_id.strip()}
    references = list_id_references(root, record_path, archive_path, chosen_ids)
    for item in references:
        print(format_references_line(item))
    cited_nowhere = sum(1 for item in references if item.is_cited_nowhere)
    print(f"TOTAL\t{len(references)} ids\t{cited_nowhere} cited nowhere")
    return 0


if __name__ == "__main__":
    sys.exit(main())
