import test from "node:test";
import assert from "node:assert/strict";
import { extractedChange, extractedPatch, abstractionsOf, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const STANDARD_CONTEXT = ["-U3"];
const WHOLE_FILE_CONTEXT = ["-U999"];

const ORDER_RULES_JAVA = "shop/src/main/java/com/example/shop/order/OrderRules.java";
const TARIFF_JAVA = "bikeshare/src/main/java/com/example/bikeshare/pricing/Tariff.java";
const BERTH_BOOKING_JAVA = "berth-booking/src/main/java/org/harbour/berthing/BerthBooking.java";
const NOTICE_JAVA = "shop/src/main/java/com/example/shop/notice/NoticeFilter.java";
const FARE_TABLE_TS = "ferry-web/src/fares/fare-table.ts";
const BERTH_PY = "harbour/berths/berth.py";
const FARE_KT = "ferry/src/main/kotlin/fares/Fare.kt";
const MONEY_CS = "ferry/src/Fares/Money.cs";

const orderRulesJava = [
  "package com.example.shop.order;",
  "",
  "public class OrderRules {",
  "",
  "    public static final int THIRTY = 30;",
  "    public static final double TEN_PERCENT = 0.10;",
  "",
  "    private final OrderLifecycle orderLifecycle;",
  "",
  "    public OrderRules(OrderLifecycle orderLifecycle) {",
  "        this.orderLifecycle = orderLifecycle;",
  "    }",
  "",
  "    public double calculatePremiumDiscount(double total) {",
  "        double discount = total * TEN_PERCENT;",
  "        return discount;",
  "    }",
  "}",
];

const tariffJava = ({ minimumMinutes = "30", zoneField = [], zoneAssignment = [] } = {}) => [
  "package com.example.bikeshare.pricing;",
  "",
  "public class Tariff {",
  `    private static final int MINIMUM_MINUTES = ${minimumMinutes};`,
  "    private final int pencePerMinute;",
  ...zoneField,
  "",
  "    public Tariff(int pencePerMinute) {",
  "        this.pencePerMinute = pencePerMinute;",
  ...zoneAssignment,
  "    }",
  "",
  "    public int priceOf(int minutes) {",
  "        return Math.max(minutes, MINIMUM_MINUTES) * pencePerMinute;",
  "    }",
  "}",
];

const berthBookingJava = components => [
  "package org.harbour.berthing;",
  "",
  "import java.time.LocalDateTime;",
  "",
  `public record BerthBooking(${components}) {`,
  "}",
];

const noticeFilterJava = ({ withClaimbackRule }) => [
  "package com.example.shop.notice;",
  "",
  "import java.util.List;",
  "",
  "public class NoticeFilter {",
  "",
  "    public List<Notice> resolve(List<Notice> notices) {",
  "        List<Notice> kept = notices.stream().filter(Notice::isShown).toList();",
  "        return kept;",
  "    }",
  "",
  ...(withClaimbackRule ? [
    "    private static List<Notice> suppressClaimbackWhenAgreementFailed(",
    "        List<Notice> notices",
    "    ) {",
    "        boolean agreementFailed = notices.stream().anyMatch(AgreementFailed.class::isInstance);",
    "        return agreementFailed ? List.of() : notices;",
    "    }",
    "",
  ] : []),
  "    private static List<Notice> collapseRepeats(List<Notice> notices) {",
  "        return notices.stream().distinct().toList();",
  "    }",
  "}",
];

const fareTableTs = extraProperties => [
  "export class FareTable {",
  "  private readonly base: number;",
  ...extraProperties,
  "",
  "  constructor(base: number) {",
  "    this.base = base;",
  "  }",
  "",
  "  adult(): number {",
  "    const floor = 0;",
  "    return Math.max(this.base, floor);",
  "  }",
  "}",
];

const berthPy = extraAttributes => [
  "from dataclasses import dataclass",
  "",
  "",
  "@dataclass",
  "class Berth:",
  "    code: str",
  ...extraAttributes,
  "",
  "    def fits(self, vessel_length):",
  "        limit_metres = 120",
  "        return vessel_length <= limit_metres",
  "",
];

const fareKt = ({ components, extraProperties }) => [
  "package fares",
  "",
  `data class Fare(${components}) {`,
  "    val doubled: Int = amount * 2",
  ...extraProperties,
  "",
  "    fun half(): Int {",
  "        val halved = amount / 2",
  "        return halved",
  "    }",
  "}",
];

const moneyCs = ({ extraMembers, rate }) => [
  "namespace Fares;",
  "",
  "public class Money",
  "{",
  "    public decimal Amount { get; set; }",
  ...extraMembers,
  "",
  "    public Money Twice()",
  "    {",
  "        var doubled = Amount * 2;",
  "        return new Money { Amount = doubled };",
  "    }",
  "}",
  ...rate,
];

const variablesOf = (tree, filePath) => abstractionsOf(tree, filePath)
  .filter(abstraction => abstraction.scale === "VARIABLE")
  .map(abstraction => `${abstraction.displayName} ${abstraction.changeKind}`);

test("should make the constants a new class declares 1 variable item of that class and leave the field named for its type out", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava };

  // when
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), ORDER_RULES_JAVA);

  // then
  assert.deepEqual(patch, [
    "OrderRules#THIRTY, TEN_PERCENT CREATED",
    "discount in OrderRules#calculatePremiumDiscount CREATED",
  ]);
});

