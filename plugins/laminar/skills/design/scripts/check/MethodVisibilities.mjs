import { KINDS, isAnInterface, isAText, isMarkedUnchanged, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { isATestFile } from "../model/SourceLanguages.mjs";
import { MEMBER_LANGUAGES, readMemberLanguage } from "./ClassDeclaration.mjs";
import { TOKEN_KINDS, isTheMark, readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";

// The visibilities that let a class other than its own reach a method: public and protected of Java, Kotlin and TypeScript, package-private of Java and internal of Kotlin.
const VISIBILITIES_WIDER_THAN_PRIVATE = new Set(["public", "protected", "package-private", "internal"]);

// The visibilities a subclass or an implementation can need for an override of a method of its supertype.
const VISIBILITIES_OF_AN_OVERRIDE = new Set(["public", "protected"]);

const CONSTRUCTOR_NAMES = new Set(["constructor", "__init__", "init"]);

const RECORD_KIND_WORD = "record";

const ANNOTATION_KIND_WORD = "@interface";

const NESTED_TYPE_MARK = ".";

// The marks before a name that make it a reference to a method, as in Order::total of Java and Kotlin.
const REFERENCE_MARK = "::";

const readSimpleName = theClass => String(theClass.name || "").split(NESTED_TYPE_MARK).pop();

const readOutermostName = theClass => String(theClass.name || "").split(NESTED_TYPE_MARK)[0];

// In Java a class and the types nested in it reach each other's private members, so a call between them never needs a wider visibility; in Kotlin an outer class does not reach a private member of its nested class, so there only the class itself counts.
const isOfTheSameOutermostClass = (theClass, other) => other === theClass
  || (readMemberLanguage(String(theClass.file || "")) === MEMBER_LANGUAGES.JAVA && other.file === theClass.file && readOutermostName(other) === readOutermostName(theClass));

// A body calls the method where its name stands before a parenthesis or after the mark of a method reference.
const callsTheMethod = (body, file, methodName) => {
  const tokens = readCodeTokens(body, file);
  return tokens.some((token, at) => token.kind === TOKEN_KINDS.NAME && token.text === methodName && (isTheMark(tokens[at + 1], "(") || isTheMark(tokens[at - 1], REFERENCE_MARK)));
};

// A method of the class names its private parts under uses; a method of any class names what it calls under calls or in its body.
const usesTheMethod = (model, theClass, method, user, userClass) => (readList(user.uses).includes(method.name) && isOfTheSameOutermostClass(theClass, userClass))
  || readList(user.calls).some(called => model.normalizeName(called) === model.getMethodDisplayName(theClass, method))
  || (isAText(user.body) && callsTheMethod(user.body, userClass.file, method.name));

// A class of a test file is no user that keeps a method wide, because a need to test a private method means the logic needs its own class (code-style tests.md, section 11).
const isAProductionClass = theClass => !isAText(theClass.file) || !isATestFile(theClass.file);

// The production classes whose methods the model gives as users of the method, by uses, calls or a body; an owner of decisions.owners counts each of its callers.
const listClassesOfTheUsers = (model, theClass, method) => {
  const displayName = model.getMethodDisplayName(theClass, method);
  const userClasses = new Set();
  for (const userClass of model.classes.filter(isAProductionClass)) {
    for (const user of readList(userClass.methods)) {
      if (user !== method && usesTheMethod(model, theClass, method, user, userClass)) userClasses.add(userClass);
    }
  }
  for (const owner of readList(model.decisions.owners).filter(other => model.normalizeName(other.owner) === displayName)) {
    for (const caller of readList(owner.callers)) {
      const callerClass = model.findClass(caller);
      if (callerClass && isAProductionClass(callerClass)) userClasses.add(callerClass);
    }
  }
  return [...userClasses];
};

const isAnEntry = (model, displayName) => readList(model.decisions.entries).some(entry => model.normalizeName(entry.entry) === displayName);

const listSupertypeNames = theClass => [...readList(theClass.extends), ...readList(theClass.implements)].map(readHeadTypeName).filter(Boolean);

// A method can override a method of a supertype where a supertype of the model declares its name, or where a supertype is no class of the model, such as a type of a library, and the method is public or protected.
const canOverride = (model, theClass, method) => listSupertypeNames(theClass).some(supertypeName => {
  const supertype = model.findClassOfTheType(supertypeName, theClass);
  return supertype === null ? VISIBILITIES_OF_AN_OVERRIDE.has(method.visibility) : readList(supertype.methods).some(other => other.name === method.name);
});

const isAnAccessorOfAField = (theClass, method) => theClass.kindWord === RECORD_KIND_WORD && readList(theClass.fields).some(field => field.name === method.name);

const isAConstructor = (theClass, method) => CONSTRUCTOR_NAMES.has(method.name) || method.name === readSimpleName(theClass);

const isAMethodToRead = (model, theClass, method) => VISIBILITIES_WIDER_THAN_PRIVATE.has(method.visibility)
  && !isMarkedUnchanged(method)
  && !isAConstructor(theClass, method)
  && !isAnAccessorOfAField(theClass, method)
  && !isAnEntry(model, model.getMethodDisplayName(theClass, method))
  && !canOverride(model, theClass, method);

// A class whose methods the check reads: a production class that is no interface and no annotation, of a created file, or, with a current tree, of a moved or modified file.
const isAClassToRead = (model, theClass, currentTree) => isAText(theClass.file)
  && !isATestFile(theClass.file)
  && !isAnInterface(theClass)
  && theClass.kindWord !== ANNOTATION_KIND_WORD
  && (model.getKindOfClass(theClass) === KINDS.CREATED || (currentTree !== null && model.isChangedClass(theClass)));

// A production file of the current tree other than the file of the class that calls a method of that name may call this method, so the check leaves the method alone; a call in a test file keeps no method wide.
const isCalledInAnotherFile = (model, theClass, methodName, currentTree) => {
  if (currentTree === null) return false;

  const filesOfTheClass = new Set([theClass.file, readTreeFileOfTheClass(model, theClass)]);
  return currentTree.listFilesThatHoldEveryWord([methodName]).some(file => !filesOfTheClass.has(file) && !isATestFile(file) && currentTree.holdsACallOf(file, methodName));
};

const describeTheMethod = (model, theClass, method) => `${model.getMethodDisplayName(theClass, method)} is ${method.visibility}, and every user that the model gives it is a method of ${model.getClassDisplayName(theClass)}; make it private, by code-style SKILL.md, section 5: "Expose only what callers need", or answer under scriptCases with the caller outside the class that needs it, such as a framework; where only a test needs it, move its logic into a class of its own, by code-style tests.md, section 11`;

// A method wider than private whose every user in the model is a method of its own class shows its callers a part they never call, so the check reports it as a recheck case; a method with no user in the model, an override, an entry and a constructor are left alone.
export const findMethodWiderThanItsCallersDefects = (model, currentTree = null) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isAClassToRead(model, other, currentTree))) {
    for (const method of readList(theClass.methods).filter(other => isAMethodToRead(model, theClass, other))) {
      const userClasses = listClassesOfTheUsers(model, theClass, method);
      if (!userClasses.length || !userClasses.every(userClass => isOfTheSameOutermostClass(theClass, userClass))) continue;
      if (isCalledInAnotherFile(model, theClass, method.name, currentTree)) continue;
      defects.push(createRecheckDefect(DEFECT_CODES.METHOD_WIDER_THAN_ITS_CALLERS, model.getMethodPath(theClass, method), describeTheMethod(model, theClass, method)));
    }
  }
  return defects;
};
