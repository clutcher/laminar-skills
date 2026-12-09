import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const REPOSITORY_ROOT = findRepositoryRoot(import.meta.dirname);
const BOOK_SOURCE_PATTERN = /\|\s*book: ([^|(]+?)(?: \([^|]*\))?\s*\|/g;
const SLICE_ENTRIES_NEEDING_A_SETTING = ["mechanism"];

test("should list in the shared settings each book entry that a vocabulary row names and no shipped file uses", () => {
  const config = readMaintainerSettings({ repositoryRoot: REPOSITORY_ROOT });
  const alwaysInTheSlice = new Set(config.vocabulary.entriesAlwaysInTheSlice);
  const vocabularyText = fs.readFileSync(path.join(REPOSITORY_ROOT, config.vocabulary.file), "utf8");
  const namedSources = [...vocabularyText.matchAll(BOOK_SOURCE_PATTERN)].map((match) => match[1].trim());

  for (const entry of SLICE_ENTRIES_NEEDING_A_SETTING) {
    assert.ok(namedSources.includes(entry), `the vocabulary no longer names the book entry ${entry}; drop it from this test`);
    assert.ok(alwaysInTheSlice.has(entry), `${entry} is named by a vocabulary row and used by no shipped file, so a clone builds a slice without it`);
  }
});
