import { isATestFileOfTheModel, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { listOverriddenRuleIds } from "./CodeStyleNames.mjs";
import { standsInConfig } from "./ConfigApiCalls.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { MEMBER_WRITES, findTheMemberWrite } from "./WrittenMembers.mjs";

// The rule of the skill code-style on the parameters of a method, as an object of decisions.conventions.overrides names its section.
const RULE_ID = "methods.md §12";

const PARAMETER_LIMIT = 4;

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "init"]);

const readSimpleName = theClass => String(theClass.name || "").split(".").pop();

const isAConstructor = (theClass, method) => CONSTRUCTOR_NAMES.has(method.name) || method.name === readSimpleName(theClass);

const describeTheMethod = (displayName, count, isKnownWritten) => `${displayName} takes ${count} parameters, and the limit is ${PARAMETER_LIMIT} or fewer, by code-style ${RULE_ID}; group the values that travel together into 1 type with a name, or pass 1 field where the method uses only 1 field of an object, or answer under scriptCases with a reason that names every parameter of the method and says why the inputs are unrelated and no grouping can name them${isKnownWritten ? "" : "; the signature may stand in the current code, which the check did not read"}`;

const holdsTheName = (text, name) => new RegExp(`(?<![\\w$])${name.replace(/[$]/g, "\\$&")}(?![\\w$])`).test(text);

const namesEveryParameter = method => (model, theClass, reason) => readList(method.parameters)
  .every(parameter => isAText(parameter.name) && holdsTheName(String(reason || ""), parameter.name));

// A method that the change creates, renames or gives a new signature, in a class outside a test file and outside the config zone, that takes more than 4 parameters, a constructor left out: a recheck case, because a long list of unrelated inputs that no grouping can name is allowed. A signature the check cannot place in the change or the tree is a recheck case that says so.
export const findParameterCountDefects = (model, currentTree) => {
  if (listOverriddenRuleIds(model).has(RULE_ID)) return [];

  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass) || !isAText(theClass.file) || isATestFileOfTheModel(model, theClass.file) || standsInConfig(theClass)) continue;

    for (const method of readList(theClass.methods)) {
      const count = readList(method.parameters).length;
      if (count <= PARAMETER_LIMIT || isMarkedUnchanged(method) || !isAText(method.name) || isAConstructor(theClass, method)) continue;

      const write = findTheMemberWrite(model, currentTree, theClass, method.name);
      if (write === MEMBER_WRITES.KEPT) continue;
      const defect = createRecheckDefect(DEFECT_CODES.METHOD_TAKES_MORE_THAN_4_PARAMETERS, `${model.getMethodPath(theClass, method)}.parameters`, describeTheMethod(model.getMethodDisplayName(theClass, method), count, write === MEMBER_WRITES.WRITTEN));
      defects.push({ ...defect, answerTest: namesEveryParameter(method) });
    }
  }
  return defects;
};
