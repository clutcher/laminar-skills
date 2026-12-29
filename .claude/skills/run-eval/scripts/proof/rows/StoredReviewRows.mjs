import fs from "node:fs";
import path from "node:path";
import { listFaultsOfTheRun } from "../../pass-sample/SampleCheck.mjs";
import { replaceRunFolders } from "../../stored-runs/RunComparison.mjs";
import { STORED_REVIEW_RUNS } from "../sources/StoredReviewRuns.mjs";

const REPORT_FILES = Object.freeze(["review.md", "review-evidence.md", "review.sarif"]);

const SCREEN_ROLES = Object.freeze(["screen-presence", "screen-io"]);

const SECOND_LOOK_ROLES = Object.freeze(["answer-finder", "refuter", "verifier"]);

const isOfASecondLook = ({ role }) => SECOND_LOOK_ROLES.includes(role);

const AGENT_PREFIX = /^laminar:review-/;

const readRoleOfTheAgent = ({ agentType }) => agentType.replace(AGENT_PREFIX, "");

const END_OF_THE_NAMED_FILE = "\n}}";

const readUpToTheNamedFile = text => text.slice(0, text.indexOf(END_OF_THE_NAMED_FILE) + END_OF_THE_NAMED_FILE.length);

// The first line of a named file holds the number of the call and its abstraction, so 2 texts with 1 head are the same call with another text.
const readHead = ({ role, text }) => `${role} ${text.split("\n")[1] ?? ""}`;

function compareTheCalls(storedCalls, sentCalls) {
  const storedTexts = new Set(storedCalls.map(({ text }) => text));
  const sentTexts = new Set(sentCalls.map(({ text }) => text));
  const equal = storedCalls.filter(({ text }) => sentTexts.has(text));
  const lost = storedCalls.filter(({ text }) => !sentTexts.has(text));
  const further = sentCalls.filter(({ text }) => !storedTexts.has(text));

  const differing = lost.map(stored => {
    const position = further.findIndex(sent => readHead(sent) === readHead(stored));
    const [sent] = position < 0 ? [] : further.splice(position, 1);
    return { what: stored.role, role: stored.role, expected: stored.text, actual: sent?.text };
  });
  return [
    ...equal.map(({ role, text }) => ({ what: role, role, expected: text, actual: text })),
    ...differing,
    ...further.map(({ role, text }) => ({ what: role, role, expected: undefined, actual: text })),
  ];
}

const withItsRole = call => ({ role: readRoleOfTheAgent(call), text: call.text });

const changeTheFirstCall = (evidence, isChanged) => {
  const position = evidence.sentCalls.findIndex(call => isChanged({ role: readRoleOfTheAgent(call) }));
  if (position < 0) return evidence;
  return { ...evidence, sentCalls: evidence.sentCalls.with(position, { ...evidence.sentCalls[position], text: `${evidence.sentCalls[position].text} planted` }) };
};

const isToAJudgeOrAScreen = call => !isOfASecondLook(call);

export const MESSAGES = {
  name: "messages",
  title: "each message to a judge or a screen, with each file it names",
  source: STORED_REVIEW_RUNS,
  listComparisons: ({ storedCalls, sentCalls }) => compareTheCalls(storedCalls.filter(isToAJudgeOrAScreen), sentCalls.map(withItsRole).filter(isToAJudgeOrAScreen)),
  plantAFault: evidence => changeTheFirstCall(evidence, isToAJudgeOrAScreen),
};

// A file of today that no stored call names is compared where the engine asks for it. Whether it is asked depends on answers that the suite does not hold.
function listSecondLookCalls({ storedCalls, optionalCalls, sentCalls }) {
  const sent = sentCalls.map(withItsRole).filter(isOfASecondLook);
  const askedOfTheOptional = optionalCalls.flatMap(optional => {
    const asked = sent.find(({ text }) => readUpToTheNamedFile(text) === readUpToTheNamedFile(optional.text));
    return asked === undefined ? [] : [{ ...optional, text: asked.text }];
  });
  return compareTheCalls([...storedCalls.filter(isOfASecondLook), ...askedOfTheOptional], sent);
}

export const SECOND_LOOK = {
  name: "second-look",
  title: "each message of the second look",
  source: STORED_REVIEW_RUNS,
  listComparisons: listSecondLookCalls,
  plantAFault: evidence => changeTheFirstCall(evidence, isOfASecondLook),
};

const readReportText = (folder, file, writtenPaths) => (fs.existsSync(path.join(folder, file)) ? replaceRunFolders(fs.readFileSync(path.join(folder, file), "utf8"), writtenPaths) : undefined);

