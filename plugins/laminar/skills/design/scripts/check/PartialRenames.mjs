import { splitNameWords } from "../../../review/scripts/code/index.mjs";
import { isATestFileOfTheModel, isAText, readFolderOfTheFile, readList } from "../model/DesignModel.mjs";
import { listRenamesBetweenRounds } from "../round/RoundRenames.mjs";
import { BODY_NAME_KINDS, declaresOneLocalWithAValue, listBodyNameRenames, readAssignedText, readStatementsOfTheMethod } from "./BodyNameRenames.mjs";
import { TOKEN_KINDS, isClosingMark, isOpeningMark, isTheMark, readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readModuleOfTheClass } from "./DomainObjectCopies.mjs";

const METHOD_MARK = "#";

const NESTED_TYPE_MARK = ".";

// The words that join the words of a name in every language, as in retryAndRefuse, countByStatus or splitIntoBatches; they name no value, so a name that keeps one keeps nothing of the old name.
const GRAMMAR_WORDS = new Set(["and", "or", "of", "by", "to", "into", "with", "for", "from", "in", "on", "at", "as", "per", "the", "a", "an"]);

// The words that start the name of a yes-or-no value in every language, as isPaid, hasDiscount, canShip or shouldNotify; as the first word they name the question and not the value.
const PREDICATE_WORDS = new Set(["is", "has", "can", "should"]);

// The constructor of JavaScript, TypeScript and Python has a fixed name, and that of Java and Kotlin takes the name of its class.
const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__"]);

// The receiver of the object itself in Java, Kotlin, JavaScript, TypeScript and Python, which a chain skips to reach the field it names.
const OBJECT_ITSELF_NAMES = new Set(["this", "self"]);

// A constant of a class is written in upper case in Java, Kotlin, TypeScript and Python, so it is no field that a constructor fills.
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

// A line that gives a value to a field of the object itself, as this.total = total; does, or self.total = total in Python.
const FIELD_ASSIGNMENT = /^\s*(?:this|self)\s*\.\s*([A-Za-z_$][\w$]*)\s*=(?!=)\s*([\s\S]+)$/;

const RETURN_START = /^\s*return\b/;

const FLOW_KINDS = Object.freeze({ LOCAL: "local", FIELD: "field", RETURN: "return", ARGUMENT: "argument", CALL_ARGUMENT: "call argument" });

// A field or a method passes its value on as a local, a field, a return or a constructor argument; a local or a parameter is a name of 1 body, so only the field, the constructor argument and the call argument it fills take its value into a name of its own.
const TAKING_FLOW_KINDS_OF_A_MEMBER = new Set([FLOW_KINDS.LOCAL, FLOW_KINDS.FIELD, FLOW_KINDS.RETURN, FLOW_KINDS.ARGUMENT]);

const TAKING_FLOW_KINDS_OF_A_BODY_NAME = new Set([FLOW_KINDS.FIELD, FLOW_KINDS.ARGUMENT, FLOW_KINDS.CALL_ARGUMENT]);

const CHAIN_MARKS = new Set([".", "?."]);

// The singular and the plural of 1 word are 1 word, so countResults keeps the word result.
const readWordStem = word => {
  if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
  return word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word;
};

const listWordStems = name => splitNameWords(name).map(readWordStem);

// The stems of the words of a name that name its value. A method name starts with its verb, which names the act and not the value, and a name that starts with is, has, can or should, as isPaid, hasDiscount, canShip or shouldNotify, starts with the question it answers and not with its value, so that first word is left out, and so are the words that only join other words.
export const listValueWordStems = (name, isAMethod) => {
  const words = splitNameWords(name);
  const valueWords = words.length > 1 && (isAMethod || PREDICATE_WORDS.has(words[0])) ? words.slice(1) : words;
  return valueWords.map(readWordStem).filter(stem => !GRAMMAR_WORDS.has(stem));
};

