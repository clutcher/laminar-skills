import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findOpenConstructsAndCallArgumentFunctions } = await import(path.join(scripts, "code/extract/abstractions/method/generic/measures/OpenConstructs.mjs"));
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const numbered = lines => lines.map((text, offset) => ({ line: offset + 1, text }));

const openConstructLinesOf = read => read.constructs.map(openConstruct => openConstruct.line);

const PROCESS_ORDER_WRAPPED = [
  "    void processOrder(Order order) {",
  "        if (order != null) {",
  "            if (order.hasLineItems()) {",
  "                if (order.getCustomer() != null) {",
  "                    if (order.getPayment().isValid()) {",
  "                        reserveInventory(order);",
  "                        chargePayment(order);",
  "                        sendConfirmation(order);",
  "                    }",
  "                }",
  "            }",
  "        }",
  "    }",
];

const PROCESS_ORDER_GUARDED = [
  "    void processOrder(Order order) {",
  "        if (order == null) {",
  "            return;",
  "        }",
  "        if (!order.hasLineItems()) {",
  "            return;",
  "        }",
  "        reserveInventory(order);",
  "    }",
];

const BOARDING_PASSES = [
  "    public List<BoardingPass> issueBoardingPasses(Crossing crossing) {",
  "        List<BoardingPass> passes = new ArrayList<>();",
  "        for (Booking booking : crossing.bookings()) {",
  "            if (booking.isPaid()) {",
  "                passes.addAll(booking.passengers().stream()",
  "                        .filter(Passenger::hasCheckedIn)",
  "                        .map(passenger -> {",
  "                            Seat seat = passenger.seat();",
  "                            return new BoardingPass(",
  "                                    crossing.departure(),",
  "                                    passenger.name(),",
  "                                    seat.number());",
  "                        })",
  "                        .toList());",
  "            }",
  "        }",
  "        return passes;",
  "    }",
];

const CABIN_NUMBERS = [
  "    public List<String> cabinNumbersOf(Crossing crossing) {",
  "        return crossing.bookings().stream()",
  "                .filter(Booking::isPaid)",
  "                .flatMap(booking -> booking.cabins().stream())",
  "                .map(Cabin::number)",
  "                .distinct()",
  "                .sorted()",
  "                .toList();",
  "    }",
];

const BACKORDERS_IN_PYTHON = [
  "    def reserve_backorders(self, orders):",
  "        for order in orders:",
  "            if order.is_paid():",
  "                for line in order.lines:",
  "                    if line.is_backordered():",
  "                        self.stock.reserve(line)",
];

const REFUND_BY_STATUS = [
  "    public void refund(Payment payment) {",
  "        switch (payment.status()) {",
  "            case CAPTURED:",
  "                if (payment.isPartial()) {",
  "                    gateway.refundPart(payment);",
  "                }",
  "                break;",
  "            default:",
  "                gateway.refund(payment);",
  "        }",
  "    }",
];

const NOTICE_IN_KOTLIN = [
  "    fun noticeFor(crossing: Crossing): String {",
  "        return when (crossing.status) {",
  "            Status.DELAYED -> {",
  "                crossing.delayNotice()",
  "            }",
  "            else -> crossing.plainNotice()",
  "        }",
  "    }",
];

const DISCOUNT_WITH_ELSE = [
  "    BigDecimal discountFor(Customer customer) {",
  "        if (customer.isPremium()) {",
  "            return PREMIUM_RATE;",
  "        } else {",
  "            if (customer.hasVoucher()) {",
  "                return VOUCHER_RATE;",
  "            }",
  "        }",
  "        return BigDecimal.ZERO;",
  "    }",
];

const HANDLER_AS_ARROW_FIELD = [
  "  handleBooking = async (request: BookingRequest) => {",
  "    for (const seat of request.seats) {",
  "      await this.seats.hold(seat);",
  "    }",
  "  };",
];

const ALLMAN_CHECKS = [
  "    public void Board(Passenger passenger)",
  "    {",
  "        if (passenger.HasTicket)",
  "        {",
  "            gate.Open(passenger);",
  "        }",
  "    }",
];

