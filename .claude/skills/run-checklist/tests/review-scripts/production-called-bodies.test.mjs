import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));
const { buildScreenBatches } = await import(path.join(scripts, "review/prepare/agents/ScreenBatch.mjs"));

test.after(removeScratchRepositories);

const THE_BASE = { "shop/README.md": ["# Shop"] };
const INVOICE_JAVA = "shop/src/main/java/com/example/shop/billing/Invoice.java";
const SHIPMENT_PY = "shop/shipping/shipment.py";

const invoiceWithABuilder = [
  "package com.example.shop.billing;",
  "",
  "import java.util.ArrayList;",
  "import java.util.List;",
  "",
  "public class Invoice {",
  "",
  "    private final String customerName;",
  "    private final List<InvoiceLine> lines;",
  "",
  "    private Invoice(String customerName, List<InvoiceLine> lines) {",
  "        this.customerName = customerName;",
  "        this.lines = List.copyOf(lines);",
  "    }",
  "",
  "    public static final class Builder {",
  "",
  "        private String customerName;",
  "        private final List<InvoiceLine> lines = new ArrayList<>();",
  "",
  "        public Builder customerName(String customerName) {",
  "            this.customerName = customerName;",
  "            return this;",
  "        }",
  "",
  "        public Builder line(InvoiceLine line) {",
  "            this.lines.add(line);",
  "            return this;",
  "        }",
  "",
  "        public Invoice build() {",
  "            return new Invoice(customerName, lines);",
  "        }",
  "    }",
  "}",
];

const shipmentWithAPlanner = [
  "class Shipment:",
  "    def __init__(self, parcels):",
  "        self.parcels = tuple(parcels)",
  "",
  "    def weight_in_kilograms(self):",
  "        return sum(parcel.weight for parcel in self.parcels)",
  "",
  "",
  "def plan_shipment(parcels):",
  "    shipment = Shipment(parcels)",
  "    return shipment",
];

const TEA_LIST_JAVA = "shop/src/main/java/com/example/shop/catalogue/TeaListView.java";

const teaListWithAPriceLookup = [
  "package com.example.shop.catalogue;",
  "",
  "public class TeaListView {",
  "",
  "    public List<TeaRow> createRows(List<String> teaCodes) {",
  "        return teaCodes.stream().map(this::createRow).toList();",
  "    }",
  "",
  "    private TeaRow createRow(String teaCode) {",
  "        BigDecimal price = findPrice(teaCode);",
  "        return new TeaRow(teaCode, price == null ? \"\" : price.toPlainString());",
  "    }",
  "",
  "    private BigDecimal findPrice(String teaCode) {",
  "        try {",
  "            return priceService.fetchPrice(teaCode);",
  "        } catch (PriceServiceException exception) {",
  "            log.warn(\"price service failed for tea {}\", teaCode, exception);",
  "            return null;",
  "        }",
  "    }",
  "}",
];

const teaListWithAPublicLookup = teaListWithAPriceLookup.map(line => line.replace("private BigDecimal findPrice", "public BigDecimal findPrice"));

const teaListWithALongPriceLookup = [
  "package com.example.shop.catalogue;",
  "",
  "public class TeaListView {",
  "",
  "    public TeaRow createRow(String teaCode) {",
  "        return new TeaRow(teaCode, findPrice(teaCode));",
  "    }",
  "",
  "    private String findPrice(String teaCode) {",
  "        try {",
  "            String region = regions.findRegion(teaCode);",
  "            String season = seasons.findSeason(teaCode);",
  "            String grade = grades.findGrade(teaCode);",
  "            String supplier = suppliers.findSupplier(teaCode);",
  "            String harvest = harvests.findHarvest(teaCode);",
  "            String blend = blends.findBlend(teaCode);",
  "            String packing = packings.findPacking(teaCode);",
  "            String origin = origins.findOrigin(teaCode);",
  "            return priceService.fetchPrice(region, season, grade, supplier, harvest, blend, packing, origin);",
  "        } catch (PriceServiceException exception) {",
  "            log.warn(\"price service failed for tea {}\", teaCode, exception);",
  "            return \"\";",
  "        }",
  "    }",
  "}",
];

const teaListWithAGuardedLookup = [
  "package com.example.shop.catalogue;",
  "",
  "public class TeaListView {",
  "",
  "    public boolean showRow(String teaCode) {",
  "        return canShowPrice(teaCode);",
  "    }",
  "",
  "    private boolean canShowPrice(String teaCode) {",
  "        String region = regions.findRegion(teaCode);",
  "        String season = seasons.findSeason(teaCode);",
  "        String grade = grades.findGrade(teaCode);",
  "        String supplier = suppliers.findSupplier(teaCode);",
  "        String harvest = harvests.findHarvest(teaCode);",
  "        String blend = blends.findBlend(teaCode);",
  "        String packing = packings.findPacking(teaCode);",
  "        String origin = origins.findOrigin(teaCode);",
  "        String roast = roasts.findRoast(teaCode);",
  "        String leaf = leaves.findLeaf(teaCode);",
  "        if (region == null || origin == null) {",
  "            return false;",
  "        }",
  "        return priceService.hasPrice(region, season, grade, supplier, harvest, blend, packing);",
  "    }",
  "}",
];

const abstractionNamed = (tree, filePath, name) => tree.listEveryAbstraction().find(abstraction => abstraction.path === filePath && abstraction.name === name);

const calledBodiesOf = abstraction => (abstraction.slice.sections.find(section => section.section === "calledBodies") || { lines: [] }).lines;

const numbered = (line, text) => `${line}: ${text}`;

