import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));
const { buildScreenBatches } = await import(path.join(scripts, "review/prepare/agents/ScreenBatch.mjs"));

test.after(() => removeScratchRepositories());

const walkedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree };
};

const rebuiltValuesOf = (base, change) => walkedOf(base, change).step.relations.rebuiltValues;

const displayNamesOf = relations => relations.map(relation => relation.displayName).sort();

const FEES = "harbour/src/main/java/com/example/harbour/fees";

const javaFile = lines => ["package com.example.harbour.fees;", "", ...lines];

const HARBOUR = {
  "harbour/pom.xml": ["<project><artifactId>harbour</artifactId></project>"],
  [`${FEES}/FeeQuote.java`]: javaFile([
    "import java.util.Map;",
    "",
    "public record FeeQuote(String port, Map<String, Line> lines, long portFeeCents) {",
    "",
    "    public Builder toBuilder() {",
    "        return new Builder().port(port).lines(lines).portFeeCents(portFeeCents);",
    "    }",
    "",
    "    public record Line(String vessel, long cents) {",
    "        public static Line missingTariff(String vessel) {",
    "            return new Line(vessel, 0);",
    "        }",
    "    }",
    "",
    "    public static class Builder {",
    "        private String port;",
    "        private Map<String, Line> lines;",
    "        private long portFeeCents;",
    "        public Builder port(String port) { this.port = port; return this; }",
    "        public Builder lines(Map<String, Line> lines) { this.lines = lines; return this; }",
    "        public Builder portFeeCents(long portFeeCents) { this.portFeeCents = portFeeCents; return this; }",
    "        public FeeQuote build() { return new FeeQuote(port, lines, portFeeCents); }",
    "    }",
    "}",
  ]),
  [`${FEES}/FeeRequest.java`]: javaFile(["import java.util.List;", "", "public record FeeRequest(String port, List<String> vessels) {", "}"]),
  [`${FEES}/TariffBook.java`]: javaFile(["public interface TariffBook {", "    FeeQuote price(FeeRequest request);", "}"]),
  [`${FEES}/PortFees.java`]: javaFile(["public interface PortFees {", "    long feeCentsFor(String port);", "}"]),
};

const FEE_QUOTE_SERVICE = `${FEES}/FeeQuoteService.java`;

const feeQuoteServiceOf = steps => ({
  [FEE_QUOTE_SERVICE]: javaFile([
    "import java.util.LinkedHashMap;",
    "import java.util.Map;",
    "",
    "public class FeeQuoteService {",
    "",
    "    private final TariffBook tariffBook;",
    "    private final PortFees portFees;",
    "",
    "    public FeeQuoteService(TariffBook tariffBook, PortFees portFees) {",
    "        this.tariffBook = tariffBook;",
    "        this.portFees = portFees;",
    "    }",
    "",
    ...steps,
    "}",
  ]),
});

const QUOTE_WITH_TWO_STEPS = [
  "    public FeeQuote quote(FeeRequest request) {",
  "        return addPortFee(completeWithMissingTariffLines(request, tariffBook.price(request)));",
  "    }",
  "",
  "    private static FeeQuote completeWithMissingTariffLines(FeeRequest request, FeeQuote pricedQuote) {",
  "        Map<String, FeeQuote.Line> lines = new LinkedHashMap<>(pricedQuote.lines());",
  "        request.vessels().forEach(vessel -> lines.computeIfAbsent(vessel, FeeQuote.Line::missingTariff));",
  "        return pricedQuote.toBuilder().lines(lines).build();",
  "    }",
  "",
  "    private FeeQuote addPortFee(FeeQuote quote) {",
  "        return quote.toBuilder().portFeeCents(portFees.feeCentsFor(quote.port())).build();",
  "    }",
];

test("should find a private static service method that takes a quote and returns it rebuilt from its own lines and the request", () => {
  // given
  const change = feeQuoteServiceOf(QUOTE_WITH_TWO_STEPS);

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["FeeQuoteService#completeWithMissingTariffLines"]);
  const [relation] = relations;
  assert.equal(relation.value.name, "FeeQuote");
  assert.equal(relation.parameterType, "FeeQuote");
  assert.deepEqual(relation.callsOutside, []);
  assert.deepEqual(relation.callers.map(caller => caller.displayName), ["FeeQuoteService#quote"]);
});

test("should show the step beside it that adds the port fee as a sibling, and never as a rebuilt value of its own, because it asks the port fees for what it adds", () => {
  // given
  const change = feeQuoteServiceOf(QUOTE_WITH_TWO_STEPS);

  // when
  const [relation] = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(relation.siblings.map(sibling => sibling.displayName), ["FeeQuoteService#addPortFee"]);
  assert.deepEqual(relation.siblings[0].callsOutside.map(call => call.callee), ["portFees.feeCentsFor"]);
});

