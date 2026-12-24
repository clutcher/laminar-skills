import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { codeUnderReviewOfThePrepareReturn } from "./prepare-return.mjs";
import { graphOfFiles, WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const fixture = name => path.join(here, "fixtures", `${name}.diff`);

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { SliceBuilder } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));
const { readBoundaryRank } = await import(path.join(scripts, "code/extract/tree/BoundaryRank.mjs"));
const { countBranches } = await import(path.join(scripts, "code/extract/abstractions/method/generic/measures/MethodMeasures.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { formatChangedTestListText, formatTestListText, formatTestNameListText, formatTestPlanText } = await import(path.join(scripts, "review/prepare/relations/TestPlanText.mjs"));
const { DIFF_DRIVER_BY_EXTENSION_MAP } = await import(path.join(scripts, "code/inputs/source/Languages.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const extractedFrom = name => {
  const step = new WalkedExtract(ChangeReader.createFromPatch(fixture(name), null, []));
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-review-test-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const preparedFrom = name => new PrepareStep(extractedFrom(name)).run();

const checksOf = (step, displayName, track) => step.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.displayName === displayName && codeUnderReview.track === track)
  .flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

const flatten = abstractions => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const child of abstraction.children) visit(child); };
  for (const root of abstractions) visit(root);
  return found;
};

const abstractionNamed = (extracted, name) => flatten(extracted.abstractions).find(abstraction => abstraction.name === name);

const ownLinesOf = abstraction => (abstraction.slice.sections.find(section => section.section === "ownLines") || { lines: [] }).lines;

test("should schedule the changed method and no boundary above it when only a method body changed", () => {
  // given
  const extracted = extractedFrom("internals-changed");

  // when
  const everyCodeUnderReview = preparedFrom("internals-changed").codeUnderReview;
  const prepared = everyCodeUnderReview.map(codeUnderReview => codeUnderReview.displayName);

  // then
  assert.equal(abstractionNamed(extracted, "LoanLedger").changeKind, "INTERNALS_CHANGED");
  assert.equal(abstractionNamed(extracted, "outstandingBalance").changeKind, "INTERNALS_CHANGED");
  assert.deepEqual(everyCodeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === "LoanLedger"), []);
  assert.ok(prepared.includes("LoanLedger#outstandingBalance"));
});

test("should name the created variable inside the created private method when a private method is added", () => {
  // given
  const extracted = extractedFrom("created-private-method");

  // when
  const method = abstractionNamed(extracted, "accruedFees");
  const variable = abstractionNamed(extracted, "fees");

  // then
  assert.equal(method.changeKind, "CREATED");
  assert.equal(method.visibility, "PRIVATE");
  assert.equal(variable.changeKind, "CREATED");
  assert.equal(variable.displayName, "fees in LoanLedger#accruedFees");
});

test("should read the change as a move when a file changes folder", () => {
  // given
  const extracted = extractedFrom("moved-file");

  // when
  const moved = abstractionNamed(extracted, "Borrower");
  const module = flatten(extracted.abstractions).find(abstraction => abstraction.scale === "MODULE");

  // then
  assert.equal(moved.changeKind, "MOVED");
  assert.equal(module.changeKind, "BOUNDARY_CHANGED");
});

test("should schedule nothing when the change only reorders imports", () => {
  // given
  const extracted = extractedFrom("import-reorder");

  // when
  const everyCodeUnderReview = preparedFrom("import-reorder").codeUnderReview;

  // then
  assert.equal(extracted.counts.trivialHunks, 1);
  assert.equal(extracted.counts.droppedAsTrivial, 1);
  assert.equal(everyCodeUnderReview.length, 0);
});

test("should list every other place of one rule when the same decision stands in three places", () => {
  // given
  const extracted = extractedFrom("one-rule-three-places");

  // when
  const occurrence = abstractionNamed(extracted, "isOverdue").sameDecisionAt.find(found => found.key === "LOAN_OVERDUE");

  // then
  assert.equal(occurrence.kind, "LITERAL");
  assert.equal(occurrence.places.length, 3);
  assert.deepEqual(occurrence.places.map(place => path.posix.basename(place.path)).sort(),
    ["LedgerReport.java", "OverdueNotice.java", "ReminderJob.java"]);
});

test("should open no same rule entry when a created variable is used on the next line", () => {
  // given
  const extracted = extractedFrom("literal-in-another-class");

  // when
  const variable = abstractionNamed(extracted, "fee");
  const checks = preparedFrom("literal-in-another-class").codeUnderReview
    .filter(codeUnderReview => codeUnderReview.displayName === variable.displayName).flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.equal(variable.changeKind, "CREATED");
  assert.deepEqual(variable.sameDecisionAt, []);
  assert.deepEqual(checks, ["S2"]);
});

test("should open one same rule entry when a created method uses a literal another class also uses", () => {
  // given
  const extracted = extractedFrom("literal-in-another-class");

  // when
  const occurrences = abstractionNamed(extracted, "lateFeeFor").sameDecisionAt;

  // then
  assert.equal(occurrences.length, 1);
  assert.equal(occurrences[0].key, "LATE_FEE_TIER_B");
  assert.equal(occurrences[0].kind, "LITERAL");
  assert.deepEqual(occurrences[0].places.map(place => path.posix.basename(place.path)), ["FeeSchedule.java"]);
});

test("should keep a name found elsewhere as an occurrence and open no same rule entry for it", () => {
  // given
  const extracted = extractedFrom("one-rule-three-places");

  // when
  const method = abstractionNamed(extracted, "isOverdue");

  // then
  assert.deepEqual(method.sameDecisionAt.map(occurrence => occurrence.kind), ["LITERAL", "READ_IDENTIFIER"]);
  assert.ok(method.occurrences.length > 0);
  assert.ok(method.occurrences.every(occurrence => occurrence.kind === "IDENTIFIER"));
  assert.ok(method.occurrences.some(occurrence => occurrence.key === "status"));
});