const RUBY_BLOCKS = [
  "  def notify_passengers(crossing)",
  "    crossing.bookings.each do |booking|",
  "      if booking.paid?",
  "        mailer.send_notice(booking)",
  "      end",
  "    end",
  "  end",
];

test("should find 4 open constructs at the business steps when 4 checks wrap them", () => {
  // given
  const lines = numbered(PROCESS_ORDER_WRAPPED);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(read.deepestLine, { line: 6, text: "reserveInventory(order);" });
  assert.deepEqual(read.constructs.map(openConstruct => openConstruct.text), [
    "if (order != null) {",
    "if (order.hasLineItems()) {",
    "if (order.getCustomer() != null) {",
    "if (order.getPayment().isValid()) {",
  ]);
});

test("should find 1 open construct when each check returns early before the business steps", () => {
  // given
  const lines = numbered(PROCESS_ORDER_GUARDED);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [2]);
});

test("should count a lambda body once and the lines of a call's arguments never when a stream maps passengers inside a loop and a check", () => {
  // given
  const lines = numbered(BOARDING_PASSES);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [3, 4, 7]);
  assert.equal(read.deepestLine.line, 8);
});

test("should count only the function a step takes when a long pipeline chains its steps one after another", () => {
  // given
  const lines = numbered(CABIN_NUMBERS);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(read.constructs, [{ line: 4, text: ".flatMap(booking -> booking.cabins().stream())" }]);
  assert.equal(read.deepestLine.line, 4);
});

const UNPRICED_LINES_ADDED = [
  "    private static Quote withLinesForItemsTheSupplierDidNotPrice(Request request, Quote quote) {",
  "        Map<Request.Line, Quote.Line> lines = new LinkedHashMap<>(quote.lines());",
  "        request.lines().forEach(requestedLine -> lines.computeIfAbsent(",
  "            requestedLine,",
  "            unused -> Quote.Line.builder().failures(List.of(new UnpricedFailure(null))).build()));",
  "",
  "        return quote.toBuilder().lines(lines).build();",
  "    }",
];

const readFunctionsOf = (source, headLine = 1) => findOpenConstructsAndCallArgumentFunctions(numbered(source), { headLine }).callArgumentFunctions.map(found => [found.line, found.depth, found.outerLine]);

test("should count 2 open constructs when the function a step takes spans lines and holds a second function passed as an argument", () => {
  // given
  const lines = numbered(UNPRICED_LINES_ADDED);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [3, 5]);
  assert.equal(read.deepestLine.line, 5);
});

test("should list each function passed as a call argument with its depth and the function that holds it", () => {
  // when
  const found = readFunctionsOf(UNPRICED_LINES_ADDED);

  // then
  assert.deepEqual(found, [[3, 1, null], [5, 2, 3]]);
});

test("should count a function opened and closed inside 1 line as 1 open construct and each function inside it once more", () => {
  // given
  const lines = numbered([
    "    void releaseHolds(Voyage voyage) {",
    "        voyage.cabins().forEach(cabin -> cabin.holds().removeIf(hold -> hold.hasExpired()));",
    "    }",
  ]);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.equal(read.constructs.length, 2);
});

test("should read a function nested 2 deep in call arguments the same way in every language", () => {
  // given
  const sources = {
    typescript: ["  totalOf(orders) {", "    return orders.map(order => order.lines.filter(line => line.isPaid).length);", "  }"],
    kotlin: ["  fun totalOf(orders: List<Order>): List<Int> {", "    return orders.map { order -> order.lines.filter { it.isPaid }.size }", "  }"],
    python: ["    def heaviest(self, crates):", "        return max(crates, key=lambda crate: sum(map(lambda item: item.weight, crate.items)))"],
    rust: ["    fn paid_lines(&self) -> usize {", "        self.orders.iter().map(|order| order.lines.iter().filter(|line| line.paid).count()).sum()", "    }"],
    csharp: ["    public int PaidLines()", "    {", "        return Orders.Sum(order => order.Lines.Count(line => line.IsPaid));", "    }"],
    ruby: ["  def paid_lines", "    orders.sum { |order| order.lines.count { |line| line.paid? } }", "  end"],
    swift: ["    func paidLines() -> Int {", "        return orders.map { order in order.lines.filter { $0.isPaid }.count }.reduce(0, +)", "    }"],
    elixir: ["  def paid_lines(orders) do", "    Enum.map(orders, fn order -> Enum.count(order.lines, fn line -> line.paid end) end)", "  end"],
  };

  // when
  const depths = Object.fromEntries(Object.entries(sources).map(([language, source]) => [language, findOpenConstructsAndCallArgumentFunctions(numbered(source), { headLine: 1 }).constructs.length]));

  // then
  assert.deepEqual(depths, { typescript: 2, kotlin: 2, python: 2, rust: 2, csharp: 2, ruby: 2, swift: 2, elixir: 2 });
});

