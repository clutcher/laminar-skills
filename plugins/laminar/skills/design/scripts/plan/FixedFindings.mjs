import fs from "node:fs";
import path from "node:path";
import { isAText, readList } from "../model/DesignModel.mjs";
import { FINDINGS_FILE, getPlanFolder, hasAWriterRunOfThePlan } from "./PlanFolder.mjs";
import { isAStopNotTriedAgain, isAnAnswerOfACommittedGroup, readGroupOfTheStop, readPlanOfTheStop } from "./StopList.mjs";

const MIGRATION_WORKFLOW_FILE = "migration.workflow.js";

const RETURN_LINE = /^return (.*)$/m;

// The groups that the migration workflow file of a plan planned, with the earlier groups each one waits for.
export const readPlannedGroups = planFolder => {
  const workflowFilePath = path.join(planFolder, MIGRATION_WORKFLOW_FILE);
  if (!fs.existsSync(workflowFilePath)) return [];
  const returned = RETURN_LINE.exec(fs.readFileSync(workflowFilePath, "utf8"));
  return returned ? readList(JSON.parse(returned[1]).groups) : [];
};

const readEarlierEntries = planFolder => {
  const findingsPath = path.join(planFolder, FINDINGS_FILE);
  return fs.existsSync(findingsPath) ? readList(JSON.parse(fs.readFileSync(findingsPath, "utf8"))) : [];
};

// The groups of the plan before that no writer finished: each group of a stop, by its group or the class it names, and each planned group that waits for one of them, because the writer workflow starts no such group; the group of an answer of a committed group finished.
export const listUnfinishedGroups = (model, stops, plannedGroups) => {
  const unfinished = new Set(stops.filter(stop => !isAnAnswerOfACommittedGroup(stop)).map(stop => readGroupOfTheStop(model, stop)).filter(Number.isInteger));
  for (const planned of plannedGroups) {
    if (readList(planned.dependsOn).some(earlier => unfinished.has(earlier))) unfinished.add(planned.group);
  }
  return unfinished;
};

export const listUnfinishedGroupsOfThePlan = (model, resultsFolder, plan, stopsOfThePlan, recordedStops) => {
  const plannedGroups = readPlannedGroups(getPlanFolder(resultsFolder, plan));
  const unfinishedGroups = listUnfinishedGroups(model, stopsOfThePlan, plannedGroups);
  const stopsOfTheWriters = stopsOfThePlan.filter(stop => !isAnAnswerOfACommittedGroup(stop));
  const hasAWriterRun = hasAWriterRunOfThePlan(resultsFolder, plan);
  const hasWrittenNothing = stopsOfTheWriters.length > 0 && stopsOfTheWriters.every(stop => isAStopNotTriedAgain(stop, recordedStops, hasAWriterRun));
  return hasWrittenNothing ? new Set([...unfinishedGroups, ...plannedGroups.map(planned => planned.group)]) : unfinishedGroups;
};

// The unfinished groups of the plan before, from its stops under decisions.stops and its migration workflow file, with or without a run folder.
export const listUnfinishedGroupsOfThePlanBefore = (model, resultsFolder, plan) => {
  const recordedStops = readList(model.decisions.stops);
  const stops = recordedStops.filter(stop => readPlanOfTheStop(stop) === plan - 1);
  if (plan < 2 || !stops.length) return [];
  const unfinishedGroups = listUnfinishedGroupsOfThePlan(model, resultsFolder, plan - 1, stops, recordedStops);
  return [...unfinishedGroups].sort((first, second) => first - second);
};

const isTheSameFinding = (entry, earlier) => entry.number === earlier.number && entry.check === earlier.check && entry.displayName === earlier.displayName;

const gotAStep = entry => !isAText(entry.reason) && !entry.toConsider && !entry.fixedBy;

// On a plan that takes the stops of the plan before, answers of committed groups included, from the same run folder, each finding whose finding step a finished group of the plan before wrote stays fixed by that plan and group, so no writer fixes it twice; the stopped and the unstarted groups are planned again.
export const carryTheFixedFindings = (model, resultsFolder, plan, entries) => {
  const hasStopsOfThePlanBefore = readList(model.decisions.stops).some(stop => readPlanOfTheStop(stop) === plan - 1);
  if (plan < 2 || !hasStopsOfThePlanBefore) return entries;

  const unfinishedGroups = new Set(listUnfinishedGroupsOfThePlanBefore(model, resultsFolder, plan));

  const earlierFolder = getPlanFolder(resultsFolder, plan - 1);
  const plannedNumbers = new Set(readPlannedGroups(earlierFolder).map(planned => planned.group));
  const earlierEntries = readEarlierEntries(earlierFolder);
  const carried = entries.map(entry => {
    if (!gotAStep(entry)) return entry;
    const earlier = earlierEntries.find(other => isTheSameFinding(entry, other));
    if (!earlier) return entry;
    if (earlier.fixedBy) return { ...entry, fixedBy: earlier.fixedBy };
    const isWrittenByAFinishedGroup = gotAStep(earlier) && plannedNumbers.has(earlier.group) && !unfinishedGroups.has(earlier.group);
    return isWrittenByAFinishedGroup ? { ...entry, fixedBy: { plan: plan - 1, group: earlier.group } } : entry;
  });
  return carried;
};
