import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheCallsOfTheLoops } from "./planned-relations-fixture.mjs";
import { scripts } from "./scratch-change.mjs";

const { findEndMethodOfTheCall } = await import(path.join(scripts, "review/judges/io/EndMethodsOfTheRun.mjs"));

const FERRIES = "ferries/src/main/java/org/harbour/ferries";
const BERTHS = "berths/src/main/java/org/harbour/berths";

const loopAt = (folder, line) => ({ path: `${folder}/Timetable.java`, line, form: "for", text: "for (Sailing sailing : sailings) {" });

const hopAt = (folder, line, method, call) => ({ path: `${folder}/Timetable.java`, line, method, call, text: `${call}(sailing);` });

const endIn = (folder, file, from, method) => ({ path: `${folder}/${file}`, from, to: from + 4, method });

const endCallAt = (line, col, call) => ({ line, col, call, text: `${call}(sailing.id());` });

const chainOf = (loop, hops, end, endCalls, direction = "down") => ({ direction, loop, hops, end, endCalls });

const loopReachesOf = chains => [...chains.reduce((grouped, chain) => {
  const key = `${chain.loop.path}:${chain.loop.line}`;
  if (!grouped.has(key)) grouped.set(key, { direction: chain.direction, loop: chain.loop, ends: [] });
  grouped.get(key).ends.push({ hops: chain.hops, end: chain.end, endCalls: chain.endCalls });
  return grouped;
}, new Map()).values()];

const ioChainAbstractionOf = (displayName, folder, chains) => ({
  abstraction: { displayName, path: `${folder}/Timetable.java`, ioReach: { walk: "repository", down: loopReachesOf(chains.filter(chain => chain.direction === "down")), up: loopReachesOf(chains.filter(chain => chain.direction === "up")) } },
  application: { path: folder.split("/")[0], name: folder.split("/")[0] },
});

const loopAsText = ({ direction, loop, hops, changedMethod }) => `${loop.place.fromLine} ${direction} ${changedMethod.shownName} depth ${hops.length}`;

const reachingCallAsText = reachingCall => `${reachingCall.hop.name} at ${reachingCall.hop.place.fromLine}: ${reachingCall.listLoops().map(loopAsText).join(", ")}`;

const reachingCallsAsText = endMethod => endMethod.listReachingCalls().map(reachingCallAsText).join(" | ");

const endCallIdsAsText = endMethod => endMethod.listEndCalls().map(({ id }) => id).join(", ");

const listJudgedEndMethods = review => review.judgeCalls.map(({ judgeCall }) => findEndMethodOfTheCall(judgeCall, review.given));

const THE_SAILING_STORE = endIn(FERRIES, "SailingStore.java", 20, "SailingStore#open");

const OPEN_CALLS = [endCallAt(22, 15, "db.update"), endCallAt(21, 8, "log.debug")];

const publishing = ioChainAbstractionOf("Timetable#publishDay", FERRIES, [
  chainOf(loopAt(FERRIES, 30), [hopAt(FERRIES, 31, "Timetable#publishDay", "store.open")], THE_SAILING_STORE, OPEN_CALLS),
]);

const reopening = ioChainAbstractionOf("Timetable#reopenWeek", FERRIES, [
  chainOf(loopAt(FERRIES, 50), [hopAt(FERRIES, 51, "Timetable#reopenWeek", "store.open")], THE_SAILING_STORE, [OPEN_CALLS[0]]),
  chainOf(loopAt(FERRIES, 50), [hopAt(FERRIES, 52, "Timetable#reopenWeek", "clock.now")], endIn(FERRIES, "Timetable.java", 48, "Timetable#reopenWeek"), [endCallAt(52, 12, "clock.now")]),
]);

const mooring = ioChainAbstractionOf("Mooring#assign", BERTHS, [
  chainOf(loopAt(BERTHS, 12), [hopAt(BERTHS, 13, "Mooring#assign", "berths.reserve")], endIn(BERTHS, "BerthStore.java", 8, "BerthStore#reserve"), [endCallAt(9, 10, "jdbc.update")], "up"),
]);

test("should list an end method once and number its end calls by their line", () => {
  // given
  const ioChainAbstractions = [publishing, reopening];

  // when
  const review = planTheCallsOfTheLoops(ioChainAbstractions);

  // then
  assert.deepEqual(listJudgedEndMethods(review).map(endMethod => `${endMethod.id} ${endMethod.name} ${endMethod.listEndCalls().map(({ id, place, call }) => `${id} ${place.fromLine} ${call}`).join(", ")}`), [
    "E1 SailingStore#open E1.1 21 log.debug, E1.2 22 db.update",
    "E2 Timetable#reopenWeek E2.1 52 clock.now",
  ]);
});

test("should make 1 call of the I/O paths judge per end method, with each method that calls it as an entry and each loop under the entry it reaches through", () => {
  // given
  const ioChainAbstractions = [mooring, publishing, reopening];

  // when
  const review = planTheCallsOfTheLoops(ioChainAbstractions);

  // then
  assert.deepEqual(listJudgedEndMethods(review).map(endMethod => `${endMethod.id} ${endMethod.name} ${endCallIdsAsText(endMethod)} | ${reachingCallsAsText(endMethod)}`), [
    "E1 BerthStore#reserve E1.1 | Mooring#assign at 13: 12 up Mooring#assign depth 1",
    "E2 SailingStore#open E2.1, E2.2 | Timetable#publishDay at 31: 30 down Timetable#publishDay depth 1 | Timetable#reopenWeek at 51: 50 down Timetable#reopenWeek depth 1",
    "E3 Timetable#reopenWeek E3.1 | Timetable#reopenWeek at 52: 50 down Timetable#reopenWeek depth 1",
  ]);
});