test("should count no function where an arrow reads a member, pairs a key with a value or opens a switch arm", () => {
  // given
  const sources = [
    ["int portOf(struct berth *berth) {", "    return dock(berth->port, harbour()->gate);", "}"],
    ["    public function fees() {", "        return build(['harbour' => $harbourFee, $key => $value]);", "    }"],
    ["  int feeOf(Kind kind) {", "    return switch (kind) {", "      case FERRY -> 1;", "      case CARGO -> { yield 2; }", "    };", "  }"],
  ];

  // when
  const found = sources.map(source => readFunctionsOf(source));

  // then
  assert.deepEqual(found, [[], [], []]);
});

test("should count 4 open constructs where each function passed to a step ends its line with its arrow", () => {
  // given
  const lines = numbered([
    "    public void notifyPassengersOfExpiredHolds(Harbour harbour, Instant now) {",
    "        harbour.piers().forEach(pier ->",
    "            pier.berths().forEach(berth ->",
    "                berth.holds().stream()",
    "                    .filter(hold -> hold.hasExpiredAt(now))",
    "                    .forEach(hold -> hold.passengers().forEach(passenger ->",
    "                        notices.send(passenger, hold.expiryNotice())))));",
    "    }",
  ]);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [2, 3, 6, 6]);
  assert.equal(read.deepestLine.line, 7);
});

test("should count no function where a qualified type opens a composite value", () => {
  // given
  const source = ["func countTickets(f Ferry) (int, error) {", "\tquery := sq.Select(\"count(*)\").Where(sq.Eq{\"ferry_id\": f.ID})", "\treturn run(query)", "}"];

  // when
  const found = readFunctionsOf(source);

  // then
  assert.deepEqual(found, []);
});

test("should count no function where a check continues on a line that opens with a logical or", () => {
  // given
  const source = [
    "    boolean isHidden(Product product) {",
    "        return (product.status() != Status.APPROVED",
    "            || !product.isListed());",
    "    }",
  ];

  // when
  const found = readFunctionsOf(source);

  // then
  assert.deepEqual(found, []);
});

test("should count no function where a block follows the call in the head of a check or a loop", () => {
  // given
  const source = ["func dispatch(s *Store) {", "\tif s.IsOpen() {", "\t\tdo(s)", "\t}", "\tfor _, crate := range s.Crates() {", "\t\tship(crate)", "\t}", "}"];

  // when
  const found = readFunctionsOf(source);

  // then
  assert.deepEqual(found, []);
});

test("should end a function body at the end of its call when the body is a block that spans lines", () => {
  // given
  const source = [
    "  void stowAll(Hold hold) {",
    "    hold.crates().forEach(crate -> {",
    "      crate.parts().forEach(part -> {",
    "        stow(part);",
    "      });",
    "    });",
    "    hold.seal();",
    "  }",
  ];

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(numbered(source), { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [2, 3]);
  assert.equal(read.deepestLine.line, 4);
  assert.deepEqual(readFunctionsOf(source), [[2, 1, null], [3, 2, 2]]);
});

test("should read nesting by indent when the language opens blocks with a colon", () => {
  // given
  const lines = numbered(BACKORDERS_IN_PYTHON);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [2, 3, 4, 5]);
  assert.equal(read.deepestLine.text, "self.stock.reserve(line)");
});

