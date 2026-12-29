import { KINDS, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { findClassOfTheFinding, getGroupOfTheClass, readFindingNamePieces } from "../plan/FindingList.mjs";
import { isAReadExtension } from "../model/SourceLanguages.mjs";
import { listMethodsThatTakeTheFinding } from "./FollowedFindings.mjs";
import { MIGRATION_STAGES } from "./MigrationSteps.mjs";

export const FINDING_DEFECT_CODES = Object.freeze({ FINDING_WITHOUT_GROUP: "finding-without-group", FINDING_ON_UNCHANGED_METHOD: "finding-on-unchanged-method", FINDING_ON_ANOTHER_ITEM: "finding-on-another-item", FINDING_ON_A_METHOD_OF_SEVERAL_CLASSES: "finding-on-a-method-of-several-classes" });

const METHOD_MARK = "#";

const TO_CONSIDER = "to consider";

const NO_ITEM_OF_ITS_SCALE = "no item of its scale in review.md";

// The group of a test file is the group of the step of the whole plan that writes its tests, which waits for the production code it tests.
export const findGroupOfTheTestFile = (steps, file) => {
  const testStep = steps.find(step => step.stage === MIGRATION_STAGES.TESTS && step.files.includes(file));
  return testStep ? testStep.group : null;
};

// A file with no class of the model, such as a config file whose key a finding names, is changed by its not modelled step, so its findings join the group of that step.
const findGroupOfTheNotModelledFile = (model, steps, file) => {
  if (!file || !model.isANotModelledFile(file)) return null;

  const notModelledStep = steps.find(step => step.stage === MIGRATION_STAGES.BODIES && step.files.includes(file));
  return notModelledStep ? notModelledStep.group : null;
};

const findGroupOfTheEntry = (model, steps, entry, followed) => {
  if (followed) return getGroupOfTheClass(followed.theClass);
  return Number.isFinite(entry.group) ? entry.group : findGroupOfTheTestFile(steps, entry.file) ?? findGroupOfTheNotModelledFile(model, steps, entry.file);
};

// A file in no language the scripts read holds no class to list, so the model lists the file itself.
const describeTheFixOfNoGroup = file => (file && !isAReadExtension(file)
  ? "list the file as a modified inner abstraction of its folder, with the group of the class whose change goes with it"
  : "add its class to the model as modified");

// The method of the model that the finding names, under its name in the model, so a method the model renames by oldName is found by its old name too.
export const findMethodOfTheFinding = (theClass, methodName) => {
  if (!theClass || !methodName) return null;
  const methods = readList(theClass.methods);
  return methods.find(method => method.name === methodName) || methods.find(method => method.oldName === methodName) || null;
};

const findRemovedName = (model, theClass, entry, pieces) => {
  const innerAbstraction = model.findInnerAbstractionOfTheFile(theClass ? theClass.file : entry.file);
  if (innerAbstraction && innerAbstraction.kind === KINDS.REMOVED) return theClass ? model.getClassDisplayName(theClass) : entry.file;
  if (!theClass) return innerAbstraction && readList(innerAbstraction.removedClasses).includes(pieces.className) ? pieces.className : "";

  const memberName = pieces.methodName || pieces.fieldName;
  return memberName && readList(theClass.removed).includes(memberName) ? `${model.getClassDisplayName(theClass)}${METHOD_MARK}${memberName}` : "";
};

// The field of the model that the finding names, under its name in the model, so a field the model renames by oldName is found by its old name too.
const findFieldOfTheFinding = (theClass, fieldName) => {
  if (!theClass || !fieldName) return null;
  const fields = readList(theClass.fields);
  return fields.find(field => field.name === fieldName) || fields.find(field => field.oldName === fieldName) || null;
};

// The display name of the finding with the names of the model, so a step on a renamed class, method or field names the name the writer writes.
const writeNameInTheModel = (model, theClass, method, entry, pieces) => {
  if (!theClass) return entry.displayName;

  const field = findFieldOfTheFinding(theClass, pieces.fieldName);
  const memberName = method ? method.name : (field ? field.name : pieces.fieldName) || pieces.methodName;
  const enclosing = memberName ? `${model.getClassDisplayName(theClass)}${METHOD_MARK}${memberName}` : model.getClassDisplayName(theClass);
  return pieces.variableName ? `${pieces.variableName} in ${enclosing}` : enclosing;
};

const createNoStepLine = (entry, why) => ({ number: entry.number, check: entry.check, displayName: entry.displayName, why });

const createFindingDefect = (code, entry, sentence) => ({ code, sentence: `finding ${entry.number}: ${entry.check} on ${entry.displayName} ${sentence}` });

const createSeveralClassesDefect = (model, entry, takingMethods) => {
  const methodNames = takingMethods.map(({ theClass, method }) => model.getMethodDisplayName(theClass, method));
  const answer = `"replacedBy": [{"removed": "${entry.displayName}", "by": "${methodNames[0]}"}]`;
  return createFindingDefect(FINDING_DEFECT_CODES.FINDING_ON_A_METHOD_OF_SEVERAL_CLASSES, entry, `names a method of a class that the model removes, and ${methodNames.join(" and ")} can each hold its statements now, so no step can follow it; write on 1 of these classes which method takes over the statements, such as ${answer}`);
};

// A writer reads the item of its step in review.md by the number, so a number that names no item, or an item that holds no point of the check, sends the writer to another finding; none where no review.md is given.
const findItemDefect = (itemChecks, entry) => {
  if (!itemChecks || itemChecks.holdsTheCheck(entry.number, entry.check)) return null;

  const leadOfTheCheck = itemChecks.readLeadOfTheCheck(entry.check);
  const why = itemChecks.hasTheItem(entry.number) ? `names item ${entry.number} of review.md, which does not hold ${entry.check} (${leadOfTheCheck})` : "names no item of review.md";
  return createFindingDefect(FINDING_DEFECT_CODES.FINDING_ON_ANOTHER_ITEM, entry, `${why}, so its step would send the writer to another finding; findings.json must give it the number of the item that holds its check`);
};

// 1 finding step per entry of findings.json that holds no reason class and names an abstraction the model keeps; every other entry gets a no-step line or a defect, so no finding is dropped in silence. itemChecks answers which checks each item of the review.md of the run holds, and is null where no review.md is given.
export const listFindingSteps = (model, steps, entries, itemChecks = null, currentTree = null) => {
  const findingSteps = [];
  const noStepLines = [];
  const defects = [];
  for (const entry of entries) {
    if (isAText(entry.reason)) {
      noStepLines.push(createNoStepLine(entry, `decided by ${entry.decidedBy}: ${entry.reason}`));
      continue;
    }
    if (entry.fixedBy) {
      noStepLines.push(createNoStepLine(entry, `fixed by plan ${entry.fixedBy.plan} group ${entry.fixedBy.group}`));
      continue;
    }
    // An item to consider asks the author a question and claims no defect, so no writer changes code for it.
    if (entry.toConsider) {
      noStepLines.push(createNoStepLine(entry, TO_CONSIDER));
      continue;
    }
    // A writer reads the finding of a step by its item number, and a finding that no item of its scale shows has none, such as one the review folded into an item of another scale, whose own ending closes the claim.
    if (entry.number === null) {
      noStepLines.push(createNoStepLine(entry, NO_ITEM_OF_ITS_SCALE));
      continue;
    }
    const pieces = readFindingNamePieces(entry.displayName, entry.scale);
    const classOfTheName = findClassOfTheFinding(model, entry.displayName, entry.scale, entry.file);
    const removedName = findRemovedName(model, classOfTheName, entry, pieces);
    const takingMethods = removedName ? listMethodsThatTakeTheFinding(model, classOfTheName, pieces, entry) : [];
    if (takingMethods.length > 1) {
      defects.push(createSeveralClassesDefect(model, entry, takingMethods));
      continue;
    }
    const followed = takingMethods[0] ?? null;
    if (removedName && !followed) {
      noStepLines.push(createNoStepLine(entry, `the model removes ${removedName}`));
      continue;
    }
    const theClass = followed ? followed.theClass : classOfTheName;
    const method = followed ? followed.method : findMethodOfTheFinding(theClass, pieces.methodName);
    if (method && isMarkedUnchanged(method)) {
      defects.push(createFindingDefect(FINDING_DEFECT_CODES.FINDING_ON_UNCHANGED_METHOD, entry, `names ${model.getMethodDisplayName(theClass, method)}, which the model marks unchanged, so its step would change a method the model keeps as it is`));
      continue;
    }
    const group = findGroupOfTheEntry(model, steps, entry, followed);
    // A finding on a file the plan commit no longer holds names code no writer can change, such as a file an earlier committed group deleted or moved away.
    if (group === null && currentTree && entry.file && !currentTree.holdsThePath(entry.file)) {
      noStepLines.push(createNoStepLine(entry, `${entry.file} is not in the plan commit`));
      continue;
    }
    if (group === null) {
      defects.push(createFindingDefect(FINDING_DEFECT_CODES.FINDING_WITHOUT_GROUP, entry, `stands in ${entry.file || "no file"}, which no class of the model, no test step and no not modelled step of the plan holds; ${describeTheFixOfNoGroup(entry.file)}`));
      continue;
    }
    const itemDefect = findItemDefect(itemChecks, entry);
    if (itemDefect) {
      defects.push(itemDefect);
      continue;
    }
    findingSteps.push({
      stage: entry.testCode ? MIGRATION_STAGES.TESTS : MIGRATION_STAGES.BODIES,
      group,
      says: `fixes finding ${entry.number}: ${entry.check} on ${writeNameInTheModel(model, theClass, method, entry, pieces)}`,
      files: [theClass ? theClass.file : entry.file].filter(Boolean),
      existingDefect: false,
    });
  }
  return { findingSteps, noStepLines, defects };
};
