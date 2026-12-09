import json
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[2] / "scripts" / "decisions"
DECISIONS_SCRIPT = SCRIPTS / "decisions.py"
RECORD_PATH = "docs/records/decisions.md"
ARCHIVE_PATH = "docs/records/history/decisions-archive.md"

TWO_ENTRIES = """# Decisions

Free text.

## Details

## D1 Keep the long boarding pass

- **Status:** DECIDED / no change
- **Aliases:** `R2-4` - `N.12`
- **Idea:** The boarding pass method is too long.
- **Decision:** Keep it as 1 method.
- **Why:** It reads top to bottom.
- **Decided:** 2026-01-02
- **Keywords:** boarding pass, long method

---

## D2 Rename the baggage tag

- **Status:** OPEN / undiscussed
- **Idea:** The baggage tag name hides its use.
- **Decision:** Question: which name?
- **Decided:** None
"""


def run_decisions(root, *arguments, stdin=None):
    return subprocess.run([sys.executable, str(DECISIONS_SCRIPT), "--root", str(root), *arguments],
                          input=stdin, capture_output=True, encoding="utf-8",
                          env={**os.environ, "PYTHONDONTWRITEBYTECODE": "1"})


class RepositoryFolder:
    def __init__(self, record_text=None, settings=None):
        self.record_text = record_text
        self.settings = settings if settings is not None else {"records": {"decisions": RECORD_PATH}}

    def __enter__(self):
        self.root = Path(tempfile.mkdtemp(prefix="decisions-test-")).resolve()
        (self.root / ".claude").mkdir()
        (self.root / ".claude" / "maintainer-settings.json").write_text(json.dumps(self.settings))
        if self.record_text is not None:
            self.write_record(self.record_text)
        return self

    def __exit__(self, *exception):
        shutil.rmtree(self.root, ignore_errors=True)
        return False

    def write_record(self, text):
        record = self.root / RECORD_PATH
        record.parent.mkdir(parents=True, exist_ok=True)
        record.write_text(text, encoding="utf-8")

    def read_record(self):
        return (self.root / RECORD_PATH).read_text(encoding="utf-8")

    def write_archive(self, text):
        archive = self.root / ARCHIVE_PATH
        archive.parent.mkdir(parents=True, exist_ok=True)
        archive.write_text(text, encoding="utf-8")

    def read_archive(self):
        return (self.root / ARCHIVE_PATH).read_text(encoding="utf-8")

    def write_settings(self, settings):
        (self.root / ".claude" / "maintainer-settings.json").write_text(json.dumps(settings))


def fixed_record():
    with RepositoryFolder(TWO_ENTRIES) as repository:
        run_decisions(repository.root, "check", "--fix")
        return repository.read_record()


class SettingsTest(unittest.TestCase):
    def test_reads_the_record_path_from_the_maintainer_settings(self):
        with RepositoryFolder(TWO_ENTRIES, {"records": {"decisions": "other/record.md"}}) as repository:
            (repository.root / "other").mkdir()
            (repository.root / "other" / "record.md").write_text(fixed_record())
            result = run_decisions(repository.root, "index")
            self.assertEqual(result.returncode, 0)
            self.assertIn("D1", result.stdout)

    def test_fails_when_the_settings_name_no_record(self):
        with RepositoryFolder(settings={"records": {}}) as repository:
            result = run_decisions(repository.root, "check")
            self.assertEqual(result.returncode, 2)
            self.assertIn("records.decisions", result.stderr)

    def test_fails_when_the_settings_file_is_absent(self):
        with RepositoryFolder() as repository:
            (repository.root / ".claude" / "maintainer-settings.json").unlink()
            self.assertEqual(run_decisions(repository.root, "check").returncode, 2)


