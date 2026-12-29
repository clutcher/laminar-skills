import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { AGENTS_FOLDER, CHECKS_FOLDER, PF_GUIDE, PF_QUESTION, writeCheckFolder } from "./support/CheckFolderFixture.mjs";

const liveRepositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const GUIDE_FOLDER = "plugins/laminar/skills/abstraction-guide";
const GUIDE_PATH = `${GUIDE_FOLDER}/SKILL.md`;
const CHECKS_NAME = "references/checks-of-the-review.md";
const CHECKS_PATH = `${GUIDE_FOLDER}/${CHECKS_NAME}`;
const PF_HEADING = "### Prediction Failure (PF/misleadingName)";
const PF_QUESTION_LINE = `- Question: "${PF_QUESTION}"`;
const PF_GUIDE_LINE_WITH_ITS_LABEL = `- Guide: "${PF_GUIDE}" (the review's own)`;
const PF_HEADING_LINE_NUMBER = 3;
const PF_GUIDE_LINE_NUMBER = 6;
const FIRST_EXTRA_LINE_NUMBER = 7;

const readLiveText = (relativePath) => fs.readFileSync(path.join(liveRepositoryRoot, relativePath), "utf8");

function createChecksText({ heading = PF_HEADING, questionLine = PF_QUESTION_LINE, guideLine = PF_GUIDE_LINE_WITH_ITS_LABEL, extraLines = [] } = {}) {
  return ["# The checks of the review", "", heading, "", questionLine, guideLine, ...extraLines, ""].join("\n");
}

function createSkillText(listedNames, extraLines = []) {
  const listLines = listedNames.map((name) => `- \`${name}\``);
  return ["# The guide", "", ...listLines, ...extraLines, ""].join("\n");
}

function createRepositoryWithTheGuide(textsByName, listedNames = Object.keys(textsByName)) {
  const repository = writeCheckFolder(new FixtureRepository()).writeFile(GUIDE_PATH, createSkillText(listedNames));
  Object.entries(textsByName).forEach(([name, text]) => repository.writeFile(`${GUIDE_FOLDER}/${name}`, text));
  return repository;
}

function createRepositoryWithThePfCheckAndChecks(checksText) {
  return createRepositoryWithTheGuide({ [CHECKS_NAME]: checksText });
}

function checkGuideRecordsOf(context, repository, modeArguments) {
  context.after(() => repository.remove());

  return repository.check("guide-records", modeArguments);
}

function listLiveFiles(folder) {
  return fs.readdirSync(path.join(liveRepositoryRoot, folder), { recursive: true })
    .map((relativeName) => `${folder}/${relativeName.split(path.sep).join("/")}`)
    .filter((relativePath) => [".md", ".mjs", ".json"].includes(path.extname(relativePath)));
}

test("should report nothing when the checks file holds the section of PF/misleadingName with its question and its Guide sentence with the label of its declaration", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText());
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report guide-check-section-missing when no heading of the checks file names the failure and its check id", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ heading: "### Prediction (PF/misleadingName)" }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${GUIDE_PATH}:1 guide-check-section-missing`]);
  assert.match(result.items[0].message, /### Prediction Failure \(PF\/misleadingName\)/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-question-missing on the heading of PF/misleadingName when its section does not hold its question byte for byte", (context) => {
  // given
  const changedQuestionLine = PF_QUESTION_LINE.replace("match what", "match all that");
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ questionLine: changedQuestionLine }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_HEADING_LINE_NUMBER} guide-question-missing`]);
  assert.match(result.items[0].message, /question/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-question-missing when the question of PF/misleadingName stands only outside its section", (context) => {
  // given
  const checksText = `${PF_QUESTION_LINE}\n${createChecksText({ questionLine: "- Question: none" })}`;
  const repository = createRepositoryWithThePfCheckAndChecks(checksText);
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_HEADING_LINE_NUMBER + 1} guide-question-missing`]);
});

