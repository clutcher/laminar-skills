import fs from "node:fs";
import path from "node:path";
import { BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { bodySectionsOf, rulesSectionOf, subsectionsOf } from "../text/AgentBody.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { quotedSpansOf } from "../text/QuotedSpans.mjs";
import { sliceEntriesOf, vocabularyFileOf } from "../vocabulary/VocabularySources.mjs";
import { readVocabulary } from "../vocabulary/VocabularyTable.mjs";

const WORD_END = ":";
const ENTRY_MARK = "- ";
const ANY_QUOTED_SPAN = /"[^"]*"/g;
const ONLY_PUNCTUATION = /^[\s.,;:]*$/;
const SINGLE_WORD_SPAN = 1;

export const wordsEntriesCheck = {
  name: "words-entries",
  classes: {
    "words-entry-unknown-word": DEFECT,
    "words-entry-read-differently": DEFECT,
    "words-entry-not-its-vocabulary-row": DEFECT,
    "words-entry-not-in-the-book": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    if (!config.book.found) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}`);
      return;
    }

    const checkedBodies = files.textFilesIn(config.scopes.rulesBodies, config.shipped.notShipped);

    if (checkedBodies.length === 0) {
      return;
    }

    const ownMeaningsByWord = ownMeaningsByWordOf(config);
    const sliceHeadwords = sliceHeadwordsOf(config);
    const manuscript = new ManuscriptText(config.book.manuscriptFolder);
    const entriesOfEveryBody = everyRulesBodyOf(config, files).flatMap((body) => wordsEntriesOf(body, config.bodyForm));
    recorder.countFilesRead(checkedBodies.length);

    for (const entry of entriesOfEveryBody.filter((wordsEntry) => checkedBodies.some((body) => body.path === wordsEntry.path))) {
      const place = placeOf(entry.path, entry.lineNumber);
      const ownMeaning = ownMeaningsByWord.get(entry.word.toLowerCase());

      if (ownMeaning !== undefined) {
        reportEntryOfAnOwnRow(entry, ownMeaning, place, recorder);
      } else if (isASliceHeadwordOrItsCompound(entry.word, sliceHeadwords, config.bodyForm.wordHeadSeparators)) {
        reportEntryOfTheBook(entry, manuscript, place, recorder);
      } else {
        recorder.add(place, "words-entry-unknown-word", `the Words entry "${entry.word}" names no word of a row of the review's own and no headword of the book slice`);
      }

      const differentReadings = entriesOfEveryBody.filter((other) => other.word === entry.word && other.text !== entry.text);

      if (differentReadings.length > 0) {
        recorder.add(place, "words-entry-read-differently", `the Words entry "${entry.word}" reads differently in ${[...new Set(differentReadings.map((other) => other.path))].join(", ")}`);
      }
    }
  },
};

function ownMeaningsByWordOf(config) {
  const vocabularyFile = vocabularyFileOf(config);
  const vocabularyRows = fs.existsSync(vocabularyFile) ? readVocabulary(vocabularyFile).rows : [];
  const ownRows = vocabularyRows.filter((row) => row.source?.kind === "own");

  return new Map(ownRows.flatMap((row) => row.words.map((word) => [word.toLowerCase(), row.meaning])));
}

function sliceHeadwordsOf(config) {
  return new Set(sliceEntriesOf(config).flatMap((entry) => entry.headwords.map((headword) => headword.toLowerCase())));
}

function reportEntryOfAnOwnRow(entry, ownMeaning, place, recorder) {
  if (entry.definition !== ownMeaning) {
    recorder.add(place, "words-entry-not-its-vocabulary-row", `the Words entry "${entry.word}" is not the text of its row of the review's own in the vocabulary`);
  }
}

function reportEntryOfTheBook(entry, manuscript, place, recorder) {
  const quotedSpans = quotedSpansOf(entry.definition, SINGLE_WORD_SPAN);
  const wordsOutsideTheQuotes = entry.definition.replace(ANY_QUOTED_SPAN, "");

  if (quotedSpans.length === 0 || !ONLY_PUNCTUATION.test(wordsOutsideTheQuotes)) {
    recorder.add(place, "words-entry-not-in-the-book", `the Words entry "${entry.word}" is not only quoted sentences of the book`);
    return;
  }

  for (const span of quotedSpans.filter((quotedSpan) => !manuscript.holdsOnOneLine(quotedSpan))) {
    recorder.add(place, "words-entry-not-in-the-book", `the Words entry "${entry.word}" quotes "${span}", which is not on any line of the manuscript`);
  }
}

function everyRulesBodyOf(config, files) {
  const topFolder = config.scopes.rulesBodies[0].split("/")[0];
  const topFolderPath = path.join(config.repositoryRoot, topFolder);

  if (!fs.existsSync(topFolderPath)) {
    return [];
  }

  return fs.readdirSync(topFolderPath, { recursive: true })
    .map((relativeToTopFolder) => path.posix.join(topFolder, relativeToTopFolder.split(path.sep).join("/")))
    .filter((relativePath) => isInScope(relativePath, config.scopes.rulesBodies, config.shipped.notShipped))
    .map((relativePath) => ({ path: relativePath, text: files.candidatePaths.includes(relativePath) ? files.textOf(relativePath) : fs.readFileSync(path.join(config.repositoryRoot, relativePath), "utf8") }))
    .filter((body) => body.text !== null);
}

function wordsEntriesOf(body, bodyForm) {
  const rulesSection = rulesSectionOf(bodySectionsOf(body.text), bodyForm.rulesHeadingEnding);
  const wordsSubsection = subsectionsOf(rulesSection).find((subsection) => subsection.heading === bodyForm.wordsSubsection);

  return (wordsSubsection?.entries ?? []).map((entry) => {
    const wordEnd = entry.text.indexOf(WORD_END);

    return {
      path: body.path,
      lineNumber: entry.lineNumber,
      text: entry.text,
      word: entry.text.slice(ENTRY_MARK.length, wordEnd),
      definition: entry.text.slice(wordEnd + 1).trim(),
    };
  });
}

function isASliceHeadwordOrItsCompound(word, sliceHeadwords, headSeparators) {
  const lowerWord = word.toLowerCase();
  const heads = headSeparators.map((separator) => lowerWord.split(separator)[0]);

  return [lowerWord, ...heads].some((candidate) => sliceHeadwords.has(candidate));
}
