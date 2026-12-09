import { ADVISORY, BOOK_NOT_FOUND, DEFECT } from "../report/CheckReport.mjs";
import { isInScope } from "../files/PathPatterns.mjs";
import { placeOf } from "../text/LineSearch.mjs";
import { ManuscriptText } from "../text/ManuscriptText.mjs";
import { frontmatterLineCount, linesOf, rulesSectionLineIndexes } from "../text/MarkdownLines.mjs";
import { checkedQuotedSpansOf } from "../text/QuotedSpans.mjs";

const BOOK_BULLET_PATTERN = /^\s*- Book \(/;

export const quotesCheck = {
  name: "quotes",
  classes: {
    "book-quote-not-in-manuscript": DEFECT,
    "quote-not-in-manuscript": ADVISORY,
  },
  modes: ["file", "staged", "all"],

  run({ config, files }, recorder) {
    if (!config.book.found) {
      recorder.skip(`${BOOK_NOT_FOUND}: ${config.book.reason}`);
      return;
    }

    const proseFiles = files.textFilesIn(config.shipped.prose, config.shipped.notShipped);

    if (proseFiles.length === 0) {
      return;
    }

    const manuscript = new ManuscriptText(config.book.manuscriptFolder);
    recorder.countFilesRead(proseFiles.length);

    for (const file of proseFiles) {
      const lines = linesOf(file.text);
      const isBookAttributed = bookAttributionOf(file.path, lines, config.scopes);
      const proseStart = frontmatterLineCount(lines);

      lines.forEach((line, index) => {
        if (index < proseStart) {
          return;
        }

        for (const span of checkedQuotedSpansOf(line, config.limits.quoteMinimumWords, config.quoteMarks)) {
          if (!manuscript.holdsOnOneLine(span)) {
            const className = isBookAttributed(index) ? "book-quote-not-in-manuscript" : "quote-not-in-manuscript";
            recorder.add(placeOf(file.path, index + 1), className, `"${span}" is not on any line of the manuscript`);
          }
        }
      });
    }
  },
};

function bookAttributionOf(relativePath, lines, scopes) {
  const rulesSectionIndexes = isInScope(relativePath, scopes.agentBodies) ? rulesSectionLineIndexes(lines) : new Set();
  const holdsBookBullets = isInScope(relativePath, scopes.bookBullets);

  return (lineIndex) => rulesSectionIndexes.has(lineIndex) || (holdsBookBullets && BOOK_BULLET_PATTERN.test(lines[lineIndex]));
}