test("should report guide-sentence-missing on the heading of PF/misleadingName when its section does not hold its Guide sentence byte for byte", (context) => {
  // given
  const changedGuideLine = PF_GUIDE_LINE_WITH_ITS_LABEL.replace("before you write", "after you write");
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ guideLine: changedGuideLine }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_HEADING_LINE_NUMBER} guide-sentence-missing`]);
  assert.match(result.items[0].message, /the section of PF\/misleadingName does not hold its Guide sentence/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-source-label-wrong when the checks file labels a sentence of the review's own as a sentence of the book", (context) => {
  // given
  const bookLabelledGuideLine = PF_GUIDE_LINE_WITH_ITS_LABEL.replace("(the review's own)", "(book)");
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ guideLine: bookLabelledGuideLine }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_GUIDE_LINE_NUMBER} guide-source-label-wrong`]);
  assert.match(result.items[0].message, /"\(book\)"/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-source-label-wrong when the Guide sentence stands in the checks file with no label", (context) => {
  // given
  const unlabelledGuideLine = `- Guide: "${PF_GUIDE}"`;
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ guideLine: unlabelledGuideLine }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_GUIDE_LINE_NUMBER} guide-source-label-wrong`]);
  assert.match(result.items[0].message, /no label/);
});

test("should report guide-check-id-unknown when the checks file names a check id that no check file declares", (context) => {
  // given
  const unknownCheckLine = "- Failure (IM9): does a decision that this part states also stand in another place of your work?";
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ extraLines: [unknownCheckLine] }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${FIRST_EXTRA_LINE_NUMBER} guide-check-id-unknown`]);
  assert.match(result.items[0].message, /IM9/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-check-id-unknown when another file of the guide names a check id that no check file declares", (context) => {
  // given
  const guideText = createSkillText([CHECKS_NAME], ["", "Ask the failure question of WM1 of each named part."]);
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText()).writeFile(GUIDE_PATH, guideText);
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, [`${GUIDE_PATH}:5 guide-check-id-unknown`]);
  assert.match(result.items[0].message, /WM1/);
});

// A script of a failure takes the checks of the code review from these 2 folders.
const FOLDER_OF_THE_JUDGES = "plugins/laminar/agents/review";
const REVIEW_SCRIPTS_FOLDER = "plugins/laminar/skills/review/scripts";

test("should report nothing when the shipped guide is read against every shipped check file", (context) => {
  // given
  const repository = new FixtureRepository();
  [...listLiveFiles(GUIDE_FOLDER), ...listLiveFiles(CHECKS_FOLDER), ...listLiveFiles(AGENTS_FOLDER), ...listLiveFiles(FOLDER_OF_THE_JUDGES), ...listLiveFiles(REVIEW_SCRIPTS_FOLDER)].forEach((relativePath) => repository.writeFile(relativePath, readLiveText(relativePath)));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.skipped.length, 0);
});

test("should skip the check with the reason when the guide skill does not exist", (context) => {
  // given
  const repository = writeCheckFolder(new FixtureRepository());

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped, [{ check: "guide-records", reason: `no guide skill at ${GUIDE_PATH}` }]);
});

test("should run nothing when the 1 file checked is neither a file of the guide nor a file of the checks folder", (context) => {
  // given
  const otherPath = "plugins/laminar/skills/code-style/SKILL.md";
  const bookLabelledGuideLine = PF_GUIDE_LINE_WITH_ITS_LABEL.replace("(the review's own)", "(book)");
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ guideLine: bookLabelledGuideLine })).writeFile(otherPath, "# Other\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records", ["--file", `${repository.repositoryRoot}/${otherPath}`]);

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped, []);
});

test("should report the label of the checks file when the 1 file checked is a reference of the guide", (context) => {
  // given
  const bookLabelledGuideLine = PF_GUIDE_LINE_WITH_ITS_LABEL.replace("(the review's own)", "(book)");
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ guideLine: bookLabelledGuideLine }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("guide-records", ["--file", `${repository.repositoryRoot}/${CHECKS_PATH}`]);

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${PF_GUIDE_LINE_NUMBER} guide-source-label-wrong`]);
});

test("should report nothing when the checks file stands at the root of the guide beside 2 subfolders", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({
    "checks.md": createChecksText({ extraLines: ["Read `any-abstraction/design.md` and `software/types.md`."] }),
    "any-abstraction/design.md": "See `decisions.md`, `software/types.md` and `checks.md`.\n",
    "any-abstraction/decisions.md": "# Decisions\n",
    "software/types.md": "See `any-abstraction/design.md`.\n",
  });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped, []);
});

test("should report a wrong label in a section that stands in a nested subfolder", (context) => {
  // given
  const bookLabelledGuideLine = PF_GUIDE_LINE_WITH_ITS_LABEL.replace("(the review's own)", "(book)");
  const repository = createRepositoryWithTheGuide({ "software/review/checks.md": createChecksText({ guideLine: bookLabelledGuideLine }) });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${GUIDE_FOLDER}/software/review/checks.md:${PF_GUIDE_LINE_NUMBER} guide-source-label-wrong`]);
});