// The words of the first name that name its value and that the second name does not hold.
const listWordsNotIn = (name, otherName, isAMethod) => {
  const otherStems = new Set(listWordStems(otherName));
  return [...new Set(listValueWordStems(name, isAMethod).filter(stem => !otherStems.has(stem)))];
};

// The words a rename replaced: the old words it leaves out, where it also brings words of its own. A rename that only leaves words out, such as a shorter name of the same value, replaces no word, so the longer names around it still name the same thing.
const listReplacedWords = (oldName, newName, isAMethod) => (listWordsNotIn(newName, oldName, isAMethod).length ? listWordsNotIn(oldName, newName, isAMethod) : []);

const listKeptReplacedWords = (name, replacedWords) => {
  const stems = new Set(listWordStems(name));
  return replacedWords.filter(word => stems.has(word));
};

const listValueStems = name => [...new Set(listValueWordStems(name, false))];

// A local renamed only by added words, as expectedCount to expectedWithAddedCount, names a value that its body computes otherwise, so a name equal to the old name keeps all of it; a name of a body that replaced words keeps those it still holds.
const listKeptWordsOfABodyName = (rename, name) => {
  if (rename.replacedWords.length) return listKeptReplacedWords(name, rename.replacedWords);
  if (!rename.isALocalWithAddedWords) return [];

  const oldStems = listValueStems(rename.oldName);
  const stems = listValueStems(name);
  return stems.length === oldStems.length && oldStems.every(stem => stems.includes(stem)) ? oldStems : [];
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

const createArgumentFlow = (call, argumentText, at, place) => (call.shape === "constructor"
  ? createFlow(FLOW_KINDS.ARGUMENT, readChainValue(argumentText), place, { typeName: call.className, at, count: call.argumentTexts.length })
  : createFlow(FLOW_KINDS.CALL_ARGUMENT, readChainValue(argumentText), place, { call, at, count: call.argumentTexts.length }));

const listFlowsOfTheStatement = (statement, place) => {
  const flows = [];
  const fieldAssignment = FIELD_ASSIGNMENT.exec(statement.text);
  if (fieldAssignment) flows.push(createFlow(FLOW_KINDS.FIELD, readChainValue(fieldAssignment[2]), place, { name: fieldAssignment[1] }));
  else if (RETURN_START.test(statement.text)) flows.push(createFlow(FLOW_KINDS.RETURN, readChainValue(statement.text.replace(RETURN_START, "")), place));
  else if (declaresOneLocalWithAValue(statement)) flows.push(createFlow(FLOW_KINDS.LOCAL, readChainValue(readAssignedText(statement.text)), place, { name: statement.declarations[0].name }));

  for (const call of statement.calls) {
    call.argumentTexts.forEach((argumentText, at) => flows.push(createArgumentFlow(call, argumentText, at, place)));
  }
  return flows.filter(flow => flow.value !== null);
};

// Each value that a body of a class of production gives on: to a local it declares, to a field of the object itself, as its return, or as an argument of a constructor or of a method call. A return counts only where the body has 1 return, because a return of 1 branch gives only a share of the value.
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
  return { theClass, member, name: member.name, isAMethod, isABodyName: false, oldName, path, displayName: `${model.getClassDisplayName(theClass)}${isAMethod ? METHOD_MARK : NESTED_TYPE_MARK}${member.name}`, replacedWords: listReplacedWords(oldName, member.name, isAMethod) };
};

const createBodyNameRename = (model, { theClass, method, kind, oldName, name, at }) => ({
  theClass,
  method,
  kind,
  name,
  at,
  isAMethod: false,
  isABodyName: true,
  oldName,
  path: model.getMethodPath(theClass, method),
  displayName: `the ${kind} ${name} of ${model.getMethodDisplayName(theClass, method)}`,
  replacedWords: listReplacedWords(oldName, name, false),
  isALocalWithAddedWords: kind === BODY_NAME_KINDS.LOCAL && listWordsNotIn(name, oldName, false).length > 0,
});

