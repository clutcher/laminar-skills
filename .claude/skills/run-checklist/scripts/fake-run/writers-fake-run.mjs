import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { check, createScratchFolder, listListedAgentFiles, listListedAgentNames, PLUGIN_ROOT, readAgentFilesByName, readToolsOfAgent, SKILL, WORKFLOWS } from "./fake-run-setup.mjs";

const { writeWorkflowReturnFile } = await import(`${SKILL}/scripts/files/workflowReturnFile.mjs`);
const { createWorkflowCall, writeStageFile } = await import(`${SKILL}/scripts/ask/StageFiles.mjs`);
const SCRATCH = createScratchFolder("writers-fake-run");

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const partsOf = file => {
  const source = fs.readFileSync(file, "utf8");
  const meta = A_META_BLOCK.exec(source);
  return { file, source, meta: meta ? meta[0] : "", body: source.replace(A_META_BLOCK, "") };
};

const runChildWorkflow = async scriptPath => {
  const childWorkflow = partsOf(scriptPath);
  if (!childWorkflow.meta) throw new Error(`${scriptPath} does not begin with a meta block`);
  return new Function(`return (async () => { ${childWorkflow.body} })()`)();
};

const withTheSelfCheckTurnedOffWhereNoReviewScriptsStand = (parts, args) => {
  const isAWriterWorkflow = parts.meta.includes("laminar-design-writers");
  if (!isAWriterWorkflow || (args.planned && args.planned.reviewScripts) || args.selfCheck !== undefined) return args;
  return { ...args, selfCheck: false };
};

async function evaluate(parts, given, answer, silentLabels, throwingLabels, answerNamedWorkflow) {
  const args = withTheSelfCheckTurnedOffWhereNoReviewScriptsStand(parts, given);
  const calls = [];
  const events = [];
  const prompts = {};
  const options = {};
  const notes = [];
  const phases = [];
  const silent = new Set(silentLabels || []);
  const throwing = new Set(throwingLabels || []);

  const agent = async (prompt, given) => {
    const label = given.label;
    calls.push(label);
    prompts[label] = prompt;
    options[label] = given;
    events.push(`start ${label}`);
    await Promise.resolve();
    if (throwing.has(label)) {
      events.push(`threw ${label}`);
      throw new Error(`the ${label} call failed`);
    }
    const returned = silent.has(label) ? null : answer(prompt, given);
    events.push(`done ${label}`);
    return returned;
  };

  const parallel = async thunks => Promise.all(thunks.map(thunk => thunk().catch(error => { notes.push(`thunk error: ${error.message}`); return null; })));
  const pipeline = async (items, ...stages) => Promise.all(items.map(async (item, index) => {
    let carried = item;
    for (const stage of stages) carried = await stage(carried, item, index);
    return carried;
  }));
  const phase = title => phases.push(title);
  const log = message => notes.push(message);
  const childWorkflows = [];
  const namedWorkflowCalls = [];
  const workflow = async (reference, given) => {
    if (typeof reference === "string") {
      namedWorkflowCalls.push({ name: reference, args: given });
      events.push(`workflow ${reference}`);
      return answerNamedWorkflow(reference, given);
    }
    childWorkflows.push(reference.scriptPath);
    return runChildWorkflow(reference.scriptPath);
  };
  const made = new Function("args", "agent", "parallel", "pipeline", "phase", "log", "workflow", `return (async () => { ${parts.body} })()`);
  const out = await made(args, agent, parallel, pipeline, phase, log, workflow);
  return { out, calls, prompts, options, notes, events, phases, childWorkflows, namedWorkflowCalls };
}

const phaseTitlesOf = parts => [...parts.meta.matchAll(/title: '([^']+)'/g)].map(found => found[1]);
const phasesUsedIn = parts => [...parts.body.matchAll(/\bphase\(/g)].length;


const WRITER_WORKFLOW = partsOf(`${WORKFLOWS}/design-writers.js`);
const DESIGN_SKILL = path.join(PLUGIN_ROOT, "skills/design");
const WRITER_BRIEF_TEXT = fs.readFileSync(`${DESIGN_SKILL}/references/writer.md`, "utf8");
const DESIGN_SKILL_TEXT = fs.readFileSync(`${DESIGN_SKILL}/SKILL.md`, "utf8");
const WRITER_LABEL_PREFIX = "writer group ";
const { STOP_REASONS: STOP_REASONS_OF_THE_MODEL } = await import(`${DESIGN_SKILL}/scripts/model/DesignModelForm.mjs`);
const groupNumberOfTheLabel = label => Number(label.slice(WRITER_LABEL_PREFIX.length));

const plannedGroupOf = (group, dependsOn) => ({ group, steps: [group], dependsOn });
const writerResultsFolder = `${SCRATCH}/writer-results`;
const PLANNED_MIGRATION = {
  design: `${writerResultsFolder}/design.md`,
  migration: `${writerResultsFolder}/migration.md`,
  repository: "/repo",
  openQuestions: ["one-transaction"],
  defects: 0,
  groups: [plannedGroupOf(1, []), plannedGroupOf(2, [1]), plannedGroupOf(3, []), plannedGroupOf(4, [2, 3])],
};
fs.mkdirSync(writerResultsFolder, { recursive: true });
writeWorkflowReturnFile(`${writerResultsFolder}/migration.workflow.js`, { name: "migration-return", description: "The migration groups of 1 design, for the writer workflow" }, PLANNED_MIGRATION);

const writerAnswer = stoppedGroups => (prompt, given) => {
  const group = groupNumberOfTheLabel(given.label);
  if ((stoppedGroups || []).includes(group)) {
    return { outcome: "stopped", files: [`src/Group${group}.java`], steps: [], build: { command: "mvn -q compile", result: "not run" }, tests: [], stop: { reason: "behavior-the-design-did-not-decide", at: `Group${group}#write`, says: "the order of 2 effects is not decided" } };
  }
  return { outcome: "finished", files: [`src/Group${group}.java`], commitMessage: `feat: write migration group ${group}`, steps: [group], filled: [], build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed" }] };
};

const eventAt = (events, event) => events.indexOf(event);
const startsAfterTheEndOf = (events, group, earlierGroup) => eventAt(events, `start ${WRITER_LABEL_PREFIX}${group}`) > eventAt(events, `done ${WRITER_LABEL_PREFIX}${earlierGroup}`);

const written = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer(), []);
check("the writer workflow names laminar-design-writers, declares its 3 phases, enters the phase Write, gives the phase Self-check per agent call and enters the phase Build only in the build mode after-the-last-group, reads no file, imports nothing and uses no clock",
  /name: 'laminar-design-writers'/.test(WRITER_WORKFLOW.meta) && phaseTitlesOf(WRITER_WORKFLOW).join(",") === "Write,Self-check,Build" && phasesUsedIn(WRITER_WORKFLOW) === 2
  && written.phases.join(",") === "Write"
  && !/\brequire\(|from ['"]node:|import\(/.test(WRITER_WORKFLOW.body) && !/Date\.now|Math\.random|new Date/.test(WRITER_WORKFLOW.body),
  WRITER_WORKFLOW.meta.split("\n")[1].trim());
check("the writer workflow given the results folder loads migration.workflow.js and starts 1 writer per migration group, each group after the earlier groups it touches and the others side by side",
  written.childWorkflows.join(",") === `${writerResultsFolder}/migration.workflow.js`
  && written.calls.slice().sort().join(",") === [1, 2, 3, 4].map(group => `${WRITER_LABEL_PREFIX}${group}`).join(",")
  && eventAt(written.events, `start ${WRITER_LABEL_PREFIX}3`) < eventAt(written.events, `done ${WRITER_LABEL_PREFIX}1`)
  && startsAfterTheEndOf(written.events, 2, 1) && startsAfterTheEndOf(written.events, 4, 2) && startsAfterTheEndOf(written.events, 4, 3)
  && written.out.groups.map(group => `${group.group}:${group.outcome}`).join(",") === "1:finished,2:finished,3:finished,4:finished"
  && written.out.groups.every(group => group.files.length === 1 && group.build.result === "passed" && group.tests.length === 1 && group.commitMessage),
  written.events.join(" · "));

const stoppedRun = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer([2]), []);
const groupOfTheRun = (run, number) => run.out.groups.find(group => group.group === number);
check("a stop in 1 migration group keeps every later group that touches it from starting, and the groups that touch no stopped group still run",
  stoppedRun.calls.length === 3 && !stoppedRun.calls.includes(`${WRITER_LABEL_PREFIX}4`)
  && groupOfTheRun(stoppedRun, 2).outcome === "stopped" && groupOfTheRun(stoppedRun, 2).stop.reason === "behavior-the-design-did-not-decide"
  && groupOfTheRun(stoppedRun, 4).outcome === "not started" && groupOfTheRun(stoppedRun, 4).waitedOn.join(",") === "2"
  && groupOfTheRun(stoppedRun, 3).outcome === "finished",
  stoppedRun.out.groups.map(group => `${group.group}:${group.outcome}`).join(", "));

const restarted = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [2], leftFiles: { 2: ["src/Group2.java"] } }, writerAnswer(), []);
const silentWriter = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer(), [`${WRITER_LABEL_PREFIX}1`]);
const withDefects = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: { ...PLANNED_MIGRATION, defects: 1 } }, writerAnswer(), []);
const unknownGroup = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [9] }, writerAnswer(), []);
check("the writer workflow restarts only the groups it is given with the files the writer before left, lists a group with no answer and the groups after it, and starts no writer on a migration with defects or on a group the migration does not plan",
  restarted.calls.join(",") === `${WRITER_LABEL_PREFIX}2` && restarted.prompts[`${WRITER_LABEL_PREFIX}2`].includes("Files left by the writer before: src/Group2.java")
  && groupOfTheRun(silentWriter, 1).outcome === "no answer" && groupOfTheRun(silentWriter, 2).outcome === "not started" && groupOfTheRun(silentWriter, 3).outcome === "finished"
  && withDefects.calls.length === 0 && withDefects.out.stopped.includes("1 defect(s)")
  && unknownGroup.calls.length === 0 && unknownGroup.out.stopped.includes("no group 9"),
  `restart ${restarted.calls.join(",")}, silent ${silentWriter.out.groups.map(group => group.outcome).join(",")}, defects ${withDefects.calls.length} call(s)`);

