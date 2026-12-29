import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EVAL_SOURCE, SAMPLE_LINES, SAMPLE_SOURCE, listEvalCaseFolders, readEvalDocumentLines } from "./documentExtractFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));

const THEMATIC_BREAK_PATTERN = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

const { createBlockOfThePart } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/StatedParts.mjs"));

const createSampleOutline = () => new DocumentOutline(".", SAMPLE_SOURCE, [...SAMPLE_LINES]);

const formatPart = part => `${part.form} ${part.place.fromLine}-${part.place.toLine}`;

function listPartIdsLeftToTheText(outline) {
  const ruleLinePartIds = new Set(outline.listPartIdsReadAsRuleLines());
  return outline.listStatedParts().map(part => part.partId).filter(partId => !ruleLinePartIds.has(partId));
}

test("should list each heading, list item at any depth, table row, fenced block and paragraph as a stated part when the outline reads a markdown document", () => {
  // given
  const outline = createSampleOutline();

  // when
  const statedParts = outline.listStatedParts();

  // then
  assert.deepEqual(statedParts.map(formatPart), [
    "heading 5-5",
    "heading 9-9",
    "table row 11-11",
    "table row 13-13",
    "list item 15-15",
    "list item 16-16",
    "list item 17-18",
    "paragraph 20-20",
    "fenced block 22-24",
    "heading 26-26",
    "paragraph 28-29",
  ]);
});

test("should list the front matter, the comment and the table separator row as left out by the script when the document holds them", () => {
  // given
  const outline = createSampleOutline();

  // when
  const linesLeftOut = outline.linesLeftOutByTheScript;

  // then
  assert.deepEqual(linesLeftOut.map(leftOut => `${leftOut.reason} ${leftOut.place.fromLine}-${leftOut.place.toLine}`), ["front matter 1-3", "comment 7-7", "table separator 12-12"]);
});

test("should keep the header row of a table as a stated part when the table has a separator row", () => {
  // given
  const outline = createSampleOutline();

  // when
  const headerRow = outline.listStatedParts().find(part => part.place.fromLine === 11);

  // then
  assert.equal(headerRow.form, "table row");
  assert.equal(headerRow.partId, "design.md:11:table-row");
});

test("should give each stated part the nearest heading above it when the outline places it", () => {
  // given
  const outline = createSampleOutline();

  // when
  const headingsByLineMap = new Map(outline.listStatedParts().map(part => [part.place.fromLine, part.place.heading]));

  // then
  assert.equal(headingsByLineMap.get(5), "Shop design");
  assert.equal(headingsByLineMap.get(13), "Services");
  assert.equal(headingsByLineMap.get(28), "Rules");
});

test("should write the document root named by the title and 1 abstraction per heading when the document has a title", () => {
  // given
  const outline = createSampleOutline();

  // when
  const abstractions = outline.listHeadingAbstractions();

  // then
  assert.deepEqual(abstractions.map(abstraction => [abstraction.id, abstraction.name, abstraction.enclosingAbstractionId ?? null]), [
    ["document:/", "Shop design", null],
    ["document:/services", "Services", "document:/"],
    ["document:/rules", "Rules", "document:/"],
  ]);
  assert.deepEqual(abstractions[1].places, [{ source: SAMPLE_SOURCE, heading: "Services", fromLine: 9, toLine: 9 }]);
  assert.ok(abstractions.every(abstraction => abstraction.limits === undefined));
});

test("should state as the internals of a heading the lines from its first part below it to its last part before the next heading when the heading has parts", () => {
  // given
  const outline = createSampleOutline();

  // when
  const [root, services, rules] = outline.listHeadingAbstractions();

  // then
  assert.equal(root.internals, undefined);
  assert.deepEqual(services.internals.place, { source: SAMPLE_SOURCE, heading: "Services", fromLine: 11, toLine: 24 });
  assert.equal(services.internals.text, SAMPLE_LINES.slice(10, 24).join("\n"));
  assert.deepEqual(rules.internals.place, { source: SAMPLE_SOURCE, heading: "Rules", fromLine: 28, toLine: 29 });
});

test("should cite no line of a part below the heading in the places of a heading abstraction when the heading has internals", () => {
  // given
  const outline = createSampleOutline();

  // when
  const services = outline.listHeadingAbstractions()[1];

  // then
  assert.equal(services.places.length, 1);
  assert.equal(services.places[0].toLine, 9);
});

test("should give the document root an empty name and no cited place and every heading an abstraction when the document has no title", () => {
  // given
  const outline = new DocumentOutline(".", SAMPLE_SOURCE, ["## Orders", "", "An order holds its lines."]);

  // when
  const abstractions = outline.listHeadingAbstractions();

  // then
  assert.deepEqual(abstractions.map(abstraction => [abstraction.id, abstraction.name]), [["document:/", ""], ["document:/orders", "Orders"]]);
  assert.deepEqual(abstractions[0].places, []);
});

