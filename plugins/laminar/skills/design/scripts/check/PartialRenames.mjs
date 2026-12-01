import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isATestFileOfTheModel, isAText, readFolderOfTheFile, readList } from "../model/DesignModel.mjs";
import { listRenamesBetweenRounds } from "../round/RoundRenames.mjs";
import { readMethodBodyStatements } from "./BodyCalls.mjs";
import { TOKEN_KINDS, isClosingMark, isOpeningMark, isTheMark, readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readModuleOfTheClass } from "./DomainObjectCopies.mjs";

const METHOD_MARK = "#";

const NESTED_TYPE_MARK = ".";

// The words that join the words of a name in every language, as in retryAndRefuse, countByStatus or splitIntoBatches; they name no value, so a name that keeps one keeps nothing of the old name.
const GRAMMAR_WORDS = new Set(["and", "or", "of", "by", "to", "into", "with", "for", "from", "in", "on", "at", "as", "per", "the", "a", "an"]);

// The constructor of JavaScript, TypeScript and Python has a fixed name, and that of Java and Kotlin takes the name of its class.
const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__"]);

// The receiver of the object itself in Java, Kotlin, JavaScript, TypeScript and Python, which a chain skips to reach the field it names.
const OBJECT_ITSELF_NAMES = new Set(["this", "self"]);

// A constant of a class is written in upper case in Java, Kotlin, TypeScript and Python, so it is no field that a constructor fills.
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

// A line that gives a value to a field of the object itself, as this.total = total; does, or self.total = total in Python.
const FIELD_ASSIGNMENT = /^\s*(?:this|self)\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?!=)\s*([\s\S]+)$/;

const RETURN_START = /^\s*return\b/;

const ASSIGNMENT_MARK = /=(?!=)/;

const FLOW_KINDS = Object.freeze({ LOCAL: "local", FIELD: "field", RETURN: "return", ARGUMENT: "argument" });

const CHAIN_MARKS = new Set([".", "?."]);

// The singular and the plural of 1 word are 1 word, so countResults keeps the word result.
const readWordStem = word => {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};

const listWordStems = name => splitNameWords(name).map(readWordStem);

// The words of the first name that the second name does not hold. A method name starts with its verb, which names the act and not the value, so the verb of a method is left out.
const listWordsNotIn = (name, otherName, isAMethod) => {
  const otherStems = new Set(listWordStems(otherName));
  const stems = listWordStems(name).slice(isAMethod ? 1 : 0);
  return [...new Set(stems.filter(stem => !otherStems.has(stem) && !GRAMMAR_WORDS.has(stem)))];
};

// The words a rename replaced: the old words it leaves out, where it also brings words of its own. A rename that only leaves words out, such as a shorter name of the same value, replaces no word, so the longer names around it still name the same thing.
const listReplacedWords = (oldName, newName, isAMethod) => (listWordsNotIn(newName, oldName, isAMethod).length ? listWordsNotIn(oldName, newName, isAMethod) : []);

const listKeptReplacedWords = (name, replacedWords) => {
  const stems = new Set(listWordStems(name));
  return replacedWords.filter(word => stems.has(word));
};

const readSimpleClassName = theClass => String(theClass.name || "").split(NESTED_TYPE_MARK).pop();

const isAConstructor = (theClass, method) => CONSTRUCTOR_NAMES.has(method.name) || method.name === readSimpleClassName(theClass);

const isAClassOfProduction = (model, theClass) => isAText(theClass.name) && isAText(theClass.file) && !model.isRemovedClass(theClass) && !isATestFileOfTheModel(model, theClass.file);

// The module of the zone order where its layout places the class, else the module the check of domain object copies reads from the folders, so a value is never followed across a module.
const readModuleOfTheZoneOrder = (zoneOrder, theClass) => (zoneOrder && zoneOrder.findModuleOfTheFolder(readFolderOfTheFile(theClass.file))) || readModuleOfTheClass(theClass);

const skipTheOpenedMarks = (tokens, openAt) => {
  let depth = 0;
  for (let at = openAt; at < tokens.length; at += 1) {
    if (isOpeningMark(tokens[at])) depth += 1;
    else if (isClosingMark(tokens[at])) depth -= 1;
    if (depth === 0) return at + 1;
  }
  return -1;
};

