import { KINDS, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { MEMBER_LANGUAGES, readMemberLanguage } from "./ClassDeclaration.mjs";
import { listOverriddenRuleIds } from "./CodeStyleNames.mjs";
import { readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { isABraceLanguage, listDeclaredMethodTokens, readClassTokens } from "./UnchangedCopies.mjs";

// The section of the skill code-style that orders the members of a Java class, as an object of decisions.conventions.overrides names it.
const RULE_ID = "java.md §6";

const NESTED_TYPE_MARK = ".";

const readSimpleName = theClass => String(theClass.name || "").split(NESTED_TYPE_MARK).pop();

const isAConstructor = (theClass, method) => method.name === readSimpleName(theClass);

// The groups of methods that code-style java.md section 6 orders, in its order: constructors, then public methods, then private methods. A method of another visibility, such as package-private or protected, has no place in that order, so the check leaves it out.
const METHOD_GROUPS = Object.freeze([
  Object.freeze({ name: "constructors", isOfTheGroup: isAConstructor }),
  Object.freeze({ name: "public methods", isOfTheGroup: (_theClass, method) => method.visibility === "public" }),
  Object.freeze({ name: "private methods", isOfTheGroup: (_theClass, method) => method.visibility === "private" }),
]);

// The kinds whose whole file the change writes, so the order of the model is the order of the file.
const KINDS_THAT_WRITE_THE_FILE = new Set([KINDS.CREATED, KINDS.MOVED]);

const findTheGroupAt = (theClass, method) => METHOD_GROUPS.findIndex(group => group.isOfTheGroup(theClass, method));

// The order of the methods the current file declares for the class, by name, so a pair the current file already holds in that order stays outside the change; null where the check cannot read the file.
const readCurrentMethodOrder = (model, theClass, currentTree) => {
  const file = readTreeFileOfTheClass(model, theClass);
  const text = currentTree === null || !isABraceLanguage(file) ? null : currentTree.readFileText(file);
  if (!isAText(text)) return null;
  return listDeclaredMethodTokens(readClassTokens(readCodeTokens(text, file), theClass.name)).map(declaration => declaration.name);
};

const readCurrentName = method => (isAText(method.oldName) ? method.oldName : method.name);

// The current file holds the 2 methods in this order already, so the change did not make the order.
const standsInTheCurrentOrder = (currentOrder, earlier, later) => {
  const earlierAt = currentOrder.indexOf(readCurrentName(earlier));
  const laterAt = currentOrder.lastIndexOf(readCurrentName(later));
  return earlierAt >= 0 && laterAt >= 0 && earlierAt < laterAt;
};

// The first method of the list that stands after a method of a later group, with that method, where the change writes 1 of the 2 and, with the current order, the current file does not hold the 2 in that order; null where the list keeps the order.
const findTheFirstMethodOutOfOrder = (theClass, currentOrder) => {
  const methods = readList(theClass.methods).map(method => ({ method, groupAt: findTheGroupAt(theClass, method) })).filter(({ groupAt }) => groupAt >= 0);
  for (const [laterAt, later] of methods.entries()) {
    const earlier = methods.slice(0, laterAt).find(other => other.groupAt > later.groupAt
      && !(isMarkedUnchanged(other.method) && isMarkedUnchanged(later.method))
      && !(currentOrder !== null && standsInTheCurrentOrder(currentOrder, other.method, later.method)));
    if (earlier) return { ...later, earlier };
  }
  return null;
};

const describeTheOrder = (model, theClass, outOfOrder) => `${model.getClassDisplayName(theClass)} lists ${outOfOrder.method.name}, of the ${METHOD_GROUPS[outOfOrder.groupAt].name}, after ${outOfOrder.earlier.method.name}, of the ${METHOD_GROUPS[outOfOrder.earlier.groupAt].name}; list the constructors, then the public methods, then the private methods, by code-style ${RULE_ID}`;

const isAJavaClassOfTheChange = (model, theClass) => isAText(theClass.file) && readMemberLanguage(theClass.file) === MEMBER_LANGUAGES.JAVA && model.isChangedClass(theClass);

// The methods of a Java class of the change stand in the order of code-style java.md section 6. A class whose file the change writes whole breaks it as a defect; a class of a modified file is read only with the current tree, and breaks it as a recheck case where the pair does not stand in that order in the current file already. A project override of the section clears the check.
export const findMethodOrderDefects = (model, currentTree = null) => {
  if (listOverriddenRuleIds(model).has(RULE_ID)) return [];

  const defects = [];
  for (const theClass of model.classes.filter(other => isAJavaClassOfTheChange(model, other))) {
    const writesTheFile = KINDS_THAT_WRITE_THE_FILE.has(model.getKindOfClass(theClass));
    const currentOrder = writesTheFile ? null : readCurrentMethodOrder(model, theClass, currentTree);
    if (!writesTheFile && currentOrder === null) continue;

    const outOfOrder = findTheFirstMethodOutOfOrder(theClass, currentOrder);
    if (outOfOrder === null) continue;
    const createTheDefect = writesTheFile ? createDefect : createRecheckDefect;
    defects.push(createTheDefect(DEFECT_CODES.METHOD_ORDER_BREAKS_CODE_STYLE, model.getMethodPath(theClass, outOfOrder.method), describeTheOrder(model, theClass, outOfOrder)));
  }
  return defects;
};