test("should make the bare nested name an abstraction of its own when the change names a type by it", () => {
  // given
  const extracted = extractedFrom("bare-nested-name");

  // when
  const form = abstractionNamed(extracted, "Renewed");
  const checks = preparedFrom("bare-nested-name").codeUnderReview
    .filter(codeUnderReview => codeUnderReview.displayName === "LoanEvent.Renewed").flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.equal(form.scale, "CLASS");
  assert.equal(form.changeKind, "REFERENCE");
  assert.equal(form.displayName, "LoanEvent.Renewed");
  assert.deepEqual(checks, ["S2"]);
  assert.ok(form.referenceLines.some(line => line.includes("import com.fable.lending.domain.LoanEvent.Renewed")));
  assert.ok(form.referenceLines.some(line => line.includes("Renewed.class::isInstance")));
});

test("should number a reference line by its own new file line when the import sits on a context line of the hunk", () => {
  // given
  const extracted = extractedFrom("context-lines-around-the-change");

  // when
  const form = abstractionNamed(extracted, "Renewed");

  // then
  assert.equal(form.referenceLines[0], "10: import com.fable.lending.domain.LoanEvent.Renewed;");
  assert.equal(form.lines.from, 10);
});

test("should number a reference line by its own new file line when a context line comes before it in the hunk", () => {
  // given
  const extracted = extractedFrom("context-lines-around-the-change");

  // when
  const form = abstractionNamed(extracted, "Settled");
  const method = abstractionNamed(extracted, "wasRenewedThenSettled");

  // then
  assert.equal(form.referenceLines[0], "11: import com.fable.lending.domain.LoanEvent.Settled;");
  assert.equal(form.referenceLines[1], "47: && loan.history().stream().anyMatch(Settled.class::isInstance);");
  assert.equal(method.lines.from, 45);
  assert.deepEqual(ownLinesOf(method)[0], "45:     public boolean wasRenewedThenSettled(Loan loan) {");
});

test("should count no new file line for a removed line when it numbers the added line of a hunk", () => {
  // given
  const extracted = extractedFrom("removed-lines-before-the-change");

  // when
  const method = abstractionNamed(extracted, "outstandingBalance");

  // then
  assert.deepEqual(ownLinesOf(method), ["20:         Money fees = accruedFees(borrower);"]);
});

test("should open no same rule entry on a test abstraction when the test holds a literal another file holds", () => {
  // given
  const extracted = extractedFrom("test-holds-a-literal");

  // when
  const testMethod = abstractionNamed(extracted, "shouldFlagTheLoanWhenTheTariffIsTierB");

  // then
  assert.ok(testMethod.isTest);
  assert.deepEqual(testMethod.sameDecisionAt, []);
  assert.ok(testMethod.occurrences.some(occurrence => occurrence.key === "LATE_FEE_TIER_B"));
});

test("should give a local variable the boundary rank of the method that holds it", () => {
  // given
  const extracted = extractedFrom("created-private-method");

  // when
  const method = abstractionNamed(extracted, "accruedFees");
  const variable = abstractionNamed(extracted, "fees");

  // then
  assert.equal(method.boundaryRank, "DOMAIN_MODEL");
  assert.equal(variable.boundaryRank, method.boundaryRank);
});

test("should name the screen field a prevention check needs and leave validate at the boundary to its own judge when a private method is created", () => {
  // given
  const prepared = preparedFrom("created-private-method");

  // when
  const prevention = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "PREVENTION");
  const excludeIllegalStates = prevention.checks.find(check => check.id === "CP1");
  const removeHiddenDependencies = prevention.checks.find(check => check.id === "CP5");

  // then
  assert.equal(prevention.displayName, "LoanLedger#accruedFees");
  assert.deepEqual(excludeIllegalStates.fields, ["encodesCaseAsPrimitiveOrFallback"]);
  assert.deepEqual(removeHiddenDependencies.fields, []);
  assert.ok(!prevention.checks.some(check => check.id === "CP6"));
});

test("should write the run files and print the counts when the command line runs both steps", () => {
  // given
  const runFolder = createTemporaryFolder("laminar-review-cli-");

  // when
  const extracted = execFileSync("node", [path.join(scripts, "runReview.mjs"), "extract", "--run", runFolder, "--diff", fixture("created-private-method")], { encoding: "utf8" });
  const preparedOutput = execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder], { encoding: "utf8" });

  // then
  assert.match(extracted, /extract: mode PATCH/);
  assert.match(preparedOutput, /prepare: \d+ abstraction\(s\) under review/);
  assert.ok(fs.existsSync(path.join(runFolder, "code-graph.json")));
  assert.ok(fs.existsSync(path.join(runFolder, "review-abstractions.json")));
  assert.equal(fs.existsSync(path.join(runFolder, "tree.json")), false);
  assert.ok(fs.existsSync(path.join(runFolder, "prepare.json")));
  const written = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8"));
  assert.ok(written.codeUnderReview.length > 0);
  assert.ok(fs.readdirSync(path.join(runFolder, "screen-batches")).length > 0);
  assert.doesNotMatch(preparedOutput, /"judgeCalls"/);
  assert.doesNotMatch(preparedOutput, /"slice"/);
  fs.rmSync(runFolder, { recursive: true, force: true });
});

test("should write one file of the code under review per abstraction and judge type and name no slice in what it prints", () => {
  // given
  const runFolder = createTemporaryFolder("laminar-review-code-");
  execFileSync("node", [path.join(scripts, "runReview.mjs"), "extract", "--run", runFolder, "--diff", fixture("created-private-method")], { encoding: "utf8" });

  // when
  const prepared = execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder], { encoding: "utf8" });

  // then
  const resultLine = prepared.split("\n").find(line => line.startsWith("RESULT "));
  const result = JSON.parse(resultLine.slice("RESULT ".length));
  const written = JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")).codeUnderReview;
  assert.equal(result.counts.codeUnderReview, written.length);
  assert.equal(result.codeUnderReview.list.length, written.length);
  assert.ok(resultLine.length < 4096);
  assert.doesNotMatch(resultLine, /"slice"/);
  assert.deepEqual(codeUnderReviewOfThePrepareReturn(result)[0], {
    id: written[0].id,
    abstraction: Number(written[0].abstractionId.replace("A", "")),
    judgeType: written[0].judgeType,
    checks: written[0].checks.map(check => check.id),
  });
  assert.equal(result.fileForm, "code-under-review/{id}-{judgeType}.md");
  assert.deepEqual(result.gate.CP1, ["encodesCaseAsPrimitiveOrFallback"]);
  assert.equal(result.gate.CP6, undefined);
  const fileOfTheFirst = result.fileForm.replace("{id}", written[0].id).replace("{judgeType}", written[0].judgeType);
  assert.equal(fileOfTheFirst, `code-under-review/${written[0].id}-${written[0].judgeType}.md`);
  const text = fs.readFileSync(path.join(runFolder, fileOfTheFirst), "utf8");
  assert.match(text, /^### U1 · /m);
  assert.match(text, /^Slice:$/m);
  assert.doesNotMatch(text, /Screen answers/);
  fs.rmSync(runFolder, { recursive: true, force: true });
});