test("should make a new field and a constant whose value changed 1 item, and leave the unchanged field out", () => {
  // given
  const base = { [TARIFF_JAVA]: tariffJava() };
  const change = { [TARIFF_JAVA]: tariffJava({ minimumMinutes: "20", zoneField: ["    private final String zone;"], zoneAssignment: ["        this.zone = \"A\";"] }) };

  // when
  const repository = variablesOf(extractedChange(base, change), TARIFF_JAVA);
  const patches = [STANDARD_CONTEXT, WHOLE_FILE_CONTEXT].map(context => variablesOf(extractedPatch(base, change, context), TARIFF_JAVA));

  // then
  assert.deepEqual(repository, ["Tariff#MINIMUM_MINUTES, zone BOUNDARY_CHANGED"]);
  for (const patch of patches) assert.deepEqual(patch, repository);
});

test("should make only the component a record gains an item when the record head changes", () => {
  // given
  const base = { [BERTH_BOOKING_JAVA]: berthBookingJava("String berthCode, LocalDateTime arrival") };
  const change = { [BERTH_BOOKING_JAVA]: berthBookingJava("String berthCode, LocalDateTime arrival, LocalDateTime departure") };

  // when
  const repository = variablesOf(extractedChange(base, change), BERTH_BOOKING_JAVA);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BERTH_BOOKING_JAVA);

  // then
  assert.deepEqual(repository, ["BerthBooking#departure CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should make the components of a new record 1 item", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [BERTH_BOOKING_JAVA]: berthBookingJava("String berthCode, LocalDateTime arrival") };

  // when
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BERTH_BOOKING_JAVA);

  // then
  assert.deepEqual(patch, ["BerthBooking#berthCode, arrival CREATED"]);
});

test("should keep a local of a new method with a wrapped head out of the fields when the patch shows no class head", () => {
  // given
  const base = { [NOTICE_JAVA]: noticeFilterJava({ withClaimbackRule: false }) };
  const change = { [NOTICE_JAVA]: noticeFilterJava({ withClaimbackRule: true }) };

  // when
  const patch = variablesOf(extractedPatch(base, change, ["--no-renames", "-U3"]), NOTICE_JAVA);

  // then
  assert.ok(!patch.some(item => item.startsWith("NoticeFilter#agreementFailed")), patch.join("\n"));
});