const stoppedWithoutAStop = (prompt, given) => ({ ...writerAnswer([groupNumberOfTheLabel(given.label)])(prompt, given), stop: undefined });
const plannedWithFirstClasses = { ...PLANNED_MIGRATION, groups: PLANNED_MIGRATION.groups.map(group => (group.group === 1 ? { ...group, firstClass: "Group1Desk" } : group)) };
const stopWithNoStopObject = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: plannedWithFirstClasses, groups: [1] }, stoppedWithoutAStop, []);
const noAnswerOfTheGroup = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: plannedWithFirstClasses, groups: [3] }, writerAnswer(), [`${WRITER_LABEL_PREFIX}3`]);
const writtenAlone = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [4] }, writerAnswer(), []);
check("a stopped writer with no stop and a writer with no answer each return a stop, stopped-without-a-reason at the first class of the group or at the group, and a call with 1 group writes that group alone, so a caller can commit group by group",
  JSON.stringify(groupOfTheRun(stopWithNoStopObject, 1).stop) === JSON.stringify({ reason: "stopped-without-a-reason", at: "Group1Desk", says: "the writer stopped without a reason" })
  && groupOfTheRun(noAnswerOfTheGroup, 3).outcome === "no answer" && JSON.stringify(groupOfTheRun(noAnswerOfTheGroup, 3).stop) === JSON.stringify({ reason: "stopped-without-a-reason", at: "migration group 3", says: "the writer stopped without a reason" })
  && writtenAlone.calls.join(",") === `${WRITER_LABEL_PREFIX}4` && groupOfTheRun(writtenAlone, 4).outcome === "finished",
  `${JSON.stringify(groupOfTheRun(stopWithNoStopObject, 1).stop)} · ${JSON.stringify(groupOfTheRun(noAnswerOfTheGroup, 3).stop)} · ${writtenAlone.calls.join(",")}`);

const withModel = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, model: "sonnet", effort: "high" }, writerAnswer(), []);
const WRITER_AGENT_FILE = readAgentFilesByName().get("design-writer");
const writerOptionsOf = run => run.calls.map(label => run.options[label]);
check("every writer agent starts as the agent type laminar:design-writer, whose file the manifest lists and pins model, effort and tools, and the call arguments may still set model and effort",
  [written, stoppedRun, restarted].every(run => writerOptionsOf(run).every(options => options.agentType === "laminar:design-writer"))
  && listListedAgentNames().has("design-writer") && Boolean(WRITER_AGENT_FILE) && listListedAgentFiles().includes(WRITER_AGENT_FILE)
  && /^model: \S+$/m.test(fs.readFileSync(WRITER_AGENT_FILE, "utf8")) && /^effort: \S+$/m.test(fs.readFileSync(WRITER_AGENT_FILE, "utf8"))
  && readToolsOfAgent("design-writer").join(",") === "Read,Write,Edit,Bash,Grep,Glob,Skill"
  && readToolsOfAgent("design-forecaster").join(",") === "Read,Grep,Glob,Bash"
  && readToolsOfAgent("design-answer-check").join(",") === "Read,Grep,Glob,Write"
  && writerOptionsOf(withModel).every(options => options.agentType === "laminar:design-writer" && options.model === "sonnet" && options.effort === "high"),
  [...new Set([written, stoppedRun, restarted].flatMap(writerOptionsOf).map(options => options.agentType))].join(", "));

const writerLabels = [...WRITER_WORKFLOW.source.matchAll(/^  [A-Z_]+: '([^']+:)',$/gm)].map(found => found[1]);
const writerPrompt = written.prompts[`${WRITER_LABEL_PREFIX}1`];
const promptLabels = writerPrompt.split("\n").map(line => line.slice(0, line.indexOf(":") + 1));
check("every label of the writer prompt stands in writer.md and in the writer body, the prompt holds data lines only, the writer brief and the design SKILL.md name the writer workflow, and SKILL.md names the forecaster agent and the answer check agent",
  writerLabels.length === 11 && writerLabels.every(label => WRITER_BRIEF_TEXT.includes(`\`${label}`) && fs.readFileSync(WRITER_AGENT_FILE, "utf8").includes(`\`${label}`))
  && DESIGN_SKILL_TEXT.includes("`laminar:design-forecaster`") && DESIGN_SKILL_TEXT.includes("`laminar:design-answer-check`") && DESIGN_SKILL_TEXT.includes("`laminar:design-writer`")
  && promptLabels.every(label => writerLabels.includes(label))
  && writerPrompt.includes("Commit: by the session") && WRITER_BRIEF_TEXT.includes("`Commit: by the session`")
  && !writerPrompt.includes("Writer brief:") && writerPrompt.startsWith(`Design: ${writerResultsFolder}/design.md`) && writerPrompt.includes("Open questions: one-transaction")
  && WRITER_BRIEF_TEXT.includes("`laminar:laminar-design-writers`") && DESIGN_SKILL_TEXT.includes('name: "laminar:laminar-design-writers"'),
  `${writerLabels.length} label(s): ${promptLabels.join(" ")}`);

const SELF_CHECK_LABELS = ["Write:", "Content:", "Command:"];
const SELF_CHECK_AGENT_FILE = readAgentFilesByName().get("design-self-check");
const selfCheckResultsFolder = `${SCRATCH}/self-check-results`;
const selfCheckCostOf = judgeCalls => ({ judgeCalls, dollars: judgeCalls * 0.02 });
const SELF_CHECKED_MIGRATION = {
  ...PLANNED_MIGRATION,
  design: `${selfCheckResultsFolder}/design.md`,
  migration: `${selfCheckResultsFolder}/migration.md`,
  plan: 2,
  reviewScripts: "/plugin/skills/review/scripts",
  designScripts: "/plugin/skills/design/scripts",
  selfCheckJudges: ["simplicity-decision", "simplicity-method", "simplicity-variable", "correctness-simplicity-test-method"],
  groups: [plannedGroupOf(1, []), plannedGroupOf(2, [1]), plannedGroupOf(3, [])].map(group => ({ ...group, selfCheckCost: selfCheckCostOf(10 * group.group) })),
};
const selfCheckRunOf = group => `${selfCheckResultsFolder}/plans/2/self-check/group-${group}`;
const groupOfTheSelfCheckLabel = label => Number(label.split(" ").pop());

const FOUR_JUDGES = Object.freeze(["simplicity-decision", "simplicity-method", "simplicity-variable", "correctness-simplicity-test-method"].map(judge => `laminar:review-judge-${judge}`));
const ONE_REFUTER = Object.freeze(["laminar:review-refuter"]);
const createCallOfTheStage = (stage, agentType, index) => ({ callHash: `call-${stage}-${index + 1}`, label: `call ${index + 1} of stage ${stage}`, agentType, message: "a message", createSchema: () => ({ type: "object" }) });