test("should write its own file and name no screen field when the searches found a second place for a decision", () => {
  // given
  const step = preparedFrom("second-owner-by-name-words");
  const runFolder = createTemporaryFolder("laminar-review-decision-");

  // when
  const owner = step.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "DECISION");
  const prepared = step.buildPreparedReturn(step.writeTo(runFolder));

  // then
  assert.ok(owner.sameDecisionAt.length > 0);
  assert.deepEqual(owner.checks.map(check => check.fields), [[]]);
  assert.deepEqual(codeUnderReviewOfThePrepareReturn(prepared).find(judgeCall => judgeCall.id === owner.id),
    { id: owner.id, abstraction: Number(owner.abstractionId.replace("A", "")), judgeType: "judge-simplicity-decision", checks: ["S1"] });
  const fileOfTheOwner = prepared.fileForm.replace("{id}", owner.id).replace("{judgeType}", "judge-simplicity-decision");
  assert.equal(fileOfTheOwner, `code-under-review/${owner.id}-judge-simplicity-decision.md`);
  assert.ok(fs.existsSync(path.join(runFolder, fileOfTheOwner)));
  fs.rmSync(runFolder, { recursive: true, force: true });
});

test("should name a second owner that shares two name words when no identifier and no literal reaches it", () => {
  // given
  const extracted = extractedFrom("second-owner-by-name-words");

  // when
  const method = abstractionNamed(extracted, "suppressRebateWhenTariffFailed");
  const occurrence = method.sameDecisionAt.find(found => found.kind === "NAME_STEMS");
  const owner = preparedFrom("second-owner-by-name-words").codeUnderReview
    .filter(codeUnderReview => codeUnderReview.displayName === "RebateResolver#suppressRebateWhenTariffFailed" && codeUnderReview.track === "DECISION");
  const checks = owner.flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.ok(!method.sameDecisionAt.some(found => found.kind === "LITERAL" || found.kind === "WINDOW"));
  assert.equal(occurrence.places.length, 1);
  assert.equal(path.posix.basename(occurrence.places[0].path), "PricingOutcome.java");
  assert.equal(occurrence.places[0].line, 19);
  assert.ok(occurrence.places[0].text.includes("hasAnyPricingFailure"));
  assert.deepEqual(checks, ["S1"]);
  assert.deepEqual(owner.map(codeUnderReview => codeUnderReview.judgeType), ["judge-simplicity-decision"]);
});

test("should name a method of a nested type by the whole chain of its holders when the extract lists the declarations", () => {
  // given
  const extracted = extractedFrom("nested-type-declarations");

  // when
  const displayNameAt = line => extracted.abstractionsOfTheChange
    .filter(declared => declared.from <= line && line <= declared.to)
    .sort((left, right) => right.from - left.from)[0].displayName;

  // then
  assert.equal(displayNameAt(6), "LoanStatement#lineCount");
  assert.equal(displayNameAt(11), "LoanStatement.Line#hasTariffFailedNotice");
  assert.equal(displayNameAt(9), "LoanStatement.Line");
});

test("should give Incomplete Mental Model to one decision judge and to no other code under review", () => {
  // given
  const prepared = preparedFrom("one-rule-three-places");

  // when
  const owners = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "DECISION");
  const elsewhere = prepared.codeUnderReview
    .filter(codeUnderReview => codeUnderReview.track !== "DECISION")
    .flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.ok(owners.length > 0);
  assert.ok(owners.every(decisionCodeUnderReview => decisionCodeUnderReview.judgeType === "judge-simplicity-decision"));
  assert.ok(owners.every(decisionCodeUnderReview => decisionCodeUnderReview.sameDecisionAt.length > 0));
  assert.ok(owners.every(decisionCodeUnderReview => decisionCodeUnderReview.checks.map(check => check.id).join(",") === "S1"));
  assert.ok(!elsewhere.includes("S1"));
});

test("should name no second owner by name words when the two names share one word only", () => {
  // given
  const extracted = extractedFrom("one-rule-three-places");

  // when
  const method = abstractionNamed(extracted, "isOverdue");

  // then
  assert.ok(!method.sameDecisionAt.some(found => found.kind === "NAME_STEMS"));
});

test("should send a created test method to 1 judge that answers its Simplicity questions and Test Behavior in 1 call", () => {
  // given
  const step = preparedFrom("test-holds-a-literal");

  // when
  const displayName = "LoanLedgerTest#shouldFlagTheLoanWhenTheTariffIsTierB";
  const codeUnderReviewOfTheDisplayName = step.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === displayName);

  // then
  assert.deepEqual(codeUnderReviewOfTheDisplayName.map(codeUnderReview => codeUnderReview.judgeType), ["judge-correctness-simplicity-test-method"]);
  assert.deepEqual(checksOf(step, displayName, "TEST_METHOD"), ["S2", "S5", "CD2"]);
});

test("should schedule no schema check on a test method with no blank line and no phase comment, nor on a method of production code", () => {
  // given
  const testMethod = preparedFrom("test-holds-a-literal");
  const productionMethod = preparedFrom("internals-changed");

  // when
  const onTheTest = checksOf(testMethod, "LoanLedgerTest#shouldFlagTheLoanWhenTheTariffIsTierB", "TEST_METHOD");
  const onTheProduction = checksOf(productionMethod, "LoanLedger#outstandingBalance", "SIMPLICITY");

  // then
  assert.ok(!onTheTest.includes("S4"));
  assert.ok(!onTheProduction.includes("S4"));
  assert.deepEqual(onTheProduction, ["S2", "S5"]);
});