// The renames of a local or a parameter of a method of a class of production against its declaration in the current tree: each that replaces a word, and a local that only adds words, because the body computes that local and an added word says its value changed, while a parameter takes the value of its caller and an added word only narrows it to the method.
const listRenamesOfTheBodies = (model, currentTree) => listBodyNameRenames(model, currentTree, theClass => isAClassOfProduction(model, theClass))
  .map(found => createBodyNameRename(model, found))
  .filter(rename => rename.replacedWords.length > 0 || rename.isALocalWithAddedWords);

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

const isTheBareName = (flow, name) => flow.value.nameCount === 1 && !flow.value.isACall && flow.value.head === name;

// A value read from the renamed name: a call of the renamed method, a chain that starts at the renamed field inside its class, a read of the field through another object, or the renamed local or parameter alone inside its own method; a bare name in another class is a local of its own.
const givesTheRenamedValue = (rename, flow) => {
  if (rename.isABodyName) return flow.theClass === rename.theClass && flow.method === rename.method && isTheBareName(flow, rename.name);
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

// The method that a call argument goes to: a method of the class of the calling body for a call of its own, else the 1 method of a class of the module with that name and as many parameters.
const findCalledMethod = (model, flow, isInTheModule) => {
  const takesTheArguments = method => method.name === flow.call.memberName && readList(method.parameters).length === flow.count;
  if (flow.call.shape === "own") {
    const method = readList(flow.theClass.methods).find(takesTheArguments);
    return method ? { theClass: flow.theClass, method } : null;
  }

  const found = model.classes.filter(theClass => isAClassOfProduction(model, theClass) && isInTheModule(theClass))
    .flatMap(theClass => readList(theClass.methods).filter(takesTheArguments).map(method => ({ theClass, method })));
  return found.length === 1 ? found[0] : null;
};

// The names that take the renamed value on: the local that holds it, the field it is given to, the method that returns it, the field or parameter of a class that a constructor argument fills with it, and the parameter of a method that a call argument fills with it.
const listNamesThatTakeTheValue = (model, rename, flows, isInTheModule) => flows.filter(flow => givesTheRenamedValue(rename, flow) && (rename.isABodyName ? TAKING_FLOW_KINDS_OF_A_BODY_NAME : TAKING_FLOW_KINDS_OF_A_MEMBER).has(flow.kind)).flatMap(flow => {
  if (flow.kind === FLOW_KINDS.LOCAL) return [createOtherName(flow.name, flow.theClass, `the local of ${describeTheMethod(flow)} that holds it`)];
  if (flow.kind === FLOW_KINDS.FIELD) return [createOtherName(flow.name, flow.theClass, `the field ${flow.theClass.name}.${flow.name} that ${describeTheMethod(flow)} gives it to`)];
  if (flow.kind === FLOW_KINDS.RETURN) return flow.method === rename.member ? [] : [createOtherName(flow.method.name, flow.theClass, "the method that returns it")];
  if (flow.kind === FLOW_KINDS.CALL_ARGUMENT) {
    const called = findCalledMethod(model, flow, isInTheModule);
    return called ? [createOtherName(readList(called.method.parameters)[flow.at].name, called.theClass, `the parameter of ${called.theClass.name}${METHOD_MARK}${called.method.name} that ${describeTheMethod(flow)} fills with it`)] : [];
  }

  const filledClass = model.findClassOfTheType(flow.typeName, flow.theClass);
  const filledName = filledClass ? findFilledName(filledClass, flow.at, flow.count) : "";
  return filledName ? [createOtherName(filledName, filledClass, `the name in ${filledClass.name} that ${describeTheMethod(flow)} fills with it`)] : [];
});

const isAMethodOfTheModule = (model, name, isInTheModule) => model.classes.some(theClass => isAClassOfProduction(model, theClass) && isInTheModule(theClass) && readList(theClass.methods).some(method => method.name === name));

const isTheRenamedParameter = (rename, called) => called !== null && called.theClass === rename.theClass && called.method === rename.method;

// The names that fill a renamed parameter: each name alone that a call of its method, or of its constructor, gives at its place.
const listNamesThatFillTheParameter = (model, rename, flows, isInTheModule) => flows.filter(flow => flow.at === rename.at && flow.value.nameCount === 1 && !flow.value.isACall)
  .filter(flow => (flow.kind === FLOW_KINDS.CALL_ARGUMENT && isTheRenamedParameter(rename, findCalledMethod(model, flow, isInTheModule)))
    || (flow.kind === FLOW_KINDS.ARGUMENT && isAConstructor(rename.theClass, rename.method) && model.findClassOfTheType(flow.typeName, flow.theClass) === rename.theClass && readList(rename.method.parameters).length === flow.count))
  .map(flow => createOtherName(flow.value.head, flow.theClass, `the name that ${describeTheMethod(flow)} fills it from`));

// The names that give the renamed value: for a method, a method of the module whose call its body holds in a local or returns, which computes its value; for a field, the parameter a constructor of its class gives it from, and the name of each constructor argument that fills it; for a parameter, each name that a call fills it from; a local is filled inside its own body, so no other name gives it.
const listNamesThatGiveTheValue = (model, rename, flows, isInTheModule) => {
  if (rename.kind === BODY_NAME_KINDS.PARAMETER) return listNamesThatFillTheParameter(model, rename, flows, isInTheModule);
  if (rename.isABodyName) return [];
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

const describeThePartialRename = (rename, otherName, keptWords) => `${rename.displayName} renames ${rename.oldName}, and ${otherName.name}, ${otherName.role}, still holds ${keptWords.join(", ")} of the old name in the same module; a reader who meets 2 names for 1 value builds no model that holds both, so rename ${otherName.name} with it, or keep the old name ${rename.oldName} in ${rename.displayName}, or answer in 1 line why it names another value`;

const listKeptWords = (rename, name) => (rename.isABodyName ? listKeptWordsOfABodyName(rename, name) : listKeptReplacedWords(name, rename.replacedWords));

// A field, a method, or with a current tree a local or a parameter of a method, that the design renames, while another name of the same module that takes its value on or gives its value still holds a word that the rename replaced: a local, a field, a parameter or a method on 1 direct flow that a body of the model shows. A module is the boundary where 2 names of 1 value may drift apart by design, so no flow is followed across it. A recheck case, because only the designer knows whether the other name names the same value.
export const findPartialRenameDefects = (model, zoneOrder = null, roundModels = [], currentTree = null) => {
  const renames = [...listRenames(model, roundModels), ...listRenamesOfTheBodies(model, currentTree)];
  if (!renames.length) return [];

  const flows = listValueFlows(model);
  const defects = [];
  const reportedSentences = new Set();
  for (const rename of renames) {
    const moduleOfTheRename = readModuleOfTheZoneOrder(zoneOrder, rename.theClass);
    const isInTheModule = theClass => readModuleOfTheZoneOrder(zoneOrder, theClass) === moduleOfTheRename;
    const flowsOfTheModule = flows.filter(flow => isInTheModule(flow.theClass));
    const otherNames = [...listNamesThatTakeTheValue(model, rename, flowsOfTheModule, isInTheModule), ...listNamesThatGiveTheValue(model, rename, flowsOfTheModule, isInTheModule)];
    for (const otherName of otherNames.filter(other => other.name !== rename.name && isInTheModule(other.theClass))) {
      const keptWords = listKeptWords(rename, otherName.name);
      const sentence = describeThePartialRename(rename, otherName, keptWords);
      if (!keptWords.length || reportedSentences.has(sentence)) continue;

      reportedSentences.add(sentence);
      defects.push(createRecheckDefect(DEFECT_CODES.PARTIAL_RENAME, rename.path, sentence));
    }
  }
  return defects;
};