test("should find no rebuilt value where the step asks a service of its own class for what it adds", () => {
  // given
  const change = feeQuoteServiceOf([
    "    public FeeQuote quote(FeeRequest request) {",
    "        return addPortFee(tariffBook.price(request));",
    "    }",
    "",
    "    private FeeQuote addPortFee(FeeQuote quote) {",
    "        return quote.toBuilder().portFeeCents(portFees.feeCentsFor(quote.port())).build();",
    "    }",
  ]);

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(relations, []);
});

test("should keep a rebuilt value whose step calls a static helper of its class that reads no field, and list that helper as a call outside the value", () => {
  // given
  const change = feeQuoteServiceOf([
    "    public FeeQuote quote(FeeRequest request) {",
    "        return completeWithMissingTariffLines(request, tariffBook.price(request));",
    "    }",
    "",
    "    private static FeeQuote completeWithMissingTariffLines(FeeRequest request, FeeQuote pricedQuote) {",
    "        Map<String, FeeQuote.Line> lines = new LinkedHashMap<>(pricedQuote.lines());",
    "        request.vessels().forEach(vessel -> lines.computeIfAbsent(vessel, FeeQuoteService::createUnpricedLine));",
    "        return pricedQuote.toBuilder().lines(lines).build();",
    "    }",
    "",
    "    private static FeeQuote.Line createUnpricedLine(String vessel) {",
    "        return FeeQuote.Line.missingTariff(vessel);",
    "    }",
  ]);

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["FeeQuoteService#completeWithMissingTariffLines"]);
});

test("should find no rebuilt value on a method of the quote itself or of its builder", () => {
  // given
  const change = {
    [`${FEES}/FeeQuote.java`]: HARBOUR[`${FEES}/FeeQuote.java`].map(line => (line === "    public record Line(String vessel, long cents) {"
      ? "    public FeeQuote mergeWith(FeeQuote other) {\n        return toBuilder().portFeeCents(portFeeCents + other.portFeeCents()).build();\n    }\n\n    public record Line(String vessel, long cents) {"
      : line)),
  };

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(relations, []);
});

test("should find no rebuilt value on a type whose only job is to assemble a quote", () => {
  // given
  const change = {
    [`${FEES}/FeeQuoteAssembly.java`]: javaFile([
      "import java.util.Map;",
      "",
      "public class FeeQuoteAssembly {",
      "    private Map<String, FeeQuote.Line> lines;",
      "    public FeeQuoteAssembly lines(Map<String, FeeQuote.Line> lines) { this.lines = lines; return this; }",
      "    public FeeQuoteAssembly port(String port) { return this; }",
      "    public FeeQuote completing(FeeQuote quote) {",
      "        return quote.toBuilder().build();",
      "    }",
      "}",
    ]),
  };

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(relations, []);
});

test("should find no rebuilt value where the quote is a generated type", () => {
  // given
  const base = {
    ...Object.fromEntries(Object.entries(HARBOUR).filter(([given]) => given !== `${FEES}/FeeQuote.java`)),
    [`${FEES}/FeeQuote.java`]: ["// Code generated by the tariff schema compiler. DO NOT EDIT.", ...HARBOUR[`${FEES}/FeeQuote.java`]],
  };

  // when
  const relations = rebuiltValuesOf(base, feeQuoteServiceOf(QUOTE_WITH_TWO_STEPS));

  // then
  assert.deepEqual(relations, []);
});

test("should find no rebuilt value on a method that takes a list of quotes and returns a list of them, because the quote is not the type it rebuilds", () => {
  // given
  const change = feeQuoteServiceOf([
    "    public java.util.List<FeeQuote> listQuotesWithLines(java.util.List<FeeQuote> quotes) {",
    "        return quotes.stream().filter(quote -> !quote.lines().isEmpty()).toList();",
    "    }",
  ]);

  // when
  const relations = rebuiltValuesOf(HARBOUR, change);

  // then
  assert.deepEqual(relations, []);
});

const PLANS = "ferry/src";

const VOYAGES = {
  "ferry/package.json": ["{ \"name\": \"ferry\" }"],
  [`${PLANS}/voyagePlan.ts`]: ["export interface Leg { to: string; hours: number; }", "", "export class VoyagePlan {", "  constructor(readonly route: string, readonly legs: Leg[], readonly restStops: string[]) {}", "}"],
  [`${PLANS}/voyageRequest.ts`]: ["export interface VoyageRequest { route: string; maxLegHours: number; }"],
  [`${PLANS}/routePlanner.ts`]: ["import { VoyagePlan } from \"./voyagePlan\";", "", "export interface RoutePlanner { planFor(route: string): VoyagePlan; }"],
};

