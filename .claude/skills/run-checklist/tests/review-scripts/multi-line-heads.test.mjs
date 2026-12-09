import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { asText, extractedChange, abstractionsOf, removeScratchRepositories, scripts, fileReadingOf } from "./scratch-change.mjs";

const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));

test.after(removeScratchRepositories);

const tagsOf = (filePath, lines) => {
  const reading = fileReadingOf(filePath, lines);
  return reading.tags.map(tag => `${tag.line} ${tag.scale} ${tag.scope || "-"} ${tag.name}`);
};

const indexedOf = (filePath, lines) => readDeclarations(SourceText.createForFile(filePath, lines, findDriver(filePath))).map(found => `${found.line} ${found.scale} ${found.name}`);

const BOOKING_DESK_JAVA = "harbour/src/main/java/com/example/ferry/BookingDesk.java";

const bookingDeskJava = ({ seatCheck = "seats.reserve(passenger);" } = {}) => [
  "public class BookingDesk {",
  "    public Ticket book(",
  "            Passenger passenger,",
  "            @Valid Crossing crossing)",
  "            throws FullCrossingException {",
  `        ${seatCheck}`,
  "        manifest.add(",
  "            passenger,",
  "            crossing);",
  "        if (",
  "            crossing.isFull() &&",
  "            !passenger.hasPriority()",
  "        ) {",
  "            throw new FullCrossingException(crossing);",
  "        }",
  "        return tickets.stream()",
  "            .filter(ticket -> ticket.isFor(crossing))",
  "            .findFirst()",
  "            .orElseThrow();",
  "    }",
  "",
  "    private void cancel(Ticket ticket)",
  "            throws UnknownTicketException {",
  "        ticket.cancel();",
  "    }",
  "}",
];

test("should read a Java method whose parameters or throws clause run onto later lines as a declaration, in the file under review and in the search index", () => {
  // given
  const lines = bookingDeskJava();

  // when
  const tags = tagsOf(BOOKING_DESK_JAVA, lines);
  const indexed = indexedOf(BOOKING_DESK_JAVA, lines);

  // then
  assert.deepEqual(tags, ["1 CLASS - BookingDesk", "2 METHOD BookingDesk book", "22 METHOD BookingDesk cancel"]);
  assert.deepEqual(indexed, ["1 CLASS BookingDesk", "2 METHOD book", "22 METHOD cancel"]);
});

const BOARDING_GATE_TS = "harbour/web/src/boarding/boardingGate.ts";

const boardingGateTs = ({ gateCheck = "this.gate.open();" } = {}) => [
  "export class BoardingGate {",
  "  async board(",
  "    passenger: Passenger,",
  "    crossing: Crossing,",
  "  ): Promise<Ticket> {",
  `    ${gateCheck}`,
  "    notify(",
  "      passenger,",
  "      crossing,",
  "    );",
  "    return this.tickets",
  "      .filter(ticket => ticket.crossing === crossing.id)",
  "      .map(ticket => ticket.seat);",
  "  }",
  "}",
  "",
  "export function fareOf(",
  "  crossing: Crossing,",
  "  passenger: Passenger,",
  ")",
  "  : number {",
  "  return crossing.baseFare;",
  "}",
];

test("should read a TypeScript method whose parameters run onto later lines as a declaration, and a call that runs onto later lines as none", () => {
  // given
  const lines = boardingGateTs();

  // when
  const tags = tagsOf(BOARDING_GATE_TS, lines);
  const indexed = indexedOf(BOARDING_GATE_TS, lines);

  // then
  assert.deepEqual(tags, ["1 CLASS - BoardingGate", "2 METHOD BoardingGate board", "17 METHOD - fareOf"]);
  assert.deepEqual(indexed, ["1 CLASS BoardingGate", "2 METHOD board", "17 METHOD fareOf"]);
});

test("should read a JavaScript call whose arguments run onto later lines as no declaration, even with no semicolon after it", () => {
  // given
  const filePath = "harbour/web/src/boarding/announce.js";
  const lines = [
    "export function announce(crossing) {",
    "  speak(",
    "    crossing.name,",
    "    crossing.departure,",
    "  )",
    "  if (crossing.late) {",
    "    speak(crossing.delay)",
    "  }",
    "  register(crossing,",
    "    () => {",
    "      speak(crossing.gate)",
    "    })",
    "}",
  ];

  // when
  const tags = tagsOf(filePath, lines);
  const indexed = indexedOf(filePath, lines);

  // then
  assert.deepEqual(tags, ["1 METHOD - announce"]);
  assert.deepEqual(indexed, ["1 METHOD announce"]);
});

