import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const runFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const ORDER_RULES_JAVA = "shop/src/main/java/com/example/shop/order/OrderRules.java";
const ORDER_EXPIRY_JAVA = "shop/src/main/java/com/example/shop/order/OrderExpiry.java";
const VARIABLE_JUDGE = "judge-simplicity-variable";

const orderRulesJava = ({ expirationDays = "30", extraFields = [], extraRules = [] } = {}) => [
  "package com.example.shop.order;",
  "",
  "public class OrderRules {",
  `    public static final int ORDER_EXPIRATION_DAYS = ${expirationDays};`,
  "",
  "    private final OrderLifecycle orderLifecycle;",
  ...extraFields,
  "",
  "    public OrderRules(OrderLifecycle orderLifecycle) {",
  "        this.orderLifecycle = orderLifecycle;",
  "    }",
  "",
  "    public void expireStaleOrder(Order order, long daysSinceOrder) {",
  "        if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {",
  "            orderLifecycle.expire(order);",
  "        }",
  "    }",
  ...extraRules,
  "}",
];

const orderExpiryJava = [
  "package com.example.shop.order;",
  "",
  "public class OrderExpiry {",
  "    public boolean isStale(long daysSinceOrder) {",
  "        return daysSinceOrder > OrderRules.ORDER_EXPIRATION_DAYS;",
  "    }",
  "}",
];

const remindRule = [
  "",
  "    public boolean remindsBeforeExpiry(long daysSinceOrder) {",
  "        return daysSinceOrder == ORDER_EXPIRATION_DAYS - 1;",
  "    }",
];

const warningRules = count => Array.from({ length: count }, (_, rule) => [
  "",
  `    public boolean warnsOnDay${rule}(long daysSinceOrder) {`,
  `        return daysSinceOrder == ORDER_EXPIRATION_DAYS - ${rule + 2};`,
  "    }",
]).flat();

const reviewedStep = changeReader => {
  const runFolder = createTemporaryFolder("laminar-constant-uses-run-");
  runFolders.push(runFolder);
  const extract = new WalkedExtract(changeReader);
  extract.writeTo(runFolder, extract.run());
  const step = new PrepareStep(JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"))).run();
  step.writeTo(runFolder);
  return { runFolder, step };
};

const reviewedPatch = (base, change) => {
  const patchFile = path.join(createTemporaryFolder("laminar-constant-uses-patch-"), "change.diff");
  runFolders.push(path.dirname(patchFile));
  fs.writeFileSync(patchFile, scratchChange(base, change).diff);
  return reviewedStep(ChangeReader.createFromPatch(patchFile, null, []));
};

const reviewedRepository = (base, change) => reviewedStep(ChangeReader.createFromRevisions(scratchChange(base, change).repository, "main...change", [], []));

const sliceSectionOf = (reviewed, displayName, sectionName) => {
  const codeUnderReview = reviewed.step.codeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.displayName === displayName && listedCodeUnderReview.judgeType === VARIABLE_JUDGE);
  assert.ok(codeUnderReview, `no variable call for ${displayName}`);
  const text = fs.readFileSync(path.join(reviewed.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
  const section = text.split(/^--- /m).find(sectionText => sectionText.startsWith(`${sectionName}\n`));
  if (!section) return [];
  const lines = section.split("\n").slice(1);
  const fence = lines.findIndex(line => line.startsWith("```"));
  return lines.slice(0, fence < 0 ? lines.length : fence).filter(Boolean);
};

test("should give the variable judge the lines that use a constant over a literal", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava() };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  assert.deepEqual(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references"), [
    `${ORDER_RULES_JAVA}:13: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
  ]);
});

const graceRule = [
  "",
  "    public boolean isInGrace(long daysSinceOrder) {",
  "        return daysSinceOrder <= ORDER_EXPIRATION_DAYS + GRACE_DAYS;",
  "    }",
];

test("should give 1 item of a class the line that declares each field and the uses of its constants only", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraFields: ["    private final int reminderDaysBeforeExpiry;"] }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const fields = "OrderRules#ORDER_EXPIRATION_DAYS, reminderDaysBeforeExpiry";
  assert.deepEqual(sliceSectionOf(reviewed, fields, "ownLines"), [
    "4:     public static final int ORDER_EXPIRATION_DAYS = 30;",
    "7:     private final int reminderDaysBeforeExpiry;",
  ]);
  assert.deepEqual(sliceSectionOf(reviewed, fields, "references"), [
    `${ORDER_RULES_JAVA}:14: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
  ]);
});

test("should make no item of a field named for its own type", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava() };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const variableCodeUnderReviewDisplayNames = reviewed.step.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === VARIABLE_JUDGE).map(codeUnderReview => codeUnderReview.displayName);
  assert.ok(!variableCodeUnderReviewDisplayNames.some(displayName => displayName.includes("orderLifecycle")), variableCodeUnderReviewDisplayNames.join("\n"));
  assert.ok(variableCodeUnderReviewDisplayNames.includes("OrderRules#ORDER_EXPIRATION_DAYS"), variableCodeUnderReviewDisplayNames.join("\n"));
});

test("should take the uses of the constants of 1 item in turn so a constant used once keeps its line", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraFields: ["    private static final int GRACE_DAYS = 2;"], extraRules: [...warningRules(20), ...graceRule] }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  const uses = sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS, GRACE_DAYS", "references");
  assert.equal(uses.length, 12);
  assert.ok(uses.some(use => use.includes("ORDER_EXPIRATION_DAYS + GRACE_DAYS")), uses.join("\n"));
});

test("should list the uses the change makes before the uses it left alone when the repository is read", () => {
  // given
  const base = { [ORDER_RULES_JAVA]: orderRulesJava(), [ORDER_EXPIRY_JAVA]: orderExpiryJava };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ expirationDays: "45", extraRules: remindRule }) };

  // when
  const reviewed = reviewedRepository(base, change);

  // then
  assert.deepEqual(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references"), [
    `${ORDER_RULES_JAVA}:19: return daysSinceOrder == ORDER_EXPIRATION_DAYS - 1;`,
    `${ORDER_RULES_JAVA}:13: if (daysSinceOrder > ORDER_EXPIRATION_DAYS) {`,
    `${ORDER_EXPIRY_JAVA}:5: return daysSinceOrder > OrderRules.ORDER_EXPIRATION_DAYS;`,
  ]);
});

test("should give the variable judge at most 12 lines that use a constant", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava({ extraRules: warningRules(20) }) };

  // when
  const reviewed = reviewedPatch(base, change);

  // then
  assert.equal(sliceSectionOf(reviewed, "OrderRules#ORDER_EXPIRATION_DAYS", "references").length, 12);
});