test("should schedule the schema check on no test class, because a class holds no schema a reader carries", () => {
  // given
  const step = preparedFrom("test-class-created");

  // when
  const onTheTestClass = checksOf(step, "LateFeeTest", "SIMPLICITY");

  // then
  assert.ok(!onTheTestClass.includes("S4"));
});

test("should make a created test class a class scale abstraction carrying the naming questions and no detection check", () => {
  // given
  const step = preparedFrom("test-class-created");

  // when
  const classes = step.codeUnderReview.filter(codeUnderReview => codeUnderReview.scale === "CLASS");

  // then
  assert.deepEqual(classes.map(type => [type.displayName, type.judgeType, type.checks.map(check => check.id)]), [
    ["LateFeeTest", "judge-simplicity-class", ["S2", "S5"]],
    ["LateFeeTest", "judge-simplicity-class-inner-abstractions", ["S5"]],
  ]);
});

test("should give a test class whose body changed no call of its own when only one of its methods changed", () => {
  // given
  const step = preparedFrom("test-holds-a-literal");

  // when
  const onTheTestClass = step.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === "LoanLedgerTest");

  // then
  assert.deepEqual(onTheTestClass, []);
});

test("should schedule every judge type the run needs and name it on every abstraction", () => {
  // given
  const step = preparedFrom("created-private-method");

  // when
  const types = [...new Set(step.codeUnderReview.map(codeUnderReview => codeUnderReview.judgeType))].sort();

  // then
  assert.ok(step.codeUnderReview.every(codeUnderReview => codeUnderReview.judgeType));
  assert.ok(types.includes("judge-simplicity-method"));
  assert.ok(types.includes("judge-correctness-prevention"));
  assert.ok(types.every(type => type.startsWith("judge-")));
});

test("should give a module its own listing and the names beside it when the slice is built from a repository", () => {
  // given
  const repository = createTemporaryFolder("laminar-listing-test-");
  fs.mkdirSync(path.join(repository, "lending", "orders"), { recursive: true });
  fs.mkdirSync(path.join(repository, "lending", "pricing"), { recursive: true });
  fs.writeFileSync(path.join(repository, "lending", "orders", "Order.java"), "record Order() {}\n");
  const builder = new SliceBuilder({ mode: "REPOSITORY", repository, files: [] });

  // when
  const slice = builder.buildSlice({ scale: "MODULE", path: "lending/orders" });

  // then
  assert.deepEqual(slice.sections.map(section => section.section), ["fileList", "siblings"]);
  assert.deepEqual(slice.sections[0].lines, ["lending/orders/Order.java"]);
  assert.deepEqual(slice.sections[1].lines, ["lending/pricing"]);
  fs.rmSync(repository, { recursive: true, force: true });
});

const SHIPPING_BASE = {
  "shipping/src/main/java/com/example/shipping/web/DispatchController.java": [
    "package com.example.shipping.web;",
    "",
    "public class DispatchController {",
    "",
    "    private final DispatchService dispatchService;",
    "",
    "    public DispatchController(DispatchService dispatchService) {",
    "        this.dispatchService = dispatchService;",
    "    }",
    "",
    "    public String dispatch(String orderId) {",
    "        return orderId;",
    "    }",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/DispatchService.java": [
    "package com.example.shipping.app;",
    "",
    "public class DispatchService {",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/LabelService.java": [
    "package com.example.shipping.app;",
    "",
    "public class LabelService {",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/ReceiptService.java": [
    "package com.example.shipping.app;",
    "",
    "public class ReceiptService {",
    "}",
  ],
  "shipping/src/test/java/com/example/shipping/web/DispatchControllerTest.java": [
    "package com.example.shipping.web;",
    "",
    "class DispatchControllerTest {",
    "",
    "    private final DispatchController controller = new DispatchController(new DispatchService());",
    "",
    "    void shouldDispatchTheOrder() {",
    "        controller.dispatch(\"order-1\");",
    "    }",
    "}",
  ],
};

