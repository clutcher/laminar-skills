import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER, createAbstraction } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";
import { scripts } from "../review-scripts/scratch-change.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { readScopeNarrowings, findNarrowingThatLeavesOutTheAbstraction } = await import(path.join(ASK_SCRIPTS_FOLDER, "ProjectNarrowings.mjs"));
const { ProjectNarrowingStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "ProjectNarrowingStop.mjs"));
const { ConventionsPathsStop } = await import(path.join(scripts, "files/ConventionsPaths.mjs"));
const { EnclosingChains } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "EnclosingChains.mjs"));

const SHIPPED_CHECKS = await readShippedChecks();

const CONVENTIONS_FILE = ".claude/rules/conventions/decisions.md";

const createProjectWithAConventionsFile = text => {
  const projectRoot = createTemporaryFolder("narrowings-");
  fs.mkdirSync(path.join(projectRoot, ".claude/rules/conventions"), { recursive: true });
  fs.writeFileSync(path.join(projectRoot, CONVENTIONS_FILE), text);
  return projectRoot;
};

const readNarrowingsOf = (text, sourcePath = "docs/decision.md") => readScopeNarrowings(createProjectWithAConventionsFile(text), sourcePath, SHIPPED_CHECKS);

const isRefusalAt = lineNumber => error => error instanceof ProjectNarrowingStop && error.message.startsWith(`${CONVENTIONS_FILE}:${lineNumber} `);

test("should read a narrowing by names, with a comma inside a quoted name", () => {
  // given
  const text = '# Decisions\n\n- Narrows: PF/misleadingName leaves out "Context", "Decision, taken", "Consequences"\n';

  // when
  const narrowings = readNarrowingsOf(text);

  // then
  assert.equal(narrowings.length, 1);
  assert.equal(narrowings[0].checkId, "PF/misleadingName");
  assert.deepEqual(narrowings[0].abstractionNames, ["Context", "Decision, taken", "Consequences"]);
  assert.equal(narrowings[0].abstractionIdPrefix, "");
  assert.equal(narrowings[0].conventionsFile, CONVENTIONS_FILE);
  assert.equal(narrowings[0].line, '- Narrows: PF/misleadingName leaves out "Context", "Decision, taken", "Consequences"');
});

test("should read a narrowing by an id prefix", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out under `document:/appendix`\n";

  // when
  const narrowings = readNarrowingsOf(text);

  // then
  assert.equal(narrowings[0].abstractionIdPrefix, "document:/appendix");
  assert.deepEqual(narrowings[0].abstractionNames, []);
});

test("should refuse a narrowing with a check id that no check file declares and name the file and the line", () => {
  // given
  const text = '# Decisions\n\n- Narrows: ZZ9 leaves out "Context"\n';

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(3));
});

test("should refuse a narrowing that names no name and no prefix", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out\n";

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should refuse a narrowing whose names stand not in double quotes", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out Context\n";

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should refuse a narrowing that carries a kind, which the form has no more", () => {
  // given
  const text = '- Narrows: PF/misleadingName leaves out section named "Context"\n';

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should refuse a prefix that stands at the root of a tree and so covers every abstraction", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out under `document:/`\n";

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should refuse a prefix that has not the form of an id", () => {
  // given
  const text = "- Narrows: PF/misleadingName leaves out under `appendix`\n";

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should refuse a line that lists 2 check ids", () => {
  // given
  const text = '- Narrows: PF/misleadingName, UP/detailsAmongParts leaves out "Context"\n';

  // when
  const read = () => readNarrowingsOf(text);

  // then
  assert.throws(read, isRefusalAt(1));
});

test("should read a file with no paths for every source", () => {
  // given
  const text = '- Narrows: PF/misleadingName leaves out "Context"\n';

  // when
  const narrowings = readNarrowingsOf(text, "source/request.md");

  // then
  assert.equal(narrowings.length, 1);
});

test("should read a file only for the sources that its paths name", () => {
  // given
  const text = '---\npaths:\n  - "docs/decisions/**/*.md"\n---\n\n- Narrows: PF/misleadingName leaves out "Context"\n';

  // when
  const covered = readNarrowingsOf(text, "docs/decisions/0001/record.md");
  const notCovered = readNarrowingsOf(text, "docs/architecture.md");

  // then
  assert.equal(covered.length, 1);
  assert.deepEqual(notCovered, []);
});

const NARROWING_LINE = '- Narrows: PF/misleadingName leaves out "Cart"';

const readNarrowingsUnderFrontmatter = (frontmatterLines, sourcePath) => readNarrowingsOf(["---", ...frontmatterLines, "---", "", NARROWING_LINE, ""].join("\n"), sourcePath);

