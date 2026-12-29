import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));
const { writeDesignText } = await import(path.join(scripts, "render/DesignText.mjs"));

const CURRENT_PARTS_CATALOGUE = { "src/main/java/com/example/workshop/parts/PartsCatalogue.java": "interface PartsCatalogue { Map<String, Part> findAllByPartNumber(Set<String> partNumbers); }" };

const WEB_FILE = ".claude/rules/conventions/web.md";

const WEB_RULES = "---\npaths:\n  - \"src/main/java/**/web/**/*.java\"\n---\n# Web\n\nContents: 1. Transfer types named for the resource\n\n## 1. Transfer types named for the resource\n\nName each type that a controller takes or returns with the suffix Body.\n";

const SPRING_TRANSFER_CLAUSE = "Name the types of a web interface for the call with Request and Response";

const BOOK_NAME_CLAUSE = "Give every variable, method, class and module a name that predicts all that the code holds or does";

const BOOK_PART_NAME_CLAUSE = "Name an extracted method for the part it is of its caller";

const GENERAL_WORD_CLAUSE = "A word such as data, info, item, result or context names no particular thing";

const PLACE_OF_THE_RESULT_TYPES_CLAUSE = "the project conventions choose 1 of these places";

const FOLDER_DEPTH_COST_CLAUSE = "Each added folder depth costs time";

const PLACE_OF_A_CARRIER_CLAUSE = "a carrier to the place that section 3 gives it";

const NEW_METHOD_FOR_A_PART_CLAUSE = "Move each group of details behind a new method named for the part it serves";

const readFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const KINDS_OF_A_FILE_IN_THE_TREE = new Set(["modified", "unchanged", "removed"]);

// The current tree holds each file that the fixture modifies, keeps or removes, empty where a test gives no text for it.
const listFilesOfTheFixtureInTheTree = () => readFixture().folders.flatMap(folder => folder.innerAbstractions.filter(innerAbstraction => KINDS_OF_A_FILE_IN_THE_TREE.has(innerAbstraction.kind)).map(innerAbstraction => `${folder.path}/${innerAbstraction.name}`));

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-overrides-");
  const textOfFileMap = { ...Object.fromEntries(listFilesOfTheFixtureInTheTree().map(file => [file, ""])), ...filesByPath };
  for (const [file, text] of Object.entries(textOfFileMap)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const createWebRepository = () => createRepository({ ...CURRENT_PARTS_CATALOGUE, [WEB_FILE]: WEB_RULES });

const createOverride = (codeStyle, says, project = "project web.md §1") => ({ kind: "override", project, codeStyle, says });

const checkWithTheOverrides = (overrides, repositoryRoot = null, files = [WEB_FILE]) => {
  const given = readFixture();
  given.decisions.conventions = { ...given.decisions.conventions, found: true, files, overrides };
  return checkDesignModel(createDesignModel(given), repositoryRoot);
};

const listCodes = result => result.defects.map(defect => defect.code);

const findDefect = (result, code) => result.defects.find(defect => defect.code === code);

test("should report no defect when an override names a clause of a file marked narrower than the book as a whole", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §5", SPRING_TRANSFER_CLAUSE)], createWebRepository());

  // then
  assert.deepEqual(result.defects, []);
});

test("should report an override on a book rule when the named section holds no mark narrower than the book", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style naming.md §4", BOOK_PART_NAME_CLAUSE)]);

  // then
  const defect = findDefect(result, "override-on-a-book-rule");
  assert.equal(defect.recheck, false);
  assert.equal(defect.path, "decisions.conventions.overrides[0].codeStyle");
  assert.match(defect.sentence, /holds no mark narrower than the book/);
});

test("should report an override on a book rule when the named section does not hold the quoted clause", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §5", "End every class name in Body")]);

  // then
  assert.match(findDefect(result, "override-on-a-book-rule").sentence, /does not hold the quoted clause/);
});

