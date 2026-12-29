import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { groupTheFindingsOfTheRun } = await import(path.join(scripts, "review/findings/FindingsOfTheRun.mjs"));

test.after(removeScratchRepositories);

const createTicketClass = name => ["package com.example.harbour;", "", `public class ${name} {`, "    public int countTickets(int berths) {", "        return berths > 4 ? berths * 2 : 1;", "    }", "}"];

const BUILD_FILE = ["<project><dependencies><dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId><scope>test</scope></dependency></dependencies></project>"];

const TICKET_DESK_FILE = "desk/src/main/java/com/example/harbour/TicketDesk.java";

const GATE_FILE = "gate/src/main/java/com/example/harbour/GateCounter.java";

const createCoveredPath = (id, { id: judgeCallId, target }) => ({ id, target, citations: [], outcome: "4 berths give 1 ticket", reportedAt: { place: { source: TICKET_DESK_FILE, fromLine: 4 }, shownName: "TicketDesk#countTickets" }, test: { place: { source: TICKET_DESK_FILE, fromLine: 4 }, shownName: "" }, judgeAnswer: { judgeCallId, checkId: "CD4" } });

test("should number the covered paths in the order of the test plan calls when the results hold them in another order", () => {
  // given
  const planned = planTheReviewOfAChange({ "desk/pom.xml": BUILD_FILE, "gate/pom.xml": BUILD_FILE }, { [TICKET_DESK_FILE]: createTicketClass("TicketDesk"), [GATE_FILE]: createTicketClass("GateCounter") }, { judges: ["judge-correctness-test-plan"] });
  const [firstCall, secondCall] = planned.listJudgeCalls("judge-correctness-test-plan");
  const results = { checkResults: [{ findings: [], coveredPaths: [createCoveredPath("C1", secondCall), createCoveredPath("C2", firstCall), createCoveredPath("C10", firstCall)] }] };

  // when
  const { coveredPaths } = groupTheFindingsOfTheRun(results, planned);

  // then
  assert.deepEqual(coveredPaths.map(({ id, number }) => [id, number]), [["C2", 1], ["C10", 2], ["C1", 3]]);
});
