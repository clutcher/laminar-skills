import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isATestFileOfTheModel, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { NAME_STATES, findTheNameState } from "./CollectionNames.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";

const JOINING_WORD = "and";

// The verbs of a business action that no stack uses as a plain noun; a word that is also a common noun, such as return, order, record, log or map, stays out, so a pair of nouns never reads as 2 actions.
const ACTION_VERBS = new Set([
  "add", "apply", "archive", "assign", "build", "calculate", "cancel", "charge", "check", "clear", "close", "collect", "compute", "confirm", "convert", "copy", "create",
  "delete", "deliver", "dispatch", "download", "emit", "enqueue", "export", "fetch", "filter", "find", "flush", "format", "generate", "get", "import", "invalidate",
  "load", "lock", "mail", "mark", "merge", "normalize", "notify", "open", "parse", "pay", "publish", "put", "read", "register", "reject", "release", "reload", "remember",
  "remove", "renew", "replace", "reserve", "reset", "resolve", "restore", "retry", "revoke", "save", "schedule", "send", "set", "sort", "split", "start", "stop", "store",
  "submit", "sync", "track", "transform", "unlock", "update", "upload", "validate", "verify", "write",
]);

// The word after the joining word where it is a verb of the list and a verb leads the name, so the joining word sits between 2 actions; null where the name joins nouns or joins nothing.
const findTheSecondAction = words => {
  const at = words.indexOf(JOINING_WORD, 1);
  if (at < 0 || at === words.length - 1 || !ACTION_VERBS.has(words[0])) return null;
  return ACTION_VERBS.has(words[at + 1]) ? words[at + 1] : null;
};

const describeTheName = (displayName, secondAction) => `${displayName} joins 2 actions with and, the second one ${secondAction}; the name marks a wrong abstraction, so split the method into 2 named steps that a caller above calls, or name the 1 action that holds both, and answer under scriptCases where the 2 actions are 1 business action`;

// A method whose name the change writes and that joins 2 actions with and is a recheck case: only the designer knows whether the 2 actions are 1 action of the domain. A test file, a method marked unchanged and a name the current code already holds are left out.
export const findAndNameThatJoinsActionsDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass) || !isAText(theClass.file) || isATestFileOfTheModel(model, theClass.file)) continue;

    for (const method of readList(theClass.methods)) {
      if (isMarkedUnchanged(method) || !isAText(method.name)) continue;

      const secondAction = findTheSecondAction(splitNameWords(method.name));
      if (secondAction && findTheNameState(model, theClass, method, currentTree) === NAME_STATES.WRITTEN) {
        defects.push(createRecheckDefect(DEFECT_CODES.AND_NAME_JOINS_ACTIONS, `${model.getMethodPath(theClass, method)}.name`, describeTheName(model.getMethodDisplayName(theClass, method), secondAction)));
      }
    }
  }
  return defects;
};
