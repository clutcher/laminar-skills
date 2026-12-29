import path from "node:path";
import { ADVISORY, BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { examplesLineIndexesOf, frontmatterLineCount, linesOf, rulesSectionLineIndexes } from "../text/MarkdownLines.mjs";
import { checkedQuotedSpansOf } from "../text/QuotedSpans.mjs";
import { readCheckDeclarationsOfTheFolder } from "../records/CheckDeclarationsOfTheFolder.mjs";
import { GuideSource } from "../../../../../plugins/laminar/skills/review/scripts/checks/CheckFolder.mjs";

const BOOK_BULLET_PATTERN = /^\s*- Book \(/;

export const quotesCheck = {
  name: "quotes",
  classes: {
    "book-quote-not-in-manuscript": DEFECT,
    "quote-not-in-manuscript": ADVISORY,
    "question-not-in-manuscript": DEFECT,
    "book-guide-not-in-manuscript": DEFECT,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    if (!config.book.found) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}`);
      return;
    }

    const proseFiles = files.textFilesIn(config.shipped.prose, config.shipped.notShipped);
    const checkFiles = files.textFilesIn([`${config.bodyForm.checksFolder}/**/*.mjs`], config.shipped.notShipped);

    if (proseFiles.length === 0 && checkFiles.length === 0) {
      return;
    }

    const manuscript = new ManuscriptText(config.book.manuscriptFolder);
    recorder.countFilesRead(proseFiles.length + checkFiles.length);

    if (checkFiles.length > 0) {
      reportDeclarationsOutOfTheManuscript(checkFiles, config, manuscript, recorder);
    }

    for (const file of proseFiles) {
      const lines = linesOf(file.text);
      const isBookAttributed = bookAttributionOf(file.path, lines, config.scopes);
      const proseStart = frontmatterLineCount(lines);
      const examplesLineIndexes = examplesLineIndexesOf(lines);

      lines.forEach((line, index) => {
        if (index < proseStart || examplesLineIndexes.has(index)) {
          return;
        }

        for (const span of checkedQuotedSpansOf(line, config.limits.quoteMinimumWords, config.quoteMarks)) {
          if (manuscript.holdsOnOneLine(span)) {
            continue;
          }

          if (isBookAttributed(index)) {
            recorder.add(placeOf(file.path, index + 1), "book-quote-not-in-manuscript", `"${span}" is not on any line of the manuscript`);
          } else if (!isLabelledAsTheReviewsOwn(line, span)) {
            recorder.add(placeOf(file.path, index + 1), "quote-not-in-manuscript", `"${span}" is not on any line of the manuscript`);
          }
        }
      });
    }
  },
};

function isLabelledAsTheReviewsOwn(line, span) {
  return line.includes(`"${span}" (${GuideSource.THE_REVIEWS_OWN})`);
}

function reportDeclarationsOutOfTheManuscript(checkFiles, config, manuscript, recorder) {
  const checksFolder = path.join(config.repositoryRoot, config.bodyForm.checksFolder);
  const { declarations, stopReason } = readCheckDeclarationsOfTheFolder(checksFolder);

  if (stopReason !== undefined) {
    recorder.skip(`the check declarations do not read: ${stopReason}`);
    return;
  }

  const pathOf = (checkFile) => path.relative(config.repositoryRoot, checkFile).split(path.sep).join("/");

  for (const file of checkFiles) {
    const declarationsOfTheFile = declarations.filter((declaration) => pathOf(declaration.checkFile) === file.path);
    const lines = linesOf(file.text);

    reportAQuestionOutOfTheManuscript(declarationsOfTheFile, file.path, lines, manuscript, recorder);
    declarationsOfTheFile.forEach((declaration) => reportAGuideOutOfTheManuscript(declaration, file.path, lines, manuscript, recorder));
  }
}

function reportAQuestionOutOfTheManuscript([declaration], filePath, lines, manuscript, recorder) {
  if (declaration === undefined || declaration.questionSource !== GuideSource.BOOK || manuscript.holdsOnOneLine(declaration.question)) {
    return;
  }

  recorder.add(placeOf(filePath, findLineNumberOfTheText(lines, declaration.question)), "question-not-in-manuscript", `the question "${declaration.question}" of ${declaration.failure} is labelled book and is not on any line of the manuscript`);
}

function reportAGuideOutOfTheManuscript(declaration, filePath, lines, manuscript, recorder) {
  if (declaration.guideSource !== GuideSource.BOOK || manuscript.holdsOnOneLine(declaration.guide)) {
    return;
  }

  recorder.add(placeOf(filePath, findLineNumberOfTheText(lines, declaration.guide)), "book-guide-not-in-manuscript", `the guide "${declaration.guide}" of ${declaration.checkId} is labelled book and is not on any line of the manuscript`);
}

function findLineNumberOfTheText(lines, text) {
  const lineIndex = lines.findIndex((line) => line.includes(JSON.stringify(text)));

  return lineIndex === -1 ? 1 : lineIndex + 1;
}

function bookAttributionOf(relativePath, lines, scopes) {
  if (isInScope(relativePath, scopes.questionAgents)) {
    return () => true;
  }

  const rulesSectionIndexes = isInScope(relativePath, scopes.agentBodies) ? rulesSectionLineIndexes(lines) : new Set();
  const holdsBookBullets = isInScope(relativePath, scopes.bookBullets);

  return (lineIndex) => rulesSectionIndexes.has(lineIndex) || (holdsBookBullets && BOOK_BULLET_PATTERN.test(lines[lineIndex]));
}
