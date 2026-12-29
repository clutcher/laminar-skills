import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { createDecisionOfAScript } from "../FindingsOfAJudge.mjs";
import { JudgedAbstraction } from "../../judges/JudgedAbstraction.mjs";
import { listFoundByTheScript, listJudgedForTheScript } from "../../judges/settled/ScriptFindings.mjs";

const createDecide = (name, checkId) => (answers, fields, findTheOtherSide, given) => listFoundByTheScript(name, checkId, new JudgedAbstraction(given.target, given), given)
  .map(found => createDecisionOfAScript(found, { given }));

// A review by failure plans no judge call, and it asks no script of the code review.
const createTargetLister = name => (abstractionsFile, enrichments, { runFacts }) => (runFacts?.judgeCalls === undefined
  ? []
  : listJudgedForTheScript(name, { abstractionsFile, enrichments, runFacts }).map(({ target }) => new TargetAbstractionIds(target.ids)));

// A check with no step: a script finds its form in the code, and no model is asked. name is a name of ScriptChecks.mjs, and checkId the id of the check in the report.
export const createCheckOfTheScript = ({ name, checkId, guide }) => ({
  [name]: {
    guide,
    guideSource: "the review's own",
    asksAboutContextAndRemovals: true,
    takesNoSecondLook: true,
    listTargets: createTargetLister(name),
    decide: createDecide(name, checkId),
  },
});
