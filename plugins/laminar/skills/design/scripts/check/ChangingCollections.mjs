import { DOES, KINDS, isATestFileOfTheModel, isAText, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { readMethodBodyOfNameMap } from "../written/KeptBehavior.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

const DOMAIN_ZONE = "domain";

const DOMAIN_OBJECT = "domain object";

// A refusal of a change: an if whose branch throws or raises, or a call of Kotlin, Guava or Spring that fails where its test is false, such as require(test) or checkArgument(test).
const REFUSAL = /\bif\b[\s\S]*\b(?:throw|raise)\b|\b(?:require|check|checkArgument|checkState|Assert\.isTrue)\s*[({]/;

// An interface, an enum and a record hold no field that a method changes, so a class of any other kind word may hold a changing collection.
const KIND_WORD_WITHOUT_CHANGING_FIELDS = /\b(?:interface|enum|record)\b/;

// A constant of a class is written in upper case in Java, Kotlin, TypeScript and Python, so its name marks it where the model has no mark of its own.
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

// The collections of Java, Kotlin, TypeScript and Python, read by the head of the type.
const COLLECTION_TYPE_NAMES = new Set([
  "Collection", "List", "ArrayList", "LinkedList", "Set", "HashSet", "LinkedHashSet", "TreeSet", "SortedSet", "NavigableSet", "EnumSet",
  "Map", "HashMap", "LinkedHashMap", "TreeMap", "SortedMap", "NavigableMap", "ConcurrentMap", "ConcurrentHashMap", "EnumMap",
  "Queue", "Deque", "ArrayDeque", "MutableList", "MutableSet", "MutableMap", "Array", "list", "dict", "set", "defaultdict", "deque",
]);

// The collections whose type itself says that their content changes, because each is a type of the language that a caller adds to.
const CHANGING_COLLECTION_TYPE_NAMES = new Set([
  "ArrayList", "LinkedList", "HashSet", "LinkedHashSet", "TreeSet", "HashMap", "LinkedHashMap", "TreeMap", "ConcurrentHashMap", "EnumMap",
  "ArrayDeque", "MutableList", "MutableSet", "MutableMap", "defaultdict",
]);

const ARRAY_TYPE = /\[\]\s*$/;

// The methods that add to, remove from or empty a collection in Java, Kotlin, TypeScript and Python.
const CHANGING_METHOD_NAMES = "add|addAll|addFirst|addLast|put|putAll|putIfAbsent|compute|computeIfAbsent|computeIfPresent|merge|push|unshift|append|extend|insert|offer|set|setdefault|update|remove|removeIf|clear|delete|pop|poll";

// An empty collection made with no argument: new HashMap<>() of Java, new Map() of TypeScript, mutableListOf() of Kotlin, dict() of Python, and the literals [] and {}.
const EMPTY_COLLECTION = String.raw`(?:new\s+[\w.]+\s*(?:<[^<>]*>)?\s*\(\s*\)|\[\s*\]|\{\s*\}|(?:mutable\w*Of|hashMapOf|hashSetOf|arrayListOf|linkedMapOf|dict|list|set|deque)\s*\(\s*\))`;

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "init"]);

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// The field as a body names it: after this. or self., or alone where no other object comes before it.
const readFieldPattern = field => String.raw`(?:(?:this|self)\.|(?<![\w$.]))${escapeForAPattern(String(field.name))}`;

const isACollection = field => {
  const typeText = String(field.type || "").trim();
  return ARRAY_TYPE.test(typeText.split(",")[0]) || COLLECTION_TYPE_NAMES.has(readHeadTypeName(typeText));
};

const readSimpleName = theClass => String(theClass.name || "").split(".").pop();

const isAConstructor = (theClass, method) => method.name === readSimpleName(theClass) || CONSTRUCTOR_NAMES.has(method.name);

const listMethodsWithABody = theClass => readList(theClass.methods).filter(method => typeof method.body === "string" && method.body.trim() !== "");

const isMovedOrRenamed = (model, theClass) => model.getKindOfClass(theClass) === KINDS.MOVED || isAText(theClass.oldName);

// A moved or renamed class gives the model no body for the methods it keeps, so their bodies are read from its file in the current tree; a method the model gives a body for, renames or removes is read from the model.
const listMethodsOfTheTree = (model, theClass, currentTree) => {
  if (!currentTree || !isAText(theClass.file) || !isMovedOrRenamed(model, theClass)) return [];

  const text = currentTree.readFileText(readTreeFileOfTheClass(model, theClass));
  if (!isAText(text)) return [];

  const namesOfTheModel = new Set([...readList(theClass.methods).flatMap(method => [method.name, method.oldName]), ...readList(theClass.removed)].filter(isAText));
  return [...readMethodBodyOfNameMap(text)].filter(([name]) => !namesOfTheModel.has(name)).map(([name, body]) => ({ name, body }));
};

const listMethodsOfTheClass = (model, theClass, currentTree) => [...listMethodsWithABody(theClass), ...listMethodsOfTheTree(model, theClass, currentTree)];

const isAComputingClassOfTheDomain = (model, theClass) => model.isChangedClass(theClass)
  && theClass.zone === DOMAIN_ZONE
  && !isATestFileOfTheModel(model, theClass.file || "")
  && !KIND_WORD_WITHOUT_CHANGING_FIELDS.test(String(theClass.kindWord || ""))
  && (theClass.does === undefined || theClass.does === DOES.COMPUTES);

const listChangingMethods = (theClass, field, methods) => {
  const fieldPattern = readFieldPattern(field);
  const changingCall = new RegExp(String.raw`${fieldPattern}\s*\.\s*(?:${CHANGING_METHOD_NAMES})\s*\(`);
  const keyedWrite = new RegExp(String.raw`${fieldPattern}\s*\[[^\]]+\]\s*=(?!=)`);
  return methods
    .filter(method => !isAConstructor(theClass, method))
    .filter(method => changingCall.test(method.body) || keyedWrite.test(method.body));
};

const findChangingMethod = (theClass, field, methods) => listChangingMethods(theClass, field, methods)[0] || null;

// A domain object whose method refuses a change of the collection by a rule protects a state that the business changes, so its collection is no state that a call has seen.
const refusesAChangeOfTheField = (theClass, field, methods) => theClass.represents === DOMAIN_OBJECT
  && listChangingMethods(theClass, field, methods).some(method => REFUSAL.test(method.body));

const findEmptyCreatingMethod = (field, methods) => {
  const emptyCreation = new RegExp(String.raw`${readFieldPattern(field)}\s*=\s*${EMPTY_COLLECTION}`);
  return methods.find(method => emptyCreation.test(method.body)) || null;
};

// How the model shows that the content of the collection changes: by its type, by a method other than a constructor that changes it, or by a body that makes it empty; null where the model shows none.
const describeTheChange = (theClass, field, methods) => {
  if (CHANGING_COLLECTION_TYPE_NAMES.has(readHeadTypeName(field.type))) return `its type ${readHeadTypeName(field.type)} is a collection that changes`;

  const changingMethod = findChangingMethod(theClass, field, methods);
  if (changingMethod) return `${changingMethod.name} changes its content`;

  const emptyCreatingMethod = findEmptyCreatingMethod(field, methods);
  return emptyCreatingMethod ? `${emptyCreatingMethod.name} makes it empty, to be filled later` : null;
};

const findChangingCollectionDefect = (model, theClass, currentTree) => {
  const methods = listMethodsOfTheClass(model, theClass, currentTree);
  for (const field of readList(theClass.fields)) {
    if (CONSTANT_NAME.test(String(field.name || "")) || !isACollection(field) || refusesAChangeOfTheField(theClass, field, methods)) continue;

    const change = describeTheChange(theClass, field, methods);
    if (change) {
      return createRecheckDefect(
        DEFECT_CODES.COMPUTATION_HOLDS_A_CHANGING_COLLECTION,
        model.getClassPath(theClass),
        `${theClass.name} is a ${model.getKindOfClass(theClass)} computing class of the domain zone whose field ${field.name} holds a changing collection: ${change}, so the same inputs can give other outputs; keep what a call has seen in a parameter or a local of that call (designing.md §3), or answer under scriptCases with why the collection is filled once and then only read`,
      );
    }
  }
  return null;
};

// A created, moved or modified class of the domain zone that computes and holds a collection whose content the model shows changing keeps state between calls, so the same inputs may give other outputs, unless it is a domain object that refuses a change of that collection by a rule. It is a recheck case, because the model gives no final or immutable mark on a field, and a collection filled once may still be read as a value.
export const findChangingCollectionDefects = (model, currentTree = null) => model.classes
  .filter(theClass => isAComputingClassOfTheDomain(model, theClass))
  .map(theClass => findChangingCollectionDefect(model, theClass, currentTree))
  .filter(defect => defect !== null);
