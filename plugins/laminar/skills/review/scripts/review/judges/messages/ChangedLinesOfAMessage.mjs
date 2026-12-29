import { groupIntoSpans } from "../../../code/index.mjs";
import { CHANGED_LINES_OF_THE_FILES } from "../../../enrichments/declarations/ChangedLinesOfTheFiles.mjs";

// A listed file or folder has no line of its own, so its place holds this line.
export const LINE_OF_A_LISTED_FILE = 0;

const NO_CHANGED_LINE = "none";

const formatSpanOfLines = ([from, to]) => (from === to ? `${from}` : `${from}-${to}`);

const joinChangedAndRemoved = (changed, removed) => {
  const words = changed.length > 0 ? changed.join(", ") : NO_CHANGED_LINE;
  return removed.length > 0 ? `${words} · removed after ${removed.join(", ")}` : words;
};

const compareWithTheOwnSourceFirst = ownSource => (left, right) => (left === ownSource ? -1 : right === ownSource ? 1 : 0);

const listDifferentLines = places => [...new Set(places.map(({ fromLine }) => fromLine))];

// Which of the lines that a message shows are changed lines.
export class ChangedLinesOfAMessage {
  #fileBySourceMap;

  constructor(enrichments) {
    const enrichment = enrichments.findEnrichmentOfTheRun(CHANGED_LINES_OF_THE_FILES);
    this.#fileBySourceMap = new Map((enrichment?.items.listByRole("file") ?? []).map(file => [file.place.source, file]));
  }

  formatLine(ownSource, places) {
    return `Changed lines: ${this.formatWords(ownSource, places)}`;
  }

  formatWords(ownSource, places) {
    const placesBySourceMap = Map.groupBy(places, ({ source }) => source);
    const sources = [...placesBySourceMap.keys()].sort(compareWithTheOwnSourceFirst(ownSource));
    const listShownLines = source => listDifferentLines(placesBySourceMap.get(source));
    const nameTheSource = source => text => (source === ownSource ? text : `${source}:${text}`);
    const changed = sources.flatMap(source => [...this.#listChangedSpans(source, listShownLines(source)).map(nameTheSource(source)), ...this.#listListedFile(source, listShownLines(source))]);
    const removed = sources.flatMap(source => this.#listRemovedLines(source, listShownLines(source)).map(nameTheSource(source)));
    return joinChangedAndRemoved(changed, removed);
  }

  // The words for the lines of 1 file, where the message names the file itself.
  formatLinesOfAFile(source, lines) {
    const listed = lines.includes(LINE_OF_A_LISTED_FILE) && this.touches(source) ? [this.isAdded(source) ? "added" : "listed"] : [];
    return joinChangedAndRemoved([...this.#listChangedSpans(source, lines), ...listed], this.#listRemovedLines(source, lines));
  }

  // A listed folder is touched by a change of any file inside it.
  touches(listed) {
    return [...this.#fileBySourceMap.keys()].some(source => source === listed || source.startsWith(`${listed}/`));
  }

  isAChangedFile(source) {
    return this.#fileBySourceMap.has(source);
  }

  isAdded(source) {
    return this.#fileBySourceMap.get(source)?.items.findByRole("added") !== undefined;
  }

  #listListedFile(source, lines) {
    if (!lines.includes(LINE_OF_A_LISTED_FILE) || !this.touches(source)) return [];
    return [this.isAdded(source) ? `${source} added` : source];
  }

  #listChangedSpans(source, lines) {
    const spans = this.#fileBySourceMap.get(source)?.items.listByRole("changed") ?? [];
    const isChanged = line => spans.some(({ place }) => line >= place.fromLine && line <= place.toLine);
    return groupIntoSpans(lines.filter(line => line !== LINE_OF_A_LISTED_FILE && isChanged(line))).map(formatSpanOfLines);
  }

  #listRemovedLines(source, lines) {
    const shownLines = new Set(lines.filter(line => line !== LINE_OF_A_LISTED_FILE));
    return (this.#fileBySourceMap.get(source)?.items.listByRole("removedAfter") ?? [])
      .map(({ place }) => place.fromLine)
      .filter(line => shownLines.has(line) || shownLines.has(line + 1))
      .map(String);
  }
}
