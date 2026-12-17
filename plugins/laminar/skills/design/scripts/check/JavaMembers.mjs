import { TOKEN_KINDS, isClosingMark, isOpeningMark, isTheMark, isTheName, readCodeTokens } from "./CodeText.mjs";
import { readClassTokens } from "./UnchangedCopies.mjs";

export const MEMBER_KINDS = Object.freeze({ FIELD: "field", METHOD: "method", CONSTRUCTOR: "constructor", TYPE: "type" });

export const JAVA_VISIBILITIES = Object.freeze({ PUBLIC: "public", PROTECTED: "protected", PACKAGE_PRIVATE: "package-private", PRIVATE: "private" });

const TYPE_WORDS = new Set(["class", "interface", "record", "enum"]);

const VISIBILITY_WORDS = [JAVA_VISIBILITIES.PUBLIC, JAVA_VISIBILITIES.PROTECTED, JAVA_VISIBILITIES.PRIVATE];

const isAName = token => token?.kind === TOKEN_KINDS.NAME;

const leaveOutTheAnnotations = tokens => {
  const kept = [];
  for (let at = 0; at < tokens.length; at += 1) {
    if (!isTheMark(tokens[at], "@") || isTheName(tokens[at + 1], "interface")) {
      kept.push(tokens[at]);
      continue;
    }
    at += 1;
    while (isTheMark(tokens[at + 1], ".")) at += 2;
    if (!isTheMark(tokens[at + 1], "(")) continue;
    let depth = 0;
    do {
      at += 1;
      if (isTheMark(tokens[at], "(")) depth += 1;
      else if (isTheMark(tokens[at], ")")) depth -= 1;
    } while (depth > 0 && at < tokens.length);
  }
  return kept;
};

const listHeads = bodyTokens => {
  const heads = [];
  let head = [];
  let depth = 0;
  let holdsAValue = false;
  const endTheHead = () => {
    if (head.length) heads.push(head);
    head = [];
    holdsAValue = false;
  };
  for (const token of bodyTokens) {
    if (depth === 0 && isTheMark(token, "{") && !holdsAValue) endTheHead();
    if (depth === 0 && isTheMark(token, ";")) endTheHead();
    else if (depth === 0 && isTheMark(token, "=")) holdsAValue = true;
    else if (depth === 0 && !holdsAValue && !isOpeningMark(token)) head.push(token);
    else if (depth === 0 && !holdsAValue && isTheMark(token, "(")) head.push(token);
    if (isOpeningMark(token)) depth += 1;
    if (isClosingMark(token)) depth -= 1;
  }
  endTheHead();
  return heads;
};

const readVisibility = head => VISIBILITY_WORDS.find(word => head.some(token => isTheName(token, word))) ?? JAVA_VISIBILITIES.PACKAGE_PRIVATE;

const readMember = (head, simpleName) => {
  const visibility = readVisibility(head);
  const typeAt = head.findIndex((token, at) => isAName(token) && TYPE_WORDS.has(token.text) && isAName(head[at + 1]));
  if (typeAt >= 0) return { kind: MEMBER_KINDS.TYPE, name: head[typeAt + 1].text, visibility };

  const parametersAt = head.findIndex(token => isTheMark(token, "("));
  const nameToken = head[(parametersAt < 0 ? head.length : parametersAt) - 1];
  if (!isAName(nameToken) || head.some(token => isTheMark(token, ","))) return null;
  if (parametersAt < 0) return { kind: MEMBER_KINDS.FIELD, name: nameToken.text, visibility };
  return { kind: nameToken.text === simpleName ? MEMBER_KINDS.CONSTRUCTOR : MEMBER_KINDS.METHOD, name: nameToken.text, visibility };
};

const findTheDeclaration = (tokens, simpleName) => tokens.findIndex((token, at) => isAName(token) && TYPE_WORDS.has(token.text) && isTheName(tokens[at + 1], simpleName));

const readHeadOfTheType = (tokens, declarationAt) => {
  const before = tokens.slice(0, declarationAt);
  const lastEnd = before.findLastIndex(token => [";", "}", "{"].includes(token.text) && token.kind === TOKEN_KINDS.MARK);
  return before.slice(lastEnd + 1);
};

const readBodyOfTheKind = (bodyTokens, kindWord) => {
  if (kindWord !== "enum") return bodyTokens;
  let depth = 0;
  const constantsEnd = bodyTokens.findIndex(token => {
    if (isOpeningMark(token)) depth += 1;
    if (isClosingMark(token)) depth -= 1;
    return depth === 0 && isTheMark(token, ";");
  });
  return constantsEnd < 0 ? [] : bodyTokens.slice(constantsEnd + 1);
};

export const readJavaType = (text, file, simpleName) => {
  const tokens = leaveOutTheAnnotations(readCodeTokens(text, file).filter(token => token.kind !== TOKEN_KINDS.LINE_END));
  const declarationAt = findTheDeclaration(tokens, simpleName);
  if (declarationAt < 0) return null;

  const kindWord = tokens[declarationAt].text;
  const openAt = tokens.findIndex((token, at) => at > declarationAt && isTheMark(token, "{"));
  const members = listHeads(readBodyOfTheKind(readClassTokens(tokens, simpleName), kindWord)).map(head => readMember(head, simpleName)).filter(Boolean);
  return {
    kindWord,
    visibility: readVisibility(readHeadOfTheType(tokens, declarationAt)),
    extendsAType: tokens.slice(declarationAt, openAt).some(token => isTheName(token, "extends")),
    members,
  };
};
