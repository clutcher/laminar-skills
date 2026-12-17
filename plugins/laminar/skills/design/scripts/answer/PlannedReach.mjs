import { TOKEN_KINDS, readCodeTokens } from "../check/CodeText.mjs";
import { isAMethodName, isAText, readList } from "../model/DesignModel.mjs";
import { writeNewMethod } from "./ChangedCode.mjs";

const PRIVATE_VISIBILITY = "private";

const VALUE_OF_ANOTHER_CLASS = /(?<![\w$.])([A-Z][\w$]*)\.([A-Z][A-Z0-9_]+)\b/g;

const readComparedCode = (code, file) => readCodeTokens(code, file).filter(token => token.kind !== TOKEN_KINDS.LINE_END).map(token => token.text).join(" ");

const namesTheMethod = (body, methodName) => new RegExp(`(?<![\\w$])${methodName.replace(/\$/g, "\\$&")}\\s*\\(|::\\s*${methodName.replace(/\$/g, "\\$&")}(?![\\w$])`).test(body);

export class PlannedReach {
  constructor(model) {
    this.model = model;
  }

  listCodes(displayNames) {
    const ownMethods = this.listWithPrivateParts(displayNames.flatMap(displayName => this.listMethods(displayName)));
    const calledMethods = this.listWithPrivateParts(ownMethods.flatMap(({ theClass, method }) => this.listCalledMethods(theClass, method)));
    const codes = [...ownMethods, ...calledMethods].flatMap(({ theClass, method }) => [writeNewMethod(theClass, method), ...this.listValuesOfOtherClasses(theClass, method)].map(code => readComparedCode(code, theClass.file)));
    return [...new Set(codes)].sort();
  }

  listMethods(displayName) {
    const theClass = this.model.findClass(displayName);
    if (!theClass) return [];
    const methods = isAMethodName(displayName) ? this.model.listMethodsOfTheName(displayName) : readList(theClass.methods);
    return methods.map(method => ({ theClass, method }));
  }

  listWithPrivateParts(methods) {
    const reached = new Map();
    const waiting = [...methods];
    while (waiting.length) {
      const { theClass, method } = waiting.shift();
      if (reached.has(method)) continue;
      reached.set(method, { theClass, method });
      waiting.push(...this.listPrivateParts(theClass, method));
    }
    return [...reached.values()];
  }

  listPrivateParts(theClass, method) {
    return readList(theClass.methods)
      .filter(other => other !== method && other.visibility === PRIVATE_VISIBILITY && (readList(method.uses).includes(other.name) || (isAText(method.body) && namesTheMethod(method.body, other.name))))
      .map(other => ({ theClass, method: other }));
  }

  listCalledMethods(theClass, method) {
    const calledNames = [...readList(method.calls).filter(isAText), ...this.model.listImplementationNames(theClass, method)];
    const calledMethods = calledNames.filter(isAMethodName).flatMap(displayName => this.listMethods(displayName));
    return [...calledMethods, ...calledMethods.flatMap(called => this.model.listImplementationNames(called.theClass, called.method)).flatMap(displayName => this.listMethods(displayName))];
  }

  listValuesOfOtherClasses(theClass, method) {
    return [...(method.body ?? "").matchAll(VALUE_OF_ANOTHER_CLASS)].flatMap(([, typeName, valueName]) => {
      const otherClass = this.model.findClassOfTheType(typeName, theClass);
      return readList(otherClass?.fields).filter(field => field.name === valueName && isAText(field.value)).map(field => `${typeName}.${valueName} = ${field.value}`);
    });
  }
}
