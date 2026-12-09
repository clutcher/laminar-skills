import fs from "node:fs";
import path from "node:path";
import { DEFECT } from "../report/CheckReport.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { bookGlossaryEntriesOf, sliceEntriesOf, sliceFileOf, vocabularyFileOf } from "../vocabulary/VocabularySources.mjs";
import { readVocabulary } from "../vocabulary/VocabularyTable.mjs";

export const vocabularyConsistencyCheck = {
  name: "vocabulary-consistency",
  classes: {
    "malformed-vocabulary-row": DEFECT,
    "book-row-outside-the-slice": DEFECT,
    "own-row-takes-a-glossary-headword": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const vocabularyFile = vocabularyFileOf(config);
    const vocabularyPath = path.relative(config.repositoryRoot, vocabularyFile);

    if (files.mode === "file" && !concernsTheVocabulary(files.candidatePaths, config)) {
      return;
    }

    if (!fs.existsSync(vocabularyFile)) {
      recorder.skip(`no vocabulary at ${vocabularyPath}`);
      return;
    }

    const vocabulary = readVocabulary(vocabularyFile);
    recorder.countFilesRead(1);

    reportMalformedRows(vocabulary, vocabularyPath, recorder);

    if (fs.existsSync(sliceFileOf(config))) {
      reportBookRowsOutsideTheSlice(vocabulary.rows, sliceEntriesOf(config), vocabularyPath, recorder);
    } else {
      recorder.skip(`no book slice at ${config.vocabulary.bookSlice}, so the book rows of the vocabulary were not compared with it; build it with the setup skill after book.root is set`);
    }

    reportOwnRowsOnGlossaryHeadwords(vocabulary.rows, bookGlossaryEntriesOf(config) ?? sliceEntriesOf(config), vocabularyPath, recorder);
  },
};

function concernsTheVocabulary(candidatePaths, config) {
  const vocabularyPaths = [config.vocabulary.file, config.vocabulary.bookSlice, config.vocabulary.retiredWordsTest];

  return candidatePaths.some((candidatePath) => vocabularyPaths.includes(candidatePath));
}

function reportMalformedRows(vocabulary, vocabularyPath, recorder) {
  for (const { lineNumber, problem } of vocabulary.tableProblems) {
    recorder.add(placeOf(vocabularyPath, lineNumber), "malformed-vocabulary-row", problem);
  }

  for (const row of vocabulary.rows) {
    for (const problem of row.problems) {
      recorder.add(placeOf(vocabularyPath, row.lineNumber), "malformed-vocabulary-row", problem);
    }
  }
}

function reportBookRowsOutsideTheSlice(rows, sliceEntries, vocabularyPath, recorder) {
  const sliceTerms = new Set(sliceEntries.map((entry) => entry.term));

  for (const row of rows.filter((candidateRow) => candidateRow.source?.kind === "book")) {
    for (const heading of row.source.headings.filter((sourceHeading) => !sliceTerms.has(sourceHeading))) {
      recorder.add(placeOf(vocabularyPath, row.lineNumber), "book-row-outside-the-slice", `the source "${heading}" names no entry of the book slice`);
    }
  }
}

function reportOwnRowsOnGlossaryHeadwords(rows, glossaryEntries, vocabularyPath, recorder) {
  const entryTermsByHeadword = new Map(glossaryEntries.flatMap((entry) => entry.headwords.map((headword) => [headword.toLowerCase(), entry.term])));

  for (const row of rows.filter((candidateRow) => candidateRow.source?.kind === "own")) {
    for (const word of row.words.filter((ownWord) => entryTermsByHeadword.has(ownWord.toLowerCase()))) {
      recorder.add(placeOf(vocabularyPath, row.lineNumber), "own-row-takes-a-glossary-headword", `"${word}" is a headword of the glossary entry "${entryTermsByHeadword.get(word.toLowerCase())}"; give the row that source, or take another word`);
    }
  }
}