test("should hold the else in place of its if when the else opens a second check", () => {
  // given
  const lines = numbered(DISCOUNT_WITH_ELSE);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [4, 5]);
});

test("should count a case of a switch as 1 construct with its switch when a refund branches on the payment status", () => {
  // given
  const lines = numbered(REFUND_BY_STATUS);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(read.constructs.map(openConstruct => openConstruct.text), ["case CAPTURED:", "if (payment.isPartial()) {"]);
});

test("should count the arm of a when as 1 construct and the when itself as none", () => {
  // given
  const lines = numbered(NOTICE_IN_KOTLIN);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [3]);
});

test("should count no construct for the head of the method when the method is an arrow function held in a field", () => {
  // given
  const lines = numbered(HANDLER_AS_ARROW_FIELD);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(read.constructs.map(openConstruct => openConstruct.text), ["for (const seat of request.seats) {"]);
});

test("should count no construct at or above the method head when the lines start at the class that holds the method", () => {
  // given
  const lines = numbered([
    "export class BookingHandler {",
    "  private readonly seats: SeatStore;",
    "",
    ...HANDLER_AS_ARROW_FIELD,
    "}",
  ]);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 4 });

  // then
  assert.deepEqual(read.constructs, [{ line: 5, text: "for (const seat of request.seats) {" }]);
});

test("should name the check above a brace on its own line as the open construct", () => {
  // given
  const lines = numbered(ALLMAN_CHECKS);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(read.constructs, [{ line: 3, text: "if (passenger.HasTicket)" }]);
});

test("should count a block passed to each and the check inside it when a method notifies the passengers of each booking", () => {
  // given
  const lines = numbered(RUBY_BLOCKS);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1 });

  // then
  assert.deepEqual(openConstructLinesOf(read), [2, 3]);
});

test("should count no construct on a line inside a text value when the text starts with a word that opens a loop", () => {
  // given
  const lines = numbered([
    "    String reportQuery() {",
    "        String query = \"\"\"",
    "            for each crossing",
    "                select the late ones",
    "            \"\"\";",
    "        return query;",
    "    }",
  ]);

  // when
  const read = findOpenConstructsAndCallArgumentFunctions(lines, { headLine: 1, textLines: new Set([3, 4, 5]) });

  // then
  assert.deepEqual(read.constructs, []);
});

const MAIN = "shop/src/main/java/com/example/shop/order";
const TEST = "shop/src/test/java/com/example/shop/order";

const classOf = (name, methodLines) => [
  "package com.example.shop.order;",
  "",
  `public class ${name} {`,
  "",
  ...methodLines,
  "}",
];

const PROCESSING_SERVICE = `${MAIN}/OrderProcessingService.java`;
const BACKORDER_SERVICE = `${MAIN}/BackorderService.java`;
const PROCESSING_TEST = `${TEST}/OrderProcessingServiceTest.java`;
const QUOTE_SERVICE = `${MAIN}/QuoteService.java`;

const BACKORDERS_THREE_DEEP = [
  "    public void reserveBackorders(List<Order> orders) {",
  "        for (Order order : orders) {",
  "            if (order.isPaid()) {",
  "                for (OrderLine line : order.lines()) {",
  "                    stock.reserve(line);",
  "                }",
  "            }",
  "        }",
  "    }",
];

