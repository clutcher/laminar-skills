import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { askEveryStage, createLeastValue, runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

test.after(removeScratchRepositories);

const NO_RULES = Object.freeze({ rules: [] });

const NOT_REFUTED = Object.freeze({ answer: "not refuted", line: "none", rule: "none", reason: "it holds" });

const FINDING_OF_THE_PREVENTION = Object.freeze({
  check: "CP7", confidence: "moderate", summary: "A folder with no path is written all the same.", evidence: [{ file: ARCHIVE, lines: [7] }],
});

function answerTheCall({ agentType, schema }, rules) {
  if (agentType.endsWith("screen-io")) return rules;
  if (agentType.endsWith("screen-presence")) return undefined;
  if (agentType.endsWith("judge-correctness-prevention")) return { findings: [{ ...FINDING_OF_THE_PREVENTION, decision: "CP7 Fail Fast" }] };
  return agentType.endsWith("refuter") ? NOT_REFUTED : createLeastValue(schema);
}

async function reviewTheArchive(rules) {
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const run = path.join(createTemporaryFolder("silent-io-screen-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await runCommand(["plan", "--run", run], repository);
  const sent = await askEveryStage(run, repository, call => answerTheCall(call, rules));
  await runCommand(["results", "--run", run], repository);
  const agentTypes = sent.map(({ agentType }) => agentType).filter(agentType => !agentType.includes("screen-"));
  const [, reasoning] = fs.readFileSync(path.join(run, "review-evidence.md"), "utf8").replaceAll(run, "RUN").replaceAll(repository, "REPOSITORY").split("\n## Reasoning\n");
  return { agentTypes, findings: reasoning.split("\n## No finding, by a judge\n")[0] };
}

test("should ask every other agent and report the same findings where the screen of the I/O rules gives no answer, as where it gives no rule", async () => {
  // given
  const reviewWithNoRule = await reviewTheArchive(NO_RULES);

  // when
  const reviewWithASilentScreen = await reviewTheArchive(null);

  // then
  assert.ok(reviewWithNoRule.agentTypes.some(agentType => agentType.endsWith("refuter")));
  assert.deepEqual(reviewWithASilentScreen.agentTypes, reviewWithNoRule.agentTypes);
  assert.match(reviewWithNoRule.findings, /A folder with no path is written all the same\./);
  assert.equal(reviewWithASilentScreen.findings, reviewWithNoRule.findings);
});