// The value of an expression that is 1 name or 1 chain of names and calls, such as order.total() or this.lines.size(): its first name, its last name and whether the last name is called. Any other expression, such as a sum, a condition, a literal or a new object, makes a value of its own, so it gives null.
const readChainValue = expressionText => {
  const tokens = readCodeTokens(expressionText).filter(token => token.kind !== TOKEN_KINDS.LINE_END);
  const names = [];
  let isACall = false;
  let at = 0;
  while (at < tokens.length) {
    const token = tokens[at];
    const expectsAName = at === 0 || CHAIN_MARKS.has(tokens[at - 1].text);
    if (expectsAName) {
      if (token.kind !== TOKEN_KINDS.NAME || token.text === "new") return null;
      names.push(token.text);
      isACall = false;
      at += 1;
      continue;
    }
    if (isTheMark(token, "(") && !isACall) {
      at = skipTheOpenedMarks(tokens, at);
      if (at < 0) return null;
      isACall = true;
      continue;
    }
    if (token.kind !== TOKEN_KINDS.MARK || !CHAIN_MARKS.has(token.text) || at === tokens.length - 1) return null;
    at += 1;
  }
  const chainNames = OBJECT_ITSELF_NAMES.has(names[0]) && names.length > 1 ? names.slice(1) : names;
  return chainNames.length ? { head: chainNames[0], tail: chainNames[chainNames.length - 1], isACall, nameCount: chainNames.length } : null;
};

const createFlow = (kind, value, place, details = {}) => ({ kind, value, ...place, ...details });

const readAssignedText = statementText => statementText.slice(ASSIGNMENT_MARK.exec(statementText).index + 1);

const listFlowsOfTheStatement = (statement, place) => {
  const flows = [];
  const fieldAssignment = FIELD_ASSIGNMENT.exec(statement.text);
  if (fieldAssignment) flows.push(createFlow(FLOW_KINDS.FIELD, readChainValue(fieldAssignment[2]), place, { name: fieldAssignment[1] }));
  else if (RETURN_START.test(statement.text)) flows.push(createFlow(FLOW_KINDS.RETURN, readChainValue(statement.text.replace(RETURN_START, "")), place));
  else if (statement.declarations.length === 1 && ASSIGNMENT_MARK.test(statement.text)) flows.push(createFlow(FLOW_KINDS.LOCAL, readChainValue(readAssignedText(statement.text)), place, { name: statement.declarations[0].name }));

  for (const call of statement.calls.filter(other => other.shape === "constructor")) {
    call.argumentTexts.forEach((argumentText, at) => flows.push(createFlow(FLOW_KINDS.ARGUMENT, readChainValue(argumentText), place, { typeName: call.className, at, count: call.argumentTexts.length })));
  }
  return flows.filter(flow => flow.value !== null);
};

const ENDS_WITH_ASSIGNMENT = /[^=!<>]=\s*$/;

// A statement split where its line ends with the = of an assignment, as a long declaration is wrapped, is joined again with the line of its value.
const joinWrappedAssignments = statements => {
  const joined = [];
  for (const statement of statements) {
    const before = joined[joined.length - 1];
    if (before && ENDS_WITH_ASSIGNMENT.test(before.text)) joined[joined.length - 1] = { ...before, text: `${before.text} ${statement.text}`, calls: [...before.calls, ...statement.calls] };
    else joined.push(statement);
  }
  return joined;
};

const readStatementsOfTheMethod = method => joinWrappedAssignments(readMethodBodyStatements(method));

// Each value that a body of a class of production gives on: to a local it declares, to a field of the object itself, as its return or as an argument of a constructor. A return counts only where the body has 1 return, because a return of 1 branch gives only a share of the value.
const listValueFlows = model => model.classes.filter(theClass => isAClassOfProduction(model, theClass)).flatMap(theClass => readList(theClass.methods)
  .filter(method => isAText(method.body))
  .flatMap(method => {
    const statements = readStatementsOfTheMethod(method);
    const hasOneReturn = statements.filter(statement => RETURN_START.test(statement.text)).length === 1;
    return statements.flatMap(statement => listFlowsOfTheStatement(statement, { theClass, method })).filter(flow => flow.kind !== FLOW_KINDS.RETURN || hasOneReturn);
  }));