class CheckTest(unittest.TestCase):
    def test_skips_cleanly_when_the_file_is_absent(self):
        with RepositoryFolder() as repository:
            result = run_decisions(repository.root, "check")
            self.assertEqual(result.returncode, 0)
            self.assertTrue(result.stdout.startswith("SKIPPED"))

    def test_passes_an_empty_record(self):
        with RepositoryFolder() as repository:
            self.assertEqual(run_decisions(repository.root, "init", "--fix").returncode, 0)
            result = run_decisions(repository.root, "check")
            self.assertEqual(result.returncode, 0)
            self.assertIn("TOTAL     0 defects", result.stdout)

    def test_reports_a_missing_index_and_fix_builds_it(self):
        with RepositoryFolder(TWO_ENTRIES) as repository:
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertEqual(result.returncode, 1)
            self.assertIn("index-missing", result.stdout)
            fixed = run_decisions(repository.root, "check", "--fix")
            self.assertEqual(fixed.returncode, 0, fixed.stdout)
            self.assertIn("| D2 | OPEN / undiscussed | Rename the baggage tag |", repository.read_record())

    def test_reports_a_stale_index(self):
        with RepositoryFolder(fixed_record()) as repository:
            repository.write_record(repository.read_record().replace("Rename the baggage tag |", "Old title |"))
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertEqual(result.returncode, 1)
            self.assertIn("index-stale", result.stdout)

    def test_reports_each_defect_class(self):
        broken = fixed_record().replace("- **Why:** It reads top to bottom.\n", "") \
            .replace("- **Status:** OPEN / undiscussed", "- **Status:** OPEN / maybe") \
            .replace("- **Decided:** None", "- **Decided:** None\n- **Mood:** calm\n- **Idea:** twice")
        with RepositoryFolder(broken) as repository:
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertEqual(result.returncode, 1)
            for defect in ("missing-field", "unknown-status", "unknown-field", "duplicate-field"):
                self.assertIn(defect, result.stdout)

    def test_reports_a_duplicate_id(self):
        with RepositoryFolder(fixed_record() + "\n---\n\n## D1 Again\n\n- **Status:** OPEN / undiscussed\n- **Idea:** x\n- **Decision:** y\n- **Decided:** None\n") as repository:
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertIn("duplicate-id", result.stdout)

    def test_reports_an_unread_heading_and_a_missing_status(self):
        text = fixed_record() + "\n## 7x Odd\n\n## D5 No status\n\n- **Idea:** x\n- **Decision:** y\n- **Decided:** None\n"
        with RepositoryFolder(text) as repository:
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertIn("unread-heading", result.stdout)
            self.assertIn("no-status", result.stdout)

    def test_reports_an_empty_field(self):
        with RepositoryFolder(fixed_record().replace("- **Decision:** Question: which name?", "- **Decision:**")) as repository:
            result = run_decisions(repository.root, "check", "--format", "tsv")
            self.assertIn("empty-field", result.stdout)

    def test_reports_the_open_work_without_a_defect(self):
        with RepositoryFolder(fixed_record()) as repository:
            result = run_decisions(repository.root, "check")
            self.assertEqual(result.returncode, 0)
            self.assertIn("undiscussed", result.stdout)

    def test_json_format_carries_the_exit_code(self):
        with RepositoryFolder(TWO_ENTRIES) as repository:
            report = json.loads(run_decisions(repository.root, "check", "--format", "json").stdout)
            self.assertEqual(report["exit"], 1)


