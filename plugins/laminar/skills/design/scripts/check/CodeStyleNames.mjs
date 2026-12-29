import { isUpperSnakeName, splitNameWords } from "../../../review/scripts/code/index.mjs";
import { NAMES_A_LANGUAGE_FIXES, RELATING_WORD_POSITIONS, findTheRelatingWord } from "../../../review/scripts/review/judges/settled/ScriptSettledForms.mjs";
import { KINDS, OVERRIDE_KINDS, isAnInterface, isATestFileOfTheModel, isAText, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { MEMBER_LANGUAGES, readClassDeclaration, readMemberLanguage } from "./ClassDeclaration.mjs";
import { NAME_STATES, findTheNameState } from "./CollectionNames.mjs";
import { DEFECT_CODES, createDefect, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { isAJvmFile, usesSpring } from "./RegistryNames.mjs";

// The sections of the skill code-style that hold the rules, as an object of decisions.conventions.overrides names them.
const RULE_IDS = Object.freeze({
  RELATING_WORD: "naming.md §3",
  NEGATIVE_CHECK: "naming.md §10",
  STORAGE_VERB: "spring.md §10",
  BOOLEAN_OF_A_CATEGORY: "classes.md §6",
  BASE_CLASS: "classes.md §12",
  STATIC_FUNCTIONS_NAME: "java.md §9",
});

const CODE_STYLE_PREFIX = /^code-style\s+/;

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "init"]);

// The set-up and tear-down hooks that a test framework names and calls, as the review reads them in JUnit, unittest, PHPUnit and XCTest: the framework fixes the name in every stack that has such a hook.
const NAMES_A_TEST_FRAMEWORK_FIXES = new Set([
  "setUp", "tearDown", "setUpClass", "tearDownClass", "setUpModule", "tearDownModule", "asyncSetUp", "asyncTearDown",
  "setUpBeforeClass", "tearDownAfterClass", "setUpWithError", "tearDownWithError",
]);

// The words that open a test name in the test frameworks of every stack, as the check of a test name reads them.
const TEST_OPENING_WORDS = new Set(["test", "should", "it"]);

// The prefixes of a check that answers yes or no, and the words that negate what follows them: in every language, is not, has no or can never states the condition in the negative form.
const CHECK_PREFIXES = new Set(["is", "has", "can", "should", "does", "are", "was", "contains"]);

const NEGATING_WORDS = new Set(["not", "no", "never"]);

// The boolean types of each language: Java and Kotlin, TypeScript and Python.
const BOOLEAN_TYPES = new Set(["boolean", "Boolean", "bool"]);

// The verb of Spring Data that only stores an item (spring.md, section 10); find is left out, because it also looks up values already in memory, and delete, because the api takes it where the business has no word of its own.
const STORAGE_VERBS = new Set(["save"]);

const API_ZONE = "api";

const API_FOLDER = /(?:^|\/)api\//;

const ENUM_KIND_WORD = "enum";

const KINDS_THAT_WRITE_EVERY_NAME = new Set([KINDS.CREATED, KINDS.MOVED]);

const NAME_IN_A_SUPERTYPE = Object.freeze({ DECLARED: "declared", OUTSIDE_THE_MODEL: "outside the model", NONE: "none" });

const ACCESSOR_PREFIXES = ["get", "is"];

const BUILDER_WORD = "builder";

const CLASS_KIND_WORD = "class";

// The last word of the name of a Java class of static functions, by code-style java.md section 9.
const STATIC_FUNCTIONS_WORD = "Utils";

const readSimpleName = theClass => String(theClass.name || "").split(".").pop();

const capitalizeTheFirstLetter = name => name.charAt(0).toUpperCase() + name.slice(1);

export const listOverriddenRuleIds = model => new Set(readList(model.decisions.conventions?.overrides)
  .filter(override => override.kind === OVERRIDE_KINDS.OVERRIDE)
  .map(override => String(override.codeStyle || "").trim().replace(CODE_STYLE_PREFIX, "").replace(/\s+/g, " ")));

