import { haveACommonLine } from "../../abstractions/StatedTextMatch.mjs";
import { createPartId } from "./StatedParts.mjs";

export const CoverageStatus = Object.freeze({
  ENTERED: "entered",
  READ_AND_NOTHING_FOUND: "read, and nothing found",
  NOT_READ: "not read",
  DROPPED_BY_THE_QUOTED_NAME_CHECK: "dropped by the quoted-name check",
  LEFT_OUT_BY_THE_SCRIPT: "left out by the script",
});

export const COVERAGE_STATUSES = Object.freeze(Object.values(CoverageStatus));

export const COVERAGE_VERSION = 3;

export const COVERAGE_JSON_FILE = "coverage.json";

export const COVERAGE_MARKDOWN_FILE = "coverage.md";

const FIELDS_THAT_DROP_THE_ABSTRACTION = Object.freeze(["name", "enclosingAbstraction"]);

const REASON_BY_LEFT_OUT_REASON_MAP = new Map([
  ["front matter", "the front matter holds data for tools, and a reader of the document does not read it as text"],
  ["comment", "an HTML comment is not shown to a reader of the document"],
  ["table separator", "the separator row of a table holds no words"],
  ["table of contents", "the items of the list only link to headings of the document, so the list is navigation"],
  ["title of a skill", "the first heading of a skill or of an agent file names it again, and the front matter gives its name"],
  ["name or description in the front matter", "the name and the description of a skill or of an agent file are read from its front matter"],
  ["other front matter of a skill", "these lines of the front matter of a skill or of an agent file hold data for tools, beside its name and description"],
]);

const REASONS_OF_LINES_THAT_AN_ABSTRACTION_MAY_CITE = Object.freeze(["title of a skill", "name or description in the front matter"]);

const NO_ENTRY = "None.";

const listPlacesCitedByTheAbstraction = abstraction => (abstraction.name === "" ? [] : [abstraction.namePlace, ...abstraction.places]);

const formatTableCell = text => String(text ?? "").replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

const formatTableRow = cells => `| ${cells.map(formatTableCell).join(" | ")} |`;

const formatLines = place => `${place.fromLine}-${place.toLine}`;

const formatLinesOfTheUnread = ({ fromLine, toLine = fromLine }) => (fromLine === undefined ? "" : formatLines({ fromLine, toLine }));

const holdsALineOfThePart = ({ fromLine, toLine = fromLine }, place) => fromLine !== undefined && fromLine <= place.toLine && place.fromLine <= toLine;

const formatCodeList = texts => texts.map(text => `\`${text}\``).join(", ");

function formatTable(headerCells, bodyCellLists) {
  if (bodyCellLists.length === 0) return [NO_ENTRY];
  return [formatTableRow(headerCells), `|${headerCells.map(() => "---").join("|")}|`, ...bodyCellLists.map(formatTableRow)];
}

function createEntryOfTheLinesLeftOut(linesLeftOut) {
  const { reason, place } = linesLeftOut;
  return {
    part: { partId: createPartId(place.source, place.fromLine, reason), form: reason, place },
    status: CoverageStatus.LEFT_OUT_BY_THE_SCRIPT,
    abstractionIds: [],
    reason: REASON_BY_LEFT_OUT_REASON_MAP.get(reason) ?? reason,
  };
}

export class CoverageReport {
  constructor(statedParts, keptAbstractions, failedSpans, unresolvedRelations, linesLeftOutByTheScript = [], unreadEntries = []) {
    this.statedParts = statedParts;
    this.keptAbstractions = keptAbstractions;
    this.failedSpans = failedSpans;
    this.unresolvedRelations = unresolvedRelations;
    this.linesLeftOutByTheScript = linesLeftOutByTheScript;
    this.unreadEntries = [...unreadEntries].sort((first, second) => (first.fromLine ?? 0) - (second.fromLine ?? 0));
    this.droppedAbstractions = failedSpans.filter(failed => FIELDS_THAT_DROP_THE_ABSTRACTION.includes(failed.field));
  }

  listCoverageEntries() {
    const entries = [...this.statedParts.map(part => this.createEntryOfTheStatedPart(part)), ...this.linesLeftOutByTheScript.map(linesLeftOut => this.createEntryOfTheLinesBesideTheParts(linesLeftOut))];
    return entries.sort((first, second) => first.part.place.fromLine - second.part.place.fromLine);
  }

