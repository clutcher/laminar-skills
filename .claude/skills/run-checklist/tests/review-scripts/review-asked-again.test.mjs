import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { askEveryStage, createLeastValue, runCommand } from "./asked-stages-fixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const CART = "shop/src/main/java/com/example/shop/Cart.java";

const CART_WITH_A_TOTAL = ["package com.example.shop;", "", "public class Cart {", "", "    private final int total;", "", "    public Cart(int total) {", "        this.total = total;", "    }", "", "    public int readTotal() {", "        return total;", "    }", "", "    public int readTotalWithTax(int tax) {", "        int taxed = total + tax;", "        return taxed;", "    }", "}"];

const isOfAJudge = ({ agentType }) => agentType.includes("judge-");

// The calls that answersTheCall leaves out die, as after a usage limit.
const askTheJudges = (run, repository, answersTheCall) => askEveryStage(run, repository, call => (isOfAJudge(call) && answersTheCall(call) ? createLeastValue(call.schema) : null));

const readJudgeCallCount = ({ costPlan }) => Number(/judge calls (\d+) up to/.exec(costPlan)[1]);

test("should ask only the judges that died after the code is extracted and planned again, as a self-check does, and name in the cost line only what is left to ask", async () => {
  // given
  const { repository } = scratchChange({ "shop/README.md": ["# Shop"] }, { [CART]: CART_WITH_A_TOTAL });
  const run = path.join(createTemporaryFolder("asked-again-"), "run");
  const extractTheChange = () => runCommand(["extract", "--run", run, "--repo", repository, "--uncommitted", CART], repository);
  fs.writeFileSync(path.join(repository, CART), [...CART_WITH_A_TOTAL.slice(0, -1), "", "    public int readTotalInCents() {", "        int cents = total * 100;", "        return cents;", "    }", "}", ""].join("\n"));
  await extractTheChange();
  const planned = await runCommand(["plan", "--run", run], repository);
  const costPlanOfTheRun = fs.readFileSync(path.join(run, "cost-plan.json"), "utf8");
  const isOfTheMethodJudge = ({ agentType }) => agentType.endsWith("judge-simplicity-method");
  const sent = await askTheJudges(run, repository, call => !isOfTheMethodJudge(call));

  // when
  await extractTheChange();
  const plannedAgain = await runCommand(["plan", "--run", run], repository);
  const sentAgain = await askTheJudges(run, repository, () => true);
  const plannedAtTheEnd = await runCommand(["plan", "--run", run], repository);

  // then
  const diedJudges = sent.filter(isOfTheMethodJudge);
  const judgesSentAgain = sentAgain.filter(isOfAJudge);
  assert.ok(diedJudges.length > 0);
  assert.deepEqual(judgesSentAgain.map(({ callHash }) => callHash).sort(), diedJudges.map(({ callHash }) => callHash).sort());
  assert.equal(plannedAgain.approved, false);
  assert.equal(readJudgeCallCount(plannedAgain), diedJudges.length);
  assert.ok(readJudgeCallCount(planned) > diedJudges.length);
  assert.match(plannedAgain.costPlan, /only what is left to ask, because \d+ call\(s\) of this run folder have their answer · threshold .*: no$/);
  assert.equal(fs.readFileSync(path.join(run, "cost-plan.json"), "utf8"), costPlanOfTheRun);
  assert.equal(readJudgeCallCount(plannedAtTheEnd), 0);
});

test("should name 1 price in the result of the plan of a code review", async () => {
  // given
  const { repository } = scratchChange({ "shop/README.md": ["# Shop"] }, { [CART]: CART_WITH_A_TOTAL });
  const run = path.join(createTemporaryFolder("asked-again-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--range", "main...change"], repository);

  // when
  const planned = await runCommand(["plan", "--run", run], repository);

  // then
  assert.deepEqual(Object.keys(planned), ["step", "runFolder", "files", "notAsked", "approved", "costPlan"]);
});