class ReadCommandsTest(unittest.TestCase):
    def setUp(self):
        self.repository = RepositoryFolder(fixed_record())
        self.repository.__enter__()
        self.addCleanup(self.repository.__exit__)

    def test_index_prints_one_row_per_entry(self):
        result = run_decisions(self.repository.root, "index")
        self.assertIn("| D1 | DECIDED / no change | Keep the long boarding pass |", result.stdout)
        self.assertIn("| D2 |", result.stdout)

    def test_list_filters_by_status(self):
        result = run_decisions(self.repository.root, "list", "--status", "OPEN / undiscussed")
        self.assertEqual(result.stdout.strip().split("\t")[0], "D2")

    def test_show_prints_one_entry_in_full(self):
        result = run_decisions(self.repository.root, "show", "D1")
        self.assertIn("It reads top to bottom.", result.stdout)
        self.assertNotIn("D2", result.stdout)

    def test_show_fails_for_an_unknown_id(self):
        self.assertEqual(run_decisions(self.repository.root, "show", "D99").returncode, 2)

    def test_match_finds_an_entry_by_alias(self):
        result = run_decisions(self.repository.root, "match", "--json", "see finding R2-4 again")
        self.assertEqual(json.loads(result.stdout)[0]["id"], "D1")

    def test_match_finds_an_entry_by_words_and_reports_the_action(self):
        result = run_decisions(self.repository.root, "match", "--json", "the baggage tag name hides its use")
        first = json.loads(result.stdout)[0]
        self.assertEqual(first["id"], "D2")
        self.assertEqual(first["action"], "normal")

    def test_match_reads_stdin_and_finds_nothing_for_unrelated_text(self):
        result = run_decisions(self.repository.root, "match", "-", stdin="quantum chromodynamics lattice")
        self.assertEqual(result.stdout.strip(), "")

    def test_policy_prints_one_line_per_status(self):
        result = run_decisions(self.repository.root, "policy")
        self.assertEqual(len(result.stdout.strip().split("\n")), 6)


class WriteCommandsTest(unittest.TestCase):
    def test_add_is_a_dry_run_without_fix(self):
        with RepositoryFolder(fixed_record()) as repository:
            before = repository.read_record()
            result = run_decisions(repository.root, "add", "--title", "New idea", "--status", "OPEN / undiscussed",
                                   "--idea", "an idea", "--decision", "Question: why?")
            self.assertEqual(result.returncode, 0)
            self.assertIn("dry run", result.stdout)
            self.assertEqual(repository.read_record(), before)

    def test_add_with_fix_writes_the_next_id_and_keeps_the_record_clean(self):
        with RepositoryFolder(fixed_record()) as repository:
            run_decisions(repository.root, "add", "--title", "New idea", "--status", "DECIDED / changed",
                          "--idea", "an idea", "--decision", "done", "--why", "because", "--alias", "X-1", "--fix")
            self.assertIn("## D3 New idea", repository.read_record())
            self.assertIn("- **Aliases:** `X-1`", repository.read_record())
            self.assertEqual(run_decisions(repository.root, "check").returncode, 0)

    def test_add_refuses_a_decided_entry_without_why(self):
        with RepositoryFolder(fixed_record()) as repository:
            result = run_decisions(repository.root, "add", "--title", "T", "--status", "DECIDED / changed",
                                   "--idea", "i", "--decision", "d")
            self.assertEqual(result.returncode, 2)

    def test_add_refuses_a_used_id(self):
        with RepositoryFolder(fixed_record()) as repository:
            result = run_decisions(repository.root, "add", "--title", "T", "--status", "OPEN / undiscussed",
                                   "--idea", "i", "--decision", "d", "--id", "D1")
            self.assertEqual(result.returncode, 2)

    def test_set_status_changes_one_entry_with_fix(self):
        with RepositoryFolder(fixed_record()) as repository:
            run_decisions(repository.root, "set-status", "D2", "DECIDED / changed", "--fix")
            self.assertIn("| D2 | DECIDED / changed |", repository.read_record())

    def test_set_status_dry_run_changes_nothing(self):
        with RepositoryFolder(fixed_record()) as repository:
            before = repository.read_record()
            run_decisions(repository.root, "set-status", "D2", "DECIDED / changed")
            self.assertEqual(repository.read_record(), before)

    def test_set_status_fails_for_an_unknown_id(self):
        with RepositoryFolder(fixed_record()) as repository:
            self.assertEqual(run_decisions(repository.root, "set-status", "D99", "DECIDED / changed").returncode, 2)

    def test_init_writes_a_new_record_and_refuses_to_overwrite(self):
        with RepositoryFolder() as repository:
            self.assertEqual(run_decisions(repository.root, "init", "--fix").returncode, 0)
            self.assertEqual(run_decisions(repository.root, "init", "--fix").returncode, 2)