// keptOfGroup: the kept items per group; toConsiderOfGroup: the items to consider; stagesOfGroup: the agent types that each stage of the review of the group asks; aboveOfGroup: groups whose cost line passes the threshold; writtenOfGroup: the build and the tests a writer returns in place of a passed build and a passed test.
const selfCheckAnswer = ({ keptOfGroup = {}, toConsiderOfGroup = {}, stagesOfGroup = {}, aboveOfGroup = [], stoppedWriters = [], writtenOfGroup = {}, decidedOfGroup = {}, changedSinceOfGroup = {}, answeredOfGroup = {} } = {}) => (prompt, given) => {
  if (given.label.startsWith(WRITER_LABEL_PREFIX)) return { ...writerAnswer(stoppedWriters)(prompt, given), ...writtenOfGroup[groupNumberOfTheLabel(given.label)] };
  const group = groupOfTheSelfCheckLabel(given.label);
  const run = selfCheckRunOf(group);
  if (given.label.startsWith("writer answers")) {
    const kept = keptOfGroup[group] || [];
    const answers = [
      ...kept.map((item, at) => (at === 0 ? { number: item.number, check: item.check, answer: "fixed", says: "named the step" } : { number: item.number, check: item.check, answer: "recorded", reason: "changes-the-model", says: "the rule needs 1 owner" })),
      ...(toConsiderOfGroup[group] || []).map(item => ({ number: item.number, check: item.check, answer: "fixed", says: "an item to consider the writer should not answer" })),
    ];
    return { outcome: "finished", files: [`src/Group${group}.java`, `src/Group${group}Test.java`], commitMessage: "", steps: [], filled: [], build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed" }], answers, ...answeredOfGroup[group] };
  }
  fs.mkdirSync(run, { recursive: true });
  if (given.label.startsWith("self-check plan")) return { ran: true, result: `RESULT ${JSON.stringify({ step: "plan", costPlan: `cost plan: judge calls 4 up to · above the threshold of 750 calls or 2.0M new tokens: ${aboveOfGroup.includes(group) ? "yes" : "no"} · filtered` })}` };
  if (given.label.startsWith("self-check next")) {
    const answeredStageCount = Number(/\/returns\/(\d+)\.json/.exec(prompt)?.[1] ?? 0);
    const agentTypes = (stagesOfGroup[group] || [FOUR_JUDGES])[answeredStageCount];
    if (agentTypes === undefined) return { ran: true, result: `RESULT ${JSON.stringify({ step: "next", done: true })}` };
    const stage = `${answeredStageCount + 1}.1`;
    writeStageFile(run, stage, agentTypes.map((agentType, index) => createCallOfTheStage(stage, agentType, index)));
    return { ran: true, result: `RESULT ${JSON.stringify({ step: "next", done: false, stage, workflowArgs: createWorkflowCall(run, stage).args })}` };
  }
  return { ran: true, result: `RESULT ${JSON.stringify({ kept: keptOfGroup[group] || [], toConsider: toConsiderOfGroup[group] || [], ...(decidedOfGroup[group] ? { decided: decidedOfGroup[group] } : {}), ...(changedSinceOfGroup[group] ? { changedSince: changedSinceOfGroup[group] } : {}) })}` };
};

const ASK_WORKFLOW = "laminar:abstraction-review-ask";
const answerTheAskWorkflow = stopped => (name, given) => (stopped
  ? { answers: [], stopped: "a test stop" }
  : { answers: given.calls.map(({ callHash }) => ({ callHash, answer: { findings: [] } })) });
const askCallsOf = run => run.namedWorkflowCalls.filter(call => call.name === ASK_WORKFLOW);

const KEPT_OF_GROUP_2 = [{ number: 1, check: "S5", displayName: "Group2#write" }, { number: 2, check: "S1", displayName: "Group2#limit" }];
const TO_CONSIDER_OF_GROUP_2 = [{ number: 3, check: "S2", displayName: "Group2Test#fake" }];
const selfChecked = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, toConsiderOfGroup: { 2: TO_CONSIDER_OF_GROUP_2 }, stagesOfGroup: { 2: [FOUR_JUDGES, ONE_REFUTER] } }), [], [], answerTheAskWorkflow());
const selfCheckOf = (run, number) => groupOfTheRun(run, number).selfCheck;
const callsOfTheGroup = (run, prefix, number) => run.calls.filter(label => label === `${prefix} group ${number}`);
check("a finished group gets 1 self-check by the helper, whose stages the ask workflow asks with the calls of the stage file until next gives none, the count of judge calls leaves out the second look, and a group that keeps 0 findings gets no answer call",
  [1, 2, 3].every(number => ["self-check plan", "self-check results"].every(prefix => callsOfTheGroup(selfChecked, prefix, number).length === 1))
  && [[1, 2], [2, 3], [3, 2]].every(([number, count]) => callsOfTheGroup(selfChecked, "self-check next", number).length === count)
  && askCallsOf(selfChecked).length === 4 && selfChecked.namedWorkflowCalls.length === 4
  && askCallsOf(selfChecked).every(call => Object.keys(call.args).join() === "calls" && call.args.calls.every(asked => asked.callHash && asked.agentType && asked.message))
  && selfChecked.childWorkflows.filter(childWorkflow => childWorkflow.startsWith(`${selfCheckRunOf(2)}/stages/`)).length === 2
  && callsOfTheGroup(selfChecked, "writer answers", 1).length === 0 && callsOfTheGroup(selfChecked, "writer answers", 3).length === 0
  && selfCheckOf(selfChecked, 1).judgeCalls === 4 && selfCheckOf(selfChecked, 2).judgeCalls === 4 && selfCheckOf(selfChecked, 1).kept.length === 0 && selfCheckOf(selfChecked, 1).answered === true
  && selfChecked.out.groups.every(group => group.outcome === "finished"),
  selfChecked.events.filter(event => !event.startsWith("start")).join(" · "));

const answerPrompt = selfChecked.prompts["writer answers group 2"];
const planMessage = selfChecked.prompts["self-check plan group 2"];
const nextMessage = selfChecked.prompts["self-check next group 1"];
const resultsMessage = selfChecked.prompts["self-check results group 1"];
check("a group that keeps findings gets exactly 1 answer call with the line Self-check: and the files of its first call, no second self-check, and its record counts fixed, recorded by reason and needsModelChange, while an item to consider stays out of the answers",
  callsOfTheGroup(selfChecked, "writer answers", 2).length === 1
  && answerPrompt.includes(`Self-check: ${selfCheckRunOf(2)}/review.md`) && answerPrompt.includes("Files left by the writer before: src/Group2.java")
  && selfChecked.options["writer answers group 2"].agentType === "laminar:design-writer" && selfChecked.options["writer answers group 2"].schema.required.includes("answers")
  && selfCheckOf(selfChecked, 2).fixed === 1 && JSON.stringify(selfCheckOf(selfChecked, 2).recorded) === JSON.stringify({ "changes-the-model": 1 })
  && selfCheckOf(selfChecked, 2).needsModelChange.map(answer => answer.number).join(",") === "2"
  && selfCheckOf(selfChecked, 2).answers.length === 2 && selfCheckOf(selfChecked, 2).toConsider.map(item => item.number).join(",") === "3"
  && groupOfTheRun(selfChecked, 2).files.join(",") === "src/Group2.java,src/Group2Test.java",
  JSON.stringify(selfCheckOf(selfChecked, 2)));

check("the helper message holds data lines only, Write:, Content: and Command:, with the extract of the group's files by --uncommitted and the plan with the 4 judges, the answers of a stage in a file of their own that next reads, and the helper body quotes each label",
  [planMessage, nextMessage, resultsMessage].every(message => message.split("\n").every(line => SELF_CHECK_LABELS.some(label => line.startsWith(`${label} `))))
  && planMessage.includes(`extract --run "${selfCheckRunOf(2)}" --repo "/repo" --uncommitted "src/Group2.java"`)
  && planMessage.includes(`plan --run "${selfCheckRunOf(2)}" --judges simplicity-decision,simplicity-method,simplicity-variable,correctness-simplicity-test-method`)
  && nextMessage.startsWith(`Write: ${selfCheckRunOf(1)}/returns/1.json\nContent: {"answers":[{"callHash":"call-1.1-1"`) && nextMessage.includes(`next --run "${selfCheckRunOf(1)}" --return "${selfCheckRunOf(1)}/returns/1.json"`)
  && resultsMessage.startsWith("Command: ") && resultsMessage.includes(`results --run "${selfCheckRunOf(1)}"`) && resultsMessage.includes("/plugin/skills/design/scripts/selfCheckItems.mjs")
  && Boolean(SELF_CHECK_AGENT_FILE) && SELF_CHECK_LABELS.every(label => fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8").includes(`\`${label}\``))
  && listListedAgentNames().has("design-self-check") && readToolsOfAgent("design-self-check").join(",") === "Read,Write,Bash"
  && /^model: sonnet$/m.test(fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8")) && /^effort: low$/m.test(fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8"))
  && selfChecked.options["self-check plan group 2"].agentType === "laminar:design-self-check",
  planMessage.split("\n").map(line => line.slice(0, 60)).join(" | "));

const DECIDED_REVIEW_OF_THE_PLAN = `${selfCheckResultsFolder}/plans/2/decided-review.json`;
const DECIDED_OF_GROUP_2 = [{ check: "S2", displayName: "Group2#place", reason: "question to the author" }];
const CHANGED_SINCE_OF_GROUP_2 = [{ check: "S5", displayName: "Group2#send", reason: "fix apart" }];
const selfCheckedWithDecisions = await evaluate(WRITER_WORKFLOW, { planned: { ...SELF_CHECKED_MIGRATION, decidedReview: DECIDED_REVIEW_OF_THE_PLAN }, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, decidedOfGroup: { 2: DECIDED_OF_GROUP_2 }, changedSinceOfGroup: { 2: CHANGED_SINCE_OF_GROUP_2 } }), [], [], answerTheAskWorkflow());

check("the results command of the self-check passes --decided-review exactly where the migration file names decidedReview, and the selfCheck of the group carries the decided results apart from the kept ones",
  selfCheckedWithDecisions.prompts["self-check results group 2"].includes(`results --run "${selfCheckRunOf(2)}" --decided-review "${DECIDED_REVIEW_OF_THE_PLAN}"`)
  && [1, 2, 3].every(number => !selfChecked.prompts[`self-check results group ${number}`].includes("--decided-review"))
  && JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).decided) === JSON.stringify(DECIDED_OF_GROUP_2)
  && selfCheckOf(selfCheckedWithDecisions, 2).kept.length === 2
  && !("decided" in selfCheckOf(selfChecked, 2)),
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).decided));

