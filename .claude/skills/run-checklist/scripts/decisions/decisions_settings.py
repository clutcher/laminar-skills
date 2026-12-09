import json
from pathlib import Path

SETTINGS_PATH = ".claude/maintainer-settings.json"
RECORDS_KEY = "records"
DECISIONS_KEY = "decisions"
ARCHIVE_KEY = "decisionsArchive"
CAPS_KEY = "caps"
DEFAULT_ARCHIVE = "docs/records/history/decisions-archive.md"
# The caps of decisions.md D413; records.caps of the maintainer settings overrides any of them.
DEFAULT_CAPS = {"mainEntriesNear": 150, "mainEntries": 200,
                "entryBytes": 2500, "archiveEntries": 60}


class SettingsError(Exception):
    pass


def add_settings_arguments(parser):
    parser.add_argument("--root", help="repository root (default: the folder above this script "
                                       "that holds .claude/maintainer-settings.json)")
    parser.add_argument("--archive-file", help="decisions archive to read with the record "
                                               "(default: records.decisionsArchive; with --file, none)")
    parser.add_argument("--settings", help="maintainer settings file "
                                           "(default: .claude/maintainer-settings.json of the root)")
    return parser


def get_decisions_path(args):
    if args.file:
        return Path(args.file)
    root = find_root(args.root)
    settings_file = Path(args.settings) if args.settings else root / SETTINGS_PATH
    return root / read_decisions_setting(settings_file)


def get_archive_path(args):
    if args.archive_file:
        return Path(args.archive_file)
    if args.file:
        return None
    root = find_root(args.root)
    settings = read_settings(_settings_file(args, root))
    return root / settings.get(RECORDS_KEY, {}).get(ARCHIVE_KEY, DEFAULT_ARCHIVE)


def get_caps(args):
    if args.file:
        return dict(DEFAULT_CAPS)
    root = find_root(args.root)
    settings = read_settings(_settings_file(args, root))
    return {**DEFAULT_CAPS, **settings.get(RECORDS_KEY, {}).get(CAPS_KEY, {})}


def _settings_file(args, root):
    return Path(args.settings) if args.settings else root / SETTINGS_PATH


def find_root(chosen_root):
    if chosen_root:
        return Path(chosen_root).resolve()
    for folder in Path(__file__).resolve().parents:
        if (folder / SETTINGS_PATH).is_file():
            return folder
    raise SettingsError(f"no folder above {Path(__file__).resolve()} holds {SETTINGS_PATH}")


def read_settings(settings_file):
    try:
        return json.loads(settings_file.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise SettingsError(f"cannot read {settings_file}: {error}")


def read_decisions_setting(settings_file):
    settings = read_settings(settings_file)
    value = settings.get(RECORDS_KEY, {}).get(DECISIONS_KEY)
    if not isinstance(value, str) or not value:
        raise SettingsError(f"{settings_file} has no {RECORDS_KEY}.{DECISIONS_KEY} path")
    return value
