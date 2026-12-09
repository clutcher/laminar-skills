import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { findParameterOfType, findTheEnclosingConstruction } = await import(path.join(scripts, "review/prepare/abstractions/walks/parameters/ParameterReads.mjs"));
const { MAX_OPERATIONS_SHOWN } = await import(path.join(scripts, "review/prepare/abstractions/walks/parameters/ScopedParameterRelationsWalk.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));

test.after(() => removeScratchRepositories());

const BAKERY = "bakery/src/main/java/com/example/bakery";

const javaFileOf = (folder, imports, lines) => [`package com.example.bakery.${folder};`, "", ...imports, ...(imports.length ? [""] : []), ...lines];

const DOUGH_BATCH_BEFORE = javaFileOf("dough", [], ["public record Batch(String ovenCode, int flourGrams) {", "}"]);

const DOUGH_BATCH_AFTER = javaFileOf("dough", [], ["public record Batch(String ovenCode, int flourGrams, int proofMinutes) {", "}"]);

const DELIVERY_BATCH = javaFileOf("delivery", [], ["public record Batch(String vanCode, int crateCount) {", "}"]);

const PROOFING_PLAN = javaFileOf("dough", [], [
  "public class ProofingPlan {",
  "",
  "    public int flourFor(Batch batch) {",
  "        return batch.flourGrams();",
  "    }",
  "",
  "    public String ovenFor(Batch batch) {",
  "        return batch.ovenCode();",
  "    }",
  "}",
]);

const VAN_ROUTE = javaFileOf("delivery", [], [
  "public class VanRoute {",
  "",
  "    public String vanFor(Batch batch) {",
  "        return batch.vanCode();",
  "    }",
  "}",
]);

const SHIFT_REPORT = javaFileOf("report", ["import com.example.bakery.dough.Batch;", "import java.util.List;", "import java.util.Map;"], [
  "public class ShiftReport {",
  "",
  "    public int totalFlour(List<Batch> batches) {",
  "        int total = 0;",
  "        for (Batch batch : batches) {",
  "            total += batch.flourGrams();",
  "        }",
  "        return total;",
  "    }",
  "",
  "    public List<String> ovensInUse(List<Batch> batches) {",
  "        return batches.stream()",
  "            .map(batch -> batch.ovenCode())",
  "            .toList();",
  "    }",
  "",
  "    public int firstProof(Map<String, Batch> batchesByOven) {",
  "        Batch first = batchesByOven.values().iterator().next();",
  "        return first.proofMinutes();",
  "    }",
  "",
  "    public int weighAll(List<Batch> batches) {",
  "        int total = 0;",
  "        for (int tray = 0; tray < batches.size(); tray++) {",
  "            total += weigh(batches.get(tray));",
  "        }",
  "        return total;",
  "    }",
  "",
  "    private int weigh(Batch batch) {",
  "        return batch.flourGrams();",
  "    }",
  "}",
]);

const BAKE_TICKET = javaFileOf("dough", [], [
  "public record BakeTicket(String ovenCode, int proofMinutes) {",
  "",
  "    public static Builder builder() {",
  "        return new Builder();",
  "    }",
  "",
  "    public static class Builder {",
  "        private String ovenCode;",
  "        private int proofMinutes;",
  "",
  "        public Builder ovenCode(String ovenCode) {",
  "            this.ovenCode = ovenCode;",
  "            return this;",
  "        }",
  "",
  "        public Builder proofMinutes(int proofMinutes) {",
  "            this.proofMinutes = proofMinutes;",
  "            return this;",
  "        }",
  "",
  "        public BakeTicket build() {",
  "            return new BakeTicket(ovenCode, proofMinutes);",
  "        }",
  "    }",
  "}",
]);

const TICKET_DESK = javaFileOf("dough", [], [
  "public class TicketDesk {",
  "",
  "    public BakeTicket ticketFor(Batch batch) {",
  "        return BakeTicket.builder()",
  "            .ovenCode(batch.ovenCode())",
  "            .proofMinutes(batch.proofMinutes())",
  "            .build();",
  "    }",
  "}",
]);

const BAKERY_BASE = {
  [`${BAKERY}/dough/Batch.java`]: DOUGH_BATCH_BEFORE,
  [`${BAKERY}/dough/ProofingPlan.java`]: PROOFING_PLAN,
  [`${BAKERY}/dough/BakeTicket.java`]: BAKE_TICKET,
  [`${BAKERY}/delivery/Batch.java`]: DELIVERY_BATCH,
  [`${BAKERY}/delivery/VanRoute.java`]: VAN_ROUTE,
  [`${BAKERY}/report/ShiftReport.java`]: SHIFT_REPORT,
};

const PROOF_TIME_CHANGE = {
  [`${BAKERY}/dough/Batch.java`]: DOUGH_BATCH_AFTER,
  [`${BAKERY}/dough/TicketDesk.java`]: TICKET_DESK,
};

const extractedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree };
};