check("the selfCheck of the group carries the results decided but changed since apart from the kept and the decided ones, and the writer is asked about none of them",
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).changedSince) === JSON.stringify(CHANGED_SINCE_OF_GROUP_2)
  && selfCheckOf(selfCheckedWithDecisions, 2).answers.every(answer => answer.number !== undefined && KEPT_OF_GROUP_2.some(item => item.number === answer.number))
  && selfCheckOf(selfCheckedWithDecisions, 2).needsModelChange.every(answer => !CHANGED_SINCE_OF_GROUP_2.some(item => item.displayName === answer.displayName))
  && !("changedSince" in selfCheckOf(selfChecked, 2)),
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).changedSince));

const turnedOff = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, selfCheck: false }, selfCheckAnswer(), [], [], answerTheAskWorkflow());
const judgeStopped = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1] }, selfCheckAnswer(), [], [], answerTheAskWorkflow(true));
const aboveTheThreshold = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ aboveOfGroup: [3] }), [], [], answerTheAskWorkflow());
const helperSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer(), ["self-check plan group 3"], [], answerTheAskWorkflow());
const writerStopped = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1] }, selfCheckAnswer({ stoppedWriters: [1] }), [], [], answerTheAskWorkflow());
const answerSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } }), ["writer answers group 2"], [], answerTheAskWorkflow());
check("a self-check that is turned off gives notRun with its reason and the group still finishes, while one whose ask workflow stopped, whose cost line passes the threshold or whose helper gave no answer gives notRun with its reason and stops the group with self-check-not-run, that reason as says, so no group ends finished with no check; a stopped group gets no self-check, and an answer round with no answer leaves the kept findings unanswered",
  turnedOff.calls.every(label => label.startsWith(WRITER_LABEL_PREFIX)) && turnedOff.out.groups.every(group => group.outcome === "finished" && group.selfCheck.notRun === "the self-check is turned off for this run")
  && groupOfTheRun(judgeStopped, 1).outcome === "stopped" && groupOfTheRun(judgeStopped, 1).stop.reason === "self-check-not-run" && groupOfTheRun(judgeStopped, 1).stop.says === selfCheckOf(judgeStopped, 1).notRun && selfCheckOf(judgeStopped, 1).notRun.includes("a test stop") && !judgeStopped.calls.includes("self-check results group 1")
  && groupOfTheRun(aboveTheThreshold, 3).stop.reason === "self-check-not-run" && selfCheckOf(aboveTheThreshold, 3).notRun.startsWith("the cost line is above the threshold") && aboveTheThreshold.namedWorkflowCalls.length === 0
  && groupOfTheRun(helperSilent, 3).outcome === "stopped" && groupOfTheRun(helperSilent, 3).stop.reason === "self-check-not-run" && selfCheckOf(helperSilent, 3).notRun.includes("the plan commands did not run")
  && groupOfTheRun(writerStopped, 1).outcome === "stopped" && groupOfTheRun(writerStopped, 1).selfCheck === undefined && !writerStopped.calls.includes("self-check plan group 1")
  && groupOfTheRun(answerSilent, 2).outcome === "finished" && selfCheckOf(answerSilent, 2).answered === false && selfCheckOf(answerSilent, 2).unanswered.join(",") === "1,2",
  [selfCheckOf(judgeStopped, 1).notRun, selfCheckOf(aboveTheThreshold, 3).notRun.slice(0, 40), selfCheckOf(helperSilent, 3).notRun].join(" · "));

const KEPT_BEHAVIOR_LABEL_PREFIX = "self-check kept behavior group ";
const ROUND_REVIEW = `${selfCheckResultsFolder}/run/review.md`;
const LOST_OF_GROUP_1 = [{ at: "Group1#renew", file: "src/Group1.java", kind: "failure text", says: "Group1#renew lost the failure text \"loan was renewed times\"" }];
const keptBehaviorAnswer = lostOfGroup => (prompt, given) => (given.label.startsWith(KEPT_BEHAVIOR_LABEL_PREFIX)
  ? { ran: true, result: `RESULT ${JSON.stringify({ lost: lostOfGroup[groupOfTheSelfCheckLabel(given.label)] || [] })}` }
  : selfCheckAnswer()(prompt, given));
const keptBehaviorKept = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW }, keptBehaviorAnswer({}), [], [], answerTheAskWorkflow());
const keptBehaviorLost = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW }, keptBehaviorAnswer({ 1: LOST_OF_GROUP_1 }), [], [], answerTheAskWorkflow());
const keptBehaviorSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW, groups: [3] }, keptBehaviorAnswer({}), [`${KEPT_BEHAVIOR_LABEL_PREFIX}3`], [], answerTheAskWorkflow());
const keptBehaviorMessage = keptBehaviorKept.prompts[`${KEPT_BEHAVIOR_LABEL_PREFIX}2`] || "";
check("on a plan from a run folder, each finished group gets 1 kept behavior check by the helper before its self-check, with the files of the group, and a plan with no run folder gets none",
  [1, 2, 3].every(number => eventAt(keptBehaviorKept.events, `done ${KEPT_BEHAVIOR_LABEL_PREFIX}${number}`) >= 0 && eventAt(keptBehaviorKept.events, `done ${KEPT_BEHAVIOR_LABEL_PREFIX}${number}`) < eventAt(keptBehaviorKept.events, `start self-check plan group ${number}`))
  && keptBehaviorMessage === `Command: node "/plugin/skills/design/scripts/checkKeptBehavior.mjs" --repo "/repo" --files "src/Group2.java"`
  && keptBehaviorKept.options[`${KEPT_BEHAVIOR_LABEL_PREFIX}2`].agentType === "laminar:design-self-check"
  && keptBehaviorKept.out.groups.every(group => group.outcome === "finished" && group.keptBehavior.lost.length === 0)
  && !selfChecked.calls.some(label => label.startsWith(KEPT_BEHAVIOR_LABEL_PREFIX)) && selfChecked.out.groups.every(group => group.keptBehavior === undefined),
  keptBehaviorMessage);
check("a kept behavior check that lists a lost text stops the group with behavior-the-design-did-not-decide at the first lost place, before its self-check, and a group that builds on it does not start; a check whose helper gives no answer leaves the group finished with keptBehavior.notRun",
  groupOfTheRun(keptBehaviorLost, 1).outcome === "stopped"
  && JSON.stringify(groupOfTheRun(keptBehaviorLost, 1).stop) === JSON.stringify({ reason: "behavior-the-design-did-not-decide", at: "Group1#renew", says: LOST_OF_GROUP_1[0].says })
  && STOP_REASONS_OF_THE_MODEL.includes("behavior-the-design-did-not-decide")
  && groupOfTheRun(keptBehaviorLost, 1).keptBehavior.lost.length === 1 && !keptBehaviorLost.calls.includes("self-check plan group 1")
  && groupOfTheRun(keptBehaviorLost, 2).outcome === "not started" && groupOfTheRun(keptBehaviorLost, 3).outcome === "finished"
  && groupOfTheRun(keptBehaviorSilent, 3).outcome === "finished" && groupOfTheRun(keptBehaviorSilent, 3).keptBehavior.notRun.includes("the kept behavior commands did not run")
  && keptBehaviorSilent.calls.includes("self-check plan group 3"),
  `${JSON.stringify(groupOfTheRun(keptBehaviorLost, 1).stop)} · ${JSON.stringify(groupOfTheRun(keptBehaviorSilent, 3).keptBehavior)}`);

