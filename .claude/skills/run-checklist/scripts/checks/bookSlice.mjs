import fs from "node:fs";
import path from "node:path";
import { ADVISORY, BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { shippedWordSourcesOf } from "../files/ShippedWordSources.mjs";
import { firstUseOf } from "../glossary/GlossaryUse.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { getRetiredWordingsByTerm, getSliceEntryText } from "../glossary/SliceEntries.mjs";
import { bookGlossaryEntriesOf, sliceEntriesOf, sliceFileOf } from "../vocabulary/VocabularySources.mjs";

export const bookSliceCheck = {
  name: "book-slice",
  classes: {
    "slice-entry-changed": DEFECT,
    "slice-entry-gone": DEFECT,
    "glossary-word-outside-the-slice": ADVISORY,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const glossaryEntries = bookGlossaryEntriesOf(config);

    if (!glossaryEntries) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason ?? `no glossary at ${config.book.glossaryFile}`}`);
      return;
    }

    const sliceFile = sliceFileOf(config);

    if (!fs.existsSync(sliceFile)) {
      recorder.skip(`no book slice at ${config.vocabulary.bookSlice}`);
      return;
    }

    const sliceEntries = sliceEntriesOf(config);
    const slicePath = path.relative(config.repositoryRoot, sliceFile);
    const sources = shippedWordSourcesOf(files, config.shipped);
    recorder.countFilesRead(sources.length + 1);

    if (files.mode !== "file") {
      reportSliceDifferences(sliceEntries, glossaryEntries, slicePath, fs.readFileSync(sliceFile, "utf8"), recorder);
    }

    reportGlossaryWordsOutsideTheSlice(sliceEntries, glossaryEntries, sources, recorder);
  },
};

function reportSliceDifferences(sliceEntries, glossaryEntries, slicePath, sliceText, recorder) {
  const glossaryEntriesByTerm = new Map(glossaryEntries.map((entry) => [entry.term, entry]));
  const retiredWordingsByTerm = getRetiredWordingsByTerm(glossaryEntries);
  const sliceLines = sliceText.split("\n");

  for (const sliceEntry of sliceEntries) {
    const glossaryEntry = glossaryEntriesByTerm.get(sliceEntry.term);
    const place = placeOf(slicePath, sliceLines.indexOf(sliceEntry.heading) + 1);

    if (!glossaryEntry) {
      recorder.add(place, "slice-entry-gone", `the book glossary no longer holds the entry "${sliceEntry.term}"; read every use of the word again`);
    } else if (getSliceEntryText(glossaryEntry, retiredWordingsByTerm) !== sliceEntry.text) {
      recorder.add(place, "slice-entry-changed", `the book glossary changed the entry "${sliceEntry.term}"; copy it again and read every use of the word again`);
    }
  }
}

function reportGlossaryWordsOutsideTheSlice(sliceEntries, glossaryEntries, sources, recorder) {
  const sliceTerms = new Set(sliceEntries.map((entry) => entry.term));

  for (const entry of glossaryEntries.filter((glossaryEntry) => !sliceTerms.has(glossaryEntry.term))) {
    const use = firstUseOf(entry, sources);

    if (use) {
      recorder.add(placeOf(use.path, use.line), "glossary-word-outside-the-slice", `the glossary entry "${entry.term}" is not in the book slice, and its word now stands here; add the entry to the slice`);
    }
  }
}
