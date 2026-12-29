import test, { after } from "node:test";
import assert from "node:assert/strict";
import { convertChange } from "./codeRunFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createPlanFilter, readShippedChecks } from "./planFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const { listAbstractionFields, readFieldValue } = await import("./handBuiltFilesFixture.mjs");
const { matchChecksToAbstractions, NotCheckedCause } = await import("./handBuiltFilesFixture.mjs");

const KENNEL_FOLDER = "src/main/java/com/kennel";

const FEEDING_PLAN = [
  "package com.kennel.feeding;",
  "",
  "public class FeedingPlan {",
  "",
  "    private static final int MEALS_PER_DAY = 2;",
  "",
  "    private final String dogName;",
  "    private final int grams;",
  "",
  "    public FeedingPlan(String dogName, int grams) {",
  "        this.dogName = dogName;",
  "        this.grams = grams;",
  "    }",
  "",
  "    public int getDailyGrams(int puppyBonus) {",
  "        int dailyGrams = grams * MEALS_PER_DAY;",
  "        if (puppyBonus > 0) {",
  "            dailyGrams += puppyBonus;",
  "        }",
  "        return roundUp(dailyGrams);",
  "    }",
  "",
  "    private int roundUp(int dailyGrams) {",
  "        return dailyGrams + 1;",
  "    }",
  "}",
];

const WALK = ["package com.kennel.walks;", "", "public class Walk {", "", "    private final int minutes;", "", "    public int countMinutes() {", "        return minutes;", "    }", "}"];

const BASE = Object.freeze({ [`${KENNEL_FOLDER}/walks/Walk.java`]: WALK });

const CHANGE = Object.freeze({ [`${KENNEL_FOLDER}/feeding/FeedingPlan.java`]: FEEDING_PLAN });

const kennel = convertChange(BASE, CHANGE);

after(removeScratchRepositories);

test("should name each folder by its whole path and list its files and subfolders", () => {
  assert.deepEqual(kennel.listInnerNames(KENNEL_FOLDER).sort(), [`${KENNEL_FOLDER}/feeding`, `${KENNEL_FOLDER}/walks`]);
  assert.deepEqual(kennel.listInnerNames(`${KENNEL_FOLDER}/feeding`), ["FeedingPlan"]);
  assert.equal(kennel.findNamed(`${KENNEL_FOLDER}/feeding`).scale, "module");
});

test("should list the public methods of a class and leave out its private members and its constructor", () => {
  // when
  const { publicMethods, publicFields } = listAbstractionFields(kennel.abstractionsFile, kennel.findNamed("FeedingPlan").id);

  // then
  assert.deepEqual(publicMethods.map(({ name }) => name), ["getDailyGrams"]);
  assert.deepEqual(publicFields, []);
  for (const name of ["MEALS_PER_DAY", "dogName", "grams"]) assert.equal(kennel.findNamed(name).mention, "not as a part", name);
  assert.equal(kennel.findMethod("roundUp").mention, "not as a part");
  assert.equal(kennel.findMethod("FeedingPlan")?.mention ?? "not as a part", "not as a part");
  assert.equal(kennel.findNamed("getDailyGrams").mention, undefined);
});

test("should number the public fields and the public methods apart when a class holds both", () => {
  // given
  const leash = ["package com.kennel.walks;", "", "public class Leash {", "", "    public int length;", "    private String owner;", "    public String color;", "", "    public String getOwner() {", "        return owner;", "    }", "}"];

  // when
  const { abstractionsFile, findNamed } = convertChange(BASE, { [`${KENNEL_FOLDER}/walks/Leash.java`]: leash });

  // then
  const { scale, publicMethods, publicFields } = listAbstractionFields(abstractionsFile, findNamed("Leash").id);
  assert.equal(scale, "class");
  assert.deepEqual(publicFields.map(({ number, name }) => [number, name]), [[1, "length"], [2, "color"]]);
  assert.deepEqual(publicMethods.map(({ number, name }) => [number, name]), [[1, "getOwner"]]);
});

test("should list no public field when a field of a Kotlin class is private", () => {
  // given
  const bowl = ["package com.kennel", "", "class Bowl(private val depth: Int, val width: Int) {", "    fun fill() = width * depth", "}"];

  // when
  const { abstractionsFile, findNamed } = convertChange(BASE, { "src/main/kotlin/com/kennel/Bowl.kt": bowl });

  // then
  const { publicFields } = listAbstractionFields(abstractionsFile, findNamed("Bowl").id);
  assert.deepEqual(publicFields.map(({ name }) => name), ["width"]);
});

test("should give no public members when the abstraction is no class", () => {
  // when
  const { scale, publicMethods, publicFields } = listAbstractionFields(kennel.abstractionsFile, kennel.findNamed("getDailyGrams").id);

  // then
  assert.equal(scale, "method");
  assert.deepEqual([publicMethods, publicFields], [[], []]);
});