const NO_BUILD_STEP = { command: "none: no build step", result: "not run" };
const PASSED_TEST = { command: "node --test", result: "passed" };
const readiness = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ writtenOfGroup: {
  1: { build: NO_BUILD_STEP, tests: [PASSED_TEST] },
  2: { build: { command: "mvn -q compile", result: "failed" } },
  3: { tests: [] },
} }), [], [], answerTheAskWorkflow());
const failedTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheAskWorkflow());
check("a finished group runs the self-check where its build passed or did not run, as in a project with no build step, and it ran at least 1 test and every test passed; a group with no test is stopped with self-check-not-run, carries selfCheck.notRun with its reason and starts no self-check call, a group whose build failed comes back stopped with build-failed at the group and the build command as says, and no finished group comes back without selfCheck",
  callsOfTheGroup(selfChecked, "self-check plan", 1).length === 1 && selfCheckOf(selfChecked, 1).notRun === undefined && groupOfTheRun(selfChecked, 1).build.result === "passed"
  && callsOfTheGroup(readiness, "self-check plan", 1).length === 1 && selfCheckOf(readiness, 1).notRun === undefined && selfCheckOf(readiness, 1).answered === true
  && groupOfTheRun(readiness, 2).outcome === "stopped" && JSON.stringify(groupOfTheRun(readiness, 2).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 2", says: "mvn -q compile" }) && selfCheckOf(readiness, 2) === undefined && callsOfTheGroup(readiness, "self-check plan", 2).length === 0
  && selfCheckOf(readiness, 3).notRun === "the writer ran no test" && JSON.stringify(groupOfTheRun(readiness, 3).stop) === JSON.stringify({ reason: "self-check-not-run", at: "migration group 3", says: "the writer ran no test" }) && STOP_REASONS_OF_THE_MODEL.includes("self-check-not-run") && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("self-check-not-run") && callsOfTheGroup(readiness, "self-check plan", 3).length === 0
  && failedTest.calls.every(label => label.startsWith(WRITER_LABEL_PREFIX))
  && [...selfChecked.out.groups, ...readiness.out.groups, ...failedTest.out.groups].every(group => group.outcome !== "finished" || group.selfCheck !== undefined),
  [1, 2, 3].map(number => `group ${number}: ${JSON.stringify(groupOfTheRun(readiness, number).stop || selfCheckOf(readiness, number).notRun)}`).join(" · "));

const CHECK_ONLY_GROUP_2 = { files: ["src/Group2.java", "src/Group2Test.java"], commitMessage: "feat: write group 2", build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed", testsRun: 3 }] };
const CHECK_ONLY_CALL = { planned: SELF_CHECKED_MIGRATION, checkOnly: { 2: CHECK_ONLY_GROUP_2 } };
const checkedOnly = await evaluate(WRITER_WORKFLOW, CHECK_ONLY_CALL, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } }), [], [], answerTheAskWorkflow());
const checkedOnlyWithNoTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, checkOnly: { 3: { files: ["src/Group3.java"], build: NO_BUILD_STEP } } }, selfCheckAnswer(), [], [], answerTheAskWorkflow());
const checkedOnlyWithAFailedBuild = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, checkOnly: { 2: { ...CHECK_ONLY_GROUP_2, build: { command: "mvn -q compile", result: "failed" } } } }, selfCheckAnswer(), [], [], answerTheAskWorkflow());
const checkedOnlyHelperSilent = await evaluate(WRITER_WORKFLOW, CHECK_ONLY_CALL, selfCheckAnswer(), ["self-check plan group 2"], [], answerTheAskWorkflow());
const checkOnlyNotAllowed = await Promise.all([
  { checkOnly: {} },
  { checkOnly: { 2: { files: [] } } },
  { checkOnly: { 2: CHECK_ONLY_GROUP_2 }, selfCheck: false },
  { checkOnly: { 2: CHECK_ONLY_GROUP_2 }, build: "after-the-last-group" },
  { checkOnly: { 9: CHECK_ONLY_GROUP_2 } },
].map(given => evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, ...given }, selfCheckAnswer(), [], [], answerTheAskWorkflow())));
check("with checkOnly, a group that it names starts no writer and no kept behavior check, and its self-check runs on the given files, build and tests, and a group that it leaves out is not written; it comes back finished with its selfCheck, as the answer round of its kept findings is the only writer call, or stopped with self-check-not-run where the given values let no self-check run, with build-failed where the given build failed, and with the reason in says; a call whose checkOnly is empty, names no files, turns the self-check off, builds after the last group or names a group the migration does not plan does not run",
  !checkedOnly.calls.includes(`${WRITER_LABEL_PREFIX}2`) && !checkedOnly.calls.some(label => label.startsWith(WRITER_LABEL_PREFIX) && label !== "writer answers group 2")
  && callsOfTheGroup(checkedOnly, "self-check plan", 2).length === 1 && checkedOnly.out.groups.length === 1
  && groupOfTheRun(checkedOnly, 2).outcome === "finished" && JSON.stringify(groupOfTheRun(checkedOnly, 2).files) === JSON.stringify(CHECK_ONLY_GROUP_2.files) && groupOfTheRun(checkedOnly, 2).commitMessage === "feat: write group 2" && selfCheckOf(checkedOnly, 2).kept.length === 2 && selfCheckOf(checkedOnly, 2).answered === true
  && checkedOnlyWithNoTest.calls.length === 0 && JSON.stringify(groupOfTheRun(checkedOnlyWithNoTest, 3).stop) === JSON.stringify({ reason: "self-check-not-run", at: "migration group 3", says: "the writer ran no test" })
  && groupOfTheRun(checkedOnlyWithAFailedBuild, 2).stop.reason === "build-failed" && checkedOnlyWithAFailedBuild.calls.length === 0
  && groupOfTheRun(checkedOnlyHelperSilent, 2).stop.reason === "self-check-not-run" && groupOfTheRun(checkedOnlyHelperSilent, 2).stop.says.includes("the plan commands did not run")
  && checkOnlyNotAllowed.every(run => run.calls.length === 0 && run.out.groups.length === 0 && run.out.stopped.startsWith("the call did not run")),
  checkOnlyNotAllowed.map(run => run.out.stopped).join(" · "));

const NO_TEST_STARTED = { command: "mvn -q test", result: "passed", testsRun: 0 };
const WITH_TEST_STEPS_IN_GROUP_3 = { ...SELF_CHECKED_MIGRATION, groups: SELF_CHECKED_MIGRATION.groups.map(group => ({ ...group, testSteps: group.group === 3 ? [7] : [] })) };
const noTestStarted = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [PASSED_TEST, NO_TEST_STARTED] } } }), [], [], answerTheAskWorkflow());
const noTestStartedWithNoTestStep = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [1] }, selfCheckAnswer({ writtenOfGroup: { 1: { tests: [NO_TEST_STARTED] } } }), [], [], answerTheAskWorkflow());
const noTestStartedInAnOldMigration = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [NO_TEST_STARTED] } } }), [], [], answerTheAskWorkflow());
const countOfAnOldBodyMissing = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "passed" }] } } }), [], [], answerTheAskWorkflow());
const failedWithTheCountMissing = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheAskWorkflow());
const failedTestBeforeALaterGroup = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1, 2] }, selfCheckAnswer({ writtenOfGroup: { 1: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 12 }] } } }), [], [], answerTheAskWorkflow());
const failedBuildAndTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { build: { command: "mvn -q compile", result: "failed" }, tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheAskWorkflow());
const failedAfterTheAnswer = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 9 }] } } }), [], [], answerTheAskWorkflow());
const buildFailedAfterTheAnswer = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { build: { command: "mvn -q compile", result: "failed" } } } }), [], [], answerTheAskWorkflow());
const writerTestItem = selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.tests.items;
check("a finished group with a build that did not fail and a test command that failed, or that ran no test where the migration gives the group test steps, comes back stopped with tests-failed at the first class of the group or at the group, before its self-check or after its answer round, and a group that waits for it does not start; 0 tests in a group with no test step or with no testSteps, and a missing testsRun, keep the group finished; a failed build with a failed test stops the group with build-failed, also after its answer round; the writer schema holds testsRun as optional and its stop reasons hold neither build-failed nor tests-failed",
  groupOfTheRun(failedTest, 3).outcome === "stopped" && JSON.stringify(groupOfTheRun(failedTest, 3).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 3", says: "mvn -q test" }) && groupOfTheRun(failedTest, 3).selfCheck === undefined
  && groupOfTheRun(noTestStarted, 3).outcome === "stopped" && groupOfTheRun(noTestStarted, 3).stop.says === "mvn -q test: no test ran" && callsOfTheGroup(noTestStarted, "self-check plan", 3).length === 0
  && groupOfTheRun(failedTestBeforeALaterGroup, 1).stop.reason === "tests-failed" && groupOfTheRun(failedTestBeforeALaterGroup, 2).outcome === "not started" && groupOfTheRun(failedTestBeforeALaterGroup, 2).waitedOn.join(",") === "1"
  && groupOfTheRun(failedBuildAndTest, 3).outcome === "stopped" && JSON.stringify(groupOfTheRun(failedBuildAndTest, 3).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 3", says: "mvn -q compile" }) && selfCheckOf(failedBuildAndTest, 3) === undefined
  && groupOfTheRun(buildFailedAfterTheAnswer, 2).outcome === "stopped" && groupOfTheRun(buildFailedAfterTheAnswer, 2).stop.reason === "build-failed" && selfCheckOf(buildFailedAfterTheAnswer, 2).answered === true
  && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("build-failed")
  && callsOfTheGroup(failedAfterTheAnswer, "writer answers", 2).length === 1 && groupOfTheRun(failedAfterTheAnswer, 2).outcome === "stopped" && groupOfTheRun(failedAfterTheAnswer, 2).stop.reason === "tests-failed" && selfCheckOf(failedAfterTheAnswer, 2).answered === true
  && groupOfTheRun(noTestStartedWithNoTestStep, 1).outcome === "finished" && callsOfTheGroup(noTestStartedWithNoTestStep, "self-check plan", 1).length === 1
  && groupOfTheRun(noTestStartedInAnOldMigration, 3).outcome === "finished"
  && groupOfTheRun(countOfAnOldBodyMissing, 3).outcome === "finished" && callsOfTheGroup(countOfAnOldBodyMissing, "self-check plan", 3).length === 1
  && groupOfTheRun(failedWithTheCountMissing, 3).outcome === "stopped" && groupOfTheRun(failedWithTheCountMissing, 3).stop.says === "mvn -q test"
  && !writerTestItem.required.includes("testsRun") && writerTestItem.properties.testsRun.type === "integer"
  && STOP_REASONS_OF_THE_MODEL.includes("tests-failed") && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("tests-failed"),
  [failedTest, noTestStarted, failedBuildAndTest, failedAfterTheAnswer].map(run => JSON.stringify(run.out.groups.map(group => group.stop || group.outcome))).join(" · "));

const FAILED_LOAN_TEST = { command: "mvn -q test -Dtest=LoanTest", class: "LoanTest", result: "failed", testsRun: 4 };
const PASSED_LOAN_TEST = { ...FAILED_LOAN_TEST, result: "passed" };
const PASSED_RETURN_TEST = { command: "mvn -q test -Dtest=ReturnTest", class: "ReturnTest", result: "passed", testsRun: 3 };
const FAILED_RETURN_TEST = { ...PASSED_RETURN_TEST, result: "failed" };
const rerunsEndGreen = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [FAILED_LOAN_TEST, FAILED_LOAN_TEST, PASSED_LOAN_TEST, PASSED_RETURN_TEST] } } }), [], [], answerTheAskWorkflow());
const lastRunFailed = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [PASSED_LOAN_TEST, PASSED_RETURN_TEST, FAILED_RETURN_TEST] } } }), [], [], answerTheAskWorkflow());
const rerunOfACommandWithNoClass = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }, { command: "mvn -q test", result: "passed" }] } } }), [], [], answerTheAskWorkflow());
check("a group whose test class failed in an earlier run and passed in its last run, or whose command with no class did, stays finished, a class whose last run failed stops the group with tests-failed at that class, and the writer schema holds class as optional",
  groupOfTheRun(rerunsEndGreen, 3).outcome === "finished" && groupOfTheRun(rerunOfACommandWithNoClass, 3).outcome === "finished"
  && JSON.stringify(groupOfTheRun(lastRunFailed, 3).stop) === JSON.stringify({ reason: "tests-failed", at: "ReturnTest", says: "mvn -q test -Dtest=ReturnTest" })
  && writerTestItem.properties.class.type === "string" && !writerTestItem.required.includes("class"),
  [rerunsEndGreen, lastRunFailed, rerunOfACommandWithNoClass].map(run => JSON.stringify(run.out.groups.map(group => group.stop || group.outcome))).join(" · "));