test("should read a Kotlin, a Go and a Python function whose parameters run onto later lines as a declaration", () => {
  // given
  const kotlin = [
    "class Harbour {",
    "    fun dock(",
    "        ferry: Ferry,",
    "        berth: Berth,",
    "    ): Mooring {",
    "        return moorings.add(",
    "            ferry,",
    "        )",
    "    }",
    "}",
  ];
  const go = [
    "func (h *Harbour) Dock(",
    "\tferry Ferry,",
    "\tberth Berth,",
    ") (Mooring, error) {",
    "\treturn h.moorings.Add(",
    "\t\tferry,",
    "\t)",
    "}",
  ];
  const python = [
    "class Harbour:",
    "    def dock(",
    "        self,",
    "        ferry,",
    "    ):",
    "        return self.moorings.add(",
    "            ferry,",
    "        )",
  ];

  // when
  const read = [["harbour/Harbour.kt", kotlin], ["harbour/harbour.go", go], ["harbour/harbour.py", python]]
    .map(([filePath, lines]) => [tagsOf(filePath, lines), indexedOf(filePath, lines)]);

  // then
  assert.deepEqual(read, [
    [["1 CLASS - Harbour", "2 METHOD Harbour dock"], ["1 CLASS Harbour", "2 METHOD dock"]],
    [["1 METHOD Harbour Dock"], ["1 METHOD Dock"]],
    [["1 CLASS - Harbour", "2 METHOD Harbour dock"], ["1 CLASS Harbour", "2 METHOD dock"]],
  ]);
});

test("should give a change inside a method whose parameters run onto later lines to that method", () => {
  // given
  const base = { [BOOKING_DESK_JAVA]: bookingDeskJava(), [BOARDING_GATE_TS]: boardingGateTs() };
  const change = {
    [BOOKING_DESK_JAVA]: bookingDeskJava({ seatCheck: "seats.reserveFor(passenger, crossing);" }),
    [BOARDING_GATE_TS]: boardingGateTs({ gateCheck: "this.gate.openFor(crossing);" }),
  };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, BOOKING_DESK_JAVA).map(asText), [
    "CLASS BookingDesk INTERNALS_CHANGED 1-26",
    "METHOD BookingDesk#book INTERNALS_CHANGED 2-20",
  ]);
  assert.deepEqual(abstractionsOf(tree, BOARDING_GATE_TS).map(asText), [
    "CLASS BoardingGate INTERNALS_CHANGED 1-15",
    "METHOD BoardingGate#board INTERNALS_CHANGED 2-14",
  ]);
});

test("should give a change below a call whose arguments run onto later lines to the function that holds the call", () => {
  // given
  const filePath = "harbour/web/src/boarding/announce.ts";
  const announce = gate => [
    "export function announce(crossing: Crossing): void {",
    "  speak(",
    "    crossing.name,",
    "  );",
    "  const late = crossing.late;",
    "  const minutes = crossing.delay;",
    "  const spoken = minutes * 2;",
    `  speak(${gate});`,
    "}",
  ];

  // when
  const tree = extractedChange({ [filePath]: announce("crossing.gate") }, { [filePath]: announce("crossing.berth") });

  // then
  assert.deepEqual(abstractionsOf(tree, filePath).filter(abstraction => abstraction.scale !== "VARIABLE").map(asText), [
    "CLASS announce INTERNALS_CHANGED 1-10",
    "METHOD announce#announce INTERNALS_CHANGED 1-9",
  ]);
});

test("should read two overloaded Java methods whose heads share their first 80 characters as two declarations", () => {
  // given
  const filePath = "harbour/src/main/java/com/example/ferry/CrossingScheduleService.java";
  const lines = [
    "public class CrossingScheduleService {",
    "    public ResponseEntity<List<CrossingScheduleResponse>> schedulesForHarbourAndSeason(Harbour harbour) {",
    "        return schedules.of(harbour);",
    "    }",
    "    public ResponseEntity<List<CrossingScheduleResponse>> schedulesForHarbourAndSeason(Harbour harbour, Season season) {",
    "        return schedules.of(harbour, season);",
    "    }",
    "}",
  ];

  // when
  const tags = tagsOf(filePath, lines);
  const indexed = indexedOf(filePath, lines);

  // then
  assert.deepEqual(tags, ["1 CLASS - CrossingScheduleService", "2 METHOD CrossingScheduleService schedulesForHarbourAndSeason", "5 METHOD CrossingScheduleService schedulesForHarbourAndSeason"]);
  assert.deepEqual(indexed, ["1 CLASS CrossingScheduleService", "2 METHOD schedulesForHarbourAndSeason", "5 METHOD schedulesForHarbourAndSeason"]);
});