test("should write the outline file with the heading abstractions, the stated parts, the text groups and the block readings when it creates the outline json", () => {
  // given
  const outline = createSampleOutline();
  const textGroups = [{ number: 1 }];
  const blockReadings = [{ abstractions: [], relations: [], unread: [] }];

  // when
  const outlineJson = outline.createOutlineJson({ textGroups, blockReadings });

  // then
  assert.equal(outlineJson.version, 4);
  assert.deepEqual(outlineJson.headingAbstractions.map(abstraction => abstraction.id), ["document:/", "document:/services", "document:/rules"]);
  assert.equal(outlineJson.statedParts.length, 11);
  assert.deepEqual([outlineJson.textGroups, outlineJson.blockReadings], [textGroups, blockReadings]);
});

for (const caseFolder of listEvalCaseFolders()) {
  test(`should place every line with words of ${caseFolder} in exactly 1 stated part or in lines left out by the script`, () => {
    // given
    const lines = readEvalDocumentLines(caseFolder);
    const outline = new DocumentOutline(".", EVAL_SOURCE, lines);

    // when
    const ranges = [...outline.listStatedParts(), ...outline.linesLeftOutByTheScript].map(entry => entry.place);

    // then
    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      if (line.trim() === "" || THEMATIC_BREAK_PATTERN.test(line)) return;
      const holders = ranges.filter(range => range.fromLine <= lineNumber && lineNumber <= range.toLine);
      assert.equal(holders.length, 1, `${caseFolder} line ${lineNumber} stands in ${holders.length} stated parts: ${line}`);
    });
  });
}

const createOutlineOfTheLines = lines => new DocumentOutline(".", SAMPLE_SOURCE, lines);

const readDecisionsByHeadingMap = outline => new Map(outline.listHeadingAbstractions().map(heading => [heading.name, heading.decision?.text]));

test("should set the text after the label Rule as the decision of the heading when a list item or a paragraph under it starts with the label", () => {
  // given
  const outline = createOutlineOfTheLines(["# Shop", "", "## Cart", "", "- **Rule:** A cart holds at most 20 lines.", "", "## Parcel", "", "**Rule**: A parcel holds 1 order."]);

  // when
  const [, cart, parcel] = outline.listHeadingAbstractions();

  // then
  assert.deepEqual(cart.decision, { text: "A cart holds at most 20 lines.", place: { source: SAMPLE_SOURCE, heading: "Cart", fromLine: 5, toLine: 5 } });
  assert.deepEqual(cart.places.map(place => place.fromLine), [3, 5]);
  assert.equal(parcel.decision.text, "A parcel holds 1 order.");
});

test("should leave the Rule line out of the parts left to the text when it states the decision of a heading", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- **Rule:** A cart holds at most 20 lines."]);

  // when
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.deepEqual(partIds, ["design.md:1:heading"]);
});

test("should set no decision from a line with another label and give a Rule line to its nearest heading when a subheading stands above it", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- **Card rule:** A card pays 1 order.", "", "### Lines", "", "Rule: A line holds 1 item."]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), undefined);
  assert.equal(decisionsByHeadingMap.get("Lines"), "A line holds 1 item.");
});

test("should leave a Rule item or paragraph to the text when it is nested under a list item", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- Add line", "  - Rule: A cart holds 20 lines.", "", "## Parcel", "", "1. Send parcel", "", "   ```", "   send", "   ```", "", "   Rule: A parcel holds 1 order."]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), undefined);
  assert.equal(decisionsByHeadingMap.get("Parcel"), undefined);
  assert.ok(partIds.includes("design.md:4:list-item"));
  assert.ok(partIds.includes("design.md:14:paragraph"));
});

test("should leave a Rule item to the text when a tab nests it under a list item", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- Add line", "\t- Rule: A cart holds 20 lines."]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), undefined);
  assert.ok(partIds.includes("design.md:4:list-item"));
});

test("should set no decision and leave every part to the text when the first Rule item holds nested items", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- Rule: A cart holds:", "  - at most 20 lines", "- Rule: A cart lasts 1 day.", "", "## Parcel", "", "> - Rule: A parcel holds:", ">   - 1 order"]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), undefined);
  assert.equal(decisionsByHeadingMap.get("Parcel"), undefined);
  assert.deepEqual(partIds, outline.listStatedParts().map(part => part.partId));
});

test("should set no decision and leave the paragraph to the text when a no-break space follows the dash of each line", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "-\u00A0**Rule:** A cart holds 20 lines.", "-\u00A0**Prevents:** a slow page."]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), undefined);
  assert.deepEqual(partIds, ["design.md:1:heading", "design.md:3:paragraph"]);
});

