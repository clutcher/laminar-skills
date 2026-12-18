import { isAText, isAnInterface, isATestFileOfTheModel, readHeadTypeName, readList } from "../model/DesignModel.mjs";
import { standsInTheZone } from "./ConfigApiCalls.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { REPRESENTS } from "./RepresentedKinds.mjs";
import { isAConstructor } from "./SimplestForm.mjs";
import { listNamesReachedInsideTheClass, onlyChecks } from "./ValidatorsOutsideTheEntry.mjs";

const ZONES = Object.freeze({ API: "api", DOMAIN: "domain", SPI: "spi", OUT: "out" });

const ZONES_OF_STORED_STATE = [ZONES.SPI, ZONES.OUT];

const METHOD_MARK = "#";

const readMethodName = call => call.split(METHOD_MARK).pop();

const standsInAZoneOfStoredState = (zoneOrder, theClass) => theClass !== null && ZONES_OF_STORED_STATE.some(zone => standsInTheZone(zoneOrder, theClass, zone));

const listApiInterfaces = (model, zoneOrder, theClass) => readList(theClass.implements)
  .map(typeName => model.findClassOfTheType(readHeadTypeName(typeName), theClass))
  .filter(theInterface => theInterface !== null && isAnInterface(theInterface) && standsInTheZone(zoneOrder, theInterface, ZONES.API));

const findApiMethodName = (apiInterfaces, method) => {
  const theInterface = apiInterfaces.find(other => readList(other.methods).some(apiMethod => apiMethod.name === method.name));
  return theInterface ? `${theInterface.name}${METHOD_MARK}${method.name}` : null;
};

const reachesStoredState = (model, zoneOrder, checkClass, checkMethod) => {
  const exitNames = model.getExitNames();
  const fieldReachesStoredState = readList(checkClass.fields).some(field => standsInAZoneOfStoredState(zoneOrder, model.findClassOfTheType(readHeadTypeName(field.type), checkClass)));
  const callReachesStoredState = [...listNamesReachedInsideTheClass(model, checkClass, checkMethod)].some(name => exitNames.has(name) || standsInAZoneOfStoredState(zoneOrder, model.findClass(name)));
  return fieldReachesStoredState || callReachesStoredState;
};

// The words that open a condition, a loop or a return in Java, Kotlin, TypeScript and Python, which a parenthesis can follow with no call.
const WORDS_BEFORE_A_PARENTHESIS = new Set(["if", "elif", "while", "for", "switch", "when", "match", "catch", "return", "not", "and", "or", "synchronized"]);

const NAME_BEFORE_A_PARENTHESIS = /([A-Za-z_$][\w$]*)\s*\(/g;

const listNamesCalledBefore = (method, text) => [...text.matchAll(NAME_BEFORE_A_PARENTHESIS)]
  .map(match => match[1])
  .filter(name => name !== method.name && !WORDS_BEFORE_A_PARENTHESIS.has(name));

const isCalledFirst = (method, firstCall) => {
  if (!isAText(method.body)) return true;

  const firstCallAt = method.body.search(new RegExp(`\\b${readMethodName(firstCall)}\\s*\\(`));
  return firstCallAt >= 0 && listNamesCalledBefore(method, method.body.slice(0, firstCallAt)).length === 0;
};

const findFirstInputCheck = (model, zoneOrder, theClass, method) => {
  const firstCall = readList(method.calls).find(isAText);
  const checkClass = firstCall ? model.findClass(firstCall) : null;
  const checkMethod = firstCall ? model.findMethod(firstCall) : null;
  if (!checkClass || !checkMethod || checkClass === theClass || checkClass.represents !== REPRESENTS.WORK) return null;
  if (!standsInTheZone(zoneOrder, checkClass, ZONES.DOMAIN) || isAConstructor(checkClass, checkMethod) || !onlyChecks(checkMethod)) return null;
  if (reachesStoredState(model, zoneOrder, checkClass, checkMethod) || !isCalledFirst(method, firstCall)) return null;
  return { checkClass, checkMethod, checkName: model.getMethodDisplayName(checkClass, checkMethod) };
};

const isReadForItsApiMethods = (model, theClass) => model.isChangedClass(theClass)
  && !isAnInterface(theClass)
  && !isATestFileOfTheModel(model, theClass.file || "");

const describeTheInputCheck = (methodName, apiMethodName, { checkClass, checkMethod, checkName }) => `${methodName} implements ${apiMethodName}, and its first call is ${checkName}, a check of ${checkClass.name} in the domain that returns ${checkMethod.returns || "nothing"} and reaches no stored state, so it tests only the data that came in at an entry; a check of outside data stands at each entry of the application, where an outside actor calls it, such as a controller, its request type or the class that takes the outside data, and an entry calls only the api (designing.md §9), so move the check to each entry and take the call out of ${methodName}; where the check tests a business state that the caller passes in, which is a business rule, answer under scriptCases with that state`;

export const findInputCheckBehindTheApiDefects = (model, zoneOrder = null) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isReadForItsApiMethods(model, other) && standsInTheZone(zoneOrder, other, ZONES.DOMAIN))) {
    const apiInterfaces = listApiInterfaces(model, zoneOrder, theClass);
    if (!apiInterfaces.length) continue;

    for (const method of readList(theClass.methods)) {
      const apiMethodName = isAConstructor(theClass, method) ? null : findApiMethodName(apiInterfaces, method);
      const inputCheck = apiMethodName ? findFirstInputCheck(model, zoneOrder, theClass, method) : null;
      if (inputCheck) defects.push(createRecheckDefect(DEFECT_CODES.INPUT_CHECK_BEHIND_THE_API, model.getMethodPath(theClass, method), describeTheInputCheck(model.getMethodDisplayName(theClass, method), apiMethodName, inputCheck)));
    }
  }
  return defects;
};