test("should show the invoice constructor that copies the lines when the builder creates the invoice", () => {
  // given
  const tree = extractedChange(THE_BASE, { [INVOICE_JAVA]: invoiceWithABuilder });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, INVOICE_JAVA, "Builder"));

  // then
  assert.deepEqual(shown, [
    numbered(11, "private Invoice(String customerName, List<InvoiceLine> lines) {"),
    numbered(12, "this.customerName = customerName;"),
    numbered(13, "this.lines = List.copyOf(lines);"),
    numbered(14, "}"),
  ]);
});

test("should show the shipment constructor when a planner function creates a shipment of the same file", () => {
  // given
  const tree = extractedChange(THE_BASE, { [SHIPMENT_PY]: shipmentWithAPlanner });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, SHIPMENT_PY, "plan_shipment"));

  // then
  assert.deepEqual(shown, [
    numbered(2, "def __init__(self, parcels):"),
    numbered(3, "self.parcels = tuple(parcels)"),
  ]);
});

test("should show no called body when the builder method calls only methods of its own class", () => {
  // given
  const tree = extractedChange(THE_BASE, { [INVOICE_JAVA]: invoiceWithABuilder });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, INVOICE_JAVA, "line"));

  // then
  assert.deepEqual(shown, []);
});

test("should give the called bodies of production code only to the prevention judge answering protect the state", () => {
  // given
  const tree = extractedChange(THE_BASE, { [INVOICE_JAVA]: invoiceWithABuilder });
  const builder = abstractionNamed(tree, INVOICE_JAVA, "Builder");
  const codeUnderReviewFor = (judgeType, ...checkIds) => ({ judgeType, checks: checkIds.map(id => ({ id })), slice: builder.slice });
  const holdsCalledBodies = codeUnderReview => selectSectionsReadByTheChecks(codeUnderReview).slice.sections.some(section => section.section === "calledBodies");

  // when
  const readByProtectTheState = holdsCalledBodies(codeUnderReviewFor("judge-correctness-prevention", "CP3"));
  const readByExcludeIllegalStates = holdsCalledBodies(codeUnderReviewFor("judge-correctness-prevention", "CP1"));
  const readByTheClassJudge = holdsCalledBodies(codeUnderReviewFor("judge-simplicity-class", "S2", "S5"));

  // then
  assert.equal(readByProtectTheState, true);
  assert.equal(readByExcludeIllegalStates, false);
  assert.equal(readByTheClassJudge, false);
});

test("should keep the called bodies out of the screen batch of the builder", () => {
  // given
  const tree = extractedChange(THE_BASE, { [INVOICE_JAVA]: invoiceWithABuilder });
  const builder = abstractionNamed(tree, INVOICE_JAVA, "Builder");
  const codeUnderReview = { abstractionId: builder.id, displayName: "Invoice.Builder", scale: builder.scale, path: builder.path, checks: [{ id: "CP3", fields: ["changesStateBeyondTheCall"] }], slice: builder.slice };

  // when
  const [batch] = buildScreenBatches([codeUnderReview]);

  // then
  assert.ok(calledBodiesOf(builder).length > 0);
  assert.ok(!batch.abstractions[0].slice.some(section => section.section === "calledBodies"));
});

test("should show the catch of the price lookup when the rows reach it through a private row method", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TEA_LIST_JAVA]: teaListWithAPriceLookup });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, TEA_LIST_JAVA, "createRows"));

  // then
  assert.ok(shown.includes(numbered(9, "private TeaRow createRow(String teaCode) {")));
  assert.ok(shown.includes(numbered(17, "} catch (PriceServiceException exception) {")));
  assert.ok(shown.includes(numbered(18, "log.warn(\"price service failed for tea {}\", teaCode, exception);")));
});

test("should not show the price lookup when it is exposed and the rows reach it only through the row method", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TEA_LIST_JAVA]: teaListWithAPublicLookup });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, TEA_LIST_JAVA, "createRows"));

  // then
  assert.ok(shown.includes(numbered(9, "private TeaRow createRow(String teaCode) {")));
  assert.ok(!shown.some(line => line.startsWith("14: ")));
});

test("should keep the try, the catch and the returns of a long price lookup when its body is cut", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TEA_LIST_JAVA]: teaListWithALongPriceLookup });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, TEA_LIST_JAVA, "createRow"));

  // then
  assert.equal(shown.length, 12);
  assert.ok(shown.includes(numbered(9, "private String findPrice(String teaCode) {")));
  assert.ok(shown.includes(numbered(10, "try {")));
  assert.ok(shown.includes(numbered(19, "return priceService.fetchPrice(region, season, grade, supplier, harvest, blend, packing, origin);")));
  assert.ok(shown.includes(numbered(20, "} catch (PriceServiceException exception) {")));
  assert.ok(shown.includes(numbered(21, "log.warn(\"price service failed for tea {}\", teaCode, exception);")));
  assert.ok(shown.includes(numbered(22, "return \"\";")));
});

test("should keep the condition of a return when the body of the price check is cut", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TEA_LIST_JAVA]: teaListWithAGuardedLookup });

  // when
  const shown = calledBodiesOf(abstractionNamed(tree, TEA_LIST_JAVA, "showRow"));

  // then
  assert.equal(shown.length, 12);
  assert.ok(shown.includes(numbered(20, "if (region == null || origin == null) {")));
  assert.ok(shown.includes(numbered(21, "return false;")));
  assert.ok(shown.includes(numbered(23, "return priceService.hasPrice(region, season, grade, supplier, harvest, blend, packing);")));
});