test("should end the rule before the next list marker and keep the part for the text when a quoted list starts with a Rule item", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "> - Rule: A cart holds 20 lines.", "> - A cart lasts 1 day."]);

  // when
  const [, cart] = outline.listHeadingAbstractions();
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.deepEqual(cart.decision, { text: "A cart holds 20 lines.", place: { source: SAMPLE_SOURCE, heading: "Cart", fromLine: 3, toLine: 3 } });
  assert.ok(partIds.includes("design.md:3:paragraph"));
});

test("should set the first Rule line as the decision and leave the second to the text when 1 heading holds 2", () => {
  // given
  const outline = createOutlineOfTheLines(["## Cart", "", "- Rule: A cart holds 20 lines.", "- Rule: A cart lasts 1 day.", "", "## Parcel", "", "Rule: A parcel holds 1 order.", "Rule: A parcel weighs 5 kilos."]);

  // when
  const decisionsByHeadingMap = readDecisionsByHeadingMap(outline);
  const partIds = listPartIdsLeftToTheText(outline);

  // then
  assert.equal(decisionsByHeadingMap.get("Cart"), "A cart holds 20 lines.");
  assert.equal(decisionsByHeadingMap.get("Parcel"), "A parcel holds 1 order.");
  assert.ok(partIds.includes("design.md:4:list-item"));
  assert.ok(partIds.includes("design.md:8:paragraph"));
});

test("should list the front matter as left out and the header row as a stated part when it reads the garden shop document", () => {
  // given
  const outline = new DocumentOutline(".", EVAL_SOURCE, readEvalDocumentLines("arch-spine-of-a-garden-shop"));

  // when
  const partsByLineMap = new Map(outline.listStatedParts().map(part => [part.place.fromLine, part]));
  const linesLeftOut = outline.linesLeftOutByTheScript;

  // then
  assert.deepEqual(linesLeftOut[0], { reason: "front matter", place: { source: EVAL_SOURCE, heading: "", fromLine: 1, toLine: 5 } });
  assert.equal(partsByLineMap.get(36).form, "table row");
  assert.ok(linesLeftOut.some(leftOut => leftOut.reason === "table separator" && leftOut.place.fromLine === 37));
  assert.equal(partsByLineMap.get(43).form, "fenced block");
  assert.equal(partsByLineMap.get(43).place.toLine, 48);
  assert.ok(outline.listHeadingAbstractions().some(abstraction => abstraction.id === "document:/design-paradigm-and-boundaries/delivery-service"));
});

const createBlocks = lines => new DocumentOutline(".", SAMPLE_SOURCE, lines).listStatedParts().filter(part => part.formWord !== undefined).map(part => createBlockOfThePart(lines, part));

test("should keep the first info word of a fence in lower case as the form word of its block", () => {
  // when
  const blocks = createBlocks(["```Mermaid title", "flowchart TD", "```", "", "~~~", "text", "~~~"]);

  // then
  assert.deepEqual(blocks, [
    { formWord: "mermaid", lines: ["flowchart TD"], firstLine: 2 },
    { formWord: "", lines: ["text"], firstLine: 6 },
  ]);
});

test("should take the lines from @startuml to @enduml outside a fence as 1 block of the form word plantuml", () => {
  // when
  const blocks = createBlocks(["The shop:", "@startuml", "", "[Cart]", "@enduml", "After."]);

  // then
  assert.deepEqual(blocks, [{ formWord: "plantuml", lines: ["@startuml", "", "[Cart]", "@enduml"], firstLine: 2 }]);
});

test("should take an image link that stands alone on a line as a part of the form picture", () => {
  // given
  const lines = ["The shop:", "![The flow](flow.png)", "See ![a mark](mark.png) here."];

  // when
  const statedParts = new DocumentOutline(".", SAMPLE_SOURCE, lines).listStatedParts();

  // then
  assert.deepEqual(statedParts.map(formatPart), ["paragraph 1-1", "picture 2-2", "paragraph 3-3"]);
  assert.equal(statedParts[1].formWord, "picture");
});

test("should mark a block when its fence or its @startuml does not close", () => {
  // when
  const blocks = [["```mermaid", "flowchart TD", "Risks"], ["@startuml", "[Cart]"]].flatMap(createBlocks);

  // then
  assert.deepEqual(blocks.map(({ formWord, isUnclosed }) => [formWord, isUnclosed]), [["mermaid", true], ["plantuml", true]]);
});

test("should read a fence as a block when it stands deep in a nested list", () => {
  // when
  const blocks = createBlocks(["1. Step", "   - Draw it:", "", "       ```mermaid", "       flowchart TD", "       ```", "2. Next"]);

  // then
  assert.deepEqual(blocks, [{ formWord: "mermaid", lines: ["       flowchart TD"], firstLine: 5 }]);
});

test("should open no block when a line holds backticks after its opening backticks", () => {
  // when
  const blocks = createBlocks(["```npm run```", "", "The cart keeps its lines.", "", "```mermaid", "flowchart TD", "```"]);

  // then
  assert.deepEqual(blocks, [{ formWord: "mermaid", lines: ["flowchart TD"], firstLine: 6 }]);
});
