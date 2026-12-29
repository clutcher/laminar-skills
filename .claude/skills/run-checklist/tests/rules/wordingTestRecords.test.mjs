import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { agentFileHashesOf } from "../../scripts/records/AgentFileHashes.mjs";

const JUDGE_PATH = "plugins/laminar/agents/review/simplicity/judge-variable.md";
const QUESTION_AGENT_PATH = "plugins/laminar/agents/abstraction-review/analyse-abstractions/incomplete-mental-model/who-writes-the-same-data.md";
const OTHER_QUESTION_AGENT_PATH = "plugins/laminar/agents/abstraction-review/analyse-abstractions/incomplete-mental-model/where-else-it-is-decided.md";
const AGENTS_OF_THE_REVIEW_PATH = "plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json";
const RECORD_PATH = ".workspace/wording-tests/2026-10-29-judge-variable-type-name.md";
const TRACKED_RECORD_PATH = ".claude/skills/test-agent-wording/records/2026-12-07-judge-variable-type-name.md";
const ROLE_RECORD_PATH = ".workspace/wording-tests/2026-10-29-verifier-effort.md";

const COMMITTED_BODY = "\nYou answer 1 question on 1 named value.\n\n## Variable rules\n\n- Prediction Failure: a name predicts what the value holds.\n";
const CHANGED_BODY = "\nYou answer 1 question on 1 named value.\n\n## Variable rules\n\n- Prediction Failure: a name predicts what the value holds.\n- A name that repeats its type's name is judged against that type's fields.\n";
const SONNET_MEDIUM = { description: "judges 1 named value for simplicity.", model: "sonnet", effort: "medium", omitClaudeMd: true };
const BASELINE_ARM_HASH = "1f932496a5d2f7ac81f9e4c3652d7b51c830f555cdc7824521c1f86da0c2f860";

function judgeFile(body, { description, model, effort, omitClaudeMd }) {
  return `---\nname: review-judge-simplicity-variable\ndescription: Internal to the Laminar review workflow: ${description}\nmodel: ${model}\neffort: ${effort}\nomitClaudeMd: ${omitClaudeMd}\ntools: [Read]\n---\n${body}`;
}

function sha256Of(text) {
  return crypto.createHash("sha256").update(text).digest("hex");
}

function behaviourHashOf({ model, effort, omitClaudeMd }) {
  return sha256Of(`model: ${model}\neffort: ${effort}\nomitClaudeMd: ${omitClaudeMd}\ntools: [Read]\n`);
}

function bodyRecord({ newBodyHash = sha256Of(CHANGED_BODY), newBehaviourHash = behaviourHashOf(SONNET_MEDIUM), kind = "A/B", arms } = {}) {
  const shownArms = arms ?? `installed ${BASELINE_ARM_HASH} 0/12; v3 ${newBodyHash} 18/24`;

  return [
    "# Wording test: judge-variable, a name that repeats its type's name",
    "",
    `- File: ${JUDGE_PATH}`,
    `- Old body hash: ${sha256Of(COMMITTED_BODY)}`,
    `- New body hash: ${newBodyHash}`,
    `- Old behaviour hash: ${behaviourHashOf(SONNET_MEDIUM)}`,
    `- New behaviour hash: ${newBehaviourHash}`,
    `- Kind: ${kind}`,
    "- Harness: F4a: project agent types, the exact judge message of the case, effort medium from the frontmatter.",
    `- Arms and counts: ${shownArms}`,
    "- Controls and counts: clean confirmation-built-from-private-helpers U5 0 of 4 in every arm.",
    "- Verdict: v3 raises the expected finding from 0 to 18 of 24 with no new finding on clean items.",
    "- Run folder: session ac88e970 workflow wf_94361c17-130",
    "- Date: 2026-10-29",
    "",
  ].join("\n");
}

function agentsOfTheReview({ verifierEffort = "medium", classModel = "sonnet", question = "Rules on the refuted findings." } = {}) {
  return JSON.stringify([
    { role: "judge-simplicity-class", question: "Judges 1 class.", model: classModel, effort: "high" },
    { role: "refuter", question: "Tries to show that 1 finding is wrong.", model: "sonnet", effort: "medium" },
    { role: "verifier", question, model: "opus", effort: verifierEffort },
  ]);
}

function roleRecord({ role = "verifier", oldEffort = "medium", newEffort = "high", newModel = "opus", kind = "no A/B: the author ruled the verifier effort after the run of 2026-10-28" } = {}) {
  return [
    "# Wording test: the verifier effort",
    "",
    `- File: ${AGENTS_OF_THE_REVIEW_PATH}`,
    `- Role: ${role}`,
    "- Old model: opus",
    `- New model: ${newModel}`,
    `- Old effort: ${oldEffort}`,
    `- New effort: ${newEffort}`,
    `- Kind: ${kind}`,
    "- Harness: none",
    "- Arms and counts: none",
    "- Controls and counts: none",
    "- Verdict: the verifier keeps 2 more true findings on the 2026-10-28 run.",
    "- Run folder: none",
    "- Date: 2026-10-29",
    "",
  ].join("\n");
}