test("should list the steps of the first depth of a method, each by the name it calls or by its text", () => {
  // when
  const method = kennel.findNamed("getDailyGrams");
  const steps = kennel.abstractionsFile.abstractions.filter(({ enclosingAbstractionId, scale }) => enclosingAbstractionId === method.id && scale === undefined);

  // then
  assert.deepEqual(steps.map(({ name }) => name), ["int dailyGrams = grams * MEALS_PER_DAY;", "if (puppyBonus > 0)", "roundUp"]);
});

test("should give a named value the lines that set it", () => {
  // when
  const dailyGrams = kennel.findNamed("dailyGrams");

  // then
  assert.equal(dailyGrams.scale, "variable");
  assert.equal(dailyGrams.mention, "not as a part");
  assert.ok([dailyGrams.visiblePart, ...(dailyGrams.furtherStatements ?? [])].some(({ text }) => text.includes("grams * MEALS_PER_DAY")));
});

test("should mark what must be opened, and mark what the change does not touch as context", () => {
  assert.equal(kennel.findNamed("FeedingPlan").body.availability, "must be opened");
  assert.equal(kennel.findNamed("getDailyGrams").body.availability, "must be opened");
  assert.equal(kennel.findNamed("grams").body, undefined);
  assert.equal(kennel.findNamed("FeedingPlan").reviewScope, undefined);
  assert.equal(kennel.findNamed("Walk").reviewScope, "context only");
});

test("should give a file of functions its name from the path", () => {
  // given
  const base = { "src/kennel/walks.js": ["export function countWalks(walks) {", "  return walks.length;", "}"] };
  const change = { "src/kennel/meals.js": ["export function countMeals(meals) {", "  return meals.length;", "}", "", "export function findFirstMeal(meals) {", "  return meals[0];", "}"] };

  // when
  const { abstractionsFile } = convertChange(base, change);

  // then
  const file = abstractionsFile.abstractions.find(({ name }) => name === "meals");
  const innerNames = abstractionsFile.abstractions.filter(({ enclosingAbstractionId }) => enclosingAbstractionId === file.id).map(({ name }) => name);
  assert.equal(file.reviewScope, undefined);
  assert.deepEqual(innerNames, ["countMeals", "findFirstMeal"]);
});

test("should convert a file that holds no declaration", () => {
  // given
  const base = { "kennel/__init__.py": [""], "kennel/walks.py": ["def count_walks(walks):", "    return len(walks)"] };
  const change = { "kennel/__init__.py": ["from kennel.walks import count_walks"] };

  // when
  const { abstractionsFile } = convertChange(base, change);

  // then
  assert.ok(abstractionsFile.abstractions.length > 0);
});

test("should build no abstraction from test code and list it as skipped", () => {
  // given
  const testPath = "src/test/java/com/kennel/feeding/FeedingPlanTest.java";
  const testClass = ["package com.kennel.feeding;", "", "import org.junit.jupiter.api.Test;", "", "class FeedingPlanTest {", "    @Test", "    void shouldAddTheBonus() {", "        new FeedingPlan(\"Rex\", 2).getDailyGrams(1);", "    }", "}"];

  // when
  const { coverageJson, findNamed } = convertChange(BASE, { ...CHANGE, [testPath]: testClass });

  // then
  assert.equal(findNamed("FeedingPlanTest"), undefined);
  assert.ok(coverageJson.skippedAbstractions.some(({ path: skippedPath }) => skippedPath === testPath));
});

test("should show no line that holds only brackets as a statement", () => {
  // given
  const { id, internals } = kennel.findMethod("getDailyGrams");

  // when
  const statements = readFieldValue(listAbstractionFields(kennel.abstractionsFile, id), "statements").map(({ text }) => text);

  // then
  assert.ok(internals.text.split("\n").some(line => line.trim() === "}"));
  assert.ok(statements.includes("dailyGrams += puppyBonus;"));
  assert.equal(statements.includes("}"), false);
});

test("should ask no check about an abstraction that the source gives as context", async () => {
  // given
  const checks = (await readShippedChecks()).filter(({ id }) => ["PF/misleadingName", "UP/detailsAmongParts"].includes(id));

  // when
  const { pairs, unsent } = matchChecksToAbstractions(kennel.abstractionsFile, checks, [], createPlanFilter({ checkIds: ["PF", "UP"] }));

  // then
  const { id } = kennel.findNamed("Walk");
  assert.equal(pairs.some(({ target }) => target.ids[0] === id), false);
  assert.deepEqual(unsent.filter(({ target }) => target.ids[0] === id).map(({ notCheckedReason }) => notCheckedReason.cause), [NotCheckedCause.GIVEN_AS_CONTEXT, NotCheckedCause.GIVEN_AS_CONTEXT]);
  assert.ok(pairs.some(({ target }) => target.ids[0] === kennel.findNamed("FeedingPlan").id));
});