  countPartsByStatus() {
    const countsByStatusMap = new Map(COVERAGE_STATUSES.map(status => [status, 0]));
    for (const entry of this.listCoverageEntries()) countsByStatusMap.set(entry.status, countsByStatusMap.get(entry.status) + 1);
    return countsByStatusMap;
  }

  createCoverageJson() {
    return {
      version: COVERAGE_VERSION,
      countsByStatus: Object.fromEntries(this.countPartsByStatus()),
      entries: this.listCoverageEntries(),
      notRead: this.unreadEntries,
      failedSpans: this.failedSpans,
      unresolvedRelations: this.unresolvedRelations,
    };
  }

  formatCoverageMarkdown() {
    const statusRows = [...this.countPartsByStatus()].map(([status, count]) => [status, count]);
    const entryRows = this.listCoverageEntries().map(entry => [entry.part.partId, entry.part.form, formatLines(entry.part.place), entry.status, formatCodeList(entry.abstractionIds), entry.reason]);
    const notReadRows = this.unreadEntries.map(unread => [formatLinesOfTheUnread(unread), unread.form, unread.reason]);
    const droppedSpanRows = this.failedSpans.map(failed => [`\`${failed.abstractionId}\``, failed.field, failed.reason]);
    const unresolvedRows = this.unresolvedRelations.map(unresolved => [unresolved.text, unresolved.name, unresolved.reason]);
    return [
      "# Coverage report",
      "",
      ...formatTable(["Status", "Parts"], statusRows),
      "",
      "## Stated parts",
      "",
      ...formatTable(["Part", "Form", "Lines", "Status", "Abstractions", "Reason"], entryRows),
      "",
      "## Not read",
      "",
      ...formatTable(["Lines", "Form", "Reason"], notReadRows),
      "",
      "## Spans dropped by the quoted-name check",
      "",
      ...formatTable(["Abstraction", "Field", "Reason"], droppedSpanRows),
      "",
      "## Relations dropped with an end that has no abstraction",
      "",
      ...formatTable(["Relation text", "End name", "Reason"], unresolvedRows),
      "",
    ].join("\n");
  }

  createEntryOfTheLinesBesideTheParts(linesLeftOut) {
    const entry = createEntryOfTheLinesLeftOut(linesLeftOut);
    if (!REASONS_OF_LINES_THAT_AN_ABSTRACTION_MAY_CITE.includes(linesLeftOut.reason)) return entry;

    const entryOfTheCitedLines = this.createEntryOfTheStatedPart(entry.part);
    return entryOfTheCitedLines.status === CoverageStatus.ENTERED ? entryOfTheCitedLines : entry;
  }

  createEntryOfTheStatedPart(part) {
    const abstractionIds = this.keptAbstractions.filter(abstraction => listPlacesCitedByTheAbstraction(abstraction).some(place => haveACommonLine(place, part.place))).map(abstraction => abstraction.id);
    if (abstractionIds.length) return { part, status: CoverageStatus.ENTERED, abstractionIds };
    const droppedAbstractions = this.droppedAbstractions.filter(failed => (failed.places ?? []).some(place => haveACommonLine(place, part.place)));
    if (droppedAbstractions.length) {
      return { part, status: CoverageStatus.DROPPED_BY_THE_QUOTED_NAME_CHECK, abstractionIds: [], reason: droppedAbstractions.map(failed => failed.reason).join("; ") };
    }
    const unreadEntriesOfThePart = this.unreadEntries.filter(unread => holdsALineOfThePart(unread, part.place));
    if (unreadEntriesOfThePart.length) {
      return { part, status: CoverageStatus.NOT_READ, abstractionIds: [], reason: [...new Set(unreadEntriesOfThePart.map(unread => unread.reason))].join("; ") };
    }
    return { part, status: CoverageStatus.READ_AND_NOTHING_FOUND, abstractionIds: [] };
  }
}

export class CodeRunCoverageReport extends CoverageReport {
  constructor(statedParts, keptAbstractions, failedSpans, skippedAbstractions) {
    super(statedParts, keptAbstractions, failedSpans, []);
    this.skippedAbstractions = skippedAbstractions;
  }

  createCoverageJson() {
    return { ...super.createCoverageJson(), skippedAbstractions: this.skippedAbstractions };
  }

  formatCoverageMarkdown() {
    const skippedRows = this.skippedAbstractions.map(skipped => [skipped.path, skipped.name, skipped.reason]);
    return [
      super.formatCoverageMarkdown(),
      "## Abstractions that the small questions leave out",
      "",
      ...formatTable(["Path", "Name", "Reason"], skippedRows),
      "",
    ].join("\n");
  }
}
