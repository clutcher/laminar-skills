import { isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { findClassOfTheFinding, readFindingNamePieces } from "../plan/FindingList.mjs";
import { findMethodOfTheFinding } from "../migration/FindingSteps.mjs";
import { DEFECT_CODES, createDefect } from "./DesignDefect.mjs";

// The check of the decision judge: 1 decision in 2 places.
const DECISION_IN_TWO_PLACES = "S1";

const METHOD_SCALE = "method";

// An entry gets a finding step where it holds no reason class, is no item to consider, is not fixed by an earlier plan, names an item and has a migration group.
const getsAFindingStep = entry => !isAText(entry.reason) && !entry.toConsider && !entry.fixedBy && entry.number !== null && Number.isFinite(entry.group);

const isADecisionStep = entry => entry.check === DECISION_IN_TWO_PLACES && entry.scale === METHOD_SCALE && getsAFindingStep(entry);

const holdsNoBody = method => !isAText(method.body) && !readList(method.calls).length;

const describeTheStep = (entry, methodName) => `the finding ${entry.number} (${DECISION_IN_TWO_PLACES}, a decision in 2 places) on ${entry.displayName} gives a writer a finding step in group ${entry.group}, and the model gives ${methodName} no body and no calls; write its body or its calls that reach the 1 owner of the decision, with the member of that owner it calls and its signature, because a writer that meets the step alone stops where the owner needs a member`;

// The fix of a decision in 2 places is a body that calls the 1 owner, so a step of it on a method the model keeps with no body and no calls leaves the owner and the call to the writer. A method the model removes or marks unchanged gets no finding step, so it is not checked.
export const findDecisionStepWithoutBodyDefects = (model, entries) => {
  const defects = [];
  for (const entry of readList(entries).filter(isADecisionStep)) {
    const theClass = findClassOfTheFinding(model, entry.displayName, entry.scale, entry.file);
    const method = findMethodOfTheFinding(theClass, readFindingNamePieces(entry.displayName, entry.scale).methodName);
    if (!method || isMarkedUnchanged(method) || !holdsNoBody(method)) continue;

    defects.push(createDefect(DEFECT_CODES.DECISION_STEP_WITHOUT_BODY, model.getMethodPath(theClass, method), describeTheStep(entry, model.getMethodDisplayName(theClass, method))));
  }
  return defects;
};