const inStages = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3], agentTypes: { writer: "design-writer-arm-b", selfCheck: "design-self-check-arm-b" } }, selfCheckAnswer({ stagesOfGroup: { 3: [FOUR_JUDGES, FOUR_JUDGES] } }), [], [], answerTheAskWorkflow());
check("a self-check whose judges need 2 stages asks each stage once, gives the answers of each its own file and counts the judges of both, and agentTypes replaces the agent types of the writer and of the helper, such as the project agents of an arm",
  askCallsOf(inStages).length === 2 && selfCheckOf(inStages, 3).judgeCalls === 8
  && inStages.prompts["self-check next group 3"].includes(`--return "${selfCheckRunOf(3)}/returns/2.json"`)
  && inStages.options[`${WRITER_LABEL_PREFIX}3`].agentType === "design-writer-arm-b" && inStages.options["self-check plan group 3"].agentType === "design-self-check-arm-b"
  && inStages.notes.some(note => note === "self-check of group 3: judge calls about 30, dollars about $0.6"),
  askCallsOf(inStages).map(call => `${call.name} ${call.args.calls.length}`).join(", "));

// The writer workflow as it stood before the argument build, frozen, so the default call shows it unchanged.
const WRITER_WORKFLOW_BEFORE_THE_BUILD_MODE = partsOf(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "design-writers-before-the-build-mode.js"));
const DEFAULT_CALLS = [
  [{ results: writerResultsFolder }, writerAnswer(), []],
  [{ results: writerResultsFolder }, writerAnswer([2]), []],
  [{ results: writerResultsFolder, groups: [2], leftFiles: { 2: ["src/Group2.java"] } }, writerAnswer(), []],
  [{ results: writerResultsFolder }, writerAnswer(), [`${WRITER_LABEL_PREFIX}1`]],
  [{ planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, toConsiderOfGroup: { 2: TO_CONSIDER_OF_GROUP_2 }, stagesOfGroup: { 2: [FOUR_JUDGES, ONE_REFUTER] } }), [], [], answerTheAskWorkflow()],
  [{ planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ writtenOfGroup: { 1: { build: NO_BUILD_STEP, tests: [PASSED_TEST] }, 2: { build: { command: "mvn -q compile", result: "failed" } }, 3: { tests: [] } } }), [], [], answerTheAskWorkflow()],
  [{ planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 9 }] } } }), [], [], answerTheAskWorkflow()],
];
// The self-check of the frozen workflow runs the commands of the review as they stood then, so a call with a self-check is compared with the same call and build per-group alone.
const asksTheSelfCheck = given => given.planned === SELF_CHECKED_MIGRATION;

// The field referencesRead of the writer return came after the frozen workflow, so the trace leaves it out of the schema and of the return.
const withoutReferencesRead = (key, value) => {
  if (key === "referencesRead") return undefined;
  return key === "required" && Array.isArray(value) ? value.filter(field => field !== "referencesRead") : value;
};
const traceOf = run => JSON.stringify({ out: run.out, calls: run.calls, prompts: run.prompts, options: run.options, events: run.events, notes: run.notes, phases: run.phases, childWorkflows: run.childWorkflows, namedWorkflowCalls: run.namedWorkflowCalls }, withoutReferencesRead);
const differingDefaultCalls = [];
for (const [at, [given, answer, silent, throwing, answerNamed]] of DEFAULT_CALLS.entries()) {
  const now = traceOf(await evaluate(WRITER_WORKFLOW, given, answer, silent, throwing, answerNamed));
  const perGroup = traceOf(await evaluate(WRITER_WORKFLOW, { ...given, build: "per-group" }, answer, silent, throwing, answerNamed));
  const before = asksTheSelfCheck(given) ? perGroup : traceOf(await evaluate(WRITER_WORKFLOW_BEFORE_THE_BUILD_MODE, given, answer, silent, throwing, answerNamed));
  if (before !== now || before !== perGroup) differingDefaultCalls.push(at + 1);
}
check("with no argument build, or with build per-group, every agent call, every writer message, every option, every event, every log line and the return equal those of the writer workflow before the argument, on the 4 calls with no self-check, which cover the writers, a stop, a restart and a silent writer, and the 3 calls with a self-check equal those with build per-group",
  differingDefaultCalls.length === 0,
  differingDefaultCalls.length ? `differ on call ${differingDefaultCalls.join(", ")}` : `${DEFAULT_CALLS.length} call(s) equal`);

const BUILD_LINE = "Build: after the last group";
const NO_BUILD_OF_THE_WRITER = { command: "none: after the last group", result: "not run" };
const testFileOfGroup = group => `src/Group${group}Test.java`;
const BUILT_MIGRATION = { ...PLANNED_MIGRATION, plan: 3, groups: PLANNED_MIGRATION.groups.map(group => ({ ...group, files: [`src/Group${group.group}.java`, testFileOfGroup(group.group)], testFiles: [testFileOfGroup(group.group)] })) };
const BUILD_LABEL_PREFIX = "build ";
const FIX_LABEL_PREFIX = "writer fixes group ";
const BUILD_HELPER_LABEL_LIST = ["Repository:", "Build commands:", "Test files:", "Failures file:"];
const ROUND_BUILD_COMMAND = "gradle compileJava compileTestJava";
const PASSED_ROUND_TEST = { command: "gradle test --tests Group1Test --tests Group2Test", result: "passed", testsRun: 8 };
const FAILED_ROUND_TEST = { ...PASSED_ROUND_TEST, result: "failed" };

// failuresOfBuild: the failures that each build of the round returns, by its number; a build with none passes. fixedStops: the groups whose fix call stops; silentBuilds: the builds whose helper gives no answer.
const builtAnswer = ({ failuresOfBuild = {}, fixedStops = [] } = {}) => (prompt, given) => {
  if (given.label.startsWith(BUILD_LABEL_PREFIX)) {
    const failures = failuresOfBuild[Number(given.label.slice(BUILD_LABEL_PREFIX.length))] || [];
    const testFailed = failures.some(failure => failure.test);
    return { ran: true, command: ROUND_BUILD_COMMAND, result: failures.length ? "failed" : "passed", tests: [testFailed ? FAILED_ROUND_TEST : PASSED_ROUND_TEST], failures };
  }
  if (given.label.startsWith(FIX_LABEL_PREFIX)) {
    const group = Number(given.label.slice(FIX_LABEL_PREFIX.length));
    if (fixedStops.includes(group)) return { outcome: "stopped", files: [testFileOfGroup(group)], steps: [], build: NO_BUILD_OF_THE_WRITER, tests: [], stop: { reason: "behavior-the-design-did-not-decide", at: `Group${group}Test#limit`, says: "the test expects the old limit" } };
    return { outcome: "finished", files: [testFileOfGroup(group)], commitMessage: "", steps: [], filled: [], build: NO_BUILD_OF_THE_WRITER, tests: [] };
  }
  return { ...writerAnswer()(prompt, given), build: NO_BUILD_OF_THE_WRITER, tests: [] };
};
const buildCallsOf = run => run.calls.filter(label => label.startsWith(BUILD_LABEL_PREFIX));
const fixCallsOf = run => run.calls.filter(label => label.startsWith(FIX_LABEL_PREFIX));
const afterTheLastGroup = { results: writerResultsFolder, planned: BUILT_MIGRATION, build: "after-the-last-group" };
const failuresFileOf = build => `${writerResultsFolder}/plans/3/build/build-groups-1-2-3-4-${build}.txt`;