test("should report an override on a book rule when the named section does not stand in the skill", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §40", SPRING_TRANSFER_CLAUSE), createOverride("code-style spring §5", SPRING_TRANSFER_CLAUSE)]);

  // then
  assert.deepEqual(listCodes(result), ["override-on-a-book-rule", "override-on-a-book-rule"]);
  assert.match(result.defects[0].sentence, /holds no section 40/);
  assert.match(result.defects[1].sentence, /not in the form code-style <file> §<n>/);
});

test("should report an override on a book rule to recheck when the section mixes the mark with a citation of the book", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style naming.md §2", GENERAL_WORD_CLAUSE)]);

  // then
  const defect = findDefect(result, "override-on-a-book-rule");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /also a citation of the book/);
});

test("should report nothing on an override whose quoted clause stands in a line that carries its own mark and cites no book", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style modules.md §3", PLACE_OF_THE_RESULT_TYPES_CLAUSE), createOverride("code-style modules.md §13", PLACE_OF_A_CARRIER_CLAUSE)]);

  // then
  assert.deepEqual(listCodes(result).filter(code => code === "override-on-a-book-rule"), []);
});

test("should report an override on a book rule to recheck when the line of the quoted clause holds no mark and the mark stands in another line of a section that cites the book", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style modules.md §3", FOLDER_DEPTH_COST_CLAUSE)]);

  // then
  const defects = result.defects.filter(defect => defect.code === "override-on-a-book-rule");
  assert.deepEqual(defects.map(defect => defect.recheck), [true]);
  assert.match(defects[0].sentence, /section 3 of modules\.md holds the mark narrower than the book and also a citation of the book/);
});

test("should report an override on a book rule as a defect when its section holds no mark, whatever its line", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style methods.md §2", NEW_METHOD_FOR_A_PART_CLAUSE)]);

  // then
  const defect = findDefect(result, "override-on-a-book-rule");
  assert.equal(defect.recheck, false);
  assert.match(defect.sentence, /holds no mark narrower than the book, so its rule is a design direction of the book/);
});

test("should report no defect when a contradiction names a design direction of the book", () => {
  // when
  const result = checkWithTheOverrides([{ kind: "contradiction", project: "project web.md §1", codeStyle: "code-style naming.md §1", says: BOOK_NAME_CLAUSE }], createWebRepository());

  // then
  assert.deepEqual(result.defects, []);
});

test("should report an override file unlisted when the project file is not in the list of the conventions", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §5", SPRING_TRANSFER_CLAUSE, "project naming.md §1")], createWebRepository());

  // then
  const defect = findDefect(result, "override-file-unlisted");
  assert.equal(defect.path, "decisions.conventions.overrides[0].project");
  assert.match(defect.sentence, /does not list naming\.md/);
});

test("should report an override file unlisted when the project file holds no section of the number", () => {
  // when
  const result = checkWithTheOverrides([{ kind: "contradiction", project: "project web.md §2", codeStyle: "code-style naming.md §1", says: BOOK_NAME_CLAUSE }], createWebRepository());

  // then
  assert.deepEqual(listCodes(result), ["override-file-unlisted"]);
  assert.match(result.defects[0].sentence, /web\.md holds no section 2/);
});

test("should report an override file unlisted when the listed project file is not in the current tree", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §5", SPRING_TRANSFER_CLAUSE)], createRepository(CURRENT_PARTS_CATALOGUE));

  // then
  assert.deepEqual(listCodes(result), ["override-file-unlisted"]);
  assert.match(result.defects[0].sentence, /the current tree holds no \.claude\/rules\/conventions\/web\.md/);
});

test("should report no override file unlisted when no current tree is read", () => {
  // when
  const result = checkWithTheOverrides([createOverride("code-style spring.md §5", SPRING_TRANSFER_CLAUSE, "project naming.md §1")]);

  // then
  assert.deepEqual(result.defects, []);
  assert.match(result.headLines.find(line => line.startsWith("current tree:")), /the project files of the convention overrides/);
});

test("should report each missing key when a proposed rule names no rule text and no question", () => {
  // when
  const result = checkWithTheOverrides([{ kind: "proposed", codeStyle: "code-style spring.md §5", says: SPRING_TRANSFER_CLAUSE }]);

  // then
  assert.deepEqual(result.defects.map(defect => defect.path), ["decisions.conventions.overrides[0].rule", "decisions.conventions.overrides[0].question"]);
});