const createRename = (model, theClass, member, oldName) => {
  const isAMethod = readList(theClass.methods).includes(member);
  const path = isAMethod ? model.getMethodPath(theClass, member) : `${model.getClassPath(theClass)}.fields[${readList(theClass.fields).indexOf(member)}]`;
  return { theClass, member, isAMethod, oldName, path, displayName: `${model.getClassDisplayName(theClass)}${isAMethod ? METHOD_MARK : NESTED_TYPE_MARK}${member.name}`, replacedWords: listReplacedWords(oldName, member.name, isAMethod) };
};

const readMemberName = displayName => displayName.slice(displayName.lastIndexOf(METHOD_MARK) + 1);

const findMemberOfTheDisplayName = (model, displayName) => {
  const theClass = model.findClass(displayName.slice(0, displayName.lastIndexOf(METHOD_MARK)));
  if (!theClass) return null;
  const member = [...readList(theClass.fields), ...readList(theClass.methods)].find(other => other.name === readMemberName(displayName));
  return member ? { theClass, member } : null;
};

const listRenamesOfTheRounds = (model, roundModels) => {
  const models = [...roundModels, model];
  return models.slice(1).flatMap((modelNow, at) => [...listRenamesBetweenRounds(models[at], modelNow)])
    .filter(([oldName, newName]) => oldName.includes(METHOD_MARK) && newName.includes(METHOD_MARK) && readMemberName(oldName) !== readMemberName(newName))
    .flatMap(([oldName, newName]) => {
      const found = findMemberOfTheDisplayName(model, newName);
      return found ? [{ ...found, oldName: readMemberName(oldName) }] : [];
    });
};

// The renames of a field or a method of a class of production: by its oldName, and between rounds, where the base never held the old name. A rename that replaces no word, such as one that only adds a word, leaves no old word behind.
const listRenames = (model, roundModels) => {
  const ownRenames = model.classes.filter(theClass => isAClassOfProduction(model, theClass))
    .flatMap(theClass => [...readList(theClass.fields), ...readList(theClass.methods)].filter(member => isAText(member.oldName) && member.oldName !== member.name).map(member => ({ theClass, member, oldName: member.oldName })));
  const renameOfKeyMap = new Map();
  for (const { theClass, member, oldName } of [...ownRenames, ...listRenamesOfTheRounds(model, roundModels)].filter(found => isAClassOfProduction(model, found.theClass))) {
    const key = `${model.getClassDisplayName(theClass)}${METHOD_MARK}${member.name}${METHOD_MARK}${oldName}`;
    if (!renameOfKeyMap.has(key)) renameOfKeyMap.set(key, createRename(model, theClass, member, oldName));
  }
  return [...renameOfKeyMap.values()].filter(rename => rename.replacedWords.length > 0);
};

// A value read from the renamed member: a call of the renamed method, a chain that starts at the renamed field inside its class, or a read of the field through another object; a bare name in another class is a local of its own.
const givesTheRenamedValue = (rename, flow) => {
  if (rename.isAMethod) return flow.value.isACall && flow.value.tail === rename.member.name;
  if (flow.theClass === rename.theClass && flow.value.head === rename.member.name) return true;
  return flow.value.nameCount > 1 && flow.value.tail === rename.member.name;
};

// The name that a constructor argument fills: the parameter of the constructor of the model that takes as many arguments, else the field at that place where the class lists as many fields outside its constants.
const findFilledName = (theClass, at, count) => {
  const constructor = readList(theClass.methods).find(method => isAConstructor(theClass, method) && readList(method.parameters).length === count);
  if (constructor) return readList(constructor.parameters)[at].name;
  const fields = readList(theClass.fields).filter(field => !CONSTANT_NAME.test(String(field.name)));
  return fields.length === count ? fields[at].name : "";
};

const describeTheMethod = flow => `${flow.theClass.name}${METHOD_MARK}${flow.method.name}`;

const createOtherName = (name, theClass, role) => ({ name, theClass, role });

// The names that take the renamed value on: the local that holds it, the field it is given to, the method that returns it, and the field or parameter of a class that a constructor argument fills with it.
const listNamesThatTakeTheValue = (model, rename, flows) => flows.filter(flow => givesTheRenamedValue(rename, flow)).flatMap(flow => {
  if (flow.kind === FLOW_KINDS.LOCAL) return [createOtherName(flow.name, flow.theClass, `the local of ${describeTheMethod(flow)} that holds it`)];
  if (flow.kind === FLOW_KINDS.FIELD) return [createOtherName(flow.name, flow.theClass, `the field ${flow.theClass.name}.${flow.name} that ${describeTheMethod(flow)} gives it to`)];
  if (flow.kind === FLOW_KINDS.RETURN) return flow.method === rename.member ? [] : [createOtherName(flow.method.name, flow.theClass, "the method that returns it")];

  const filledClass = model.findClassOfTheType(flow.typeName, flow.theClass);
  const filledName = filledClass ? findFilledName(filledClass, flow.at, flow.count) : "";
  return filledName ? [createOtherName(filledName, filledClass, `the name in ${filledClass.name} that ${describeTheMethod(flow)} fills with it`)] : [];
});