test("should make new typescript class properties 1 item and leave a property that holds a function out", () => {
  // given
  const base = { [FARE_TABLE_TS]: fareTableTs([]) };
  const change = { [FARE_TABLE_TS]: fareTableTs(["  static readonly CHILD_SHARE = 0.5;", "  concession?: boolean;", "  describe = () => `fare ${this.base}`;"]) };

  // when
  const repository = variablesOf(extractedChange(base, change), FARE_TABLE_TS);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), FARE_TABLE_TS);

  // then
  assert.deepEqual(repository, ["FareTable#CHILD_SHARE, concession CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should make new python class attributes and dataclass fields 1 item", () => {
  // given
  const base = { [BERTH_PY]: berthPy([]) };
  const change = { [BERTH_PY]: berthPy(["    depth_metres: float", "    MAX_TIDE_METRES = 4"]) };

  // when
  const repository = variablesOf(extractedChange(base, change), BERTH_PY);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BERTH_PY);

  // then
  assert.deepEqual(repository, ["Berth#depth_metres, MAX_TIDE_METRES CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should make a new kotlin property and a new primary constructor property 1 item", () => {
  // given
  const base = { [FARE_KT]: fareKt({ components: "val amount: Int", extraProperties: [] }) };
  const change = { [FARE_KT]: fareKt({ components: "val amount: Int, val currency: String", extraProperties: ["    private val tripled: Int = amount * 3"] }) };

  // when
  const repository = variablesOf(extractedChange(base, change), FARE_KT);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), FARE_KT);

  // then
  assert.deepEqual(repository, ["Fare#currency, tripled CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should make the new c# properties and fields of a class 1 item and the components of a record another", () => {
  // given
  const base = { [MONEY_CS]: moneyCs({ extraMembers: [], rate: [] }) };
  const change = { [MONEY_CS]: moneyCs({ extraMembers: ["    public string Currency { get; init; } = \"EUR\";", "    private readonly int _scale;"], rate: ["", "public record Rate(decimal Value, string Unit);"] }) };

  // when
  const repository = variablesOf(extractedChange(base, change), MONEY_CS);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), MONEY_CS);

  // then
  assert.deepEqual(repository, ["Money#Currency, _scale CREATED", "Rate#Value, Unit CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should give a field item the lines that declare each of its fields and nothing between them", () => {
  // given
  const base = { "README.md": ["# shop"] };
  const change = { [ORDER_RULES_JAVA]: orderRulesJava };

  // when
  const constants = abstractionsOf(extractedChange(base, change), ORDER_RULES_JAVA).find(abstraction => abstraction.displayName === "OrderRules#THIRTY, TEN_PERCENT");

  // then
  assert.deepEqual(constants.slice.sections.find(section => section.section === "ownLines").lines, [
    "5:     public static final int THIRTY = 30;",
    "6:     public static final double TEN_PERCENT = 0.10;",
  ]);
});

const PAYMENT_ROUTER_JAVA = "ferry/src/main/java/org/harbour/payments/PaymentRouter.java";
const DOCKING_KT = "ferry/src/main/kotlin/docking/DockingPlanner.kt";
const DOCKING_TS = "ferry-web/src/docking/docking-planner.ts";
const DOCKING_CS = "ferry/src/Docking/DockingPlanner.cs";
const DOCKING_PY = "harbour/docking/docking_planner.py";

const paymentRouterJava = fields => [
  "package org.harbour.payments;",
  "",
  "import java.util.List;",
  "import java.util.Map;",
  "",
  "public class PaymentRouter {",
  ...fields,
  "",
  "    public void route(Payment payment) {",
  "        payment.accept();",
  "    }",
  "}",
];

test("should keep a map of injected handlers named as a plural and leave out the fields that restate their type", () => {
  // given
  const base = { [PAYMENT_ROUTER_JAVA]: paymentRouterJava([]) };
  const change = { [PAYMENT_ROUTER_JAVA]: paymentRouterJava([
    "    private final Map<String, PaymentHandler> paymentHandlers;",
    "    private final AccountService accountService;",
    "    private final List<RefundPolicy> refundPolicies;",
    "    private final PaymentHandler[] paymentHandlerArray;",
  ]) };

  // when
  const repository = variablesOf(extractedChange(base, change), PAYMENT_ROUTER_JAVA);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), PAYMENT_ROUTER_JAVA);

  // then
  assert.deepEqual(repository, ["PaymentRouter#paymentHandlers, paymentHandlerArray CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should make no field item of a class that gains only fields named for their type", () => {
  // given
  const base = { [PAYMENT_ROUTER_JAVA]: paymentRouterJava([]) };
  const change = { [PAYMENT_ROUTER_JAVA]: paymentRouterJava(["    private final AccountService accountService;", "    private final List<RefundPolicy> refundPolicies;"]) };

  // when
  const repository = variablesOf(extractedChange(base, change), PAYMENT_ROUTER_JAVA);

  // then
  assert.deepEqual(repository, []);
});

test("should leave out a field named for its type in kotlin, typescript, c# and python alike", () => {
  // given
  const sources = {
    [DOCKING_KT]: ["package docking", "", "class DockingPlanner(private val berthRegistry: BerthRegistry, private val tideWindow: TideTable) {", "}"],
    [DOCKING_TS]: ["export class DockingPlanner {", "  private readonly berthRegistry: BerthRegistry;", "  private readonly tideWindow: TideTable;", "}"],
    [DOCKING_CS]: ["namespace Docking;", "", "public class DockingPlanner", "{", "    private readonly IBerthRegistry _berthRegistry;", "    private readonly TideTable _tideWindow;", "}"],
    [DOCKING_PY]: ["class DockingPlanner:", "    berth_registry: BerthRegistry", "    tide_window: TideTable", ""],
  };

  // when
  const tree = extractedChange({ "README.md": ["# ferry"] }, sources);

  // then
  assert.deepEqual(variablesOf(tree, DOCKING_KT), ["DockingPlanner#tideWindow CREATED"]);
  assert.deepEqual(variablesOf(tree, DOCKING_TS), ["DockingPlanner#tideWindow CREATED"]);
  assert.deepEqual(variablesOf(tree, DOCKING_CS), ["DockingPlanner#_tideWindow CREATED"]);
  assert.deepEqual(variablesOf(tree, DOCKING_PY), ["DockingPlanner#tide_window CREATED"]);
});

const BOARDING_DESK_TS = "ferry-web/src/boarding/boarding-desk.ts";
const BOARDING_DESK_PY = "harbour/boarding/boarding_desk.py";

const boardingDeskTs = parameters => [
  "export class BoardingDesk {",
  "  constructor(",
  ...parameters,
  "  ) {}",
  "",
  "  open(): void {",
  "    this.clock.start();",
  "  }",
  "}",
];

const boardingDeskPy = (parameters, assignments) => [
  "class BoardingDesk:",
  `    def __init__(self, ${parameters}):`,
  ...assignments,
  "",
  "    def open(self):",
  "        self.opened_at = self.clock.now()",
];

test("should read the typescript constructor parameters that carry an access word or readonly as fields, and let the fields that restate their type go", () => {
  // given
  const base = { [BOARDING_DESK_TS]: boardingDeskTs(["    private readonly clock: Clock,"]) };
  const change = { [BOARDING_DESK_TS]: boardingDeskTs([
    "    private readonly clock: Clock,",
    "    private readonly ticketScanner: TicketScanner,",
    "    public readonly gateHandlers: Map<string, GateHandler>,",
    "    readonly ferryRoutes: FerryRoute[],",
    "    protected http: HttpClient,",
    "    boardingNote: string,",
  ]) };

  // when
  const repository = variablesOf(extractedChange(base, change), BOARDING_DESK_TS);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BOARDING_DESK_TS);

  // then
  assert.deepEqual(repository, ["BoardingDesk#gateHandlers, http CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should read the typescript parameter properties of a constructor head written on 1 line", () => {
  // given
  const base = { [BOARDING_DESK_TS]: ["export class BoardingDesk {", "}"] };
  const change = { [BOARDING_DESK_TS]: ["export class BoardingDesk {", "  constructor(private readonly clock: Clock, public gateHandlers: Map<string, GateHandler>, boardingNote: string) {}", "}"] };

  // when
  const repository = variablesOf(extractedChange(base, change), BOARDING_DESK_TS);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BOARDING_DESK_TS);

  // then
  assert.deepEqual(repository, ["BoardingDesk#gateHandlers CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should read the python attributes that __init__ sets on self as fields, by their first assignment, and take the type of a parameter kept as it is", () => {
  // given
  const base = { [BOARDING_DESK_PY]: boardingDeskPy("clock: Clock", ["        self.clock = clock"]) };
  const change = { [BOARDING_DESK_PY]: boardingDeskPy("clock: Clock, gates: list[Gate], gate_handlers: dict[str, GateHandler]", [
    "        self.clock = clock",
    "        self.gates = gates",
    "        self.handlers = gate_handlers",
    "        self.max_queue_length = 40",
    "        self.gates = []",
    "        if gates:",
    "            self.first_gate = gates[0]",
    "        self.clock.start()",
  ]) };

  // when
  const repository = variablesOf(extractedChange(base, change), BOARDING_DESK_PY);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BOARDING_DESK_PY);

  // then
  assert.deepEqual(repository, ["BoardingDesk#handlers, max_queue_length, first_gate CREATED"]);
  assert.deepEqual(patch, repository);
});

test("should read no field from an attribute a python method other than __init__ sets on self", () => {
  // given
  const base = { [BOARDING_DESK_PY]: boardingDeskPy("clock: Clock", ["        self.clock = clock"]) };
  const change = { [BOARDING_DESK_PY]: [...boardingDeskPy("clock: Clock", ["        self.clock = clock"]), "        self.gate_count = 4"] };

  // when
  const repository = variablesOf(extractedChange(base, change), BOARDING_DESK_PY);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BOARDING_DESK_PY);

  // then
  assert.deepEqual(repository, []);
  assert.deepEqual(patch, repository);
});

test("should make a python attribute whose assignment in __init__ changed an item that the change alters", () => {
  // given
  const base = { [BOARDING_DESK_PY]: boardingDeskPy("clock: Clock", ["        self.clock = clock", "        self.max_queue_length = 40"]) };
  const change = { [BOARDING_DESK_PY]: boardingDeskPy("clock: Clock", ["        self.clock = clock", "        self.max_queue_length = 60"]) };

  // when
  const repository = variablesOf(extractedChange(base, change), BOARDING_DESK_PY);
  const patch = variablesOf(extractedPatch(base, change, STANDARD_CONTEXT), BOARDING_DESK_PY);

  // then
  assert.equal(repository.length, 1);
  assert.match(repository[0], /^BoardingDesk#max_queue_length /);
  assert.deepEqual(patch, repository);
});