test("should report a question unknown when a proposed rule names no question of the model", () => {
  // when
  const result = checkWithTheOverrides([{ kind: "proposed", codeStyle: "code-style spring.md §5", says: SPRING_TRANSFER_CLAUSE, rule: "## 2. Bodies", question: "no-such-question" }]);

  // then
  assert.deepEqual(listCodes(result), ["question-unknown"]);
});

test("should report an override on a book rule when a proposed rule names a design direction of the book", () => {
  // when
  const result = checkWithTheOverrides([{ kind: "proposed", codeStyle: "code-style naming.md §1", says: BOOK_NAME_CLAUSE, rule: "## 2. Names", question: "message-after-billing" }]);

  // then
  assert.deepEqual(listCodes(result), ["override-on-a-book-rule"]);
});

test("should report a form problem when an override holds a kind outside the 3 kinds", () => {
  // given
  const given = readFixture();
  given.decisions.conventions.overrides = [{ kind: "exception", project: "project web.md §1" }];

  // when
  const build = () => createDesignModel(given);

  // then
  assert.throws(build, /decisions\.conventions\.overrides\[0\]\.kind: "exception", where 1 of override, contradiction, proposed is expected/);
});

test("should report a conventions file unlisted when its paths match only a test file of the model", () => {
  // given
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/tests.md": "---\npaths:\n  - \"src/test/java/**/*Test.java\"\n---\n# Tests\n" });
  const given = readFixture();

  // when
  const result = checkDesignModel(createDesignModel(given), repositoryRoot);

  // then
  assert.deepEqual(listCodes(result), ["conventions-file-unlisted"]);
  assert.match(result.defects[0].sentence, /tests\.md applies to a folder or a file of the model/);
});

test("should report no conventions file when its paths with a choice match no file of the model", () => {
  // given
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/kotlin.md": "---\npaths:\n  - \"src/test/{kotlin,scala}/**/*.kt\"\n---\n# Kotlin\n" });

  // when
  const result = checkDesignModel(createDesignModel(readFixture()), repositoryRoot);

  // then
  assert.deepEqual(result.defects, []);
});

test("should print 1 head line per override and per contradiction and a section per proposed rule when the model is rendered", () => {
  // given
  const given = readFixture();
  given.decisions.conventions = {
    ...given.decisions.conventions,
    found: true,
    files: [WEB_FILE],
    overrides: [
      createOverride("code-style spring.md §5", SPRING_TRANSFER_CLAUSE),
      { kind: "contradiction", project: "project web.md §1", codeStyle: "code-style naming.md §1", says: BOOK_NAME_CLAUSE },
      { kind: "proposed", codeStyle: "code-style naming.md §2", says: GENERAL_WORD_CLAUSE, rule: "## 2. Data as the suffix of a transfer type\n\nEnd the name of a transfer type in Data.\n\n- Overrides: code-style naming.md §2", question: "message-after-billing" },
    ],
  };

  // when
  const lines = writeDesignText(createDesignModel(given)).split("\n");

  // then
  assert.match(lines[0], /^Project conventions: `\.claude\/rules\/conventions\/web\.md`/);
  assert.match(lines[1], /^Convention override: `project web\.md §1` wins over `code-style spring\.md §5`/);
  assert.match(lines[2], /^Convention contradiction: `project web\.md §1` contradicts `code-style naming\.md §1`, a design direction of the book, so the design follows the book/);
  assert.equal(lines[3], "");
  const sectionAt = lines.indexOf("## Proposed project rules");
  assert.ok(sectionAt > lines.indexOf("## Questions"));
  assert.ok(lines.includes("### Against `code-style naming.md §2`, question `message-after-billing`"));
  assert.ok(lines.includes("End the name of a transfer type in Data."));
  assert.ok(lines.includes("- Overrides: code-style naming.md §2"));
});

test("should print no override line and no proposed section when the conventions hold no override", () => {
  // when
  const designText = writeDesignText(createDesignModel(readFixture()));

  // then
  assert.doesNotMatch(designText, /Convention override|Convention contradiction|## Proposed project rules/);
});