const listTestNamesOfTheFile = (model, file) => [...readList(model.decisions.tests?.integration), ...readList(model.decisions.tests?.unit)]
  .filter(tests => tests.file === file)
  .flatMap(tests => readList(tests.tests));

const isATestMethod = (model, theClass, method, words) => isATestFileOfTheModel(model, theClass.file)
  && (TEST_OPENING_WORDS.has(words[0]) || listTestNamesOfTheFile(model, theClass.file).includes(method.name));

const isAReadOfItsOwnField = (theClass, method) => !readList(method.parameters).length && readList(theClass.fields)
  .some(field => [field.name, ...ACCESSOR_PREFIXES.map(prefix => `${prefix}${capitalizeTheFirstLetter(String(field.name || ""))}`)].includes(method.name));

const isABuilderStepOrStart = (theClass, words) => readSimpleName(theClass).toLowerCase().endsWith(BUILDER_WORD) || words[words.length - 1] === BUILDER_WORD;

const isNamedByTheLanguageOrAFramework = (model, theClass, method) => NAMES_A_LANGUAGE_FIXES.has(method.name)
  || (NAMES_A_TEST_FRAMEWORK_FIXES.has(method.name) && isATestFileOfTheModel(model, theClass.file))
  || CONSTRUCTOR_NAMES.has(method.name)
  || method.name === readSimpleName(theClass);

const listSupertypeNames = theClass => [...readList(theClass.extends), ...readList(theClass.implements)].map(readHeadTypeName).filter(Boolean);

const declaresTheMethod = (supertype, method) => readList(supertype.methods).some(supertypeMethod => supertypeMethod.name === method.name);

// Where a supertype of the model declares the name, that type holds it and the check reads it there; where a supertype is no class of the model, such as a type of a library, the name may be fixed by it.
const findTheNameInASupertype = (model, theClass, method) => {
  const supertypes = listSupertypeNames(theClass).map(supertypeName => model.findClass(supertypeName));
  if (supertypes.some(supertype => supertype !== null && declaresTheMethod(supertype, method))) return NAME_IN_A_SUPERTYPE.DECLARED;
  return supertypes.some(supertype => supertype === null) ? NAME_IN_A_SUPERTYPE.OUTSIDE_THE_MODEL : NAME_IN_A_SUPERTYPE.NONE;
};

const describeTheRelatingWord = relating => (relating.position === RELATING_WORD_POSITIONS.FIRST
  ? `starts with the relating word ${relating.word}, which relates instead of acting; start it with a verb that states the work the method does`
  : `ends in the relating word ${relating.word}; choose a verb that takes the input with no preposition before it, such as fits, holds or registers, or, where no such verb states the work, drop the preposition where the verb still reads with the input`);

// The relating word of a method name, or null where the name holds none or a test form, a builder or a read of its own field fixes it.
const findTheBrokenRelatingWordRule = (model, theClass, method, words) => {
  const relating = findTheRelatingWord(words);
  if (!relating || isATestMethod(model, theClass, method, words) || isABuilderStepOrStart(theClass, words) || isAReadOfItsOwnField(theClass, method)) return null;
  return { ruleId: RULE_IDS.RELATING_WORD, says: describeTheRelatingWord(relating) };
};

const isABoolean = type => BOOLEAN_TYPES.has(String(type || "").trim());

// A check that answers yes or no and whose second name word negates it, such as has no queued batch, in place of the positive form, such as has a queued batch.
const findTheBrokenNegativeCheckRule = (method, words) => {
  if (!CHECK_PREFIXES.has(words[0]) || !NEGATING_WORDS.has(words[1]) || (isAText(method.returns) && !isABoolean(method.returns))) return null;
  return { ruleId: RULE_IDS.NEGATIVE_CHECK, says: `names its condition in the negative form, ${words[0]} ${words[1]}; name the check for what its condition looks for, in the positive form, and let the caller negate it` };
};

const isInTheApiZone = theClass => theClass.zone === API_ZONE || API_FOLDER.test(String(theClass.file || ""));

