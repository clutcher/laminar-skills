import { isATestFileOfTheModel, isAText, readList } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { REPRESENTS } from "./RepresentedKinds.mjs";
import { isAConstructor } from "./SimplestForm.mjs";

// A method that only checks returns nothing or a yes or no: the words of Java, Kotlin, TypeScript and Python for both, also inside the promise of an async function.
const RESULT_OF_A_CHECK = /^(?:Promise<(?:void|boolean)>|void|Unit|None|undefined|boolean|Boolean|bool)?$/;

export const onlyChecks = method => RESULT_OF_A_CHECK.test(String(method.returns || "").trim());

const findValidator = (model, entryClass, validatorName) => {
  const theClass = model.findClass(validatorName);
  const method = model.findMethod(validatorName);
  if (!theClass || !method || theClass === entryClass || theClass.represents !== REPRESENTS.WORK) return null;
  return isAConstructor(theClass, method) || !onlyChecks(method) ? null : { theClass, method };
};

const listNamesOfTheValidator = (model, validatorName) => new Set([model.normalizeName(validatorName), ...model.listInterfaceMethodsImplementedBy(validatorName).map(({ displayName }) => displayName)]);

export const listNamesReachedInsideTheClass = (model, theClass, method) => {
  const reachedNames = new Set();
  const methodsToVisit = [method];
  while (methodsToVisit.length) {
    for (const name of model.listNamesReachedFrom(theClass, methodsToVisit.pop())) {
      if (reachedNames.has(name)) continue;
      reachedNames.add(name);
      const reachedMethod = model.findClass(name) === theClass ? model.findMethod(name) : null;
      if (reachedMethod) methodsToVisit.push(reachedMethod);
    }
  }
  return reachedNames;
};

const ownerNamesTheEntryAsCaller = (model, validator, validatorNames, entryName) => readList(model.decisions.owners)
  .filter(owner => isAText(owner.owner) && (validatorNames.has(model.normalizeName(owner.owner)) || model.findClass(owner.owner) === validator.theClass && !owner.owner.includes("#")))
  .some(owner => readList(owner.callers).some(caller => model.normalizeName(caller) === entryName));

const currentFileOfTheEntryCalls = (model, currentTree, entryClass, validator) => {
  const file = currentTree && isAText(entryClass.file) ? readTreeFileOfTheClass(model, entryClass) : null;
  return isAText(file) && currentTree.holdsACallOf(file, validator.method.name);
};

const isAModelWithNoCallsOfTheEntry = entryMethod => !readList(entryMethod.calls).length && !isAText(entryMethod.body);

const listCallersInsideTheApplication = (model, entryNames, entryClass, validatorNames) => model.listMethodsWithClass()
  .filter(({ theClass, displayName }) => theClass !== entryClass && !entryNames.has(displayName) && !isATestFileOfTheModel(model, theClass.file || ""))
  .filter(({ method }) => readList(method.calls).filter(isAText).some(called => validatorNames.has(model.normalizeName(called))))
  .map(({ displayName }) => displayName);

const describeTheValidator = (entry, validation, callers) => `the entry ${entry.entry} reads ${validation.data} from outside and names ${validation.at} as its check, and the model shows no call of it from the entry, only from ${callers.join(", ")} inside the application; a value from outside is checked once, at the entry (designing.md §9), so let ${entry.entry} make the check: where the zone order or a rule of the project forbids the entry to call ${validation.at}, move the check to the zone of the entry, onto its request type or into the class that takes the outside data, never behind the api, and take the call out of ${callers.join(", ")} once each entry that reaches it makes the check; answer under scriptCases only where the check tests a business state that the work reads, which is a business rule and no check of outside data`;

export const findValidatorOutsideTheEntryDefects = (model, currentTree = null) => {
  const entries = readList(model.decisions.entries);
  const entryNames = new Set(entries.map(entry => entry.entry).filter(isAText).map(name => model.normalizeName(name)));
  const defects = [];
  entries.forEach((entry, entryAt) => {
    const entryMethod = model.findMethod(entry.entry);
    if (!entryMethod || entry.changed === false || !readList(entry.reads).length) return;

    const entryClass = model.findClass(entry.entry);
    const reachedNames = listNamesReachedInsideTheClass(model, entryClass, entryMethod);
    readList(entry.validates).forEach((validation, validationAt) => {
      const validator = findValidator(model, entryClass, validation.at);
      if (!validator) return;

      const validatorNames = listNamesOfTheValidator(model, validation.at);
      if ([...validatorNames].some(name => reachedNames.has(name)) || ownerNamesTheEntryAsCaller(model, validator, validatorNames, model.normalizeName(entry.entry))) return;
      if (isAModelWithNoCallsOfTheEntry(entryMethod) && currentFileOfTheEntryCalls(model, currentTree, entryClass, validator)) return;

      const callers = listCallersInsideTheApplication(model, entryNames, entryClass, validatorNames);
      if (callers.length) defects.push(createRecheckDefect(DEFECT_CODES.VALIDATOR_OUTSIDE_THE_ENTRY, `decisions.entries[${entryAt}].validates[${validationAt}].at`, describeTheValidator(entry, validation, callers)));
    });
  });
  return defects;
};