function repositoryWithCommittedJudge(context) {
  const repository = new FixtureRepository()
    .writeFile(JUDGE_PATH, judgeFile(COMMITTED_BODY, SONNET_MEDIUM))
    .writeFile(AGENTS_OF_THE_REVIEW_PATH, agentsOfTheReview())
    .stage([JUDGE_PATH, AGENTS_OF_THE_REVIEW_PATH])
    .commit();
  context.after(() => repository.remove());
  return repository;
}

function checkStaged(repository) {
  return repository.check("wording-test-records", ["--staged"]);
}

test("should refuse the commit when a changed judge body has no record", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${JUDGE_PATH} wording-test-record-missing`]);
  assert.match(result.items[0].message, new RegExp(`New body hash ${sha256Of(CHANGED_BODY)}`));
  assert.equal(result.exitCode, 1);
});

test("should pass the commit when an A/B record holds the staged hashes and a body hash for each arm", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord())
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should pass the commit when the record stands in the tracked folder of the wording-test skill", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(TRACKED_RECORD_PATH, bodyRecord())
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should pass the commit when a targets-only A/B of a batched release holds the staged hashes and a body hash for each arm", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord({ kind: "A/B, targets only; the suite of the release is the control" }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should refuse the commit when the record names the hash of an earlier body", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord({ newBodyHash: sha256Of(`${CHANGED_BODY}- An extra entry the A/B never ran.\n`) }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${RECORD_PATH} wording-test-record-mismatch`]);
  assert.match(result.items[0].message, /`New body hash`/);
});

test("should refuse the commit when an A/B record names its arms without the hash of the body each ran", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord({ arms: "installed 0/12; v1 0/12; v3 18/24" }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.items.map((item) => item.message), [
    "the line `Arms and counts` names no sha256 of the body for the arm \"installed\"",
    "the line `Arms and counts` names no sha256 of the body for the arm \"v1\"",
    "the line `Arms and counts` names no sha256 of the body for the arm \"v3\"",
    `no arm of the line \`Arms and counts\` ran the staged body ${sha256Of(CHANGED_BODY)}`,
  ]);
  assert.equal(result.exitCode, 1);
});

test("should pass the commit when a no A/B record gives its reason and holds the staged hashes", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord({ kind: "no A/B: the entry only moves a sentence between 2 subsections", arms: "none" }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
});

test("should refuse the commit when the kind is neither an A/B nor a no A/B with a reason", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord({ kind: "small change" }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${RECORD_PATH} wording-test-record-line`]);
  assert.match(result.items[0].message, /`Kind`/);
});

test("should need no record when only the description of the agent changes", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(COMMITTED_BODY, { ...SONNET_MEDIUM, description: "judges 1 named value, a field or a key, for simplicity." }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should refuse the commit when the model of the agent changes and the record holds the old behaviour hash", (context) => {
  // given
  const haikuMedium = { ...SONNET_MEDIUM, model: "haiku" };
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(COMMITTED_BODY, haikuMedium))
    .writeFile(RECORD_PATH, bodyRecord({ newBodyHash: sha256Of(COMMITTED_BODY), kind: "no A/B: measured by the suite of 2026-10-07", arms: "none" }))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${RECORD_PATH} wording-test-record-mismatch`]);
  assert.match(result.items[0].message, new RegExp(`\`New behaviour hash\` .* needs ${behaviourHashOf(haikuMedium)}`));
});

test("should refuse the commit when the agent starts to read CLAUDE.md and no record names the change", (context) => {
  // given
  const readingClaudeMd = { ...SONNET_MEDIUM, omitClaudeMd: false };
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(COMMITTED_BODY, readingClaudeMd))
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${JUDGE_PATH} wording-test-record-missing`]);
  assert.match(result.items[0].message, new RegExp(`New behaviour hash ${behaviourHashOf(readingClaudeMd)}`));
});

test("should refuse the commit when the default effort of a role changes and no record names the role", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(AGENTS_OF_THE_REVIEW_PATH, agentsOfTheReview({ verifierEffort: "high" }))
    .stage([AGENTS_OF_THE_REVIEW_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${AGENTS_OF_THE_REVIEW_PATH} role verifier wording-test-record-missing`]);
  assert.match(result.items[0].message, /New model opus and New effort high/);
});

