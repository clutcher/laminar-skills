import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[2] / "scripts" / "decisions" / "list_id_references.py"
RECORD_PATH = "docs/records/decisions.md"
ARCHIVE_PATH = "docs/records/history/decisions-archive.md"

RECORD = """# Decisions

## Details

## D1 Keep the long boarding pass

- **Status:** DECIDED / no change
- **Idea:** The boarding pass method is too long.
- **Decision:** Keep it as 1 method, as D3 also says.
- **Decided:** 2026-01-02

---

## D2 Rename the baggage tag

- **Status:** OPEN / undiscussed
- **Idea:** The baggage tag name hides its use.
- **Decision:** Question: which name?
- **Decided:** None
"""

ARCHIVE = """# Decisions archive

## Details

## D3 Split the check-in desk

- **Status:** DECIDED / no change
- **Idea:** Split the check-in desk class.
- **Decision:** Keep it whole.
- **Decided:** 2026-01-01
"""


class RepositoryWithRecords:
    def __enter__(self) -> "RepositoryWithRecords":
        self.root = Path(tempfile.mkdtemp(prefix="id-references-test-")).resolve()
        self.write_file(".claude/maintainer-settings.json", json.dumps({"records": {"decisions": RECORD_PATH}}))
        self.write_file(RECORD_PATH, RECORD)
        self.write_file(ARCHIVE_PATH, ARCHIVE)
        self.write_file("docs/notes.md", "The boarding pass stays long by D1.\n")
        self.write_file(".claude/skills/some-skill/tests/test_fixture.py", 'RECORD = "## D2 Rename the baggage tag"\n')
        self.write_file("docs/untracked.md", "D2 is named only here.\n")
        subprocess.run(["git", "init", "--quiet", str(self.root)], check=True)
        subprocess.run(["git", "-C", str(self.root), "add", ".claude", RECORD_PATH, ARCHIVE_PATH, "docs/notes.md"], check=True)
        return self

    def __exit__(self, *exception: object) -> bool:
        shutil.rmtree(self.root, ignore_errors=True)
        return False

    def write_file(self, relative_path: str, text: str) -> None:
        file_path = self.root / relative_path
        file_path.parent.mkdir(parents=True, exist_ok=True)
        file_path.write_text(text, encoding="utf-8")

    def list_references(self, *arguments: str) -> subprocess.CompletedProcess:
        return subprocess.run([sys.executable, str(SCRIPT), "--root", str(self.root), *arguments],
                              capture_output=True, encoding="utf-8",
                              env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})


def lines_by_id(output: str) -> dict:
    return {line.split("\t")[0]: line for line in output.splitlines()}


class ListIdReferencesTest(unittest.TestCase):
    def test_should_list_the_citing_tracked_file_when_a_tracked_file_cites_an_id(self) -> None:
        with RepositoryWithRecords() as repository:
            result = repository.list_references()
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertIn("files=1 (docs/notes.md)", lines_by_id(result.stdout)["D1"])

    def test_should_list_the_citing_entry_when_an_entry_of_the_record_cites_an_archived_id(self) -> None:
        with RepositoryWithRecords() as repository:
            line = lines_by_id(repository.list_references().stdout)["D3"]
            self.assertIn("\tarchive\t", line)
            self.assertIn("entries=1 (D1)", line)

    def test_should_count_an_id_as_cited_nowhere_when_only_an_untracked_file_cites_it(self) -> None:
        with RepositoryWithRecords() as repository:
            result = repository.list_references()
            self.assertIn("entries=0 (-)\tfiles=0 (-)", lines_by_id(result.stdout)["D2"])
            self.assertIn("TOTAL\t3 ids\t1 cited nowhere", result.stdout)

    def test_should_not_count_an_id_of_a_fixture_in_a_skill_test_folder_as_a_citation(self) -> None:
        with RepositoryWithRecords() as repository:
            result = repository.list_references()
            self.assertIn("files=0 (-)", lines_by_id(result.stdout)["D2"])

    def test_should_list_only_the_chosen_ids_when_ids_are_given(self) -> None:
        with RepositoryWithRecords() as repository:
            result = repository.list_references("--ids", "D2")
            self.assertEqual(sorted(lines_by_id(result.stdout)), ["D2", "TOTAL"])


if __name__ == "__main__":
    unittest.main()