const builtAndPassed = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer(), []);
const lastWriterDone = run => Math.max(...[1, 2, 3, 4].map(group => eventAt(run.events, `done ${WRITER_LABEL_PREFIX}${group}`)));
const BUILD_AGENT_FILE = readAgentFilesByName().get("design-build");
const BUILD_AGENT_TEXT = BUILD_AGENT_FILE ? fs.readFileSync(BUILD_AGENT_FILE, "utf8") : "";
const firstBuildMessage = builtAndPassed.prompts[`${BUILD_LABEL_PREFIX}1`] || "";
check("with build after-the-last-group, every writer message holds Build: after the last group before Commit:, the writers build nothing, the helper laminar:design-build runs 1 build after every writer, in the phase Build, with the data lines Repository:, Build commands:, Test files: and Failures file:, and a build that passes gives each group build passed and the return roundBuild",
  [1, 2, 3, 4].every(group => (builtAndPassed.prompts[`${WRITER_LABEL_PREFIX}${group}`] || "").split("\n").slice(-2).join("|") === `${BUILD_LINE}|Commit: by the session`)
  && Object.values(written.prompts).every(prompt => !prompt.includes("Build:"))
  && buildCallsOf(builtAndPassed).join(",") === `${BUILD_LABEL_PREFIX}1` && fixCallsOf(builtAndPassed).length === 0
  && eventAt(builtAndPassed.events, `start ${BUILD_LABEL_PREFIX}1`) > lastWriterDone(builtAndPassed)
  && builtAndPassed.phases.join(",") === "Write,Build" && builtAndPassed.options[`${BUILD_LABEL_PREFIX}1`].agentType === "laminar:design-build" && builtAndPassed.options[`${BUILD_LABEL_PREFIX}1`].phase === "Build"
  && firstBuildMessage === `Repository: /repo\nBuild commands: none\nTest files: ${[1, 2, 3, 4].map(testFileOfGroup).join(", ")}\nFailures file: ${failuresFileOf(1)}`
  && builtAndPassed.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed" && group.build.command === ROUND_BUILD_COMMAND && group.tests.length === 1)
  && builtAndPassed.out.roundBuild.result === "passed" && builtAndPassed.out.roundBuild.fixPasses === 0 && builtAndPassed.out.roundBuild.mode === "after-the-last-group" && builtAndPassed.out.roundBuild.unmapped.length === 0,
  `${builtAndPassed.calls.join(", ")} · ${JSON.stringify(builtAndPassed.out.roundBuild)}`);

check("the build helper is listed, runs on Sonnet at effort low with the instruction files of the project, holds Grep and Glob among its tools, quotes each label of its message, and the call arguments buildCommands and agentTypes.build reach it",
  listListedAgentNames().has("design-build") && Boolean(BUILD_AGENT_FILE)
  && /^model: sonnet$/m.test(BUILD_AGENT_TEXT) && /^effort: low$/m.test(BUILD_AGENT_TEXT) && /^omitClaudeMd: false$/m.test(BUILD_AGENT_TEXT)
  && ["Grep", "Glob", "Bash", "Read", "Write"].every(tool => readToolsOfAgent("design-build").includes(tool)) && !readToolsOfAgent("design-build").includes("Edit")
  && BUILD_HELPER_LABEL_LIST.every(label => BUILD_AGENT_TEXT.includes(`\`${label}\``))
  && firstBuildMessage.split("\n").every(line => BUILD_HELPER_LABEL_LIST.some(label => line.startsWith(`${label} `))),
  readToolsOfAgent("design-build").join(","));

const testFailureOfGroup2 = { file: testFileOfGroup(2), test: "shouldRefuseAHoldOverTheLimit", says: "expected 409 but was 200" };
const fixedInTheFixPass = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] } }), []);
const standsAfterTheFixPass = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2], 2: [testFailureOfGroup2] } }), []);
const fixMessage = fixedInTheFixPass.prompts[`${FIX_LABEL_PREFIX}2`] || "";
check("a failing test in the test file of group 2, which no writer returned and the test step of group 2 lists, gives exactly 1 fix call of group 2 with Build: and Build failures: and a second build; where the second build passes, every group passes, and where it fails, group 2 alone comes back stopped with tests-failed naming the file, the test and the error, with buildFailures, its build passed, the group that builds on it stops with tests-failed and waits on group 2, and the other groups pass",
  fixCallsOf(fixedInTheFixPass).join(",") === `${FIX_LABEL_PREFIX}2` && buildCallsOf(fixedInTheFixPass).join(",") === `${BUILD_LABEL_PREFIX}1,${BUILD_LABEL_PREFIX}2`
  && fixMessage.includes(`${BUILD_LINE}\nBuild failures: ${failuresFileOf(1)}\nCommit: by the session`) && fixMessage.includes("Files left by the writer before: src/Group2.java")
  && fixedInTheFixPass.options[`${FIX_LABEL_PREFIX}2`].agentType === "laminar:design-writer" && fixedInTheFixPass.options[`${FIX_LABEL_PREFIX}2`].phase === "Build"
  && fixedInTheFixPass.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed") && fixedInTheFixPass.out.roundBuild.fixPasses === 1
  && groupOfTheRun(fixedInTheFixPass, 2).files.join(",") === `src/Group2.java,${testFileOfGroup(2)}`
  && fixCallsOf(standsAfterTheFixPass).length === 1 && buildCallsOf(standsAfterTheFixPass).length === 2
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 2).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 2", says: "src/Group2Test.java: shouldRefuseAHoldOverTheLimit: expected 409 but was 200" })
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 2).buildFailures) === JSON.stringify([testFailureOfGroup2]) && groupOfTheRun(standsAfterTheFixPass, 2).build.result === "passed"
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 4).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 4", says: "waits on group 2" }) && groupOfTheRun(standsAfterTheFixPass, 4).waitedOn.join(",") === "2"
  && [1, 3].every(number => groupOfTheRun(standsAfterTheFixPass, number).outcome === "finished" && groupOfTheRun(standsAfterTheFixPass, number).build.result === "passed")
  && standsAfterTheFixPass.out.groups.filter(group => group.buildFailures).map(group => group.group).join(",") === "2",
  standsAfterTheFixPass.out.groups.map(group => `${group.group}:${group.outcome}${group.stop ? ` ${group.stop.reason} ${group.stop.says}` : ""}`).join(" · "));

const compileErrorOfGroup3 = { file: "/repo/src/Group3.java", says: "cannot find symbol: method holdLimit()" };
const compileFailed = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [compileErrorOfGroup3], 2: [compileErrorOfGroup3] } }), []);
const unmappedFailure = { file: "src/billing/Ledger.java", says: "cannot find symbol: class HoldLimit" };
const unmapped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [unmappedFailure] } }), []);
check("a compile error in a file that the writer of group 3 returned, given as an absolute path, gives 1 fix call of group 3 and, where it stands, stops group 3 with build-failed, the group that builds on it waits on it, and the groups with no failure stop with build-failed, because no test ran; a failure in a file of no group gives no fix call and stops every finished group with build-failed and the failure in buildFailures and in roundBuild.unmapped",
  fixCallsOf(compileFailed).join(",") === `${FIX_LABEL_PREFIX}3`
  && JSON.stringify(groupOfTheRun(compileFailed, 3).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 3", says: "/repo/src/Group3.java: cannot find symbol: method holdLimit()" })
  && JSON.stringify(groupOfTheRun(compileFailed, 4).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 4", says: "waits on group 3" })
  && [1, 2].every(number => JSON.stringify(groupOfTheRun(compileFailed, number).stop) === JSON.stringify({ reason: "build-failed", at: `migration group ${number}`, says: "the compile of the round failed in group 3" }) && groupOfTheRun(compileFailed, number).build.result === "failed")
  && fixCallsOf(unmapped).length === 0 && buildCallsOf(unmapped).length === 1
  && unmapped.out.groups.every(group => group.outcome === "stopped" && group.stop.reason === "build-failed" && JSON.stringify(group.buildFailures) === JSON.stringify([unmappedFailure]))
  && JSON.stringify(unmapped.out.roundBuild.unmapped) === JSON.stringify([unmappedFailure]) && unmapped.out.roundBuild.fixPasses === 0,
  `${compileFailed.calls.filter(label => !label.startsWith(WRITER_LABEL_PREFIX)).join(", ")} · ${unmapped.out.groups.map(group => `${group.group}:${group.stop.reason}`).join(" ")}`);

const sharedFailure = { file: "src/Shared.java", says: "incompatible types" };
const sharedAnswer = (prompt, given) => {
  const answered = builtAnswer({ failuresOfBuild: { 1: [sharedFailure] } })(prompt, given);
  return [1, 3].map(group => `${WRITER_LABEL_PREFIX}${group}`).includes(given.label) ? { ...answered, files: [...answered.files, "src/Shared.java"] } : answered;
};
const sharedFile = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, sharedAnswer, []);
const noFixPass = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 0 }, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] } }), []);
const fixStopped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] }, fixedStops: [2] }), []);
check("a failure in a file that 2 writers returned gives 2 fix calls, 1 after the other in group order; buildFixPasses 0 gives no fix call and 1 build; a fix call that stops keeps its own stop, and the group that builds on it waits on it",
  fixCallsOf(sharedFile).join(",") === `${FIX_LABEL_PREFIX}1,${FIX_LABEL_PREFIX}3` && eventAt(sharedFile.events, `start ${FIX_LABEL_PREFIX}3`) > eventAt(sharedFile.events, `done ${FIX_LABEL_PREFIX}1`)
  && fixCallsOf(noFixPass).length === 0 && buildCallsOf(noFixPass).length === 1 && groupOfTheRun(noFixPass, 2).stop.reason === "tests-failed" && noFixPass.out.roundBuild.fixPasses === 0
  && groupOfTheRun(fixStopped, 2).stop.reason === "behavior-the-design-did-not-decide" && groupOfTheRun(fixStopped, 4).stop.says === "waits on group 2",
  `${fixCallsOf(sharedFile).join(", ")} · ${JSON.stringify(groupOfTheRun(fixStopped, 2).stop)}`);