const isAMethodOfTheModule = (model, name, isInTheModule) => model.classes.some(theClass => isAClassOfProduction(model, theClass) && isInTheModule(theClass) && readList(theClass.methods).some(method => method.name === name));

// The names that give the renamed value: for a method, a method of the module whose call its body holds in a local or returns, which computes its value; for a field, the parameter a constructor of its class gives it from, and the name of each constructor argument that fills it.
const listNamesThatGiveTheValue = (model, rename, flows, isInTheModule) => {
  if (rename.isAMethod) {
    return flows.filter(flow => flow.method === rename.member && (flow.kind === FLOW_KINDS.LOCAL || flow.kind === FLOW_KINDS.RETURN) && flow.value.isACall && isAMethodOfTheModule(model, flow.value.tail, isInTheModule))
      .map(flow => createOtherName(flow.value.tail, flow.theClass, "the method that computes it"));
  }

  const parameterNames = flows.filter(flow => flow.theClass === rename.theClass && flow.kind === FLOW_KINDS.FIELD && flow.name === rename.member.name && isAConstructor(flow.theClass, flow.method) && !flow.value.isACall && flow.value.head === flow.value.tail)
    .filter(flow => readList(flow.method.parameters).some(parameter => parameter.name === flow.value.head))
    .map(flow => createOtherName(flow.value.head, flow.theClass, "the constructor parameter it is built from"));
  const argumentNames = flows.filter(flow => flow.kind === FLOW_KINDS.ARGUMENT && model.findClassOfTheType(flow.typeName, flow.theClass) === rename.theClass && findFilledName(rename.theClass, flow.at, flow.count) === rename.member.name)
    .map(flow => createOtherName(flow.value.tail, flow.theClass, `the ${flow.value.isACall ? "method" : "name"} that ${describeTheMethod(flow)} fills it from`));
  return [...parameterNames, ...argumentNames];
};

const describeThePartialRename = (rename, otherName, keptWords) => `${rename.displayName} renames ${rename.oldName}, and ${otherName.name}, ${otherName.role}, still holds ${keptWords.join(", ")} of the old name in the same module; a reader who meets 2 names for 1 value builds no model that holds both, so rename ${otherName.name} with it, or answer in 1 line why it names another value`;

// A field or a method that the design renames, while another name of the same module that takes its value on or gives its value still holds a word that the rename replaced: a local, a field, a parameter or a method on 1 direct flow that a body of the model shows. A module is the boundary where 2 names of 1 value may drift apart by design, so no flow is followed across it. A recheck case, because only the designer knows whether the other name names the same value.
export const findPartialRenameDefects = (model, zoneOrder = null, roundModels = []) => {
  const renames = listRenames(model, roundModels);
  if (!renames.length) return [];

  const flows = listValueFlows(model);
  const defects = [];
  const reportedSentences = new Set();
  for (const rename of renames) {
    const moduleOfTheRename = readModuleOfTheZoneOrder(zoneOrder, rename.theClass);
    const isInTheModule = theClass => readModuleOfTheZoneOrder(zoneOrder, theClass) === moduleOfTheRename;
    const flowsOfTheModule = flows.filter(flow => isInTheModule(flow.theClass));
    const otherNames = [...listNamesThatTakeTheValue(model, rename, flowsOfTheModule), ...listNamesThatGiveTheValue(model, rename, flowsOfTheModule, isInTheModule)];
    for (const otherName of otherNames.filter(other => other.name !== rename.member.name && isInTheModule(other.theClass))) {
      const keptWords = listKeptReplacedWords(otherName.name, rename.replacedWords);
      const sentence = describeThePartialRename(rename, otherName, keptWords);
      if (!keptWords.length || reportedSentences.has(sentence)) continue;

      reportedSentences.add(sentence);
      defects.push(createRecheckDefect(DEFECT_CODES.PARTIAL_RENAME, rename.path, sentence));
    }
  }
  return defects;
};
