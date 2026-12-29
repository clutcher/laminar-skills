import { ReadingBuilder } from "../../reading/Reading.mjs";

export class BlockLines {
  constructor({ lines, firstLine }) {
    this.lines = lines;
    this.firstLine = firstLine;
  }

  createReadingBuilder() {
    return new ReadingBuilder({ lines: this.lines, firstLine: this.firstLine });
  }

  getLineNumber(index) {
    return this.firstLine + index;
  }

  createSpan(fromIndex, toIndex = fromIndex) {
    return { fromLine: this.getLineNumber(fromIndex), toLine: this.getLineNumber(toIndex) };
  }

  createStatedText(text, fromIndex, toIndex = fromIndex) {
    return { text, ...this.createSpan(fromIndex, toIndex) };
  }

  joinLines(fromIndex, toIndex = fromIndex) {
    return this.lines.slice(fromIndex, toIndex + 1).join("\n").trim();
  }

  createStatedTextOfTheLines(fromIndex, toIndex = fromIndex) {
    return this.createStatedText(this.joinLines(fromIndex, toIndex), fromIndex, toIndex);
  }

  createReadingOfAnUnreadBlock(reason) {
    const builder = this.createReadingBuilder();
    builder.addUnreadLines({ ...this.createSpan(0, this.lines.length - 1), reason });
    return builder.createReading();
  }
}
