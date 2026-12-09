#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { shippedWordSourcesOf } from "../../run-checklist/scripts/files/ShippedWordSources.mjs";
import { RepositoryFiles } from "../../run-checklist/scripts/files/RepositoryFiles.mjs";
import { glossaryEntriesOf } from "../../run-checklist/scripts/glossary/GlossaryEntries.mjs";
import { firstUseOf } from "../../run-checklist/scripts/glossary/GlossaryUse.mjs";
import { SLICE_HEADER, getSliceBodyText } from "../../run-checklist/scripts/glossary/SliceEntries.mjs";

const toolFolder = path.dirname(fileURLToPath(import.meta.url));
const { values: options } = parseArgs({
  options: {
    root: { type: "string", default: findRepositoryRoot(toolFolder) },
    settings: { type: "string" },
    glossary: { type: "string" },
  },
});

const repositoryRoot = path.resolve(options.root);
const config = readMaintainerSettings({ repositoryRoot, sharedSettingsFile: options.settings && path.resolve(options.settings) });

const glossaryFile = options.glossary ? path.resolve(options.glossary) : getBookGlossaryFile(config);

if (!glossaryFile || !fs.existsSync(glossaryFile)) {
  process.stderr.write(`ERROR  no glossary file was found: ${config.book.found ? `no glossary at ${config.book.glossaryFile}` : config.book.reason}; give --glossary <file>\n`);
  process.exit(2);
}

const entries = glossaryEntriesOf(fs.readFileSync(glossaryFile, "utf8"), config.vocabulary.headwordOverrides);
const sources = shippedWordSourcesOf(RepositoryFiles.forEveryPublishableFile(repositoryRoot), config.shipped);
const entriesAlwaysInTheSlice = new Set(config.vocabulary.entriesAlwaysInTheSlice ?? []);
const usedEntries = entries.filter((entry) => entriesAlwaysInTheSlice.has(entry.term) || firstUseOf(entry, sources));
const leftOutEntries = entries.filter((entry) => !usedEntries.includes(entry));
const sliceFile = path.join(repositoryRoot, config.vocabulary.bookSlice);
const entriesText = getSliceBodyText(entries, usedEntries);

fs.mkdirSync(path.dirname(sliceFile), { recursive: true });

if (!isSliceCurrent(sliceFile, entriesText)) {
  fs.writeFileSync(sliceFile, `${SLICE_HEADER.join("\n")}\n\n${entriesText}\n`);
}

for (const entry of usedEntries) {
  const use = firstUseOf(entry, sources);
  process.stdout.write(`IN   ${entry.term}\t${use ? `${use.path}:${use.line}` : "always in the slice, by the maintainer settings"}\n`);
}

for (const entry of leftOutEntries) {
  process.stdout.write(`OUT  ${entry.term}\n`);
}

process.stdout.write(`TOTAL ${entries.length} entries, ${usedEntries.length} in the slice, ${leftOutEntries.length} left out\n`);

function isSliceCurrent(file, entriesText) {
  if (!fs.existsSync(file)) {
    return false;
  }

  const existingText = fs.readFileSync(file, "utf8");
  const entriesStart = existingText.indexOf("\n\n");

  return entriesStart >= 0 && existingText.slice(entriesStart + 2) === `${entriesText}\n`;
}

function getBookGlossaryFile(settings) {
  return settings.book.found ? settings.book.glossaryFile : null;
}