const helperSilentOnTheBuild = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer(), [`${BUILD_LABEL_PREFIX}1`]);
const withCommands = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildCommands: { compile: "make compile", test: "make test" }, agentTypes: { build: "design-build-arm-b" } }, builtAnswer(), []);
const unknownMode = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, build: "each-group" }, builtAnswer(), []);
check("a build helper with no answer leaves every finished group with the build of its writer, not run, and gives roundBuild.notRun; buildCommands reaches the helper as 1 line of JSON and agentTypes.build replaces its agent type; a build mode the workflow does not know stops the call before any writer",
  helperSilentOnTheBuild.out.groups.every(group => group.outcome === "finished" && JSON.stringify(group.build) === JSON.stringify(NO_BUILD_OF_THE_WRITER)) && helperSilentOnTheBuild.out.roundBuild.notRun === "the build helper gave no answer"
  && withCommands.prompts[`${BUILD_LABEL_PREFIX}1`].includes('Build commands: {"compile":"make compile","test":"make test"}') && withCommands.options[`${BUILD_LABEL_PREFIX}1`].agentType === "design-build-arm-b"
  && unknownMode.calls.length === 0 && unknownMode.out.stopped.startsWith("the call did not run: build takes per-group or after-the-last-group"),
  `${JSON.stringify(helperSilentOnTheBuild.out.roundBuild)} · ${unknownMode.out.stopped}`);

const SELF_CHECKED_AND_BUILT = { ...SELF_CHECKED_MIGRATION, groups: SELF_CHECKED_MIGRATION.groups.map(group => ({ ...group, files: [`src/Group${group.group}.java`], testFiles: [] })) };
const selfCheckedThenBuilt = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_AND_BUILT, build: "after-the-last-group" }, (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? builtAnswer()(prompt, given) : { ...selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } })(prompt, given), ...(given.label.startsWith("writer") ? { build: NO_BUILD_OF_THE_WRITER, tests: [] } : {}) }), [], [], answerTheAskWorkflow());
const lastSelfCheckDone = Math.max(...[1, 2, 3].map(group => eventAt(selfCheckedThenBuilt.events, `done self-check results group ${group}`)), eventAt(selfCheckedThenBuilt.events, "done writer answers group 2"));
check("with build after-the-last-group, a group whose writer ran no test still gets its self-check, the answer round holds Build: after the last group, and the build of the round starts only after every self-check and every answer round; with build per-group, such a group carries notRun",
  [1, 2, 3].every(group => callsOfTheGroup(selfCheckedThenBuilt, "self-check plan", group).length === 1 && selfCheckOf(selfCheckedThenBuilt, group).notRun === undefined)
  && selfCheckedThenBuilt.prompts["writer answers group 2"].includes(`Self-check: ${selfCheckRunOf(2)}/review.md\n${BUILD_LINE}\nCommit: by the session`)
  && eventAt(selfCheckedThenBuilt.events, `start ${BUILD_LABEL_PREFIX}1`) > lastSelfCheckDone
  && selfCheckedThenBuilt.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed")
  && selfCheckOf(readiness, 3).notRun === "the writer ran no test",
  selfCheckedThenBuilt.events.filter(event => event.startsWith("start")).map(event => event.slice(6)).join(" · "));

const failureNamedByItsTest = { test: "com.shop.holds.Group2Test > shouldRefuseAHoldOverTheLimit()", says: "expected 409 but was 200" };
const namedByItsTest = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [failureNamedByItsTest], 2: [failureNamedByItsTest] } }), []);
const mappedAndUnmapped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2, unmappedFailure], 2: [unmappedFailure] } }), []);
check("a failing test that the helper names only by its class and test name goes to the group whose test file has that base name; a failure in a file of no group fails every group but leaves the fix call of a failure that maps to a group",
  fixCallsOf(namedByItsTest).join(",") === `${FIX_LABEL_PREFIX}2` && groupOfTheRun(namedByItsTest, 2).stop.reason === "tests-failed" && namedByItsTest.out.roundBuild.unmapped.length === 0
  && [1, 3].every(number => groupOfTheRun(namedByItsTest, number).build.result === "passed")
  && fixCallsOf(mappedAndUnmapped).join(",") === `${FIX_LABEL_PREFIX}2` && buildCallsOf(mappedAndUnmapped).length === 2
  && mappedAndUnmapped.out.groups.every(group => group.outcome === "stopped" && group.buildFailures.some(failure => failure === unmappedFailure || JSON.stringify(failure) === JSON.stringify(unmappedFailure))),
  `${fixCallsOf(namedByItsTest).join(",")} · ${mappedAndUnmapped.out.groups.map(group => `${group.group}:${group.stop.reason}`).join(" ")}`);

const noTestRanAnswer = (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? { ran: true, command: ROUND_BUILD_COMMAND, result: "passed", tests: [{ ...PASSED_ROUND_TEST, testsRun: 0 }], failures: [] } : builtAnswer()(prompt, given));
const noTestRan = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, noTestRanAnswer, []);
const BUILT_WITH_A_STOP_IN_GROUP_3 = { ...BUILT_MIGRATION, groups: BUILT_MIGRATION.groups.map(group => (group.group === 4 ? { ...group, dependsOn: [2] } : group)) };
const failureOfAStoppedGroup = { file: testFileOfGroup(3), test: "shouldKeepTheHold", says: "expected true" };
const stoppedGroupAnswer = (prompt, given) => (given.label === `${WRITER_LABEL_PREFIX}3` ? { ...writerAnswer([3])(prompt, given), build: NO_BUILD_OF_THE_WRITER } : builtAnswer({ failuresOfBuild: { 1: [failureOfAStoppedGroup] } })(prompt, given));
const failureOfNoFinishedGroup = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, planned: BUILT_WITH_A_STOP_IN_GROUP_3 }, stoppedGroupAnswer, []);
check("a run of the test files where every test command ran 0 tests fails every group with no test ran and tests-failed; a failure that maps only to a group that did not finish gets no fix call and stops every finished group, so no group passes beside it",
  noTestRan.out.groups.every(group => group.outcome === "stopped" && group.stop.reason === "tests-failed" && group.stop.says === "no test ran") && noTestRan.out.roundBuild.result === "failed" && fixCallsOf(noTestRan).length === 0
  && groupOfTheRun(failureOfNoFinishedGroup, 3).stop.reason === "behavior-the-design-did-not-decide" && fixCallsOf(failureOfNoFinishedGroup).length === 0
  && [1, 2, 4].every(number => groupOfTheRun(failureOfNoFinishedGroup, number).outcome === "stopped" && groupOfTheRun(failureOfNoFinishedGroup, number).stop.says.startsWith("src/Group3Test.java")),
  `${noTestRan.out.groups.map(group => (group.stop ? group.stop.says : group.outcome)).join(" | ")} · ${failureOfNoFinishedGroup.out.groups.map(group => `${group.group}:${group.stop ? group.stop.reason : group.outcome}`).join(" ")}`);

const noCompileStepAnswer = (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? { ran: true, command: "none", compile: "none", result: "passed", tests: [{ command: "node --test", result: "passed", testsRun: 12 }], failures: [] } : builtAnswer()(prompt, given));
const noCompileStep = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, noCompileStepAnswer, []);
const silentFixCalls = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 3 }, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2], 2: [testFailureOfGroup2] } }), [`${FIX_LABEL_PREFIX}2`]);
const tooManyPasses = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 4 }, builtAnswer(), []);
check("a project with no compile step passes the build of the round on its test run; a fix pass whose every fix call gives no answer runs no second build and no further pass; buildFixPasses above 3 stops the call before any writer",
  noCompileStep.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed") && noCompileStep.out.roundBuild.compile === "none"
  && fixCallsOf(silentFixCalls).length === 1 && buildCallsOf(silentFixCalls).length === 1 && groupOfTheRun(silentFixCalls, 2).stop.reason === "tests-failed"
  && tooManyPasses.calls.length === 0 && tooManyPasses.out.stopped === "the call did not run: buildFixPasses takes a whole number from 0 to 3, not 4",
  `${buildCallsOf(silentFixCalls).join(",")} · ${tooManyPasses.out.stopped}`);

