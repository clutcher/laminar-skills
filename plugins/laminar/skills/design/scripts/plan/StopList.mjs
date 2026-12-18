import { STOP_REASONS } from "../model/DesignModelForm.mjs";
import { isAText, readList } from "../model/DesignModel.mjs";
import { getGroupOfTheClass } from "./FindingList.mjs";

export class StopListStop extends Error {}

const GROUP_STOP_AT = /^migration group (\d+)$/;

// A stop on a group with no class, such as a group of existing defects, names its group in place of an abstraction.
export const isAStopOnItsGroup = stop => Number.isInteger(stop.group) && isAText(stop.at) && Number(GROUP_STOP_AT.exec(stop.at)?.[1]) === stop.group;

// A stop of 0.73.0 names its group; an older stop names only the abstraction, whose class gives the group.
export const readGroupOfTheStop = (model, stop) => {
  if (Number.isInteger(stop.group)) return stop.group;
  const theClass = isAText(stop.at) ? model.findClass(stop.at) : null;
  return theClass ? getGroupOfTheClass(theClass) : null;
};

// The answer of a committed group is the changes-the-model answer of a self-check on a group that finished and was committed; it comes in by the stop list and is answered first like a stop, but its group stays finished.
export const isAnAnswerOfACommittedGroup = stop => stop.committed === true;

const findFormProblem = (stopped, at) => {
  const where = `stops[${at}]`;
  if (stopped === null || typeof stopped !== "object" || Array.isArray(stopped)) return `${where} is no object`;
  if (!Number.isInteger(stopped.group)) return `${where} holds no whole number under group`;
  const stop = stopped.stop || {};
  if (!STOP_REASONS.includes(stop.reason)) return `${where}: stop.reason ${JSON.stringify(stop.reason)} is not 1 of ${STOP_REASONS.join(", ")}`;
  if (!isAText(stop.at) || !isAText(stop.says)) return `${where}: stop needs the text of at and says`;
  if (!Array.isArray(stopped.leftFiles) || !stopped.leftFiles.every(isAText)) return `${where}: leftFiles is no list of paths`;
  if (stopped.committed !== undefined && !isAnAnswerOfACommittedGroup(stopped)) return `${where}: committed is ${JSON.stringify(stopped.committed)}, and only true or no committed is allowed`;
  if (isAnAnswerOfACommittedGroup(stopped) && stopped.leftFiles.length) return `${where}: the answer of a committed group holds leftFiles, and a committed group left no file uncommitted`;
  return null;
};

export const checkStopListForm = given => {
  if (!Array.isArray(given)) throw new StopListStop("stop: the file holds no JSON list");
  const problems = given.map(findFormProblem).filter(Boolean);
  if (problems.length) throw new StopListStop(`stop: the list is malformed:\n${problems.map(problem => `  ${problem}`).join("\n")}`);
  return given;
};

// A stop of 0.73.0 names the plan of its writer; an older stop names its round.
export const readPlanOfTheStop = stop => stop.plan ?? stop.round;

const createRecordedStop = (stopped, stoppedPlan) => ({ reason: stopped.stop.reason, at: stopped.stop.at, says: stopped.stop.says, plan: stoppedPlan, group: stopped.group, ...(isAnAnswerOfACommittedGroup(stopped) ? { committed: true } : {}) });

const findEarlierStopOfAWriter = (stop, recordedStops) => recordedStops.find(other => !isAnAnswerOfACommittedGroup(other) && other.at === stop.at && readPlanOfTheStop(other) < stop.plan);

export const isAStopNotTriedAgain = (stop, recordedStops, hasAWriterRun) => !hasAWriterRun
  && recordedStops.some(other => readPlanOfTheStop(other) < stop.plan && getKeyOfTheRecordedStop(other) === getKeyOfTheRecordedStop(stop));

// A stop of a writer on an abstraction that a writer of an earlier plan already stopped on is a second stop; the answer of a committed group is never one, because no writer stopped on it, and neither is a stop that was never tried again.
export const listSecondStops = (recordedStops, stopList, stoppedPlan, hasAWriterRun = true) => stopList
  .filter(stopped => !isAnAnswerOfACommittedGroup(stopped))
  .map(stopped => createRecordedStop(stopped, stoppedPlan))
  .filter(stop => !isAStopNotTriedAgain(stop, recordedStops, hasAWriterRun))
  .map(stop => ({ stop, earlier: findEarlierStopOfAWriter(stop, recordedStops) }))
  .filter(pair => pair.earlier)
  .map(pair => ({ ...pair.stop, earlierPlan: readPlanOfTheStop(pair.earlier) }));