test("should find a TypeScript service method that spreads a plan into a new plan with rest stops added", () => {
  // given
  const change = {
    [`${PLANS}/voyagePlanService.ts`]: [
      "import { VoyagePlan } from \"./voyagePlan\";",
      "import { VoyageRequest } from \"./voyageRequest\";",
      "import { RoutePlanner } from \"./routePlanner\";",
      "",
      "export class VoyagePlanService {",
      "  constructor(private readonly routePlanner: RoutePlanner) {}",
      "",
      "  plan(request: VoyageRequest): VoyagePlan {",
      "    return this.addRestStopsForLongLegs(request, this.routePlanner.planFor(request.route));",
      "  }",
      "",
      "  private addRestStopsForLongLegs(request: VoyageRequest, plan: VoyagePlan): VoyagePlan {",
      "    const stops = plan.legs.filter(leg => leg.hours > request.maxLegHours).map(leg => leg.to);",
      "    return { ...plan, restStops: [...plan.restStops, ...stops] };",
      "  }",
      "}",
    ],
  };

  // when
  const relations = rebuiltValuesOf(VOYAGES, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["VoyagePlanService#addRestStopsForLongLegs"]);
});

test("should find no rebuilt value in a TypeScript method that reads a field of its class, nor in a function of a module that reduces a plan", () => {
  // given
  const change = {
    [`${PLANS}/voyagePlanService.ts`]: [
      "import { VoyagePlan } from \"./voyagePlan\";",
      "import { RoutePlanner } from \"./routePlanner\";",
      "",
      "export class VoyagePlanService {",
      "  constructor(private readonly routePlanner: RoutePlanner, private readonly stopsPerLeg: number) {}",
      "",
      "  addRestStops(plan: VoyagePlan): VoyagePlan {",
      "    return { ...plan, restStops: plan.legs.slice(0, this.stopsPerLeg).map(leg => leg.to) };",
      "  }",
      "}",
    ],
    [`${PLANS}/voyagePlanReducer.ts`]: [
      "import { VoyagePlan } from \"./voyagePlan\";",
      "",
      "export function applyRestStopAdded(plan: VoyagePlan, stop: string): VoyagePlan {",
      "  return { ...plan, restStops: [...plan.restStops, stop] };",
      "}",
    ],
  };

  // when
  const relations = rebuiltValuesOf(VOYAGES, change);

  // then
  assert.deepEqual(relations, []);
});

const BERTHS = "berth/src/main/kotlin/com/example/berth";

const BERTH_BASE = {
  "berth/build.gradle.kts": ["plugins { kotlin(\"jvm\") }"],
  [`${BERTHS}/BerthSchedule.kt`]: ["package com.example.berth", "", "data class BerthSchedule(val harbour: String, val slots: List<String>)"],
  [`${BERTHS}/BerthRequest.kt`]: ["package com.example.berth", "", "data class BerthRequest(val harbour: String, val vessels: List<String>)"],
  [`${BERTHS}/HarbourMaster.kt`]: ["package com.example.berth", "", "interface HarbourMaster {", "    fun scheduleFor(harbour: String): BerthSchedule", "    fun pilotSlots(): List<String>", "}"],
};

test("should find a Kotlin copy of a schedule with overflow slots, and leave out the step that reads the harbour master and the top-level function that reduces a schedule", () => {
  // given
  const change = {
    [`${BERTHS}/BerthScheduleService.kt`]: [
      "package com.example.berth",
      "",
      "class BerthScheduleService(private val harbourMaster: HarbourMaster) {",
      "",
      "    fun schedule(request: BerthRequest): BerthSchedule =",
      "        addPilotSlots(addOverflowSlots(request, harbourMaster.scheduleFor(request.harbour)))",
      "",
      "    private fun addOverflowSlots(request: BerthRequest, schedule: BerthSchedule): BerthSchedule {",
      "        val overflow = request.vessels.filter { it !in schedule.slots }.map { \"overflow-$it\" }",
      "        return schedule.copy(slots = schedule.slots + overflow)",
      "    }",
      "",
      "    private fun addPilotSlots(schedule: BerthSchedule): BerthSchedule {",
      "        return schedule.copy(slots = schedule.slots + harbourMaster.pilotSlots())",
      "    }",
      "}",
      "",
      "fun applySlotAdded(schedule: BerthSchedule, slot: String): BerthSchedule = schedule.copy(slots = schedule.slots + slot)",
    ],
  };

  // when
  const relations = rebuiltValuesOf(BERTH_BASE, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["BerthScheduleService#addOverflowSlots"]);
  assert.deepEqual(relations[0].siblings.map(sibling => sibling.displayName), ["BerthScheduleService#addPilotSlots"]);
});