function listReportComparisons({ run, runFolder, storedCalls, sentCalls, optionalCalls, writtenPaths, refusedCount }) {
  if (run.reportFolder === undefined) return [];

  const storedTexts = new Set(storedCalls.map(({ text }) => text));
  const isOfAnOptionalFile = ({ text }) => optionalCalls.some(optional => readUpToTheNamedFile(optional.text) === readUpToTheNamedFile(text));
  const openCalls = sentCalls.filter(call => !storedTexts.has(call.text) && !isOfAnOptionalFile(call));
  return [
    { what: "calls with no stored answer", expected: 0, actual: openCalls.length },
    { what: "stored answers that the engine refused", expected: 0, actual: refusedCount },
    ...REPORT_FILES.map(file => ({ what: file, holdsAnAnswerOfTheFinder: storedCalls.some(({ role }) => role === "answer-finder"), expected: readReportText(run.reportFolder, file, writtenPaths), actual: readReportText(runFolder, file, writtenPaths) })),
  ];
}

export const REPORTS = {
  name: "reports",
  title: "the stored answers under the new calls: no call open, and the 3 report files",
  source: STORED_REVIEW_RUNS,
  needsAReport: true,
  listComparisons: listReportComparisons,
  plantAFault: evidence => ({ ...evidence, refusedCount: evidence.refusedCount + 1 }),
};

const createAgentText = ({ role, model, effort, answerSchema }) => ({ agent: role, model, effort, answerSchema });

export const AGENTS = {
  name: "agents",
  title: "the agent, the model, the effort and the answer schema of each call",
  source: STORED_REVIEW_RUNS,
  folderNames: ["judges"],
  listComparisons({ storedCalls, sentCalls }, { folders }) {
    const agentByRoleMap = new Map(JSON.parse(fs.readFileSync(folders.judges, "utf8")).map(agent => [agent.role, agent]));
    const roleByTextMap = new Map(storedCalls.map(({ text, role }) => [text, role]));
    return sentCalls.map(call => {
      const role = readRoleOfTheAgent(call);
      const expectedRole = roleByTextMap.get(call.text) ?? role;
      return { what: expectedRole, expected: createAgentText(agentByRoleMap.get(expectedRole) ?? { role: expectedRole }), actual: createAgentText({ role, model: call.model, effort: call.effort, answerSchema: call.schema }) };
    });
  },
  plantAFault: evidence => (evidence.sentCalls.length === 0 ? evidence : { ...evidence, sentCalls: evidence.sentCalls.with(0, { ...evidence.sentCalls[0], effort: "max" }) }),
};

const COST_PATTERNS = Object.freeze({
  judgeCalls: /judge calls (\d+) up to/,
  judgeCallsAfterTheScreen: /judge calls \d+ up to · (\d+) after the screen/,
  refuterCalls: /refuter calls (\d+) up to/,
  verifierCalls: /verifier calls (\d+) up to/,
  isAboveTheThreshold: /above the threshold of [^:]*: (yes|no)/,
});

const COST_PLAN_FILES = Object.freeze(["cost-plan.json", "cost-plan-full.json"]);

const readCostPlan = (folder, file) => (fs.existsSync(path.join(folder, file)) ? JSON.parse(fs.readFileSync(path.join(folder, file), "utf8")) : undefined);

// The averages and the calls of the answer finder are newer than the suite and the sample, so only the other stored runs hold the numbers of today.
const holdsTheNumbersOfToday = ({ name }) => !name.startsWith("suite/") && !name.startsWith("sample/");

const listCostPlanComparisons = ({ run, runFolder }) => (holdsTheNumbersOfToday(run) ? COST_PLAN_FILES : [])
  .map(file => ({ what: file, expected: readCostPlan(run.storedFolder, file), actual: readCostPlan(runFolder, file) }));

const readCost = costPlan => Object.fromEntries(Object.entries(COST_PATTERNS).map(([key, pattern]) => [key, pattern.exec(costPlan ?? "")?.[1] ?? "not in the line"]));

export const COST = {
  name: "cost",
  title: "the count of calls in the cost plan, its yes or no, and the 2 files of the cost plan",
  source: STORED_REVIEW_RUNS,
  cannotStartFromTheFiles: true,
  listComparisons: ({ plan, expectedCost, ...evidence }) => [{ what: "cost plan", expected: readCost(expectedCost), actual: readCost(plan.costPlan) }, ...listCostPlanComparisons(evidence)],
  plantAFault: evidence => ({ ...evidence, plan: { ...evidence.plan, costPlan: evidence.plan.costPlan?.replace(/judge calls \d+/, "judge calls 99999") } }),
};

export const FORMS = {
  name: "forms",
  title: "the form check of the 3 files of the run",
  source: STORED_REVIEW_RUNS,
  listComparisons: ({ runFolder, plantedFault }) => [{ what: "faults", expected: [], actual: [...listFaultsOfTheRun(runFolder), ...(plantedFault ?? [])] }],
  plantAFault: evidence => {
    const factsFile = path.join(evidence.runFolder, "run-facts.json");
    fs.writeFileSync(factsFile, JSON.stringify({ ...JSON.parse(fs.readFileSync(factsFile, "utf8")), plantedKey: true }));
    return evidence;
  },
};

export const isAScreen = role => SCREEN_ROLES.includes(role);