test("should pass the commit when a role record names the old and the new default effort", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(AGENTS_OF_THE_REVIEW_PATH, agentsOfTheReview({ verifierEffort: "high" }))
    .writeFile(ROLE_RECORD_PATH, roleRecord())
    .stage([AGENTS_OF_THE_REVIEW_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should refuse the commit when the default model of a judge changes and the role record names another model", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(AGENTS_OF_THE_REVIEW_PATH, agentsOfTheReview({ classModel: "opus" }))
    .writeFile(ROLE_RECORD_PATH, roleRecord({ role: "judge-simplicity-class", oldEffort: "high", newEffort: "high", newModel: "haiku" }))
    .stage([AGENTS_OF_THE_REVIEW_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${ROLE_RECORD_PATH} wording-test-record-mismatch`]);
  assert.match(result.items[0].message, /`New model` holds haiku/);
});

test("should need no role record when an agent of the review changes in another key than its model and its effort", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(AGENTS_OF_THE_REVIEW_PATH, agentsOfTheReview({ question: "Rules on each refuted finding of 1 item." }))
    .stage([AGENTS_OF_THE_REVIEW_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
});

test("should pass the commit when the arm hashes stand on their own line and the hash lines carry a note", (context) => {
  // given
  const newBodyHash = sha256Of(CHANGED_BODY);
  const record = bodyRecord({ arms: "target, real availability U4: v2 11 of 12, 0.70.3 0 of 6" })
    .replace(`- New body hash: ${newBodyHash}`, `- New body hash: ${newBodyHash} (v2)`)
    .replace("- Arms and counts:", `- Arm body hashes (sha256, frontmatter stripped): v2 ${newBodyHash}; baseline 0.70.3 ${BASELINE_ARM_HASH}.\n- Why: v3 raised a forbidden finding 8 of 12.\n- Arms and counts:`);
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, record)
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should refuse the commit when the arm hash line names only an arm other than the staged body", (context) => {
  // given
  const record = bodyRecord().replace("- Arms and counts:", `- Arm body hashes (sha256): baseline ${BASELINE_ARM_HASH}; v1 ${sha256Of("v1 body\n")}\n- Arms and counts:`);
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, record)
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.items.map((item) => item.message), [`no arm of the line \`Arm body hashes\` ran the staged body ${sha256Of(CHANGED_BODY)}`]);
});

test("should refuse the commit when the matching record says it is superseded", (context) => {
  // given
  const record = `${bodyRecord()}- Superseded (2026-10-29, decider's ruling): v3 fails the gate; v2 replaces v3.\n`;
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, record)
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${RECORD_PATH} wording-test-record-line`]);
  assert.match(result.items[0].message, /`Superseded`/);
});

test("should pass the commit when the record states the reading of its A/B on the line Reading", (context) => {
  // given
  const record = bodyRecord().replace("- Verdict:", "- Reading:");
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, record)
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should pass the commit when a record written before the rename states the reading of its A/B on the line Verdict", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, bodyRecord())
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should refuse the commit when the record states the reading of its A/B on neither the line Reading nor the line Verdict", (context) => {
  // given
  const record = bodyRecord().replace(/- Verdict:.*\n/, "");
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(JUDGE_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .writeFile(RECORD_PATH, record)
    .stage([JUDGE_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.items.map((item) => item.message), ["the line `Reading` is missing or empty"]);
});

test("should ask for 1 record, on the agent of that question, when the agent of 1 question changes", (context) => {
  // given
  const repository = repositoryWithCommittedJudge(context)
    .writeFile(QUESTION_AGENT_PATH, judgeFile(COMMITTED_BODY, SONNET_MEDIUM))
    .writeFile(OTHER_QUESTION_AGENT_PATH, judgeFile(COMMITTED_BODY, SONNET_MEDIUM))
    .stage([QUESTION_AGENT_PATH, OTHER_QUESTION_AGENT_PATH])
    .commit()
    .writeFile(QUESTION_AGENT_PATH, judgeFile(CHANGED_BODY, SONNET_MEDIUM))
    .stage([QUESTION_AGENT_PATH]);

  // when
  const result = checkStaged(repository);

  // then
  assert.deepEqual(result.places, [`${QUESTION_AGENT_PATH} wording-test-record-missing`]);
  assert.equal(result.exitCode, 1);
});

test("should hash a behaviour field on 1 line as its line alone", () => {
  // given
  const behaviourFields = ["model", "effort", "omitClaudeMd", "tools"];

  // when
  const hashes = agentFileHashesOf(judgeFile(COMMITTED_BODY, SONNET_MEDIUM), behaviourFields);

  // then
  assert.equal(hashes.behaviourHash, behaviourHashOf(SONNET_MEDIUM));
});