class WithoutAFileTest(unittest.TestCase):
    def test_index_and_match_find_nothing_and_show_fails(self):
        with RepositoryFolder() as repository:
            self.assertEqual(run_decisions(repository.root, "index").returncode, 0)
            self.assertEqual(run_decisions(repository.root, "match", "anything").returncode, 0)
            self.assertEqual(run_decisions(repository.root, "show", "D1").returncode, 2)


def entry_text(entry_id, title, extra=""):
    return (f"\n---\n\n## {entry_id} {title}\n\n- **Status:** DECIDED / changed\n"
            f"- **Idea:** The {title} idea.\n- **Decision:** Keep {title}.\n- **Why:** Because {title}.\n"
            f"- **Decided:** 2026-01-02\n{extra}")


ARCHIVE_TEXT = """# Decisions archive

## Details
""" + entry_text("D5", "retired angles") + entry_text("D9", "old census")


def fixed_pair():
    """A record with D1 and D2 and an archive with D5 and D9, both with a current index."""
    repository = RepositoryFolder(TWO_ENTRIES)
    repository.__enter__()
    repository.write_archive(ARCHIVE_TEXT)
    run_decisions(repository.root, "check", "--fix")
    return repository


class NextIdTest(unittest.TestCase):
    def add_next(self, repository):
        result = run_decisions(repository.root, "add", "--title", "Next", "--status", "OPEN / undiscussed",
                               "--idea", "i", "--decision", "d")
        return result.stdout.split("## ")[1].split(" ")[0]

    def test_is_one_above_the_highest_id_of_the_archive(self):
        repository = fixed_pair()
        self.addCleanup(repository.__exit__)
        self.assertEqual(self.add_next(repository), "D10")

    def test_is_one_above_a_dropped_top_id(self):
        repository = fixed_pair()
        self.addCleanup(repository.__exit__)
        run_decisions(repository.root, "drop", "D9", "--fix")
        self.assertEqual(self.add_next(repository), "D10")

    def test_is_one_above_a_merged_top_id(self):
        repository = fixed_pair()
        self.addCleanup(repository.__exit__)
        run_decisions(repository.root, "merge", "D9", "--into", "D5", "--fix")
        self.assertEqual(self.add_next(repository), "D10")

    def test_add_refuses_dotted_dl_and_dlw_ids(self):
        repository = fixed_pair()
        self.addCleanup(repository.__exit__)
        for refused in ("D181.39", "DL-4", "DLW-4"):
            result = run_decisions(repository.root, "add", "--title", "T", "--status", "OPEN / undiscussed",
                                   "--idea", "i", "--decision", "d", "--id", refused)
            self.assertEqual(result.returncode, 2, refused)

    def test_add_refuses_an_id_of_the_archive(self):
        repository = fixed_pair()
        self.addCleanup(repository.__exit__)
        result = run_decisions(repository.root, "add", "--title", "T", "--status", "OPEN / undiscussed",
                               "--idea", "i", "--decision", "d", "--id", "D5")
        self.assertEqual(result.returncode, 2)


class ArchiveReadTest(unittest.TestCase):
    def setUp(self):
        self.repository = fixed_pair()
        self.addCleanup(self.repository.__exit__)

    def test_match_hits_an_archived_entry_and_marks_it(self):
        result = run_decisions(self.repository.root, "match", "--json", "the retired angles idea")
        first = json.loads(result.stdout)[0]
        self.assertEqual(first["id"], "D5")
        self.assertTrue(first["archived"])

    def test_match_main_only_leaves_the_archive_out(self):
        result = run_decisions(self.repository.root, "match", "--json", "--main-only", "the retired angles idea")
        self.assertEqual(json.loads(result.stdout), [])

    def test_show_reads_the_archive(self):
        self.assertIn("Because retired angles.", run_decisions(self.repository.root, "show", "D5").stdout)

    def test_show_of_a_dropped_id_prints_the_recover_command(self):
        run_decisions(self.repository.root, "drop", "D9", "--fix")
        result = run_decisions(self.repository.root, "show", "D9")
        self.assertEqual(result.returncode, 0)
        self.assertIn("git log -p -S '## D9 '", result.stdout)

    def test_show_of_a_merged_id_resolves_to_the_target(self):
        run_decisions(self.repository.root, "merge", "D9", "--into", "D5", "--fix")
        result = run_decisions(self.repository.root, "show", "D9")
        self.assertIn("D9 was merged into D5", result.stdout)
        self.assertIn("## D5 retired angles", result.stdout)

    def test_index_archive_lists_the_archive(self):
        result = run_decisions(self.repository.root, "index", "--archive")
        self.assertIn("| D5 |", result.stdout)
        self.assertNotIn("| D1 |", result.stdout)