test("should report guide-check-section-repeated naming both files when a check has 2 sections", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({ "a.md": createChecksText(), "software/b.md": createChecksText() });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${GUIDE_FOLDER}/software/b.md:${PF_HEADING_LINE_NUMBER} guide-check-section-repeated`]);
  assert.ok(result.items[0].message.includes(`${GUIDE_FOLDER}/a.md:${PF_HEADING_LINE_NUMBER}`));
  assert.ok(result.items[0].message.includes(`${GUIDE_FOLDER}/software/b.md:${PF_HEADING_LINE_NUMBER}`));
  assert.equal(result.exitCode, 1);
});

test("should report guide-check-section-missing and skip nothing when no file of the guide holds a section of a check", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({ "references/order.md": "# Order\n" });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${GUIDE_PATH}:1 guide-check-section-missing`]);
  assert.deepEqual(result.skipped, []);
  assert.equal(result.exitCode, 1);
});

test("should report guide-file-unlisted when SKILL.md does not name a file of the guide by its path from the skill folder", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({ [CHECKS_NAME]: createChecksText(), "software/types.md": "# Types\n" }, [CHECKS_NAME, "types.md"]);

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${GUIDE_PATH}:4 guide-pointer-dead`, `${GUIDE_FOLDER}/software/types.md:1 guide-file-unlisted`]);
});

test("should report guide-pointer-dead when a reference file names a file that does not exist", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ extraLines: ["Read `software/gone.md`."] }));

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${FIRST_EXTRA_LINE_NUMBER} guide-pointer-dead`]);
  assert.match(result.items[0].message, /software\/gone\.md/);
  assert.equal(result.exitCode, 1);
});

test("should report the missing section when the only staged change removes the file that holds it", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText()).stage([GUIDE_PATH, CHECKS_PATH]).commit();
  fs.rmSync(path.join(repository.repositoryRoot, CHECKS_PATH));
  repository.stage([CHECKS_PATH]);

  // when
  const result = checkGuideRecordsOf(context, repository, ["--staged"]);

  // then
  assert.deepEqual(result.places, [`${GUIDE_PATH}:1 guide-check-section-missing`, `${GUIDE_PATH}:3 guide-pointer-dead`]);
});

test("should read the unchanged files of the guide when only SKILL.md is staged", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText())
    .stage([GUIDE_PATH, CHECKS_PATH])
    .commit()
    .writeFile(GUIDE_PATH, createSkillText([CHECKS_NAME], ["", "A new line."]))
    .stage([GUIDE_PATH]);

  // when
  const result = checkGuideRecordsOf(context, repository, ["--staged"]);

  // then
  assert.deepEqual(result.places, []);
});

test("should report nothing when each section that the guide names stands in its file", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({
    [CHECKS_NAME]: createChecksText({ extraLines: ["## 1. Use", "Read section 1, sections 1 to 3 of `names.md`, and for a type sections 1, 2 and 3 of `references/names.md`."] }),
    "references/names.md": "## 1. One\n\n## 2. Two\n\n## 3. Three\n",
  });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, []);
});

test("should report guide-section-dead naming the file looked in when another file has no such section", (context) => {
  // given
  const repository = createRepositoryWithTheGuide({
    [CHECKS_NAME]: createChecksText({ extraLines: ["Read sections 1 to 2 of `names.md`."] }),
    "references/names.md": "## 1. One\n",
  });

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${FIRST_EXTRA_LINE_NUMBER} guide-section-dead`]);
  assert.ok(result.items[0].message.includes(`${GUIDE_FOLDER}/references/names.md`));
  assert.match(result.items[0].message, /section 2\b/);
  assert.equal(result.exitCode, 1);
});

test("should report guide-section-dead when a file names a section of its own that it does not hold", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ extraLines: ["## 1. Use", "Section 8 leaves it to later."] }));

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${FIRST_EXTRA_LINE_NUMBER + 1} guide-section-dead`]);
  assert.ok(result.items[0].message.includes(CHECKS_PATH));
});

test("should report only guide-pointer-dead when the file of a named section does not exist", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ extraLines: ["Read section 2 of `gone.md`."] }));

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, [`${CHECKS_PATH}:${FIRST_EXTRA_LINE_NUMBER} guide-pointer-dead`]);
});

test("should report nothing for a section of something that is no file of the guide", (context) => {
  // given
  const repository = createRepositoryWithThePfCheckAndChecks(createChecksText({ extraLines: ["Move section 4 of your document, and read section 6.3 of the book."] }));

  // when
  const result = checkGuideRecordsOf(context, repository);

  // then
  assert.deepEqual(result.places, []);
});