const doughBatchRelationOf = step => step.relations.parameterRelations.find(relation => relation.name === "Batch" && relation.path === `${BAKERY}/dough/Batch.java`);

const readsByOperationOf = relation => relation.operations.map(operation => [operation.displayName, operation.reads]);

test("should list only the operations whose parameter means the widened type and leave out a same-named type of another folder", () => {
  // given
  const { step } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);

  // when
  const relation = doughBatchRelationOf(step);

  // then
  const operationNames = relation.operations.map(operation => operation.displayName);
  assert.ok(operationNames.includes("ProofingPlan#flourFor"));
  assert.ok(operationNames.includes("ShiftReport#totalFlour"));
  assert.ok(!operationNames.includes("VanRoute#vanFor"));
});

test("should read the members of each element of a collection parameter through the loop name, the lambda name and a local name", () => {
  // given
  const { step } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);

  // when
  const relation = doughBatchRelationOf(step);

  // then
  const readsByOperation = readsByOperationOf(relation);
  assert.deepEqual(readsByOperation.find(([name]) => name === "ShiftReport#totalFlour"), ["ShiftReport#totalFlour", ["flourGrams"]]);
  assert.deepEqual(readsByOperation.find(([name]) => name === "ShiftReport#ovensInUse"), ["ShiftReport#ovensInUse", ["ovenCode"]]);
  assert.deepEqual(readsByOperation.find(([name]) => name === "ShiftReport#firstProof"), ["ShiftReport#firstProof", ["proofMinutes"]]);
});

test("should not call a loop over the collection parameter a value passed on that the script could not follow", () => {
  // given
  const { step } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);

  // when
  const totalFlour = doughBatchRelationOf(step).operations.find(operation => operation.displayName === "ShiftReport#totalFlour");

  // then
  assert.deepEqual(totalFlour.passedOn, []);
  assert.equal(totalFlour.readsKnown, true);
});

test("should follow an element of a collection parameter that a line passes on to an operation taking the type", () => {
  // given
  const { step } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);

  // when
  const weighAll = doughBatchRelationOf(step).operations.find(operation => operation.displayName === "ShiftReport#weighAll");

  // then
  assert.deepEqual(weighAll.passedOn.map(passed => passed.to), ["ShiftReport#weigh"]);
  assert.deepEqual(weighAll.reads, ["flourGrams"]);
  assert.equal(weighAll.readsKnown, true);
});

test("should carry an added member into the type a builder chain builds", () => {
  // given
  const { step } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);

  // when
  const [carrier] = doughBatchRelationOf(step).carriers;

  // then
  assert.equal(carrier.name, "BakeTicket");
  assert.deepEqual(carrier.carried.map(item => [item.member, item.as, item.line]), [["proofMinutes", "proofMinutes", 8]]);
});

