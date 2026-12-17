import { KINDS, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { MEMBER_LANGUAGES, readMemberLanguage } from "./ClassDeclaration.mjs";
import { TOKEN_KINDS, isTheMark, readCodeTokens } from "./CodeText.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { readTreeFileOfTheClass } from "./LiteralTables.mjs";
import { listDeclaredMethodTokens, readClassTokens } from "./UnchangedCopies.mjs";

// The simple name of the annotation that marks a Java type as nullable in JSpecify, JSR-305, Jakarta, Spring, AndroidX and the Checker Framework alike.
const NULLABLE_ANNOTATION = "Nullable";

// The mark of a nullable type in the text of the model, such as @Nullable String or @org.jspecify.annotations.Nullable String.
const NULLABLE_MARK_IN_A_TYPE = /@(?:[\w$]+\.)*Nullable\b/;

const ANNOTATION_MARK = "@";

const KINDS_IN_THE_CURRENT_TREE = new Set([KINDS.MODIFIED, KINDS.MOVED]);

// A run of tokens holds the nullable annotation where an @ stands before its name, also with a package before it.
const holdsTheNullableAnnotation = tokens => tokens.some((token, at) => token.kind === TOKEN_KINDS.NAME
  && token.text === NULLABLE_ANNOTATION
  && (isTheMark(tokens[at - 1], ANNOTATION_MARK) || (isTheMark(tokens[at - 1], ".") && tokens.slice(0, at).some(other => isTheMark(other, ANNOTATION_MARK)))));

// The parameters of a declaration, each as its tokens, split at each comma outside brackets.
const splitTheParameters = parameterTokens => {
  const parameters = [[]];
  let depth = 0;
  for (const token of parameterTokens.filter(other => other.kind !== TOKEN_KINDS.LINE_END)) {
    if (token.kind === TOKEN_KINDS.MARK && ["(", "<", "["].includes(token.text)) depth += 1;
    else if (token.kind === TOKEN_KINDS.MARK && [")", ">", "]"].includes(token.text)) depth -= 1;
    if (depth === 0 && isTheMark(token, ",")) parameters.push([]);
    else parameters[parameters.length - 1].push(token);
  }
  return parameters.filter(parameter => parameter.length > 0);
};

const isMarkedNullable = typeText => isAText(typeText) && NULLABLE_MARK_IN_A_TYPE.test(typeText);

// A body of the model that starts with the head of its method, as in public @Nullable String findReason(UUID id) {, states the return type there too.
const readHeadOfTheBody = method => {
  const body = isAText(method.body) ? method.body : "";
  const parametersAt = body.indexOf(`${method.name}(`);
  return parametersAt < 0 ? "" : body.slice(0, parametersAt);
};

// The 1 declaration of the current file for the method, by its old name where the model renames it, with as many parameters as the model gives; null where none or 2 match.
const findTheCurrentDeclaration = (classTokens, method) => {
  const currentName = isAText(method.oldName) ? method.oldName : method.name;
  const declarations = listDeclaredMethodTokens(classTokens, currentName)
    .filter(declaration => splitTheParameters(declaration.parameterTokens).length === readList(method.parameters).length);
  return declarations.length === 1 ? declarations[0] : null;
};

// What the model drops: the return type, and each parameter, by its place in the list, whose current declaration holds the mark while the type of the model does not.
const listDroppedMarks = (method, declaration) => {
  const dropped = [];
  if (isAText(method.returns) && holdsTheNullableAnnotation(declaration.headTokens) && !isMarkedNullable(method.returns) && !isMarkedNullable(readHeadOfTheBody(method))) dropped.push(`the returns ${method.returns}`);
  splitTheParameters(declaration.parameterTokens).forEach((parameterTokens, at) => {
    const parameter = readList(method.parameters)[at];
    if (parameter && isAText(parameter.type) && holdsTheNullableAnnotation(parameterTokens) && !isMarkedNullable(parameter.type)) dropped.push(`the parameter ${parameter.name} of the type ${parameter.type}`);
  });
  return dropped;
};

const isAJavaClassOfTheCurrentTree = (model, theClass) => isAText(theClass.file) && readMemberLanguage(theClass.file) === MEMBER_LANGUAGES.JAVA && KINDS_IN_THE_CURRENT_TREE.has(model.getKindOfClass(theClass));

export const gainsTheNullableMark = (model, theClass, method, currentTree) => {
  if (!isAJavaClassOfTheCurrentTree(model, theClass) || !isMarkedNullable(method.returns)) return false;

  const file = readTreeFileOfTheClass(model, theClass);
  const text = currentTree.readFileText(file);
  const declaration = isAText(text) ? findTheCurrentDeclaration(readClassTokens(readCodeTokens(text, file), theClass.name), method) : null;
  return declaration !== null && !holdsTheNullableAnnotation(declaration.headTokens);
};

const describeTheDroppedMarks = (model, theClass, method, dropped) => `${model.getMethodDisplayName(theClass, method)} gives ${dropped.join(" and ")} with no @${NULLABLE_ANNOTATION}, which the current tree declares for ${isAText(method.oldName) ? method.oldName : method.name}; keep the mark in the type where null can still reach it, because the mark tells the reader where a missing value can appear (code-style java.md §2), or answer under scriptCases why null no longer reaches it`;

// A method the change writes in a Java class of a modified or moved file whose return type or parameter type in the model lacks the nullable mark that its declaration in the current tree holds is a recheck case: a writer who copies the type of the model drops the mark while the body may still return or take null.
export const findNullableMarkDroppedDefects = (model, currentTree) => {
  const defects = [];
  for (const theClass of model.classes.filter(other => isAJavaClassOfTheCurrentTree(model, other))) {
    const methods = readList(theClass.methods).filter(method => !isMarkedUnchanged(method));
    if (!methods.length) continue;
    const file = readTreeFileOfTheClass(model, theClass);
    const text = currentTree.readFileText(file);
    if (!isAText(text)) continue;

    const classTokens = readClassTokens(readCodeTokens(text, file), theClass.name);
    for (const method of methods) {
      const declaration = findTheCurrentDeclaration(classTokens, method);
      const dropped = declaration === null ? [] : listDroppedMarks(method, declaration);
      if (dropped.length) defects.push(createRecheckDefect(DEFECT_CODES.NULLABLE_MARK_DROPPED, model.getMethodPath(theClass, method), describeTheDroppedMarks(model, theClass, method, dropped)));
    }
  }
  return defects;
};
