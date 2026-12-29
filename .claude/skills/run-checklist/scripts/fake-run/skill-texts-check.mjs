import fs from "node:fs";
import path from "node:path";
import { check, SKILL, WORKFLOWS } from "./fake-run-setup.mjs";

const REVIEW_SCRIPTS = path.join(SKILL, "scripts");
const { MAXIMUM_CALLS_OF_A_STAGE } = await import(`${REVIEW_SCRIPTS}/ask/CostPlan.mjs`);
const { COMMAND_NAMES, parseCommandOptions } = await import(`${REVIEW_SCRIPTS}/cli/commands/CommandOptions.mjs`);
const { buildCostPlan, formatCostPlanLine, SCALES_OF_THE_SCALES_RUN, THRESHOLD } = await import(`${REVIEW_SCRIPTS}/review/judges/cost/CostPlan.mjs`);
const { CHECKS_BY_FAILURE } = await import(`${SKILL}/analyse-abstractions/ChecksByFailure.mjs`);

const readTextOfTheSkill = fileName => fs.readFileSync(path.join(SKILL, fileName), "utf8");
const SKILL_TEXT = readTextOfTheSkill("SKILL.md");
const COST_CHECK_TEXT = readTextOfTheSkill("cost-check.md");
const BY_FAILURE_TEXT = readTextOfTheSkill("by-failure.md");
const REFERENCE_TEXT = readTextOfTheSkill("reference.md");
const TEXT_BY_FILE_MAP = new Map([["SKILL.md", SKILL_TEXT], ["cost-check.md", COST_CHECK_TEXT], ["by-failure.md", BY_FAILURE_TEXT], ["document-source.md", readTextOfTheSkill("document-source.md")], ["reference.md", REFERENCE_TEXT]]);

const COMMAND_LINE = /runReview\.mjs"? ([^\n`]+)/g;
const WORD_OF_A_COMMAND = /"[^"]*"|[^\s"]+/g;
const END_OF_THE_OPTIONS = /^(<<|\||;|#)/;

function readWordsOfTheCommand(commandLine) {
  const words = commandLine.match(WORD_OF_A_COMMAND).map(word => word.replaceAll('"', ""));
  const end = words.findIndex(word => END_OF_THE_OPTIONS.test(word));
  return end < 0 ? words : words.slice(0, end);
}

function findFaultOfTheCommand(commandLine) {
  const [command, ...options] = readWordsOfTheCommand(commandLine);
  if (!COMMAND_NAMES.includes(command)) return `no command ${command}`;
  try {
    parseCommandOptions(command, options);
    return undefined;
  } catch (error) {
    return error.message;
  }
}

const commandLines = [...TEXT_BY_FILE_MAP].flatMap(([fileName, text]) => [...text.matchAll(COMMAND_LINE)].map(([, commandLine]) => ({ fileName, commandLine })));
const refusedCommands = commandLines.map(line => ({ ...line, fault: findFaultOfTheCommand(line.commandLine) })).filter(({ fault }) => fault !== undefined);
check("the scripts take every command that the texts of the skill review name, with its options",
  commandLines.length > 0 && refusedCommands.length === 0,
  refusedCommands.map(({ fileName, commandLine, fault }) => `${fileName}: ${commandLine}: ${fault}`).join(" | ") || `${commandLines.length} command(s)`);

const plannedCalls = Array.from({ length: THRESHOLD.judgeCalls + 1 }, (_, index) => ({ judgeType: "judge-simplicity-method", scale: "METHOD", path: `src/Order${index}.java` }));
const costPlan = buildCostPlan({ plannedCalls, screens: { presence: [], ioRules: [] }, scalesRun: { scales: SCALES_OF_THE_SCALES_RUN, upTo: {}, afterScreen: {} } });
const wordsOfTheThreshold = `above the threshold of ${THRESHOLD.judgeCalls} calls or ${(THRESHOLD.newTokens / 1_000_000).toFixed(1)}M new tokens`;
const costCheckAt = SKILL_TEXT.indexOf("## The cost check, between step 1 and step 2");
check("SKILL.md holds the cost check between step 1 and step 2, with the threshold words that the cost line of the plan ends with and the file to read on yes",
  costCheckAt > SKILL_TEXT.indexOf("## Step 1") && costCheckAt < SKILL_TEXT.indexOf("## Step 2") && SKILL_TEXT.includes(`${wordsOfTheThreshold}: no`)
  && SKILL_TEXT.includes("read `<skill>/cost-check.md`") && formatCostPlanLine({ ...costPlan, scalesRun: null }).endsWith(`${wordsOfTheThreshold}: yes`),
  wordsOfTheThreshold);

const PLACE_IN_THE_COST_PLAN = /<(upTo|afterScreen)\.(\w+)/g;
const KEYS_THAT_A_PLAN_CAN_LEAVE_OUT = ["finderCalls"];
const missingKeys = [
  ...[...COST_CHECK_TEXT.matchAll(PLACE_IN_THE_COST_PLAN)].filter(([, total, key]) => costPlan[total][key] === undefined && !KEYS_THAT_A_PLAN_CAN_LEAVE_OUT.includes(key)).map(([, total, key]) => `${total}.${key}`),
  ...["scalesRun", "byJudgeType", "byFolder"].filter(key => !COST_CHECK_TEXT.includes(`\`${key}\``) || costPlan[key] === undefined),
  ...["judgeCalls", "newTokensAfterScreen", "newTokens"].filter(key => !COST_CHECK_TEXT.includes(`<${key}>`) || costPlan.byFolder[0][key] === undefined),
];
check("cost-check.md asks with the values that cost-plan.json holds", missingKeys.length === 0, missingKeys.join(", ") || "every value stands in the plan");

const markersOfTheScripts = [...new Set(CHECKS_BY_FAILURE.checkIds.map(checkId => checkId.split("/")[0]))].sort();
const markersOfTheText = [...(/`--checks` takes only their markers: ([^.]+)\./.exec(BY_FAILURE_TEXT)?.[1] ?? "").matchAll(/`([A-Z]{2})`/g)].map(([, marker]) => marker).sort();
check("by-failure.md names the marker of each failure that the review by failure has a check for, and no other",
  markersOfTheScripts.join() === markersOfTheText.join(), `${markersOfTheText.join(", ")} against ${markersOfTheScripts.join(", ")}`);

const [, attempts] = /const ASK_ATTEMPTS = (\d+)/.exec(fs.readFileSync(path.join(WORKFLOWS, "abstraction-review-ask.js"), "utf8")) ?? [];
const limitsAstray = [
  ...["SKILL.md", "by-failure.md"].filter(fileName => !TEXT_BY_FILE_MAP.get(fileName).includes(`more than ${MAXIMUM_CALLS_OF_A_STAGE} calls`)).map(fileName => `${fileName} names another limit of a stage`),
  ...[...REFERENCE_TEXT.matchAll(/answered in (\d+) attempts/g)].filter(([, named]) => named !== attempts).map(([words]) => `reference.md: ${words}`),
];
check("the texts name the limit of the calls of a stage and the attempts of a call as the scripts hold them", limitsAstray.length === 0, limitsAstray.join(", ") || `${MAXIMUM_CALLS_OF_A_STAGE} calls, ${attempts} attempts`);