// In a design that uses Spring, an operation of the api starts with the verb of the business action, never with a verb of storage.
const findTheBrokenStorageVerbRule = (model, theClass, words) => {
  if (!STORAGE_VERBS.has(words[0]) || !isInTheApiZone(theClass) || !isAJvmFile(theClass.file) || !usesSpring(model)) return null;
  return { ruleId: RULE_IDS.STORAGE_VERB, says: `is an operation of the api and starts with the storage verb ${words[0]}; name it with the verb of the business action, such as create or update, and keep the storage verbs for the storage interface of the spi` };
};

const findTheBrokenRuleOfTheName = (model, theClass, method) => {
  const words = splitNameWords(method.name);
  return findTheBrokenRelatingWordRule(model, theClass, method, words)
    || findTheBrokenNegativeCheckRule(method, words)
    || findTheBrokenStorageVerbRule(model, theClass, words);
};

const describeTheMethod = (displayName, broken) => `${displayName} ${broken.says}, by code-style ${broken.ruleId}; the rule holds for every method name of the model, a test substitute and a test helper included`;

const createTheMethodDefect = (model, theClass, method, broken, currentTree) => {
  const nameInASupertype = findTheNameInASupertype(model, theClass, method);
  if (nameInASupertype === NAME_IN_A_SUPERTYPE.DECLARED) return null;

  const nameState = findTheNameState(model, theClass, method, currentTree);
  if (nameState === NAME_STATES.KEPT) return null;

  const sentence = describeTheMethod(model.getMethodDisplayName(theClass, method), broken);
  const methodPath = `${model.getMethodPath(theClass, method)}.name`;
  if (nameState === NAME_STATES.UNKNOWN) return createRecheckDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, methodPath, `${sentence}; the name may stand in the current code, which the check did not read`);
  if (nameInASupertype === NAME_IN_A_SUPERTYPE.OUTSIDE_THE_MODEL) return createRecheckDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, methodPath, `${sentence}; the name may be fixed by a supertype that is no class of the model, which the check did not read`);
  return createDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, methodPath, sentence);
};

const listMethodDefects = (model, theClass, overriddenRuleIds, currentTree) => readList(theClass.methods)
  .filter(method => !isMarkedUnchanged(method) && isAText(method.name) && !isNamedByTheLanguageOrAFramework(model, theClass, method))
  .map(method => ({ method, broken: findTheBrokenRuleOfTheName(model, theClass, method) }))
  .filter(({ broken }) => broken && !overriddenRuleIds.has(broken.ruleId))
  .map(({ method, broken }) => createTheMethodDefect(model, theClass, method, broken, currentTree))
  .filter(Boolean);

const writesTheClass = (model, theClass) => KINDS_THAT_WRITE_EVERY_NAME.has(model.getKindOfClass(theClass));

// A boolean field of an enum that the change writes gives each value of 1 category a second category of 2 values; a recheck case, because only the designer knows whether the boolean names 1 value of a category or a fact of the value.
const listBooleanFieldDefects = (model, theClass) => {
  if (theClass.kindWord !== ENUM_KIND_WORD || !writesTheClass(model, theClass)) return [];
  return readList(theClass.fields)
    .filter(field => isABoolean(field.type))
    .map(field => createRecheckDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, model.getClassPath(theClass), `${theClass.name}.${field.name} is a boolean field of an enum; where its name names 1 value of a category, give the category 1 closed set of named values, by code-style ${RULE_IDS.BOOLEAN_OF_A_CATEGORY}`));
};

const listWrittenBaseClasses = (model, theClass) => readList(theClass.extends)
  .map(supertypeName => model.findClass(readHeadTypeName(supertypeName)))
  .filter(supertype => supertype !== null && !isAnInterface(supertype) && writesTheClass(model, supertype));

// A class of a changed file that extends a class the change creates or moves, which is no interface, takes a base class of the change; a recheck case, because 1 abstract base for the variants of 1 shape is allowed.
const listBaseClassDefects = (model, theClass) => listWrittenBaseClasses(model, theClass)
    .map(supertype => createRecheckDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, model.getClassPath(theClass), `${theClass.name} extends ${supertype.name}, a class the change creates; give the behavior through a field of another type, or answer under scriptCases that ${supertype.name} is 1 abstract base for the variants of 1 shape that extends no class of the project, with only final subclasses that override no concrete method, by code-style ${RULE_IDS.BASE_CLASS}`));

