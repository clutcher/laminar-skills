import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { planTheReviewOfAShape } from "./review-of-a-change-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));

const FEES = "src/main/kotlin/org/library/fees";
const LOANS = "src/main/kotlin/org/library/loans";

const THE_TWO_TIER_RULES_SHAPE = {
  version: 1,
  folders: [],
  classes: [
    {
      file: `${FEES}/LateFee.kt`, name: "LateFee",
      fields: [{ name: "CHARGED_TIERS", type: "List<Tier>" }],
      methods: [{ name: "isCharged", parameters: [{ name: "member", type: "Member" }], returns: "Boolean", uses: ["CHARGED_TIERS"], body: "fun isCharged(member: Member): Boolean {\n    return memberTierIn(member, CHARGED_TIERS)\n}" }],
    },
    {
      file: `${LOANS}/RenewalPolicy.kt`, name: "RenewalPolicy",
      fields: [{ name: "RENEWING_TIERS", type: "List<Tier>" }],
      methods: [{ name: "isRenewable", parameters: [{ name: "member", type: "Member" }, { name: "loan", type: "Loan" }], returns: "Boolean", uses: ["RENEWING_TIERS"], body: "fun isRenewable(member: Member, loan: Loan): Boolean {\n    return memberTierIn(member, RENEWING_TIERS) && loan.renewals < 2\n}" }],
    },
  ],
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.innerAbstractions)]);

const findNamed = (reviewAbstractions, displayName) => listEveryAbstraction(reviewAbstractions.abstractions).find(abstraction => abstraction.displayName === displayName);

const buildTheTierRun = () => new ShapeAbstractions(readShapeModel(THE_TWO_TIER_RULES_SHAPE), createTemporaryFolder("shape-tiers-"), "tiers.json").buildReviewAbstractions();

test("should list the field and the call of another method that passes a value of the same type to the same call", () => {
  const isCharged = findNamed(buildTheTierRun(), "LateFee#isCharged");

  assert.deepEqual(isCharged.sameDecisionAt.map(({ key, kind, places }) => ({ key, kind, places: places.map(place => `${place.path}:${place.line}: ${place.text}`) })), [{
    key: "Tier, memberTierIn",
    kind: "SHARED_READS",
    places: [`${LOANS}/RenewalPolicy.kt:2: RENEWING_TIERS: List<Tier>`, `${LOANS}/RenewalPolicy.kt:5: return memberTierIn(member, RENEWING_TIERS) && loan.renewals < 2`],
  }]);
});

test("should give a method with a same decision its module and the language family of its search", () => {
  const isCharged = findNamed(buildTheTierRun(), "LateFee#isCharged");

  assert.equal(isCharged.searchScope.family, "jvm");
  assert.ok(isCharged.homeModule);
});

test("should write a decision judge call in a shape run for each method whose decision another method of the shape holds", () => {
  const review = planTheReviewOfAShape(THE_TWO_TIER_RULES_SHAPE, { repository: createTemporaryFolder("shape-tiers-") });

  const judgedMethods = review.listJudgeCalls("judge-simplicity-decision").map(judgeCall => /### U\d+ · method `([^`]+)`/.exec(judgeCall.text)[1]).sort();
  assert.deepEqual(judgedMethods, ["LateFee#isCharged", "RenewalPolicy#isRenewable"]);
});

const createDeskThatChecksAndRecords = (name, methodName, parameterName) => ({
  file: `${LOANS}/${name}.kt`, name, fields: [],
  methods: [
    { name: methodName, visibility: "public", parameters: [{ name: parameterName, type: "String" }], returns: "String", uses: [], body: `fun ${methodName}(${parameterName}: String): String {\n    check(${parameterName})\n    record(${parameterName})\n    return ${parameterName}.toString()\n}` },
    ...["check", "record"].map(ownStep => ({ name: ownStep, visibility: "private", parameters: [{ name: "number", type: "String" }], returns: "Unit", uses: [] })),
  ],
});

test("should write no decision judge call in a shape run when 2 methods call only steps of their own class that have the same names", () => {
  // given
  const twoDesks = { version: 1, folders: [], classes: [createDeskThatChecksAndRecords("LoanDesk", "lendBook", "book"), createDeskThatChecksAndRecords("ReturnDesk", "takeBack", "copy")] };

  // when
  const review = planTheReviewOfAShape(twoDesks);

  // then
  assert.deepEqual(review.listJudgeCalls("judge-simplicity-decision").map(({ shownName }) => shownName), []);
});