const PATHS_FORMS_THAT_NAME_ORDERS_AND_SHIPMENTS = Object.freeze({
  "a list with no white space before the dash": ["paths:", '- "src/order/**"', '- "src/shipment/**"'],
  "a comment line before the first path": ["paths:", "  # the order module", '  - "src/order/**"', '  - "src/shipment/**"'],
  "an empty line and a comment line between 2 paths": ["paths:", "", '  - "src/order/**"', "", "  # shipments", '  - "src/shipment/**"'],
  "a comment after the key and after a path": ["paths: # the modules", '  - "src/order/**" # orders', '  - "src/shipment/**"'],
  "tabs before and after the dash": ["paths:", '\t-\t"src/order/**"', '\t-\t"src/shipment/**"'],
  "an inline list over several lines": ["paths: [", '  "src/order/**", # orders', '  "src/shipment/**",', "]"],
  "an inline list that starts on the next line": ["paths:", '  ["src/order/**", "src/shipment/**"]'],
  "a key in quotes": ['"paths":', '  - "src/order/**"', '  - "src/shipment/**"'],
  "white space before the colon": ["paths :", '  - "src/order/**"', '  - "src/shipment/**"'],
  "another key after the list": ["paths:", '- "src/order/**"', '- "src/shipment/**"', "description: orders"],
});

for (const [form, frontmatterLines] of Object.entries(PATHS_FORMS_THAT_NAME_ORDERS_AND_SHIPMENTS)) {
  test(`should apply a narrowing only to the sources that its paths name when the paths are written with ${form}`, () => {
    // when
    const countNarrowings = sourcePath => readNarrowingsUnderFrontmatter(frontmatterLines, sourcePath).length;

    // then
    assert.equal(countNarrowings("src/order/Order.java"), 1);
    assert.equal(countNarrowings("src/shipment/Shipment.java"), 1);
    assert.equal(countNarrowings("src/cart/Cart.java"), 0);
  });
}

const PATHS_FORMS_THAT_NAME_NO_PATH = Object.freeze({
  "no value": ["paths:"],
  "an empty inline list": ["paths: []"],
  "the value null": ["paths: null"],
  "a list of empty items": ["paths:", "  -", '  - ""'],
  "a comment line alone": ["paths:", '  # - "src/order/**"'],
  "another key in place of a list": ["paths:", "  include:", '    - "src/order/**"'],
  "an inline list that never closes": ["paths: [", '  "src/order/**"'],
  "a block of text": ["paths: |", "  src/order/**"],
});

for (const [form, pathsLines] of Object.entries(PATHS_FORMS_THAT_NAME_NO_PATH)) {
  test(`should stop and name the file and the line of the key when the paths hold ${form}`, () => {
    // given
    const frontmatterLines = ["description: orders", ...pathsLines];

    // when
    const read = () => readNarrowingsUnderFrontmatter(frontmatterLines, "src/cart/Cart.java");

    // then
    assert.throws(read, error => error instanceof ConventionsPathsStop && error.message.startsWith(`${CONVENTIONS_FILE}:3 `));
  });
}

test("should read no narrowing and not stop when a file with no path under its key holds no narrowing", () => {
  // given
  const text = "---\npaths:\n---\n\n# Carts\n";

  // when
  const narrowings = readNarrowingsOf(text, "src/cart/Cart.java");

  // then
  assert.deepEqual(narrowings, []);
});

test("should leave out a heading by its name after the id normalization", () => {
  // given
  const narrowings = readNarrowingsOf('- Narrows: PF/misleadingName leaves out "Context"\n');
  const heading = createAbstraction({ id: "document:/context", name: "3.2 Context" });
  const other = createAbstraction({ id: "document:/decision", name: "Decision" });

  // when
  const narrowingOfTheHeading = findNarrowingThatLeavesOutTheAbstraction(heading, "PF/misleadingName", narrowings, new EnclosingChains([heading]));
  const narrowingOfTheOther = findNarrowingThatLeavesOutTheAbstraction(other, "PF/misleadingName", narrowings, new EnclosingChains([other]));

  // then
  assert.equal(narrowingOfTheHeading, narrowings[0]);
  assert.equal(narrowingOfTheOther, undefined);
});

test("should leave out an abstraction by prefix on whole segments only", () => {
  // given
  const narrowings = readNarrowingsOf("- Narrows: PF/misleadingName leaves out under `document:/appendix`\n");
  const below = createAbstraction({ id: "document:/appendix/glossary", name: "Glossary" });
  const itself = createAbstraction({ id: "document:/appendix", name: "Appendix" });
  const beside = createAbstraction({ id: "document:/appendix-b", name: "Appendix B" });

  // when
  const narrowingBelow = findNarrowingThatLeavesOutTheAbstraction(below, "PF/misleadingName", narrowings, new EnclosingChains([below]));
  const narrowingOfItself = findNarrowingThatLeavesOutTheAbstraction(itself, "PF/misleadingName", narrowings, new EnclosingChains([itself]));
  const narrowingBeside = findNarrowingThatLeavesOutTheAbstraction(beside, "PF/misleadingName", narrowings, new EnclosingChains([beside]));

  // then
  assert.equal(narrowingBelow, narrowings[0]);
  assert.equal(narrowingOfItself, narrowings[0]);
  assert.equal(narrowingBeside, undefined);
});

test("should leave out no abstraction for another check", () => {
  // given
  const narrowings = readNarrowingsOf('- Narrows: PF/misleadingName leaves out "Context"\n');
  const heading = createAbstraction({ id: "document:/context", name: "Context" });

  // when
  const narrowingOfAnotherCheck = findNarrowingThatLeavesOutTheAbstraction(heading, "UP/detailsAmongParts", narrowings, new EnclosingChains([heading]));

  // then
  assert.equal(narrowingOfAnotherCheck, undefined);
});
