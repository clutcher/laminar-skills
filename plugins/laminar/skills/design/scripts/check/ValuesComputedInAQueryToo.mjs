import { isAText, isATestFileOfTheModel, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { READING_VERBS, readFirstWord } from "./FailureHandling.mjs";
import { listValueWordStems } from "./PartialRenames.mjs";
import { MEMBER_WRITES, findTheMemberWrite } from "./WrittenMembers.mjs";

// The number types of Java, Kotlin, C#, TypeScript and Python and their boxed forms.
const NUMBER_TYPE = /^(?:int|Int|Integer|long|Long|short|Short|double|Double|float|Float|decimal|Decimal|BigDecimal|BigInteger|number|bigint|OptionalInt|OptionalLong|OptionalDouble)$/;

const LEADING_ANNOTATIONS = /^(?:@\w+\s+)+/;

// The marks of a missing value in C#, Kotlin, TypeScript and Python.
const MISSING_VALUE_MARK = /\?$|\s*\|\s*(?:null|undefined|None)\b/g;

// The types that hold the number of a query in Java, TypeScript, C# and Python, for a missing row or a reply that comes later.
const TYPE_AROUND_THE_NUMBER = /^(?:Optional|Promise|CompletableFuture|Task)\s*[<[](.+)[>\]]$/;

// The first word of a query that makes its number in the store, as the aggregate functions of every query language name it; count stands among the reading verbs.
const COMPUTING_QUERY_VERBS = new Set(["sum", "total", "average", "calculate", "compute"]);

const RETURNS_NOTHING = new Set(["", "void", "Unit", "None", "undefined"]);

// A name ends with its key after the word by, in camelCase and in snake_case, and the key names no part of the value.
const KEY_OF_THE_NAME = /(?:By(?=[A-Z])|_by_).*$/;

const SHARED_WORDS_OF_A_NUMBER = 1;

const SHARED_WORDS_OF_ANOTHER_RESULT = 2;

const readReturnType = method => String(method.returns || "").trim();

const readTypeOfTheValue = typeText => {
  const typeName = typeText.replace(LEADING_ANNOTATIONS, "").replace(MISSING_VALUE_MARK, "").trim();
  const typeAround = TYPE_AROUND_THE_NUMBER.exec(typeName);
  return typeAround ? readTypeOfTheValue(typeAround[1].trim()) : typeName;
};

const returnsANumber = method => NUMBER_TYPE.test(readTypeOfTheValue(readReturnType(method)));

const readsANumber = method => returnsANumber(method) && (READING_VERBS.has(readFirstWord(method.name)) || COMPUTING_QUERY_VERBS.has(readFirstWord(method.name)));

const isAnAddedQueryOfANumber = (model, currentTree, queryClass, queryMethod) => readsANumber(queryMethod)
  && !isMarkedUnchanged(queryMethod)
  && !isAText(queryMethod.oldName)
  && findTheMemberWrite(model, currentTree, queryClass, queryMethod.name) !== MEMBER_WRITES.KEPT;

const listValueWords = methodName => listValueWordStems(methodName.replace(KEY_OF_THE_NAME, ""), true);

const countSharedValueWords = (query, other) => {
  const classWords = new Set([query.theClass, other.theClass].flatMap(theClass => listValueWordStems(theClass.name, false)));
  const otherWords = new Set(listValueWords(other.method.name));
  return new Set(listValueWords(query.method.name).filter(word => otherWords.has(word) && !classWords.has(word))).size;
};

const mayComputeTheValueOf = (query, other) => countSharedValueWords(query, other) >= (returnsANumber(other.method) ? SHARED_WORDS_OF_A_NUMBER : SHARED_WORDS_OF_ANOTHER_RESULT);

const listMethodsThatMayComputeTheValue = (model, callerName, query) => {
  const exitNames = model.getExitNames();
  return [...new Set(model.listNamesReachedFrom(model.findClass(callerName), model.findMethod(callerName)))]
    .filter(name => !exitNames.has(name))
    .map(displayName => ({ displayName, theClass: model.findClass(displayName), method: model.findMethod(displayName) }))
    .filter(({ method }) => method && !RETURNS_NOTHING.has(readReturnType(method)))
    .filter(other => mayComputeTheValueOf(query, other))
    .map(({ displayName }) => displayName);
};

const describeTheQuery = (queryName, callerName, computingNames) => {
  const otherNames = computingNames.join(" and ");
  return `${queryName}, a query that the change adds, returns a number, and its caller ${callerName} also calls ${otherNames}, and the names share a word for the value; where the query and the code make such a number by 1 rule, such as how the characters of a text are counted, that rule has 2 owners, also where the 2 numbers come from 2 objects (designing.md §4), so keep the rule in 1 of them and let ${callerName} take each such number from it; where each applies a rule of its own, or 1 of them only reads a number that is already stored, answer under scriptCases with a reason that names ${queryName} or ${otherNames} and says which of these 2 cases holds and why`;
};

const namesAMethodOfThePair = methodNames => (model, theClass, reason) => methodNames.some(methodName => String(reason || "").includes(methodName));

export const findValueComputedInAQueryTooDefects = (model, currentTree = null) => {
  const defects = [];
  for (const exit of readList(model.decisions.exits)) {
    const query = { theClass: model.findClass(exit.exit), method: model.findMethod(exit.exit) };
    if (!query.method || isATestFileOfTheModel(model, query.theClass.file || "") || !model.findMethod(exit.from)) continue;
    if (!isAnAddedQueryOfANumber(model, currentTree, query.theClass, query.method)) continue;

    const computingNames = listMethodsThatMayComputeTheValue(model, exit.from, query);
    if (!computingNames.length) continue;
    const defect = createRecheckDefect(DEFECT_CODES.VALUE_COMPUTED_IN_A_QUERY_TOO, `${model.getMethodPath(query.theClass, query.method)}.returns`, describeTheQuery(exit.exit, exit.from, computingNames));
    defects.push({ ...defect, answerTest: namesAMethodOfThePair([exit.exit, ...computingNames]) });
  }
  return defects;
};