test("should write the builder carrier into the relation text", () => {
  // given
  const { step, tree } = extractedOf(BAKERY_BASE, PROOF_TIME_CHANGE);
  const prepared = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations }).run();
  const relationCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.relation === "parameter type" && codeUnderReview.path === `${BAKERY}/dough/Batch.java`);

  // when
  const text = formatDesignRelationText(relationCodeUnderReview);

  // then
  assert.ok(text.includes(`Carried into: \`BakeTicket\` · ${BAKERY}/dough/BakeTicket.java:3-27`));
  assert.ok(text.includes(`Carried: \`proofMinutes\` as \`proofMinutes\` at ${BAKERY}/dough/TicketDesk.java:8`));
});

const ovenShiftWith = operationCount => javaFileOf("dough", [], [
  "public class OvenShift {",
  ...Array.from({ length: operationCount }, (_, at) => [
    "",
    `    public int flourOfTray${at + 1}(Batch batch) {`,
    "        return batch.flourGrams();",
    "    }",
  ]).flat(),
  "}",
]);

test("should show at most the cap of operations in 1 relation and count the operations left out", () => {
  // given
  const base = { [`${BAKERY}/dough/Batch.java`]: DOUGH_BATCH_BEFORE, [`${BAKERY}/dough/OvenShift.java`]: ovenShiftWith(MAX_OPERATIONS_SHOWN + 2) };
  const { step, tree } = extractedOf(base, { [`${BAKERY}/dough/Batch.java`]: DOUGH_BATCH_AFTER });
  const prepared = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations }).run();
  const relationCodeUnderReview = prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.relation === "parameter type");

  // when
  const text = formatDesignRelationText(relationCodeUnderReview);

  // then
  assert.equal(relationCodeUnderReview.operations.length, MAX_OPERATIONS_SHOWN);
  assert.equal(relationCodeUnderReview.operationsLeftOut, 2);
  assert.ok(text.includes(`Operations of \`Batch\`: ${MAX_OPERATIONS_SHOWN + 2} · left out: 2`));
  assert.equal(text.split("\n").filter(line => line.startsWith("Operation: ")).length, MAX_OPERATIONS_SHOWN);
});

test("should find a parameter that holds the type as the value of a map, the element of a list or the element of an array across languages", () => {
  // given
  const parameterLists = [
    ["String oven, Map<String, Batch> batchesByOven", "bakery/Shift.java", "batchesByOven"],
    ["self, batches: list[Batch]", "bakery/shift.py", "batches"],
    ["batches []Batch", "bakery/shift.go", "batches"],
    ["batches: readonly Batch[]", "bakery/shift.ts", "batches"],
    ["tray: Optional<Batch>", "bakery/Shift.kt", "tray"],
  ];

  // when
  const found = parameterLists.map(([parameterText, filePath]) => findParameterOfType(parameterText, "Batch", findDriver(filePath)));

  // then
  assert.deepEqual(found, parameterLists.map(([, , parameter]) => parameter));
});

test("should find no parameter where the type is only a word inside another type name", () => {
  // given
  const parameterText = "BatchSummary summary, List<BatchLabel> labels";

  // when
  const found = findParameterOfType(parameterText, "Batch", findDriver("bakery/Shift.java"));

  // then
  assert.equal(found, "");
});

test("should find the type and the member a copy by a builder of an existing value fills", () => {
  // given
  const text = "BakeTicket rushed(BakeTicket ticket, Batch batch) {\n    return ticket.toBuilder()\n        .proofMinutes(batch.proofMinutes())\n        .build();";

  // when
  const construction = findTheEnclosingConstruction(text, text.indexOf("batch.proofMinutes"));

  // then
  assert.deepEqual(construction, { typeName: "BakeTicket", position: -1, name: "proofMinutes" });
});

test("should find no construction where the member goes into a step of a chain that starts with no builder", () => {
  // given
  const text = "return oven.schedule()\n    .proofMinutes(batch.proofMinutes());";

  // when
  const construction = findTheEnclosingConstruction(text, text.indexOf("batch.proofMinutes"));

  // then
  assert.equal(construction, null);
});
