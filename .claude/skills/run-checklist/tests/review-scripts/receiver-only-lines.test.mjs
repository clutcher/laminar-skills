import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { ChangedLines, readChangedLinesOfTheChange } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { markWhetherItIsInTheChange } = await import(path.join(scripts, "review/findings/marks/ChangeMark.mjs"));
const { PublicChangeKinds } = await import(path.join(scripts, "code/inputs/change/PublicChangeKinds.mjs"));
const { readFactsOfTheRun } = await import(path.join(scripts, "review/findings/FactsOfTheRun.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));

const FIRST_CHANGED_LINE = 20;

const patchOf = (file, removed, added) => [
  `diff --git a/${file} b/${file}`,
  `--- a/${file}`,
  `+++ b/${file}`,
  `@@ -${FIRST_CHANGED_LINE},${removed.length} +${FIRST_CHANGED_LINE},${added.length} @@`,
  ...removed.map(line => `-${line}`),
  ...added.map(line => `+${line}`),
].join("\n");

const readChangesOf = (file, removed, added) => readChangedLinesOfTheChange(new ChangeReader(null, patchOf(file, removed, added), []).files)[file];

const listTheLinesTheMarkReads = (file, removed, added) => {
  const changedLines = new ChangedLines({ [file]: readChangesOf(file, removed, added) }).leaveOutTheReceiverOnlyLines();
  return added.map((_, offset) => FIRST_CHANGED_LINE + offset).filter(line => changedLines.isChanged(file, line));
};

const KITCHEN_JAVA = "kitchen/src/main/java/org/bistro/kitchen/OrderPass.java";

test("should read a Java call site as unchanged for the mark when only the receivers of its calls changed", () => {
  // given
  const removed = ["        Ticket ticket = orderBoard.printTicket(orderBoard.readCourse(order), servedAt);"];
  const added = ["        Ticket ticket = ticketPrinter.printTicket(courseRegistry.readCourse(order), servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should keep the line in the changed lines the judges read when only the receivers of its calls changed", () => {
  // given
  const removed = ["        orderBoard.clearTable(table);"];
  const added = ["        tablePlan.clearTable(table);"];

  // when
  const changes = readChangesOf(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changes.lines, [[FIRST_CHANGED_LINE, FIRST_CHANGED_LINE]]);
  assert.deepEqual(changes.receiverOnlyLines, [[FIRST_CHANGED_LINE, FIRST_CHANGED_LINE]]);
});

test("should read a Java static call as unchanged for the mark when only the class that qualifies it changed", () => {
  // given
  const removed = ["        return OrderBoard.roundToCents(total, Rounding.HALF_UP);"];
  const added = ["        return Prices.roundToCents(total, Rounding.HALF_UP);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should keep a line changed when an argument of its call changed", () => {
  // given
  const removed = ["        Ticket ticket = orderBoard.printTicket(orderBoard.readCourse(order), servedAt);"];
  const added = ["        Ticket ticket = ticketPrinter.printTicket(courseRegistry.readCourse(order), orderedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when the name of its call changed", () => {
  // given
  const removed = ["        Ticket ticket = orderBoard.printTicket(orderBoard.readCourse(order), servedAt);"];
  const added = ["        Ticket ticket = ticketPrinter.printKitchenTicket(courseRegistry.readCourse(order), servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when it adds a call", () => {
  // given
  const removed = ["        Ticket ticket = orderBoard.printTicket(order, servedAt);"];
  const added = ["        Ticket ticket = ticketPrinter.printTicket(courseRegistry.readCourse(order), servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when a plain value passed as an argument changed", () => {
  // given
  const removed = ["        ticketPrinter.printTicket(orderBoard);"];
  const added = ["        ticketPrinter.printTicket(tablePlan);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when only text in quotes changed", () => {
  // given
  const removed = ["        log.info(\"orderBoard.printTicket(order)\");"];
  const added = ["        log.info(\"ticketPrinter.printTicket(order)\");"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep the lines changed when the hunk reorders 2 call sites", () => {
  // given
  const removed = ["        orderBoard.clearTable(table);", "        orderBoard.printBill(table);"];
  const added = ["        tablePlan.printBill(table);", "        tablePlan.clearTable(table);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE + 1]);
});

test("should keep a constructor call changed when the class it creates changed", () => {
  // given
  const removed = ["        Ticket ticket = new OrderTicket(order, servedAt);"];
  const added = ["        Ticket ticket = new KitchenTicket(order, servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should read a Kotlin call site as unchanged for the mark when only its safe-call and plain receivers changed", () => {
  // given
  const removed = ["        val ticket = orderBoard?.printTicket(orderBoard!!.readCourse(order), servedAt)"];
  const added = ["        val ticket = ticketPrinter.printTicket(courseRegistry.readCourse(order), servedAt)"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/src/main/kotlin/org/bistro/kitchen/OrderPass.kt", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should read a TypeScript call site as unchanged for the mark when only its receivers on this changed", () => {
  // given
  const removed = ["    const ticket = await this.orderBoard.printTicket<Ticket>(this.orderBoard.readCourse(order), servedAt);"];
  const added = ["    const ticket = await this.#ticketPrinter.printTicket<Ticket>(this.courseRegistry.readCourse(order), servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/src/orderPass.ts", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should read a Python call site as unchanged for the mark when only its receivers on self changed", () => {
  // given
  const removed = ["        ticket = self.order_board.print_ticket(self.order_board.read_course(order), served_at)"];
  const added = ["        ticket = self.ticket_printer.print_ticket(self.course_registry.read_course(order), served_at)"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/order_pass.py", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should keep a Python line changed when a keyword argument changed", () => {
  // given
  const removed = ["        ticket = self.order_board.print_ticket(order, rounding=HALF_UP)"];
  const added = ["        ticket = self.ticket_printer.print_ticket(order, rounding=HALF_DOWN)"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/order_pass.py", removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should read a C# call site as unchanged for the mark when only its field receivers changed", () => {
  // given
  const removed = ["        var ticket = _orderBoard.PrintTicket(_orderBoard.ReadCourse(order), servedAt);"];
  const added = ["        var ticket = _ticketPrinter.PrintTicket(_courseRegistry.ReadCourse(order), servedAt);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("Kitchen/OrderPass.cs", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should read a Go call site as unchanged for the mark when only its package and receiver changed", () => {
  // given
  const removed = ["\tticket := board.PrintTicket(p.board.ReadCourse(order), servedAt)"];
  const added = ["\tticket := tickets.PrintTicket(p.courses.ReadCourse(order), servedAt)"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/orderpass.go", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should read a Ruby call site as unchanged for the mark when only its instance-variable receivers changed", () => {
  // given
  const removed = ["    ticket = @order_board.print_ticket(@order_board.read_course(order), served_at)"];
  const added = ["    ticket = @ticket_printer&.print_ticket(Kitchen::Courses.read_course(order), served_at)"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads("kitchen/lib/order_pass.rb", removed, added);

  // then
  assert.deepEqual(changedForTheMark, []);
});

test("should leave a finding that quotes only receiver-only lines in existing code", () => {
  // given
  const removed = ["        orderBoard.clearTable(table);", "        Ticket ticket = orderBoard.printTicket(orderBoard.readCourse(order), servedAt);"];
  const added = ["        tablePlan.clearTable(table);", "        Ticket ticket = ticketPrinter.printTicket(courseRegistry.readCourse(order), servedAt);"];
  const changedLines = new ChangedLines({ [KITCHEN_JAVA]: readChangesOf(KITCHEN_JAVA, removed, added) }).leaveOutTheReceiverOnlyLines();
  const servingMethod = { scale: "method", path: KITCHEN_JAVA, lines: { from: 18, to: 24 }, isAModule: false, isCreatedInTheChange: false };
  const finding = { check: "S5", confidence: "moderate", summary: "The course read is a detail of the ticket.", evidence: [{ file: KITCHEN_JAVA, lines: [20, 21, 22] }] };

  // when
  const marked = markWhetherItIsInTheChange(finding, servingMethod, { isWhollyNew: false, changedLines, publicChangeKinds: new PublicChangeKinds() });

  // then
  assert.equal(marked.inChange, false);
});

test("should keep a line changed when it swaps receivers that both stood on the removed line", () => {
  // given
  const removed = ["        return lunchOrder.total() - dinnerOrder.total();"];
  const added = ["        return dinnerOrder.total() - lunchOrder.total();"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when a call on super becomes a call on this", () => {
  // given
  const removed = ["        super.saveOrder(order);"];
  const added = ["        this.saveOrder(order);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when a call with no receiver gets one", () => {
  // given
  const removed = ["        saveOrder(order);"];
  const added = ["        orderStore.saveOrder(order);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line changed when a call inside a lambda moves from its parameter to another object", () => {
  // given
  const removed = ["        return tickets.filter(ticket -> ticket.isOpen());", "        return filter(ticket->ticket.isOpen());"];
  const added = ["        return tickets.filter(ticket -> table.isOpen());", "        return filter(ticket->table.isOpen());"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE, FIRST_CHANGED_LINE + 1]);
});

test("should keep a line changed when an unchanged line stands between it and the removed line it equals", () => {
  // given
  const patch = [
    `diff --git a/${KITCHEN_JAVA} b/${KITCHEN_JAVA}`,
    `--- a/${KITCHEN_JAVA}`,
    `+++ b/${KITCHEN_JAVA}`,
    "@@ -20,3 +20,3 @@",
    "-        orderStore.saveOrder(order);",
    "         checkOrder(order);",
    "+        orderArchive.saveOrder(order);",
    "     }",
  ].join("\n");

  // when
  const changes = readChangedLinesOfTheChange(new ChangeReader(null, patch, []).files)[KITCHEN_JAVA];

  // then
  assert.equal(changes.receiverOnlyLines, undefined);
});

test("should keep a line changed when the qualifier of the class it creates changed", () => {
  // given
  const removed = ["        throw new kitchen.OrderNotFound(orderNumber);"];
  const added = ["        throw new orders.OrderNotFound(orderNumber);"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should keep a line over the length limit changed and read it fast", () => {
  // given
  const tail = ` + "${"x".repeat(1000)}");`;
  const removed = [`        log.info(orderBoard.readCourse(order)${tail}`];
  const added = [`        log.info(courseRegistry.readCourse(order)${tail}`];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE]);
});

test("should read a line of dots and spaces that ends in a parenthesis within the time bound", () => {
  // given
  const removed = [`${"a. ".repeat(333)}(`, Array(330).fill("a .").join(" ")];
  const added = [`${"b. ".repeat(333)}(`, Array(330).fill("b .").join(" ")];
  const startedAt = Date.now();

  // when
  listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.ok(Date.now() - startedAt < 200);
});

test("should keep the lines of a Java text block changed when the hunk shows its opening", () => {
  // given
  const removed = ["        String query = \"\"\"", "            orderBoard.readCourse(order)", "            \"\"\";"];
  const added = ["        String query = \"\"\"", "            courseRegistry.readCourse(order)", "            \"\"\";"];

  // when
  const changedForTheMark = listTheLinesTheMarkReads(KITCHEN_JAVA, removed, added);

  // then
  assert.deepEqual(changedForTheMark, [FIRST_CHANGED_LINE, FIRST_CHANGED_LINE + 1, FIRST_CHANGED_LINE + 2]);
});

test("should keep a line of a Python text changed when the file shows its opening above the hunk", () => {
  // given
  const file = "kitchen/order_pass.py";
  const fileLines = ["HELP = \"\"\"", "    ticket_printer.print_ticket(order)", "\"\"\""];
  const [changedFile] = new ChangeReader(null, [
    `diff --git a/${file} b/${file}`, `--- a/${file}`, `+++ b/${file}`, "@@ -2 +2 @@",
    "-    order_board.print_ticket(order)", "+    ticket_printer.print_ticket(order)",
  ].join("\n"), []).files;
  changedFile.lines = fileLines;

  // when
  const changes = readChangedLinesOfTheChange([changedFile])[file];

  // then
  assert.equal(changes.receiverOnlyLines, undefined);
});

test("should look for no receiver-only line in a file of no language the scripts read as code", () => {
  // given
  const removed = ["  \"orderBoard\": orderBoard.readCourse(order),"];
  const added = ["  \"orderBoard\": courseRegistry.readCourse(order),"];

  // when
  const changes = readChangesOf("kitchen/package-lock.json", removed, added);

  // then
  assert.equal(changes.receiverOnlyLines, undefined);
});

test("should read a receiver-only line in a diff with CRLF line ends and no newline at the end of the file", () => {
  // given
  const patch = [
    `diff --git a/${KITCHEN_JAVA} b/${KITCHEN_JAVA}`, `--- a/${KITCHEN_JAVA}`, `+++ b/${KITCHEN_JAVA}`, "@@ -20 +20 @@",
    "-        orderBoard.clearTable(table);", "\\ No newline at end of file",
    "+        tablePlan.clearTable(table);", "\\ No newline at end of file", "",
  ].join("\r\n");

  // when
  const changes = readChangedLinesOfTheChange(new ChangeReader(null, patch, []).files)[KITCHEN_JAVA];

  // then
  assert.deepEqual(changes.receiverOnlyLines, [[FIRST_CHANGED_LINE, FIRST_CHANGED_LINE]]);
});

test("should read a receiver-only line in a renamed file under its new path", () => {
  // given
  const renamed = "kitchen/src/main/java/org/bistro/kitchen/TicketPass.java";
  const patch = [
    `diff --git a/${KITCHEN_JAVA} b/${renamed}`, "similarity index 90%", `rename from ${KITCHEN_JAVA}`, `rename to ${renamed}`,
    `--- a/${KITCHEN_JAVA}`, `+++ b/${renamed}`, "@@ -20 +20 @@",
    "-        orderBoard.clearTable(table);", "+        tablePlan.clearTable(table);",
  ].join("\n");

  // when
  const changes = readChangedLinesOfTheChange(new ChangeReader(null, patch, []).files)[renamed];

  // then
  assert.deepEqual(changes.receiverOnlyLines, [[FIRST_CHANGED_LINE, FIRST_CHANGED_LINE]]);
});

test("should read a hunk of 40000 changed lines within the time bound", () => {
  // given
  const lineCount = 40000;
  const removed = Array.from({ length: lineCount }, (_, index) => `        orderBoard.clearTable(table${index});`);
  const added = Array.from({ length: lineCount }, (_, index) => `        tablePlan.clearTable(table${index});`);
  const startedAt = Date.now();

  // when
  const changes = readChangesOf(KITCHEN_JAVA, removed, added);

  // then
  assert.ok(Date.now() - startedAt < 5000);
  assert.deepEqual(changes.receiverOnlyLines, [[FIRST_CHANGED_LINE, FIRST_CHANGED_LINE + lineCount - 1]]);
});

const readTheMark = extractedReview => {
  const runFolder = createTemporaryFolder("laminar-receiver-only-");
  fs.writeFileSync(path.join(runFolder, "code-graph.json"), JSON.stringify({ extractedReview }));
  return readFactsOfTheRun({ runFolder, runFacts: { mode: "PATCH", target: "change.diff" }, abstractionsFile: new AbstractionsFile({ sources: [], abstractions: [], changes: [] }), enrichments: new EnrichmentsFile() }).changedLines;
};

const RECEIVER_ONLY_CHANGES = { lines: [[20, 21]], removedAfter: [], added: false, receiverOnlyLines: [[20, 20]] };

for (const { words, extractedReview } of [
  { words: "the changed lines", extractedReview: { changedLinesOfTheChange: { [KITCHEN_JAVA]: RECEIVER_ONLY_CHANGES } } },
  { words: "the changed lines of the kind base where the run has them", extractedReview: { changedLinesOfTheChange: { [KITCHEN_JAVA]: { lines: [[20, 21]], removedAfter: [], added: false } }, changedLinesOfTheKindBase: { [KITCHEN_JAVA]: RECEIVER_ONLY_CHANGES } } },
]) {
  test(`should leave the receiver-only lines out of ${words} when a finding is marked`, () => {
    // when
    const changedLines = readTheMark(extractedReview);

    // then
    assert.deepEqual([20, 21].map(line => changedLines.isChanged(KITCHEN_JAVA, line)), [false, true]);
  });
}
