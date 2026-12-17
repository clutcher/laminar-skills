import { TOKEN_KINDS, isTheMark, isTheName, readCodeTokens } from "../check/CodeText.mjs";
import { isABraceLanguage, listDeclaredMethodTokens, readClassTokens } from "../check/UnchangedCopies.mjs";
import { isAText } from "../model/DesignModel.mjs";
import { listAssignedValues } from "./AssignedValues.mjs";

const NAME_OF_THE_CODE = /[A-Za-z_$][\w$]*/g;

const isALineEnd = token => token.kind === TOKEN_KINDS.LINE_END;

const readEndOfTheToken = token => token.at + token.text.length;

const readStartOfTheLine = (text, at) => text.lastIndexOf("\n", at) + 1;

const removeSharedIndent = code => {
  const lines = code.split("\n");
  const indents = lines.filter(isAText).map(line => /^\s*/.exec(line)[0].length);
  const sharedIndent = Math.min(...indents);
  return lines.map(line => line.slice(sharedIndent)).join("\n").trimEnd();
};

const readMethodText = (text, declaration) => {
  const start = declaration.headTokens.find(token => !isALineEnd(token))?.at ?? text.lastIndexOf(declaration.name, declaration.parameterTokens[0]?.at ?? text.length);
  const lastToken = [...declaration.bodyTokens].reverse().find(token => !isALineEnd(token));
  if (!lastToken) return removeSharedIndent(text.slice(readStartOfTheLine(text, start), text.indexOf("\n", start)));

  const bodyEnd = readEndOfTheToken(lastToken);
  const closeMatch = /^\s*\}/.exec(text.slice(bodyEnd));
  return removeSharedIndent(text.slice(readStartOfTheLine(text, start), bodyEnd + (closeMatch ? closeMatch[0].length : 0)));
};

const readValueText = (text, { nameToken, lastToken }) => removeSharedIndent(text.slice(readStartOfTheLine(text, nameToken.at), readEndOfTheToken(lastToken)));

const isInsideAnAssignedValue = ({ headTokens }) => {
  const lastLineEnd = headTokens.findLastIndex(isALineEnd);
  return headTokens.slice(lastLineEnd + 1).some(token => isTheMark(token, "="));
};

export const listUsedValues = (code, valueOfNameMap) => {
  const usedNames = new Set();
  const waitingCodes = [code];
  while (waitingCodes.length) {
    for (const name of waitingCodes.pop().match(NAME_OF_THE_CODE) || []) {
      if (!valueOfNameMap.has(name) || usedNames.has(name)) continue;
      usedNames.add(name);
      waitingCodes.push(valueOfNameMap.get(name));
    }
  }
  return [...valueOfNameMap.keys()].filter(name => usedNames.has(name)).map(name => valueOfNameMap.get(name));
};

const escapeName = name => name.replace(/\$/g, "\\$&");

const isDeclaredWithTheType = (fileText, valueName, className) => {
  const typeBeforeTheName = `\\b${escapeName(className)}\\b[^;={}()]*\\s${escapeName(valueName)}\\b`;
  const typeAfterTheName = `\\b${escapeName(valueName)}\\??\\s*:\\s*${escapeName(className)}\\b`;
  return new RegExp(`${typeBeforeTheName}|${typeAfterTheName}`).test(fileText);
};

const isACallOn = (bodyTokens, at, className, fileText) => {
  if (![".", "?.", "::"].includes(bodyTokens[at - 1]?.text)) return false;

  const receiver = bodyTokens[at - 2];
  if (receiver?.kind !== TOKEN_KINDS.NAME) return true;
  return receiver.text === className || isDeclaredWithTheType(fileText, receiver.text, className);
};

export class TreeCode {
  constructor(currentTree) {
    this.currentTree = currentTree;
  }

  readClass(file, className) {
    const text = isAText(file) && isABraceLanguage(file) && this.currentTree.holdsTheFile(file) ? this.currentTree.readFileText(file) : null;
    if (!isAText(text)) return null;

    const classTokens = readClassTokens(readCodeTokens(text, file), className);
    const values = listAssignedValues(classTokens, file).map(value => ({ name: value.nameToken.text, text: readValueText(text, value), bodyTokens: value.valueTokens, isAFunction: value.isAFunction }));
    const methods = listDeclaredMethodTokens(classTokens).filter(declaration => !isInsideAnAssignedValue(declaration))
      .map(declaration => ({ name: declaration.name, text: readMethodText(text, declaration), bodyTokens: declaration.bodyTokens }));
    return { text, values, methods };
  }

  listMethods(file, className) {
    return this.readClass(file, className)?.methods ?? [];
  }

  listValues(file, className) {
    return this.readClass(file, className)?.values ?? [];
  }

  readOldMethod(file, className, methodName) {
    const code = this.readClass(file, className);
    const declaredMethods = code ? code.methods.filter(({ name }) => name === methodName) : [];
    const methods = declaredMethods.length || !code ? declaredMethods : code.values.filter(({ name }) => name === methodName);
    if (!methods.length) return null;

    const methodTexts = methods.map(({ text }) => text);
    const valueOfNameMap = new Map(code.values.filter(({ name, isAFunction }) => !isAFunction && name !== methodName).map(({ name, text }) => [name, text]));
    return { texts: [...listUsedValues(methodTexts.join("\n"), valueOfNameMap), ...methodTexts], hasBody: methods.some(({ bodyTokens }) => bodyTokens.length > 0) };
  }

  readValueText(file, className, valueName) {
    return this.listValues(file, className).findLast(({ name }) => name === valueName)?.text ?? null;
  }

  holdsTheName(file, name) {
    const text = isAText(file) && this.currentTree.holdsTheFile(file) ? this.currentTree.readFileText(file) : null;
    return isAText(text) && new RegExp(`(?<![\\w$.])${escapeName(name)}\\s*[(:=<]`).test(text);
  }

  listCallersOf(files, className, methodName) {
    return files.flatMap(file => {
      const callingClassName = file.split("/").pop().replace(/\.[^.]*$/, "");
      const code = this.readClass(file, callingClassName);
      if (!code) return [];
      return [...code.methods, ...code.values.filter(({ isAFunction }) => isAFunction)]
        .filter(({ bodyTokens }) => bodyTokens.some((token, at) => isTheName(token, methodName) && isACallOn(bodyTokens, at, className, code.text)))
        .map(({ name, text }) => ({ file, className: callingClassName, methodName: name, text }));
    });
  }
}