export const recordTheStops = (recordedStops, stopList, stoppedPlan) => [...recordedStops, ...stopList.map(stopped => createRecordedStop(stopped, stoppedPlan))];

export const MOST_CONSECUTIVE_PLANS = 3;

export const REPLAN_CAP_REASON = "replan-cap";

const FIX_CHANGES_THE_MODEL_STOP = "fix-changes-the-model";

export const findFirstPlanOfTheChain = (earlierStops, plan) => {
  const plansOfTheStops = new Set(earlierStops.map(readPlanOfTheStop));
  let firstPlan = plan - 1;
  while (firstPlan >= 2 && plansOfTheStops.has(firstPlan - 1)) firstPlan--;
  return Math.max(firstPlan, 1);
};

// A plan that committed a group that stood stopped, uncommitted, in the stops of the plan before it makes progress, so it opens a new plan chain; a plan that commits only other groups, such as the held items of a committed group, opens none.
export const isAPlanThatCommittedAStoppedGroup = (recordedStops, plan, committedGroups) => recordedStops
  .some(stop => readPlanOfTheStop(stop) === plan - 1 && !isAnAnswerOfACommittedGroup(stop) && committedGroups.includes(stop.group));

const findFirstPlanOfTheCountedChain = (earlierStops, plan, hasCommittedAStoppedGroup) => {
  let firstPlan = findFirstPlanOfTheChain(earlierStops, plan);
  for (let planInTheChain = plan - 1; planInTheChain > firstPlan; planInTheChain--) {
    if (hasCommittedAStoppedGroup(planInTheChain)) {
      firstPlan = planInTheChain;
      break;
    }
  }
  return firstPlan;
};

// A plan whose writers never ran is no plan in the row, unless the plan before it was also such a plan, so a loop of plans with no writer stays bounded. The first plan of the chain and the plan that starts always count; the chain starts again at the last plan that committed a stopped group.
export const countConsecutivePlans = (earlierStops, plan, hasAWriterRunOfThePlan = () => true, hasCommittedAStoppedGroup = () => false) => {
  const firstPlan = findFirstPlanOfTheCountedChain(earlierStops, plan, hasCommittedAStoppedGroup);
  const isCounted = planInTheChain => planInTheChain === firstPlan || planInTheChain === plan || hasAWriterRunOfThePlan(planInTheChain) || !hasAWriterRunOfThePlan(planInTheChain - 1);
  return Array.from({ length: plan - firstPlan + 1 }, (_, at) => firstPlan + at).filter(isCounted).length;
};

const normalizeTheSays = says => String(says ?? "").trim().replace(/\s+/g, " ");

const formatTheFindingKey = ({ group, at, says, isCommitted }) => JSON.stringify([group, at, normalizeTheSays(says), isCommitted]);

const getKeyOfTheStopped = stopped => formatTheFindingKey({ group: stopped.group, at: stopped.stop.at, says: stopped.stop.says, isCommitted: isAnAnswerOfACommittedGroup(stopped) });

const getKeyOfTheRecordedStop = stop => formatTheFindingKey({ group: stop.group, at: stop.at, says: stop.says, isCommitted: isAnAnswerOfACommittedGroup(stop) });

export const leaveOutTheRecordedStops = (stopList, recordedStops) => {
  const seenKeys = new Set(recordedStops.map(getKeyOfTheRecordedStop));
  return stopList.filter(stopped => {
    const key = getKeyOfTheStopped(stopped);
    if (seenKeys.has(key)) return false;
    seenKeys.add(key);
    return true;
  });
};

export const listAnswersOfTheStoppedGroups = (groups, stopList, fromPlan) => {
  const stoppedGroups = new Set(stopList.filter(stopped => !isAnAnswerOfACommittedGroup(stopped)).map(stopped => stopped.group));
  return leaveOutTheRecordedStops(listItemsOfTheSelfCheck(groups, new Set(), fromPlan), []).filter(item => stoppedGroups.has(item.group));
};

const REGEX_SIGN_PATTERN = /[.*+?^${}()|[\]\\]/g;

const holdsTheWholePhrase = (text, phrase) => new RegExp(`(?<![\\w$#.])${phrase.replace(REGEX_SIGN_PATTERN, "\\$&")}(?=\\s*(?:[.;,]|$))`).test(text);

const saysTheAnswer = (stop, answer) => {
  const says = normalizeTheSays(stop.says);
  const answerSays = normalizeTheSays(answer.stop.says);
  return (stop.at === answer.stop.at && says === answerSays) || holdsTheWholePhrase(says, `${answer.stop.at}: ${answerSays}`);
};