class MoveCommandsTest(unittest.TestCase):
    def setUp(self):
        self.repository = fixed_pair()
        self.addCleanup(self.repository.__exit__)

    def test_archive_dry_run_changes_nothing(self):
        before = (self.repository.read_record(), self.repository.read_archive())
        result = run_decisions(self.repository.root, "archive", "D2", "--why", "Replaced.")
        self.assertIn("dry run", result.stdout)
        self.assertEqual((self.repository.read_record(), self.repository.read_archive()), before)

    def test_archive_moves_the_entry_and_keeps_both_files_clean(self):
        result = run_decisions(self.repository.root, "archive", "D2", "--why", "Replaced.", "--fix")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertNotIn("## D2 ", self.repository.read_record())
        self.assertIn("## D2 Rename the baggage tag", self.repository.read_archive())
        self.assertIn("- **Why:** Replaced.", self.repository.read_archive())
        self.assertIn("| D2 | DECIDED / no change |", self.repository.read_archive())
        self.assertNotIn("| D2 |", self.repository.read_record())
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_archive_refuses_an_entry_that_is_not_in_the_main_file(self):
        self.assertEqual(run_decisions(self.repository.root, "archive", "D5", "--why", "x").returncode, 2)

    def test_archive_creates_a_missing_archive_file(self):
        (self.repository.root / ARCHIVE_PATH).unlink()
        run_decisions(self.repository.root, "archive", "D2", "--why", "Replaced.", "--fix")
        self.assertIn("## D2 ", self.repository.read_archive())
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_drop_deletes_the_entry_and_lists_its_id(self):
        result = run_decisions(self.repository.root, "drop", "D2", "--fix")
        self.assertEqual(result.returncode, 0, result.stderr)
        record = self.repository.read_record()
        self.assertNotIn("## D2 ", record)
        self.assertIn("## Dropped ids\n\nD2\n", record)
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_drop_names_the_entries_that_cite_the_id(self):
        record = self.repository.read_record() + entry_text("D3", "cites", "- **Refs:** D2\n")
        self.repository.write_record(record)
        result = run_decisions(self.repository.root, "drop", "D2")
        self.assertIn("cited in D3", result.stdout)

    def test_two_drops_keep_one_list(self):
        run_decisions(self.repository.root, "drop", "D2", "--fix")
        run_decisions(self.repository.root, "drop", "D5", "--fix")
        self.assertIn("## Dropped ids\n\nD2, D5\n", self.repository.read_record())
        self.assertNotIn("## D5 ", self.repository.read_archive())

    def test_merge_records_the_sources_in_the_target(self):
        result = run_decisions(self.repository.root, "merge", "D2", "D9", "--into", "D1", "--fix")
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("- **Merged:** D2, D9", self.repository.read_record())
        self.assertNotIn("## D2 ", self.repository.read_record())
        self.assertNotIn("## D9 ", self.repository.read_archive())
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_merge_adds_to_an_existing_merged_field(self):
        run_decisions(self.repository.root, "merge", "D2", "--into", "D1", "--fix")
        run_decisions(self.repository.root, "merge", "D9", "--into", "D1", "--fix")
        self.assertIn("- **Merged:** D2, D9", self.repository.read_record())

    def test_merge_of_an_entry_that_holds_merged_ids_carries_them_to_the_target(self):
        run_decisions(self.repository.root, "merge", "D2", "--into", "D1", "--fix")
        run_decisions(self.repository.root, "merge", "D1", "--into", "D5", "--fix")
        self.assertIn("- **Merged:** D2, D1", self.repository.read_archive())
        self.assertIn("D2 was merged into D5", run_decisions(self.repository.root, "show", "D2").stdout)

    def test_drop_of_an_entry_that_holds_merged_ids_lists_them_as_dropped(self):
        run_decisions(self.repository.root, "merge", "D2", "--into", "D1", "--fix")
        run_decisions(self.repository.root, "drop", "D1", "--fix")
        self.assertIn("## Dropped ids\n\nD1, D2\n", self.repository.read_record())
        self.assertIn("D2 was dropped", run_decisions(self.repository.root, "show", "D2").stdout)
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_merge_refuses_an_unknown_target(self):
        self.assertEqual(run_decisions(self.repository.root, "merge", "D2", "--into", "D77").returncode, 2)


