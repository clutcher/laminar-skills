import fs from "node:fs";
import path from "node:path";
import { quotedPiecesOf, withPlainQuoteMarks } from "./QuotedSpans.mjs";

export class ManuscriptText {
  #joinedLines;

  constructor(manuscriptFolder) {
    this.fileCount = 0;
    this.#joinedLines = withPlainQuoteMarks(this.#readMarkdownFiles(manuscriptFolder).join("\n"));
  }

  #readMarkdownFiles(folder) {
    return fs.readdirSync(folder, { withFileTypes: true, recursive: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
      .map((entry) => path.join(entry.parentPath, entry.name))
      .sort()
      .map((file) => {
        this.fileCount += 1;
        return fs.readFileSync(file, "utf8");
      });
  }

  holdsOnOneLine(span) {
    return quotedPiecesOf(withPlainQuoteMarks(span)).every((piece) => this.#joinedLines.includes(piece));
  }
}