test("should list the call on a roster the method takes as a call outside the value, so the judge sees that it gets what it adds from another abstraction", () => {
  // given
  const base = { ...BERTH_BASE, [`${BERTHS}/PilotRoster.kt`]: ["package com.example.berth", "", "interface PilotRoster {", "    fun slotsFor(harbour: String): List<String>", "}"] };
  const change = {
    [`${BERTHS}/BerthScheduleService.kt`]: [
      "package com.example.berth",
      "",
      "class BerthScheduleService(private val harbourMaster: HarbourMaster, private val pilotRoster: PilotRoster) {",
      "",
      "    fun schedule(request: BerthRequest): BerthSchedule =",
      "        addPilotSlots(harbourMaster.scheduleFor(request.harbour), pilotRoster)",
      "",
      "    private fun addPilotSlots(schedule: BerthSchedule, roster: PilotRoster): BerthSchedule {",
      "        return schedule.copy(slots = schedule.slots + roster.slotsFor(schedule.harbour))",
      "    }",
      "}",
    ],
  };

  // when
  const relations = rebuiltValuesOf(base, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["BerthScheduleService#addPilotSlots"]);
  assert.deepEqual(relations[0].callsOutside.map(call => call.callee), ["roster.slotsFor"]);
});

const BERTH_PLANS = {
  "planner/pyproject.toml": ["[project]", "name = \"planner\""],
  "planner/berths/plan.py": ["from dataclasses import dataclass", "", "", "@dataclass(frozen=True)", "class BerthPlan:", "    berths: tuple"],
};

test("should find a Python static method that replaces the berths of a plan, and leave out the method that reads its harbour master through self", () => {
  // given
  const change = {
    "planner/berths/planner.py": [
      "from dataclasses import replace",
      "",
      "from berths.plan import BerthPlan",
      "",
      "",
      "class BerthPlanner:",
      "    def __init__(self, harbour_master):",
      "        self.harbour_master = harbour_master",
      "",
      "    def plan(self, request) -> BerthPlan:",
      "        return self.add_pilot_berths(self.add_overflow_berths(request, self.harbour_master.plan(request)))",
      "",
      "    @staticmethod",
      "    def add_overflow_berths(request, plan: BerthPlan) -> BerthPlan:",
      "        return replace(plan, berths=plan.berths + tuple(request.overflow))",
      "",
      "    def add_pilot_berths(self, plan: BerthPlan) -> BerthPlan:",
      "        return replace(plan, berths=plan.berths + tuple(self.harbour_master.pilot_berths()))",
    ],
  };

  // when
  const relations = rebuiltValuesOf(BERTH_PLANS, change);

  // then
  assert.deepEqual(displayNamesOf(relations), ["BerthPlanner#add_overflow_berths"]);
});

test("should write the value type, the method that rebuilds it, its callers and its siblings under their labels, judged for Leaked Details with no screen question", () => {
  // given
  const { step, tree } = walkedOf(HARBOUR, feeQuoteServiceOf(QUOTE_WITH_TWO_STEPS));
  const prepared = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations }).run();

  // when
  const codeUnderReview = prepared.codeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.relation === "rebuilt value");
  const text = formatDesignRelationText(codeUnderReview, { repositoryRoot: "/repo" });

  // then
  assert.match(text, /^### U\d+ · rebuilt value `FeeQuoteService#completeWithMissingTariffLines`\nRepository root: \/repo\nPath: harbour\/src\/main\/java\/com\/example\/harbour\/fees\/FeeQuoteService.java\n/);
  assert.ok(text.includes(`Value type: \`FeeQuote\` · ${FEES}/FeeQuote.java:5-26\n\`\`\`\n5: public record FeeQuote(String port, Map<String, Line> lines, long portFeeCents) {\n7:     public Builder toBuilder() {`));
  assert.ok(text.includes(`Rebuilt by: \`FeeQuoteService#completeWithMissingTariffLines\` · ${FEE_QUOTE_SERVICE}:20-24 · created · takes \`FeeQuote\`\nCalls outside the value: none\n`));
  assert.ok(text.includes(`Called at: \`FeeQuoteService#quote\` · ${FEE_QUOTE_SERVICE}:17\n\`\`\`\n17:         return addPortFee(completeWithMissingTariffLines(request, tariffBook.price(request)));\n\`\`\``));
  assert.ok(text.includes(`Siblings: 1\n\nSibling: \`FeeQuoteService#addPortFee\` · ${FEE_QUOTE_SERVICE}:26-28 · Calls outside the value: \`portFees.feeCentsFor\` at line 27`));
  assert.deepEqual(codeUnderReview.checks, [{ id: "D3", name: "Leaked Details", fields: [] }]);
  assert.deepEqual(buildScreenBatches([codeUnderReview]), []);
});