class RecordCheckTest(unittest.TestCase):
    def setUp(self):
        self.repository = fixed_pair()
        self.addCleanup(self.repository.__exit__)

    def check(self):
        return run_decisions(self.repository.root, "check", "--format", "tsv")

    def set_caps(self, caps):
        self.repository.write_settings({"records": {"decisions": RECORD_PATH, "caps": caps}})

    def test_a_clean_pair_passes(self):
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_reports_over_cap_at_the_cap_plus_one(self):
        self.set_caps({"mainEntries": 2, "archiveEntries": 2})
        self.assertEqual(self.check().returncode, 0)
        self.set_caps({"mainEntries": 1, "archiveEntries": 1})
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertEqual(result.stdout.count("over-cap"), 2)

    def test_reports_near_cap_without_a_defect(self):
        self.set_caps({"mainEntriesNear": 1})
        result = self.check()
        self.assertEqual(result.returncode, 0)
        self.assertIn("near-cap", result.stdout)

    def test_reports_a_long_entry_without_a_defect(self):
        self.set_caps({"entryBytes": 100})
        result = self.check()
        self.assertEqual(result.returncode, 0)
        self.assertIn("long-entry", result.stdout)

    def test_reports_an_id_in_both_files(self):
        self.repository.write_archive(self.repository.read_archive() + entry_text("D1", "twin"))
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("duplicate-id-across-files", result.stdout)

    def test_reports_an_id_that_is_in_a_file_and_in_the_dropped_ids(self):
        run_decisions(self.repository.root, "drop", "D2", "--fix")
        self.repository.write_record(self.repository.read_record() + entry_text("D2", "back"))
        self.assertIn("duplicate-id-across-files", self.check().stdout)

    def test_reports_a_reference_to_an_unknown_id(self):
        self.repository.write_record(self.repository.read_record() + entry_text("D3", "cites", "- **Refs:** D44\n"))
        run_decisions(self.repository.root, "check", "--fix")
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("unknown-reference", result.stdout)

    def test_accepts_a_reference_to_an_archived_dropped_or_merged_id(self):
        run_decisions(self.repository.root, "drop", "D2", "--fix")
        run_decisions(self.repository.root, "merge", "D9", "--into", "D1", "--fix")
        refs = "- **Refs:** D5, D2, D9\n"
        self.repository.write_record(self.repository.read_record() + entry_text("D3", "cites", refs))
        run_decisions(self.repository.root, "check", "--fix")
        self.assertEqual(run_decisions(self.repository.root, "check").returncode, 0)

    def test_checks_the_archive_for_format_defects(self):
        self.repository.write_archive(self.repository.read_archive().replace("- **Why:** Because old census.\n", ""))
        result = self.check()
        self.assertEqual(result.returncode, 1)
        self.assertIn("archive:D9", result.stdout)


if __name__ == "__main__":
    unittest.main()