test("should keep the shortest path of a loop that 2 changed methods reach through the same entry", () => {
  // given
  const throughThePlanner = ioChainAbstractionOf("Timetable#publishDay", FERRIES, [
    chainOf(loopAt(FERRIES, 30), [
      hopAt(FERRIES, 31, "Timetable#publishDay", "planner.plan"),
      hopAt(FERRIES, 61, "Planner#plan", "store.open"),
    ], THE_SAILING_STORE, [OPEN_CALLS[1]]),
  ]);
  const straightToThePlanner = ioChainAbstractionOf("Planner#plan", FERRIES, [
    chainOf(loopAt(FERRIES, 30), [hopAt(FERRIES, 61, "Planner#plan", "store.open")], THE_SAILING_STORE, [OPEN_CALLS[0]], "up"),
  ]);

  // when
  const review = planTheCallsOfTheLoops([throughThePlanner, straightToThePlanner]);

  // then
  assert.deepEqual(listJudgedEndMethods(review).map(endMethod => `${endCallIdsAsText(endMethod)} | ${reachingCallsAsText(endMethod)}`), [
    "E1.1, E1.2 | Planner#plan at 61: 30 up Planner#plan depth 1",
  ]);
});

test("should order the loops of an entry by their depth and give the shortest as the example path", () => {
  // given
  const deep = chainOf(loopAt(FERRIES, 10), [
    hopAt(FERRIES, 11, "Timetable#publishDay", "planner.plan"),
    hopAt(FERRIES, 21, "Planner#plan", "store.open"),
  ], THE_SAILING_STORE, [OPEN_CALLS[0]]);
  const shallow = chainOf(loopAt(FERRIES, 40), [hopAt(FERRIES, 21, "Planner#plan", "store.open")], THE_SAILING_STORE, [OPEN_CALLS[0]]);

  // when
  const review = planTheCallsOfTheLoops([ioChainAbstractionOf("Timetable#publishDay", FERRIES, [deep, shallow])]);

  // then
  const [reachingCall] = listJudgedEndMethods(review)[0].listReachingCalls();
  assert.deepEqual(reachingCall.listLoops().map(({ loop, hops }) => `${loop.place.fromLine} depth ${hops.length}`), ["40 depth 1", "10 depth 2"]);
  assert.match(review.judgeCalls[0].text, /  - Example path:\n    - \S+Timetable\.java:40 · /);
});

test("should make 1 call for an end method however many loops reach it", () => {
  // given
  const manyLoops = Array.from({ length: 70 }, (_, at) => chainOf(loopAt(FERRIES, 100 + at), [hopAt(FERRIES, 101 + at, "Timetable#publishDay", "store.open")], THE_SAILING_STORE, OPEN_CALLS));
  const oneLoop = chainOf(loopAt(FERRIES, 30), [hopAt(FERRIES, 31, "Timetable#publishDay", "clock.now")], endIn(FERRIES, "Clock.java", 5, "Clock#now"), [endCallAt(6, 4, "system.now")]);

  // when
  const review = planTheCallsOfTheLoops([ioChainAbstractionOf("Timetable#publishDay", FERRIES, [...manyLoops, oneLoop])]);

  // then
  assert.deepEqual(listJudgedEndMethods(review).map(endMethod => `${endMethod.name}: ${endMethod.listReachingCalls().length} reaching calls, ${endMethod.listReachingCalls().flatMap(reachingCall => reachingCall.listLoops()).length} loops`), [
    "SailingStore#open: 70 reaching calls, 70 loops",
    "Clock#now: 1 reaching calls, 1 loops",
  ]);
});

const SAILING_RULES = [
  { id: "R1", on: "org.harbour.jdbc.*", callee: ["update*"], answer: "io" },
];

const onEndCallAt = (line, col, call, on) => ({ ...endCallAt(line, col, call), callee: call.split(".").pop(), on });

const typedStore = ioChainAbstractionOf("Timetable#publishDay", FERRIES, [
  chainOf(loopAt(FERRIES, 30), [hopAt(FERRIES, 31, "Timetable#publishDay", "store.open")], THE_SAILING_STORE, [
    onEndCallAt(21, 8, "log.debug", []),
    onEndCallAt(22, 15, "db.update", ["org.harbour.jdbc.Database"]),
    onEndCallAt(23, 15, "db.lock", ["org.harbour.jdbc.Database"]),
  ]),
]);

test("should ask for a rule call where an end call has a type or a module, and group those end calls by it", () => {
  // given
  const ioChainAbstractions = [typedStore];

  // when
  const review = planTheCallsOfTheLoops(ioChainAbstractions);

  // then
  assert.equal(review.asksForTheIoRules(), true);
  assert.match(review.writeTextOfTheIoSummary(), /- G1 · `org\.harbour\.jdbc\.Database` · jvm · end calls: 2\n  - `lock` · 1\n  - `update` · 1\n/);
});

test("should make no rule call where the rules of an earlier run are kept", () => {
  // given
  const ioChainAbstractions = [typedStore];

  // when
  const review = planTheCallsOfTheLoops(ioChainAbstractions, { ruleCache: { read: () => SAILING_RULES } });

  // then
  assert.equal(review.asksForTheIoRules(), false);
  assert.equal(review.judgeCalls.length, 1);
});