const isAConstructor = (theClass, method) => CONSTRUCTOR_NAMES.has(method.name) || method.name === readSimpleName(theClass);

// A class, no enum, record or interface, with at least 1 method besides its constructor, every such method static, and every field a constant, which the model names in upper snake case as the prepare command reads it.
export const isAClassOfStaticFunctions = theClass => {
  if (theClass.kindWord !== CLASS_KIND_WORD) return false;

  const methods = readList(theClass.methods).filter(method => !isAConstructor(theClass, method));
  return methods.length > 0 && methods.every(method => method.static === true) && readList(theClass.fields).every(field => isUpperSnakeName(String(field.name || "")));
};

const isAJavaClassOfStaticFunctions = theClass => readMemberLanguage(String(theClass.file || "")) === MEMBER_LANGUAGES.JAVA && isAClassOfStaticFunctions(theClass);

// The change writes the name of a class of a created or moved file, or of a class with an oldName; another name stands in the base where the current file declares the class, and is unknown with no current tree.
const findTheClassNameState = (model, theClass, currentTree) => {
  if (writesTheClass(model, theClass) || isAText(theClass.oldName)) return NAME_STATES.WRITTEN;
  if (!currentTree) return NAME_STATES.UNKNOWN;

  const text = currentTree.readFileText(readTreeFileOfTheClass(model, theClass));
  return isAText(text) && readClassDeclaration(text, theClass.name) ? NAME_STATES.KEPT : NAME_STATES.WRITTEN;
};

// A Java class of static functions is named with its subject before the word Utils; a class whose name stands in the base is left as it is, and one the check cannot place is a recheck case.
const listStaticFunctionsNameDefects = (model, theClass, currentTree) => {
  if (!isAJavaClassOfStaticFunctions(theClass) || readSimpleName(theClass).endsWith(STATIC_FUNCTIONS_WORD)) return [];

  const nameState = findTheClassNameState(model, theClass, currentTree);
  if (nameState === NAME_STATES.KEPT) return [];

  const namePath = `${model.getClassPath(theClass)}.name`;
  const sentence = `${theClass.name} holds only static functions and its name does not end in ${STATIC_FUNCTIONS_WORD}; name it with its subject before the word ${STATIC_FUNCTIONS_WORD}, such as PriceUtils, or, where it validates a domain object, give it instance methods, by code-style ${RULE_IDS.STATIC_FUNCTIONS_NAME}`;
  if (nameState === NAME_STATES.UNKNOWN) return [createRecheckDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, namePath, `${sentence}; the name may stand in the current code, which the check did not read`)];
  return [createDefect(DEFECT_CODES.NAME_BREAKS_CODE_STYLE, namePath, sentence)];
};

// The rules of the skill code-style, narrower than the book, that a script decides on the names and the type forms the change writes, in production code and in test code alike; a project override of the section of a rule clears that rule. A name that starts with a noun and a boolean field of a record stay with the judges of the review, because no list of words decides them in every language.
export const findCodeStyleNameDefects = (model, currentTree) => {
  const overriddenRuleIds = listOverriddenRuleIds(model);
  const defects = [];
  for (const theClass of model.classes) {
    if (!model.isChangedClass(theClass)) continue;

    defects.push(...listMethodDefects(model, theClass, overriddenRuleIds, currentTree));
    if (!overriddenRuleIds.has(RULE_IDS.BOOLEAN_OF_A_CATEGORY)) defects.push(...listBooleanFieldDefects(model, theClass));
    if (!overriddenRuleIds.has(RULE_IDS.BASE_CLASS)) defects.push(...listBaseClassDefects(model, theClass));
    if (!overriddenRuleIds.has(RULE_IDS.STATIC_FUNCTIONS_NAME)) defects.push(...listStaticFunctionsNameDefects(model, theClass, currentTree));
  }
  return defects;
};
