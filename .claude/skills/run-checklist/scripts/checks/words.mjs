import fs from "node:fs";
import { ADVISORY, BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { readBookTerms } from "../glossary/BookTerms.mjs";
import { glossaryEntriesOf } from "../glossary/GlossaryEntries.mjs";
import { glossaryRulingsOf } from "../glossary/GlossaryRulings.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { codeSpanTextsOf, proseLinesOf } from "../text/ProseLines.mjs";
import { glossaryTextOf, vocabularyFileOf } from "../vocabulary/VocabularySources.mjs";
import { readVocabulary } from "../vocabulary/VocabularyTable.mjs";
import { BookTermWords } from "../words/BookTermWords.mjs";
import { CompoundWords } from "../words/CompoundWords.mjs";
import { GlossaryDiscipline, codeWordsOf } from "../words/GlossaryDiscipline.mjs";
import { LongSentences } from "../words/LongSentences.mjs";
import { PlainWords } from "../words/PlainWords.mjs";
import { RetiredVocabularyWords } from "../words/RetiredVocabularyWords.mjs";

const CLAUSE_END = /[.;:!?,]/g;

export const wordsCheck = {
  name: "words",
  classes: {
    "retired-word": DEFECT,
    "bare-compound-word": DEFECT,
    "bare-whole-word": DEFECT,
    "retired-word-in-whole-scope": DEFECT,
    "glossary-retired-wording": DEFECT,
    "bare-level": DEFECT,
    "level-of-detail": DEFECT,
    "bare-construct": DEFECT,
    "mechanism-spelling": DEFECT,
    "word-sense": ADVISORY,
    "coined-compound": ADVISORY,
    "plain-word": ADVISORY,
    "number-as-word": ADVISORY,
    "long-sentence": ADVISORY,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    const shippedProseFiles = markdownFilesIn(files, [...config.shipped.prose, ...config.scopes.evalReadmes], config.shipped.notShipped);
    const wholeScopeFiles = markdownFilesIn(files, config.words.wholeScopes, config.words.wholeScopesLeftOut);
    const shippedProsePaths = new Set(shippedProseFiles.map((file) => file.path));
    const wholeScopePaths = new Set(wholeScopeFiles.map((file) => file.path));
    const proseFiles = [...shippedProseFiles, ...wholeScopeFiles.filter((file) => !shippedProsePaths.has(file.path))];

    if (proseFiles.length === 0) {
      return;
    }

    if (!config.book.found) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}; the classes word-sense and coined-compound did not run, every quoted span was left out, and the glossary rulings came from the book slice`);
    }

    const { lineFinders, wholeScopeRetiredWords, compoundWords } = findersOf(config);
    const isBookQuote = bookQuoteTestOf(config);
    const prohibitionExpression = new RegExp(config.words.prohibitionPatterns.join("|"), "gi");
    const longSentences = files.mode === "file" ? new LongSentences({ wordLimit: config.words.sentenceWordLimit, isBookQuote }) : null;
    recorder.countFilesRead(proseFiles.length);

    for (const file of proseFiles) {
      const proseLines = proseLinesOf(file.text, isBookQuote);
      const linesByNumber = new Map(proseLines.map((proseLine) => [proseLine.lineNumber, proseLine]));
      const shippedProseHits = [];
      const wholeScopeHits = [];

      if (shippedProsePaths.has(file.path)) {
        const fileCodeWords = codeWordsOf(codeSpanTextsOf(file.text));
        const lineHits = proseLines.flatMap(({ lineNumber, line, prose }) => withoutDoubleRetiredHits(lineFinders.flatMap((finder) => finder.hitsIn(prose, { fileCodeWords, line })))
          .map((hit) => ({ ...hit, lineNumber })));
        const longSentenceHits = longSentences === null ? [] : longSentences.hitsInNewSentences(file.text, files.headTextOf(file.path));
        shippedProseHits.push(...lineHits, ...compoundWords.hitsInFile(proseLines), ...longSentenceHits);
      }

      if (wholeScopePaths.has(file.path)) {
        const retiredHits = proseLines.flatMap(({ lineNumber, prose }) => wholeScopeRetiredWords.hitsIn(prose).map((hit) => ({ ...hit, lineNumber })));
        wholeScopeHits.push(...retiredHits, ...compoundWords.wholeWordHitsInFile(proseLines));
      }

      const fileHits = [...shippedProseHits, ...wholeScopeHits].sort((first, second) => first.lineNumber - second.lineNumber);

      for (const hit of fileHits.filter((fileHit) => !isNamedByAProhibition(fileHit, linesByNumber.get(fileHit.lineNumber).line, prohibitionExpression))) {
        recorder.add(placeOf(file.path, hit.lineNumber), hit.className, hit.message);
      }
    }
  },
};

function markdownFilesIn(files, includedPatterns, excludedPatterns) {
  return files.textFilesIn(includedPatterns, excludedPatterns).filter((file) => file.path.endsWith(".md"));
}

function isNamedByAProhibition(hit, line, prohibitionExpression) {
  if (wordsCheck.classes[hit.className] !== DEFECT) {
    return false;
  }

  return [...line.matchAll(prohibitionExpression)].some((prohibition) => {
    const clauseStart = Math.max(...[...line.slice(0, prohibition.index).matchAll(CLAUSE_END)].map((end) => end.index + 1), 0);
    const clauseEndOffset = line.slice(prohibition.index).search(CLAUSE_END);
    const clauseEnd = clauseEndOffset === -1 ? line.length : prohibition.index + clauseEndOffset;

    return hit.from >= clauseStart && hit.from < clauseEnd;
  });
}

function withoutDoubleRetiredHits(hits) {
  const glossaryRetiredWordings = hits.filter((hit) => hit.className === "glossary-retired-wording").map((hit) => hit.text);

  return hits.filter((hit) => hit.className !== "retired-word" || !glossaryRetiredWordings.includes(hit.text.toLowerCase()));
}

function findersOf(config) {
  const glossaryText = glossaryTextOf(config);
  const vocabularyFile = vocabularyFileOf(config);
  const vocabularyRows = fs.existsSync(vocabularyFile) ? readVocabulary(vocabularyFile).rows : [];
  const glossaryHeadwords = glossaryEntriesOf(glossaryText, config.vocabulary.headwordOverrides).flatMap((entry) => entry.headwords);
  const bookTerms = readBookTerms(config.book.found ? config.book.settingsFile : null);

  return {
    lineFinders: [
      RetiredVocabularyWords.forEveryProseFile(vocabularyRows),
      new GlossaryDiscipline({ glossaryRulings: glossaryRulingsOf(glossaryText), wordSettings: config.words }),
      new BookTermWords({ bookTerms, wordSettings: config.words }),
      new PlainWords({ wordSettings: config.words, glossaryHeadwords }),
    ],
    wholeScopeRetiredWords: RetiredVocabularyWords.forWholeScopes(vocabularyRows),
    compoundWords: new CompoundWords(vocabularyRows),
  };
}

function bookQuoteTestOf(config) {
  if (!config.book.found) {
    return () => true;
  }

  const manuscript = new ManuscriptText(config.book.manuscriptFolder);

  return (quotedText) => manuscript.holdsOnOneLine(quotedText);
}