const TEST_FOUR_DEEP = [
  "    @Test",
  "    void shouldReserveEveryLineWhenTheOrderIsPaid() {",
  "        for (Order order : orders) {",
  "            if (order.isPaid()) {",
  "                for (OrderLine line : order.lines()) {",
  "                    if (line.isBackordered()) {",
  "                        assertThat(stock.reserved(line)).isTrue();",
  "                    }",
  "                }",
  "            }",
  "        }",
  "    }",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = change => {
  const repository = createTemporaryFolder("laminar-open-constructs-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, { "shop/README.md": ["# shop"] });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const foldersToRemove = [];

test.after(() => {
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const reviewOfTheOrderSteps = () => {
  const repository = repositoryOf({
    [PROCESSING_SERVICE]: classOf("OrderProcessingService", PROCESS_ORDER_WRAPPED),
    [BACKORDER_SERVICE]: classOf("BackorderService", BACKORDERS_THREE_DEEP),
    [PROCESSING_TEST]: classOf("OrderProcessingServiceTest", TEST_FOUR_DEEP),
    [QUOTE_SERVICE]: classOf("QuoteService", UNPRICED_LINES_ADDED),
  });
  const runFolder = createTemporaryFolder("laminar-open-constructs-run-");
  foldersToRemove.push(repository, runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, prepared };
};

const theReview = reviewOfTheOrderSteps();

const checksOn = displayName => theReview.prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.displayName === displayName)
  .flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

const writtenFor = (displayName, judgeType) => {
  const codeUnderReview = theReview.prepared.codeUnderReview.find(given => given.displayName === displayName && given.judgeType === judgeType);
  assert.ok(codeUnderReview, `no ${judgeType} call on ${displayName}`);
  return fs.readFileSync(path.join(theReview.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
};

test("should ask the method judge about open construct overload when a production method holds 4 open constructs at 1 line", () => {
  // given
  const displayName = "OrderProcessingService#processOrder";

  // when
  const checks = checksOn(displayName);

  // then
  assert.ok(checks.includes("S6"));
  assert.equal(theReview.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === displayName && codeUnderReview.judgeType === "judge-simplicity-method").length, 1);
});

test("should not ask about open construct overload when a production method holds only 3 open constructs", () => {
  // given
  const displayName = "BackorderService#reserveBackorders";

  // when
  const checks = checksOn(displayName);

  // then
  assert.ok(checks.includes("S5"));
  assert.ok(!checks.includes("S6"));
});

test("should not ask about open construct overload on a test method, however deep it nests", () => {
  // given
  const displayName = "OrderProcessingServiceTest#shouldReserveEveryLineWhenTheOrderIsPaid";

  // when
  const checks = checksOn(displayName);

  // then
  assert.ok(checks.length > 0);
  assert.ok(!checks.includes("S6"));
});

test("should write the deepest line and its open constructs for the method judge and for no other judge", () => {
  // given
  const displayName = "OrderProcessingService#processOrder";

  // when
  const forTheMethodJudge = writtenFor(displayName, "judge-simplicity-method");
  const forThePreventionJudge = writtenFor(displayName, "judge-correctness-prevention");

  // then
  assert.ok(forTheMethodJudge.includes([
    "Deepest line: 10: reserveInventory(order);",
    "Open constructs:",
    "- 6: if (order != null) {",
    "- 7: if (order.hasLineItems()) {",
    "- 8: if (order.getCustomer() != null) {",
    "- 9: if (order.getPayment().isValid()) {",
  ].join("\n")));
  assert.ok(!/^(Deepest line|Open constructs):/m.test(forThePreventionJudge));
  assert.ok(!/nestingDepth|\b4\b open/.test(forTheMethodJudge));
});

test("should write each function passed as a call argument and each function inside another one for the method judge", () => {
  // given
  const displayName = "QuoteService#withLinesForItemsTheSupplierDidNotPrice";

  // when
  const forTheMethodJudge = writtenFor(displayName, "judge-simplicity-method");

  // then
  assert.ok(checksOn(displayName).includes("S5"));
  assert.ok(forTheMethodJudge.includes([
    "Functions inside call arguments:",
    "- 7 · depth 1: request.lines().forEach(requestedLine -> lines.computeIfAbsent(",
    "- 9 · depth 2: unused -> Quote.Line.builder().failures(List.of(new UnpricedFailure(null))).build()));",
    "Functions inside a function:",
    "- inner 9 · outer 7",
  ].join("\n")));
});

test("should write no function list for a judge other than the method judge", () => {
  // given
  const displayName = "QuoteService#withLinesForItemsTheSupplierDidNotPrice";

  // when
  const forThePreventionJudge = writtenFor(displayName, "judge-correctness-prevention");

  // then
  assert.ok(!/^Functions inside/m.test(forThePreventionJudge));
});