const SHIPPING_CHANGE = {
  "shipping/src/main/java/com/example/shipping/web/DispatchController.java": [
    "package com.example.shipping.web;",
    "",
    "public class DispatchController {",
    "",
    "    private final DispatchService dispatchService;",
    "",
    "    public DispatchController(DispatchService dispatchService) {",
    "        this.dispatchService = dispatchService;",
    "    }",
    "",
    "    public String dispatch(String orderId) {",
    "        return dispatchService.planDispatch(orderId);",
    "    }",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/DispatchService.java": [
    "package com.example.shipping.app;",
    "",
    "public class DispatchService {",
    "",
    "    public String planDispatch(String orderId) {",
    "        return orderId;",
    "    }",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/LabelService.java": [
    "package com.example.shipping.app;",
    "",
    "public class LabelService {",
    "",
    "    public String printLabel(String orderId) {",
    "        return orderId;",
    "    }",
    "}",
  ],
  "shipping/src/main/java/com/example/shipping/app/ReceiptService.java": [
    "package com.example.shipping.app;",
    "",
    "public class ReceiptService {",
    "",
    "    public String printReceipt(String orderId) {",
    "        return orderId;",
    "    }",
    "}",
  ],
  "shipping/src/test/java/com/example/shipping/app/ReceiptServiceTest.java": [
    "package com.example.shipping.app;",
    "",
    "class ReceiptServiceTest {",
    "",
    "    void shouldPrintTheOrderIdOnTheReceipt() {",
    "        new ReceiptService().printReceipt(\"order-1\");",
    "    }",
    "}",
  ],
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const shippingRepository = () => {
  const repository = createTemporaryFolder("laminar-reach-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, SHIPPING_BASE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, SHIPPING_CHANGE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const writtenFrom = change => {
  const step = new WalkedExtract(change);
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-review-test-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const shippingExtracted = repository => writtenFrom(ChangeReader.createFromRevisions(repository, "main...change", [], []));

const shippingPatchExtracted = repository => {
  const patch = path.join(repository, "change.diff");
  fs.writeFileSync(patch, execFileSync("git", ["diff", "main...change"], { cwd: repository, encoding: "utf8" }));
  return writtenFrom(ChangeReader.createFromPatch(patch, null, []));
};

const testsFoundBySearchOf = reach => reach.ranked
  .filter(reachingTest => reachingTest.kind !== "ONLY_IN_THE_CHANGE")
  .map(reachingTest => path.posix.basename(reachingTest.path));

const testsMarkedFor = (extracted, displayName) => {
  const testPlan = new PrepareStep(extracted).run().codeUnderReview.find(codeUnderReview => codeUnderReview.track === "TEST_PLAN");
  const boundary = testPlan.boundaries.find(boundary => boundary.displayName === displayName);
  return testPlan.tests.filter(plannedTest => boundary.testMarks.includes(plannedTest.mark)).map(plannedTest => path.posix.basename(plannedTest.path));
};

test("should rank a folder codebases use for an entry boundary as an in adapter", () => {
  // given
  const controller = "shipping/src/main/java/com/example/shipping/controller/OrderController.java";
  const graphql = "shipping/src/main/java/com/example/shipping/graphql/OrderQueries.java";
  const service = "shipping/src/main/java/com/example/shipping/pricing/OrderPricing.java";

  // when
  const graph = graphOfFiles(Object.fromEntries([controller, graphql, service].map(given => [given, ["class Placeholder {", "}"]])));
  const ranks = [controller, graphql, service].map(given => readBoundaryRank(graph.findRolesOfTheFile(given), graph.findFolderRoles(given), "EXPOSED"));

  // then
  assert.deepEqual(ranks, ["IN_CODE", "IN_CODE", "MODULE_BOUNDARY"]);
});

test("should rank a type an entry mark of its framework annotates as an entry boundary even where the folder says nothing", () => {
  // given
  const api = "shipping/src/main/java/com/example/shipping/notify/OrderApi.java";
  const bare = "shipping/src/main/java/com/example/shipping/notify/OrderLog.java";
  const resolver = "shipping/src/orders/orders.resolver.ts";
  const repository = "shipping/src/main/java/com/example/shipping/notify/OrderRepository.java";
  const graph = graphOfFiles({
    [api]: ["import org.springframework.web.bind.annotation.RestController;", "@RestController", "public class OrderApi {", "}"],
    [bare]: ["public class OrderLog {", "}"],
    [resolver]: ["import { Resolver } from '@nestjs/graphql';", "@Resolver(() => Order)", "export class OrdersResolver {}"],
    [repository]: ["import org.springframework.data.jpa.repository.Query;", "public interface OrderRepository {", "    @Query(\"select o from Order o\")", "    List<Order> findAll();", "}"],
  });

  // when
  const rankOf = filePath => readBoundaryRank(graph.findRolesOfTheFile(filePath), graph.findFolderRoles(filePath), "EXPOSED");

  // then
  assert.equal(rankOf(bare), "MODULE_BOUNDARY");
  assert.equal(rankOf(api), "IN_CODE");
  assert.equal(rankOf(resolver), "IN_CODE");
  assert.equal(rankOf(repository), "MODULE_BOUNDARY");
});

test("should not rank a Python class as an entry boundary for a Spring annotation, which no face of Python reads", () => {
  // given
  const api = "shipping/notify/order_api.py";
  const graph = graphOfFiles({ [api]: ["@RestController", "class OrderApi:", "    pass"] });

  // when
  const rank = readBoundaryRank(graph.findRolesOfTheFile(api), graph.findFolderRoles(api), "EXPOSED");

  // then
  assert.equal(rank, "MODULE_BOUNDARY");
});

test("should name the test that drives the entry boundary above a service when the test reaches it in two hops", () => {
  // given
  const repository = shippingRepository();

  // when
  const extracted = shippingExtracted(repository);
  const reach = abstractionNamed(extracted, "DispatchService").reachingTests;

  // then
  assert.equal(reach.known, true);
  assert.deepEqual(testsFoundBySearchOf(reach), ["DispatchControllerTest.java"]);
  assert.deepEqual(testsMarkedFor(extracted, "DispatchService"), ["DispatchControllerTest.java"]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should mark no test for a boundary when no test in the repository reaches it", () => {
  // given
  const repository = shippingRepository();

  // when
  const extracted = shippingExtracted(repository);
  const reach = abstractionNamed(extracted, "LabelService").reachingTests;

  // then
  assert.equal(reach.known, true);
  assert.deepEqual(testsFoundBySearchOf(reach), []);
  assert.deepEqual(testsMarkedFor(extracted, "LabelService"), []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should count a test the change itself adds as a test that reaches the boundary", () => {
  // given
  const repository = shippingRepository();

  // when
  const extracted = shippingExtracted(repository);
  const reach = abstractionNamed(extracted, "ReceiptService").reachingTests;

  // then
  assert.equal(reach.known, true);
  assert.deepEqual(reach.files.map(given => path.posix.basename(given)), ["ReceiptServiceTest.java"]);
  assert.deepEqual(testsMarkedFor(extracted, "ReceiptService"), ["ReceiptServiceTest.java"]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should search only the patch and mark no test for a boundary when the patch carries no test that reaches it", () => {
  // given
  const repository = shippingRepository();

  // when
  const extracted = shippingPatchExtracted(repository);
  const label = abstractionNamed(extracted, "LabelService").reachingTests;
  const receipt = abstractionNamed(extracted, "ReceiptService").reachingTests;

  // then
  assert.equal(extracted.mode, "PATCH");
  assert.deepEqual([label.known, label.onlyThePatch], [true, true]);
  assert.deepEqual(testsFoundBySearchOf(label), []);
  assert.deepEqual(testsFoundBySearchOf(receipt), ["ReceiptServiceTest.java"]);
  assert.deepEqual(testsMarkedFor(extracted, "LabelService"), []);
  assert.deepEqual(testsMarkedFor(extracted, "ReceiptService"), ["ReceiptServiceTest.java"]);
  fs.rmSync(repository, { recursive: true, force: true });
});

const ZONES_PRICED_BY_A_TEST_OF_THEIR_OWN = 15;

const MORE_ZONE_TESTS = Array.from({ length: ZONES_PRICED_BY_A_TEST_OF_THEIR_OWN }, (nothing, index) => [
  "",
  "    @Test",
  `    void shouldPriceZone${index + 1}AtTheBaseTariff() {`,
  `        assertThat(controller.price("ZONE${index + 1}")).isEqualTo(100);`,
  "    }",
]).flat();

const PRICING_BASE = {
  "pricing/src/main/java/com/example/pricing/web/PriceController.java": [
    "package com.example.pricing.web;",
    "",
    "@RestController",
    "public class PriceController {",
    "",
    "    private final TariffService tariffService;",
    "",
    "    public PriceController(TariffService tariffService) {",
    "        this.tariffService = tariffService;",
    "    }",
    "",
    "    public int price(String zone) {",
    "        return tariffService.tariffFor(zone);",
    "    }",
    "}",
  ],
  "pricing/src/main/java/com/example/pricing/app/TariffService.java": [
    "package com.example.pricing.app;",
    "",
    "public class TariffService {",
    "",
    "    public int tariffFor(String zone) {",
    "        if (zone.equals(\"CITY\")) {",
    "            return 100;",
    "        }",
    "        if (zone.equals(\"SUBURB\")) {",
    "            return 200;",
    "        }",
    "        return 300;",
    "    }",
    "}",
  ],
  "pricing/src/test/java/com/example/pricing/web/PriceControllerTest.java": [
    "package com.example.pricing.web;",
    "",
    "class PriceControllerTest {",
    "",
    "    private final PriceController controller = new PriceController(new TariffService());",
    "",
    "    @Test",
    "    void shouldPriceACityZoneAtTheBaseTariff() {",
    "        assertThat(controller.price(\"CITY\")).isEqualTo(100);",
    "    }",
    "}",
  ],
};

const PRICING_CHANGE = {
  "pricing/src/main/java/com/example/pricing/app/TariffService.java": [
    "package com.example.pricing.app;",
    "",
    "public class TariffService {",
    "",
    "    private final SurchargeRules surchargeRules = new SurchargeRules();",
    "",
    "    public int tariffFor(String zone) {",
    "        if (zone.equals(\"CITY\")) {",
    "            return 100;",
    "        }",
    "        if (zone.equals(\"SUBURB\")) {",
    "            return 200;",
    "        }",
    "        if (zone.equals(\"RURAL\")) {",
    "            return 300 + surchargeRules.surchargeFor(zone);",
    "        }",
    "        return 300;",
    "    }",
    "}",
  ],
  "pricing/src/main/java/com/example/pricing/app/SurchargeRules.java": [
    "package com.example.pricing.app;",
    "",
    "public class SurchargeRules {",
    "",
    "    public int surchargeFor(String zone) {",
    "        if (zone.equals(\"RURAL\")) {",
    "            return 400;",
    "        }",
    "        return 0;",
    "    }",
    "}",
  ],
  "pricing/src/test/java/com/example/pricing/web/PriceControllerTest.java": [
    "package com.example.pricing.web;",
    "",
    "class PriceControllerTest {",
    "",
    "    private final PriceController controller = new PriceController(new TariffService());",
    "",
    "    @Test",
    "    void shouldPriceACityZoneAtTheBaseTariff() {",
    "        assertThat(controller.price(\"CITY\")).isEqualTo(100);",
    "    }",
    "",
    "    @Test",
    "    void shouldAddTheRuralSurchargeToTheBaseTariff() {",
    "        assertThat(controller.price(\"RURAL\")).isEqualTo(500);",
    "    }",
    ...MORE_ZONE_TESTS,
    "",
    "    @ParameterizedTest",
    "    @EnumSource(value = ServiceLevel.class, names = { \"NEXT_DAY\", \"SAME_DAY\" })",
    "    void shouldPriceEveryServiceLevelAboveTheBaseTariff(ServiceLevel serviceLevel) {",
    "        assertThat(controller.price(serviceLevel.name())).isGreaterThan(100);",
    "    }",
    "}",
  ],
};

const pricingRepository = () => {
  const repository = createTemporaryFolder("laminar-obligation-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, PRICING_BASE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, PRICING_CHANGE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const testPlanOf = step => step.codeUnderReview.find(codeUnderReview => codeUnderReview.track === "TEST_PLAN");

const boundariesOf = step => testPlanOf(step).boundaries.map(boundary => boundary.displayName);

const NO_LIST_FILES = { repositoryRoot: "", changedTestListFile: "", testListFile: "", testNameListFile: "" };

test("should count an explicit branch, a short-circuit operator and a catch clause as the branch forms a regular expression reads", () => {
  // given
  const body = [
    "if (zone == RURAL) {",
    "    return NATIONAL;",
    "}",
    "// if this comment named a branch it would not count",
    "boolean express = fast && paid;",
    "String label = name != null ? name : \"none\";",
    "String text = \"an if inside a string is not a branch\";",
    "try {",
    "    send();",
    "} catch (IOException failure) {",
    "    return NONE;",
    "}",
  ];

  // when
  const counts = countBranches(body);

  // then
  assert.equal(counts.explicitBranchCount, 2);
  assert.equal(counts.shortCircuitCount, 1);
  assert.equal(counts.catchClauseCount, 1);
});

test("should plan the tests of a created class and of a class whose method body changed in 1 test plan call", () => {
  // given
  const repository = pricingRepository();

  // when
  const extracted = shippingExtracted(repository);
  const step = new PrepareStep(extracted).run();

  // then
  assert.deepEqual(boundariesOf(step), ["SurchargeRules", "TariffService"]);
  assert.equal(step.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "TEST_PLAN").length, 1);
  assert.equal(abstractionNamed(extracted, "SurchargeRules").measures.explicitBranchCount, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should plan no test for a test class the change touched and give it no detection check", () => {
  // given
  const repository = pricingRepository();

  // when
  const step = new PrepareStep(shippingExtracted(repository)).run();
  const onTheTestClass = step.codeUnderReview
    .filter(codeUnderReview => codeUnderReview.displayName === "PriceControllerTest")
    .flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.ok(!boundariesOf(step).includes("PriceControllerTest"));
  assert.ok(onTheTestClass.every(check => !check.startsWith("CD")));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should list every reaching test file with the names of its test methods and no test body in the test plan", () => {
  // given
  const repository = pricingRepository();

  // when
  const step = new PrepareStep(shippingExtracted(repository)).run();
  const testPlan = testPlanOf(step);
  const text = formatTestNameListText(testPlan);

  // then
  assert.ok(formatChangedTestListText(testPlan).includes("pricing/src/test/java/com/example/pricing/web/PriceControllerTest.java"));
  assert.ok(!formatTestListText(testPlan).includes("pricing/src/test/java/com/example/pricing/web/PriceControllerTest.java"));
  assert.ok(text.includes("pricing/src/test/java/com/example/pricing/web/PriceControllerTest.java"));
  assert.ok(text.includes("- shouldPriceACityZoneAtTheBaseTariff"));
  assert.ok(text.includes("- shouldAddTheRuralSurchargeToTheBaseTariff"));
  assert.ok(!text.includes("isEqualTo(500)"));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should list every test method name a reaching test class declares, with no cap", () => {
  // given
  const repository = pricingRepository();

  // when
  const step = new PrepareStep(shippingExtracted(repository)).run();
  const testPlan = testPlanOf(step);
  const names = testPlan.tests.flatMap(plannedTest => plannedTest.methods);
  const text = formatTestNameListText(testPlan);

  // then
  assert.equal(names.length, ZONES_PRICED_BY_A_TEST_OF_THEIR_OWN + 3);
  assert.ok(text.includes(`    - shouldPriceZone${ZONES_PRICED_BY_A_TEST_OF_THEIR_OWN}AtTheBaseTariff`));
  assert.ok(!text.includes("more the file declares"));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should read no test method name from an annotation standing above a test method", () => {
  // given
  const repository = pricingRepository();

  // when
  const step = new PrepareStep(shippingExtracted(repository)).run();
  const testPlan = testPlanOf(step);
  const names = testPlan.tests.flatMap(plannedTest => plannedTest.methods);

  // then
  assert.ok(!names.includes("EnumSource"));
  assert.ok(!names.includes("ParameterizedTest"));
  assert.ok(!formatTestNameListText(testPlan).includes("- EnumSource"));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should count the branches of a changed class that stand on lines the change created and every branch of a created class", () => {
  // given
  const repository = pricingRepository();

  // when
  const extracted = shippingExtracted(repository);
  const step = new PrepareStep(extracted).run();
  const changed = abstractionNamed(extracted, "TariffService").changedBranches;
  const created = abstractionNamed(extracted, "SurchargeRules").changedBranches;
  const testPlan = testPlanOf(step);

  // then
  assert.equal(changed.counted, 3);
  assert.equal(changed.onChangedLines, 1);
  assert.equal(changed.lines.length, 1);
  assert.equal(created.counted, 1);
  assert.equal(created.onChangedLines, 1);
  assert.ok(formatTestPlanText(testPlan, NO_LIST_FILES).includes("Branches on changed lines: 1 of 3 · lines: "));
  fs.rmSync(repository, { recursive: true, force: true });
});

const CREATED_CLASSES = {
  "billing/src/main/java/com/example/billing/app/SurchargePolicy.java": [
    "package com.example.billing.app;",
    "",
    "public class SurchargePolicy {",
    "",
    "    public int surchargeFor(String zone) {",
    "        if (zone.equals(\"RURAL\")) {",
    "            return 400;",
    "        }",
    "        return 0;",
    "    }",
    "}",
  ],
  "billing/src/main/java/com/example/billing/app/InvoiceNumber.java": [
    "package com.example.billing.app;",
    "",
    "public class InvoiceNumber {",
    "",
    "    public String forOrder(String orderId) {",
    "        return orderId;",
    "    }",
    "}",
  ],
  "billing/src/main/java/com/example/billing/app/RoundingPolicy.java": [
    "package com.example.billing.app;",
    "",
    "public class RoundingPolicy {",
    "",
    "    public int roundedFor(int amount) {",
    "        if (amount < 0) {",
    "            return 0;",
    "        }",
    "        return amount;",
    "    }",
    "}",
  ],
  "billing/src/test/java/com/example/billing/app/RoundingPolicyTest.java": [
    "package com.example.billing.app;",
    "",
    "class RoundingPolicyTest {",
    "",
    "    void shouldRoundANegativeAmountToNothing() {",
    "        assertThat(new RoundingPolicy().roundedFor(-1)).isEqualTo(0);",
    "    }",
    "}",
  ],
};

const createdClassesPatchExtracted = () => {
  const repository = createTemporaryFolder("laminar-created-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  fs.writeFileSync(path.join(repository, "README.md"), "the base state\n");
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, CREATED_CLASSES);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  const patch = path.join(repository, "change.diff");
  fs.writeFileSync(patch, execFileSync("git", ["diff", "main...change"], { cwd: repository, encoding: "utf8" }));
  const extracted = writtenFrom(ChangeReader.createFromPatch(patch, null, []));
  fs.rmSync(repository, { recursive: true, force: true });
  return extracted;
};

test("should link the test a patch carries to the class it tests and say that only the patch was searched", () => {
  // given
  const extracted = createdClassesPatchExtracted();

  // when
  const step = new PrepareStep(extracted).run();
  const testPlan = testPlanOf(step);
  const rounding = testPlan.boundaries.find(boundary => boundary.displayName === "RoundingPolicy");

  // then
  assert.deepEqual(testPlan.tests.filter(plannedTest => rounding.testMarks.includes(plannedTest.mark)).map(plannedTest => plannedTest.path), ["billing/src/test/java/com/example/billing/app/RoundingPolicyTest.java"]);
  assert.equal(testPlan.onlyThePatch, true);
  assert.ok(formatTestPlanText(testPlan, NO_LIST_FILES).includes("Mode: patch"));
  assert.deepEqual(step.listNotAnswered(), []);
});

test("should plan a created class the patch carries no test for with no test marked for it", () => {
  // given
  const extracted = createdClassesPatchExtracted();

  // when
  const step = new PrepareStep(extracted).run();
  const surcharge = testPlanOf(step).boundaries.find(boundary => boundary.displayName === "SurchargePolicy");

  // then
  assert.deepEqual(surcharge.testMarks, []);
  assert.ok(step.codeUnderReview.every(codeUnderReview => codeUnderReview.checks.every(check => check.id !== "CD1" && check.id !== "CD3")));
});

const commentsOfAbstraction = (extracted, name) => abstractionNamed(extracted, name).comments;

const commentTextsOf = (extracted, name) => commentsOfAbstraction(extracted, name).map(comment => comment.text);

test("should list the comment of a method with the line it opens and the code line below it", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");

  // when
  const comments = commentsOfAbstraction(extracted, "settle");

  // then
  assert.deepEqual(comments.map(comment => comment.from), [9, 12]);
  assert.equal(comments[0].text, "check the loan is still open and the borrower is not blocked");
  assert.equal(comments[0].codeBelow.line, 10);
  assert.equal(comments[0].codeBelow.text, "if (loan.isClosed()) return Money.zero(\"EUR\");");
  assert.equal(comments[0].aboveADeclaration, false);
});

test("should give a comment above a declaration to the abstraction that declaration names", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");

  // when
  const undone = commentsOfAbstraction(extracted, "feeFor");

  // then
  assert.deepEqual(undone.map(comment => comment.text), ["TODO handle the partial payment case"]);
  assert.equal(undone[0].aboveADeclaration, true);
  assert.equal(undone[0].codeBelow.line, 18);
});

test("should give a comment directly above a field to that field and not to the type that holds it", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");

  // when
  const onTheField = commentTextsOf(extracted, "TARIFF_CODE");
  const onTheType = commentTextsOf(extracted, "LoanLedger");

  // then
  assert.deepEqual(onTheField, ["the tariff the regulator publishes each quarter, and the rule it carries"]);
  assert.deepEqual(onTheType, []);
});

test("should read a comment of every language the change touches, whatever form that language writes it in", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");

  // when
  const fromPython = commentTextsOf(extracted, "rate_for");
  const fromTypeScript = commentTextsOf(extracted, "tariffLabel");

  // then
  assert.deepEqual(fromPython, ["the rate the contract fixes for a tier B loan"]);
  assert.deepEqual(fromTypeScript, ["the label the regulator fixes for a tier B tariff"]);
});

test("should read no comment where the marker sits inside a text value", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");

  // when
  const fromJava = commentTextsOf(extracted, "settle");
  const fromPython = commentTextsOf(extracted, "rate_for");

  // then
  assert.ok(!fromJava.some(text => text.includes("not a comment")));
  assert.ok(!fromPython.some(text => text.includes("not a comment")));
});

test("should mark every phase comment of a test body and schedule no comment judge on the test", () => {
  // given
  const extracted = extractedFrom("comments-in-three-languages");
  const prepared = preparedFrom("comments-in-three-languages");

  // when
  const phases = commentsOfAbstraction(extracted, "shouldChargeNothingWhenTheLoanIsClosed");
  const judged = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-comment");

  // then
  assert.deepEqual(phases.map(comment => comment.text), ["given", "when", "then"]);
  assert.ok(phases.every(comment => comment.isPhaseComment));
  assert.ok(judged.every(codeUnderReview => !codeUnderReview.isTest));
  assert.ok(!judged.some(codeUnderReview => codeUnderReview.displayName.includes("Test")));
});

test("should schedule one comment judge call per production abstraction that holds a comment the script does not raise itself", () => {
  // given
  const prepared = preparedFrom("comments-in-three-languages");

  // when
  const judged = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-comment");
  const raisedByTheScript = prepared.scriptFindings.filter(scriptFinding => scriptFinding.codeUnderReview.track === "COMMENT").map(scriptFinding => scriptFinding.codeUnderReview.displayName);

  // then
  assert.deepEqual(judged.map(codeUnderReview => codeUnderReview.displayName).sort(),
    ["LoanLedger#TARIFF_CODE", "LoanLedger#settle", "Tariff#rate_for", "tariffPanel#tariffLabel"]);
  assert.deepEqual(raisedByTheScript, ["LoanLedger#feeFor"]);
  assert.ok(judged.every(codeUnderReview => codeUnderReview.checks.map(check => check.id).join(" ") === "S2 S5"));
  assert.ok(judged.every(codeUnderReview => codeUnderReview.track === "COMMENT"));
});

test("should write the count of lines and of words of each comment beside it for the comment judge", () => {
  // given
  const prepared = preparedFrom("comments-in-three-languages");

  // when
  const written = formatCodeUnderReviewText(prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "LoanLedger#settle" && codeUnderReview.track === "COMMENT"));

  // then
  assert.match(written, /^9: check the loan is still open and the borrower is not blocked\n {4}size: 1 lines, 12 words\n {4}below 10: /m);
});

test("should write the comment reading with the comments and the reference and nothing else", () => {
  // given
  const prepared = preparedFrom("comments-in-three-languages");

  // when
  const written = formatCodeUnderReviewText(prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "LoanLedger#settle" && codeUnderReview.track === "COMMENT"));

  // then
  assert.match(written, /^### U\d+ · method `LoanLedger#settle`$/m);
  assert.match(written, /^9: check the loan is still open and the borrower is not blocked$/m);
  assert.match(written, /^ {4}below 10: if \(loan\.isClosed\(\)\) return Money\.zero\("EUR"\);$/m);
  assert.ok(!written.includes("Facts:"));
  assert.ok(!written.includes("Slice:"));
});

test("should schedule no comment judge where the change carries no comment", () => {
  // given
  const prepared = preparedFrom("created-private-method");

  // when
  const judged = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-comment");

  // then
  assert.equal(judged.length, 0);
});

test("should know a comment form for every language the registry reads", () => {
  // given
  const everyExtension = Object.keys(DIFF_DRIVER_BY_EXTENSION_MAP);

  // when
  const withNoForm = everyExtension
    .map(extension => ({ extension, forms: findDriver(`file${extension}`).commentForms }))
    .filter(extensionCommentForms => !extensionCommentForms.forms.lineForms.length && !extensionCommentForms.forms.blockForms.length);

  // then
  assert.deepEqual(withNoForm.map(extensionCommentForms => extensionCommentForms.extension), []);
  assert.deepEqual(findDriver("Loan.java").commentForms.lineForms, ["//"]);
  assert.deepEqual(findDriver("tariff.py").commentForms.lineForms, ["#"]);
  assert.deepEqual(findDriver("panel.tsx").commentForms.blockForms, [{ opens: "/*", closes: "*/" }]);
});
