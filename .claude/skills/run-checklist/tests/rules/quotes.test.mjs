import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const JUDGE_BODY_PATH = "plugins/laminar/agents/review/correctness/judge-prevention.md";
const REFERENCE_PATH = "plugins/laminar/skills/code-style/references/classes.md";

function judgeBody(ruleLine, outputLine = "Return the list.") {
  return ["---", "name: review-judge-correctness-prevention", "---", "", "## Prevention rules", "", ruleLine, "", "## Output", "", outputLine, ""].join("\n");
}

test("should report nothing when every book quote stands on 1 line of the manuscript", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: the abstraction “controls every transition into it”, and the label `\"Place list\"` is code."))
    .writeFile(REFERENCE_PATH, "- Book (*How Abstraction Design Prevents Errors*): \"The extra mapping into a separate set of classes is the price of the boundary...\"\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a rules entry quotes a sentence the book does not hold", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: the abstraction \"guards every change of its own state\"."))
    .writeFile(REFERENCE_PATH, "- Book (*How Abstraction Design Prevents Errors*): \"a class protects the fields that it owns\"\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, [`${JUDGE_BODY_PATH}:7 book-quote-not-in-manuscript`, `${REFERENCE_PATH}:1 book-quote-not-in-manuscript`]);
  assert.equal(result.exitCode, 1);
});

test("should report an advisory and no defect when a quote outside the rules is not in the book", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: no quote here.", "Write the label \"Not verified by any call\" on such an item."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, [`${JUDGE_BODY_PATH}:11 quote-not-in-manuscript`]);
  assert.equal(result.exitCode, 0);
});

test("should skip the check when the book is not found", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: \"guards every change of its own state\"."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["quotes"]);
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report nothing when a quoted value stands in the frontmatter", (context) => {
  // given
  const skillPath = "plugins/laminar/skills/check-conventions/SKILL.md";
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(skillPath, "---\nname: check-conventions\nargument-hint: \"[pull request number | branch | range]\"\n---\n\n# Check conventions\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, []);
});

test("should report nothing when a quote names a mark of the code-style skill", (context) => {
  // given
  const skillPath = "plugins/laminar/skills/check-conventions/SKILL.md";
  const markLine = "A mark that names its rules, such as \"The returned expression is a rule of the skill\", covers only those; a mark such as \"These are rules of the skill, narrower than the book\" covers its sentence.";
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(skillPath, `# Check conventions\n\n${markLine}\n\nA quote such as "the skill invents this sentence here" is no mark.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, [`${skillPath}:5 quote-not-in-manuscript`]);
});

test("should read the quotes against a flat book root of md files with no book.yaml", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeBookFile("180-chapter-8.md", "A boundary that hides its state controls every transition into it, so no caller can leave it half changed.\n")
    .writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: the abstraction “controls every transition into it”."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped, []);
});

test("should skip the quotes check when no book root is set", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(JUDGE_BODY_PATH, judgeBody("- Protect the State: the abstraction “controls every transition into it”."))
    .writeLocalSettings((localSettings) => ({ ...localSettings, book: undefined }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("quotes");

  // then
  assert.deepEqual(result.skipped.map((skip) => skip.check), ["quotes"]);
});
