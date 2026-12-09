import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildCallGraph } = await import(path.join(scripts, "code/extract/calls/CallGraphBuilder.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { findCallsOnLine } = await import(path.join(scripts, "code/extract/abstractions/method/generic/calls/CallReading.mjs"));

const graphOf = (family, files) => buildCallGraph(family, Object.entries(files).map(([given, lines]) => ({
  path: given,
  lines,
  declarations: findDriver(given) ? readDeclarations(SourceText.createForFile(given, lines, findDriver(given))) : [],
})));

const callText = call => `${call.receiver ? `${call.receiver}.` : ""}${call.callee}`;

const endsOf = (graph, name) => graph.methods.find(method => method.name === name).calls.filter(call => call.end).map(call => `${call.line} ${callText(call)}`);

const bareCalleesOf = (diffDriver, line) => findCallsOnLine(line, diffDriver).filter(call => call.form === "bare").map(call => call.callee);

const TIMETABLE = {
  "ferry/Timetable.java": [
    "package ferry;",
    "import com.ledgers.LedgerRow;",
    "import com.ledgers.LedgerException;",
    "import com.ledgers.RowReader;",
    "public class Timetable {",
    "    public void publish(java.util.List<Crossing> crossings) {",
    "        for (Crossing crossing : crossings) {",
    "            crossing.read(new RowReader() {",
    "                @Override",
    "                public Object departureOf(LedgerRow row) throws LedgerException {",
    "                    return row.column(1);",
    "                }",
    "                protected int berthOf(LedgerRow row) {",
    "                    return row.number(2);",
    "                }",
    "            });",
    "        }",
    "    }",
    "}",
  ],
};

test("should read no call where a method is declared inside a class written inside another method", () => {
  // given
  const graph = graphOf("jvm", TIMETABLE);

  // when
  const ends = endsOf(graph, "publish");

  // then
  assert.deepEqual(ends.filter(end => end.endsWith("departureOf") || end.endsWith("berthOf")), []);
});

const METHOD_HEADS = [
  ["java", "    Object departureOf(LedgerRow row) {"],
  ["java", "    public <T> java.util.List<T> manifest(java.util.Map<String, T> byDeck,"],
  ["csharp", "    public override async Task<int> CountFaresAsync(Crossing crossing)"],
  ["csharp", "    int FareOf(Crossing crossing) => crossing.Fare;"],
  ["cpp", "  static const std::string& berthOf(const Crossing& crossing) const {"],
  ["cpp", "  char *nameOf(Crossing *crossing) {"],
  ["dart", "  Future<void> board(Crossing crossing) async {"],
  ["javascript", "  private async board(crossing: Crossing): Promise<void> {"],
  ["javascript", "  const listener = { onArrival(crossing) {"],
];

test("should read no call on the head of a method in every language where a head names its modifiers or its return type", () => {
  // given
  const heads = METHOD_HEADS;

  // when
  const callees = heads.map(([diffDriver, line]) => bareCalleesOf(diffDriver, line));

  // then
  assert.deepEqual(callees, heads.map(() => []));
});

const CALLS_THAT_LOOK_LIKE_HEADS = [
  ["java", "        return departureOf(row);", "departureOf"],
  ["java", "        else board(crossing);", "board"],
  ["java", "        int fare = fareOf(crossing);", "fareOf"],
  ["csharp", "    var fares = from c in crossings where IsPaid(c) select FareOf(c);", "IsPaid,FareOf"],
  ["csharp", "    await BoardAsync(crossing);", "BoardAsync"],
  ["cpp", "  delete release(crossing);", "release"],
  ["dart", "  return const Crossing(1);", "Crossing"],
  ["javascript", "  await board(crossing);", "board"],
  ["javascript", "  const fare = paid ? fareOf(crossing) : 0;", "fareOf"],
];

test("should still read a call after a word that comes before a value, such as return, else, await or a query word", () => {
  // given
  const lines = CALLS_THAT_LOOK_LIKE_HEADS;

  // when
  const callees = lines.map(([diffDriver, line]) => bareCalleesOf(diffDriver, line).join(","));

  // then
  assert.deepEqual(callees, lines.map(([, , expected]) => expected));
});
