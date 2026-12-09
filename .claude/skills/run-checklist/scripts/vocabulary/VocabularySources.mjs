import fs from "node:fs";
import path from "node:path";
import { glossaryEntriesOf } from "../glossary/GlossaryEntries.mjs";

export function sliceFileOf(config) {
  return path.join(config.repositoryRoot, config.vocabulary.bookSlice);
}

export function vocabularyFileOf(config) {
  return path.join(config.repositoryRoot, config.vocabulary.file);
}

export function sliceEntriesOf(config) {
  const sliceFile = sliceFileOf(config);

  return fs.existsSync(sliceFile) ? glossaryEntriesOf(fs.readFileSync(sliceFile, "utf8"), config.vocabulary.headwordOverrides) : [];
}

export function bookGlossaryEntriesOf(config) {
  if (!config.book.found || !fs.existsSync(config.book.glossaryFile)) {
    return null;
  }

  return glossaryEntriesOf(fs.readFileSync(config.book.glossaryFile, "utf8"), config.vocabulary.headwordOverrides);
}

export function glossaryTextOf(config) {
  if (config.book.found && fs.existsSync(config.book.glossaryFile)) {
    return fs.readFileSync(config.book.glossaryFile, "utf8");
  }

  const sliceFile = sliceFileOf(config);

  return fs.existsSync(sliceFile) ? fs.readFileSync(sliceFile, "utf8") : "";
}