export const carryTheAnswersIntoTheStops = (stopList, answers) => {
  const carriedList = stopList.map(stopped => ({ ...stopped, stop: { ...stopped.stop } }));
  const added = [];
  for (const answer of answers) {
    const stopped = carriedList.find(other => !isAnAnswerOfACommittedGroup(other) && other.group === answer.group);
    if (saysTheAnswer(stopped.stop, answer)) continue;
    stopped.stop.says = `${stopped.stop.says}; its self-check also raised ${answer.stop.at}: ${answer.stop.says}`;
    added.push(answer);
  }
  return { stopList: carriedList, added };
};

const getDisplayNameOfTheAnswer = (answer, kept) => kept.find(item => item.number === answer.number)?.displayName ?? answer.check;

const createItemOfTheAnswer = (group, answer, fromPlan) => ({
  fromPlan,
  group: group.group,
  committed: true,
  stop: { reason: FIX_CHANGES_THE_MODEL_STOP, at: getDisplayNameOfTheAnswer(answer, readList(group.kept)), says: answer.says },
  leftFiles: [],
});

export const listItemsOfTheSelfCheck = (groups, stoppedGroups, fromPlan) => groups
  .filter(group => !stoppedGroups.has(group.group))
  .flatMap(group => readList(group.needsModelChange).map(answer => createItemOfTheAnswer(group, answer, fromPlan)));

const isAnObject = given => given !== null && typeof given === "object" && !Array.isArray(given);

const isAListWhereGiven = given => given === undefined || Array.isArray(given);

const findAnswerFormProblem = (answer, kept, where) => {
  if (!isAnObject(answer)) return `${where} is no object`;
  if (!isAText(answer.says)) return `${where} holds no text under says`;
  return isAText(getDisplayNameOfTheAnswer(answer, kept)) ? null : `${where} names no kept finding with a displayName and no check`;
};

const listGroupFormProblems = (group, at) => {
  const where = `[${at}]`;
  if (!isAnObject(group)) return [`${where} is no object`];
  if (!Number.isInteger(group.group)) return [`${where} holds no whole number under group`];
  const namesOfNoList = ["kept", "needsModelChange"].filter(name => !isAListWhereGiven(group[name]));
  if (namesOfNoList.length) return namesOfNoList.map(name => `${where}.${name} is no list`);
  const kept = readList(group.kept).filter(isAnObject);
  return readList(group.needsModelChange).map((answer, answerAt) => findAnswerFormProblem(answer, kept, `${where}.needsModelChange[${answerAt}]`)).filter(Boolean);
};

export const findSelfCheckFormProblems = groups => (Array.isArray(groups) ? groups.flatMap(listGroupFormProblems) : ["the file holds no JSON list"]);

const getClassOfTheName = name => name.split("#")[0];

const listTakenAnswers = (recordedStops, givenStopList) => [
  ...readList(recordedStops).filter(isAnAnswerOfACommittedGroup),
  ...givenStopList.filter(isAnAnswerOfACommittedGroup).map(item => ({ group: item.group, at: item.stop.at, says: item.stop.says })),
];

const isTheSameFinding = (item, taken) => taken.group === item.group && taken.at === item.stop.at && normalizeTheSays(taken.says) === normalizeTheSays(item.stop.says);

const isMaybeTheSameFinding = (item, taken) => taken.group === item.group && taken.at !== item.stop.at && getClassOfTheName(taken.at) === getClassOfTheName(item.stop.at);

export const listWaitingItems = (items, recordedStops, givenStopList) => {
  const takenAnswers = listTakenAnswers(recordedStops, givenStopList);
  const notTaken = items.filter(item => !takenAnswers.some(taken => isTheSameFinding(item, taken)));
  const possibleDuplicates = notTaken.flatMap(item => takenAnswers
    .filter(taken => taken.group === item.group && (isMaybeTheSameFinding(item, taken) || taken.at === item.stop.at))
    .map(taken => ({ item, taken })));
  return { waitingItems: notTaken, possibleDuplicates };
};

export const formatThePossibleDuplicate = ({ item, taken }) => `possibly the same finding\tgroup\t${item.group}\tcollected: ${item.stop.at}\tlisted: ${taken.at}\tboth stay, because 1 place holds no identity of the finding; drop 1 where they are the same`;

export const holdsAStoppedGroup = stopList => stopList.some(stopped => !isAnAnswerOfACommittedGroup(stopped));

export const formatTheStop = stopped => ["group", stopped.group, isAnAnswerOfACommittedGroup(stopped) ? "committed" : "stopped", stopped.stop.reason, stopped.stop.at, stopped.stop.says, ...(stopped.fromPlan ? [`from plan ${stopped.fromPlan}`] : [])].join("\t");
