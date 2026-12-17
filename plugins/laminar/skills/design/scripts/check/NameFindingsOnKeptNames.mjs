import { isAText, readList } from "../model/DesignModel.mjs";
import { findClassOfTheFinding, readFindingNamePieces } from "../plan/FindingList.mjs";
import { isAConfigurationFile, isTheSameKey } from "../migration/ConfigurationKeys.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

// The check of a prediction failure: a name predicts behavior the code does not have.
const PREDICTION_FAILURE_CHECK = "S2";

const NAMED_SCALES = new Set(["method", "variable"]);

// An entry gets a finding step where it holds no reason, is no item to consider and no earlier group fixed it.
const getsAFindingStep = entry => !isAText(entry.reason) && !entry.toConsider && !entry.fixedBy;

const holdsADecisionOfTheModel = (model, entry) => readList(model.decisions.findings).some(finding => finding.number === entry.number && (!finding.check || finding.check === entry.check) && isAText(finding.reason));

// The method or the field the finding names, as the model holds it with its path; a local variable has no key of the model, so the model cannot keep or rename it.
const findMemberOfTheFinding = (model, theClass, entry) => {
  const { variableName, methodName, fieldName } = readFindingNamePieces(entry.displayName, entry.scale);
  if (variableName) return null;

  const classPath = model.getClassPath(theClass);
  if (methodName) {
    const at = readList(theClass.methods).findIndex(method => method.name === methodName.split("(")[0].trim());
    return at < 0 ? null : { member: theClass.methods[at], path: `${classPath}.methods[${at}]` };
  }
  const at = readList(theClass.fields).findIndex(field => field.name === fieldName);
  return at < 0 ? null : { member: theClass.fields[at], path: `${classPath}.fields[${at}]` };
};

const isAKeptName = (theClass, member) => !isAText(member.oldName) && !readList(theClass.removed).includes(member.name);

const describeTheFinding = (entry, memberName) => `finding ${entry.number ?? "with no item number"} (${entry.check}) on ${entry.displayName} says the name predicts behavior the code does not have, and the model keeps the name ${memberName}, so a writer can only change the body; give the new name by \`oldName\`, or answer with the change of the body that makes the name true`;

const readKeyOfTheFinding = entry => entry.displayName.replace("#", ".");

const isOnAConfigurationKey = (model, entry) => isAText(entry.file)
  && isAConfigurationFile(entry.file)
  && entry.displayName.includes("#")
  && !model.classes.some(theClass => theClass.file === entry.file);

const isARenamedKey = (model, key) => readList(model.decisions.renamedKeys).some(({ oldKey }) => isAText(oldKey) && isTheSameKey(oldKey, key));

const describeTheKeyFinding = entry => `finding ${entry.number ?? "with no item number"} (${entry.check}) says the name of this key of ${entry.file} predicts behavior it does not have, and the model gives the key no new name, so no step names the other places that hold it; give the new key under decisions.renamedKeys, with oldKey ${readKeyOfTheFinding(entry)}, newKey and reason, or answer under scriptCases with why the key keeps its name`;

// A prediction failure at the method or the variable scale that gets a finding step, on a method or a field that the model keeps by name, is a recheck case: where only a rename closes it, the writer meets a name the model fixed and stops.
export const findNameFindingOnKeptNameDefects = (model, findingEntries) => {
  const defects = [];
  for (const entry of readList(findingEntries)) {
    if (entry.check !== PREDICTION_FAILURE_CHECK || !NAMED_SCALES.has(entry.scale) || !getsAFindingStep(entry) || holdsADecisionOfTheModel(model, entry)) continue;

    if (isOnAConfigurationKey(model, entry)) {
      if (!isARenamedKey(model, readKeyOfTheFinding(entry))) defects.push(createRecheckDefect(DEFECT_CODES.NAME_FINDING_ON_KEPT_NAME, entry.displayName, describeTheKeyFinding(entry)));
      continue;
    }

    const theClass = findClassOfTheFinding(model, entry.displayName, entry.scale, entry.file);
    const found = theClass ? findMemberOfTheFinding(model, theClass, entry) : null;
    if (found && isAKeptName(theClass, found.member)) defects.push(createRecheckDefect(DEFECT_CODES.NAME_FINDING_ON_KEPT_NAME, found.path, describeTheFinding(entry, found.member.name)));
  }
  return defects;
};
