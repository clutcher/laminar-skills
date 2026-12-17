import { TOKEN_KINDS, isClosingMark, isOpeningMark, isTheMark } from "../check/CodeText.mjs";

const LANGUAGES_WITH_A_STATEMENT_PER_LINE = /\.(?:kts?|scala|groovy)$/;

const LANGUAGES_WITH_OPTIONAL_SEMICOLONS = /\.[cm]?[jt]sx?$/;

const WORDS_THAT_GO_ON_WITH_A_VALUE = new Set(["as", "in", "instanceof", "satisfies", "extends"]);

const MARKS_BEFORE_A_TYPE = new Set(["?", "!"]);

const FUNCTION_WORD = "function";

const isALineEnd = token => token.kind === TOKEN_KINDS.LINE_END;

const isAName = token => token?.kind === TOKEN_KINDS.NAME;

const startsTheNextStatement = (tokens, lineEndAt) => {
  const next = tokens.slice(lineEndAt + 1).find(token => !isALineEnd(token));
  const last = tokens.slice(0, lineEndAt).reverse().find(token => !isALineEnd(token));
  return !next || (isAName(next) && !WORDS_THAT_GO_ON_WITH_A_VALUE.has(next.text) && (last.kind !== TOKEN_KINDS.MARK || isClosingMark(last)));
};

const endsTheStatementAt = (tokens, at, file) => isTheMark(tokens[at], ";") || (isALineEnd(tokens[at])
  && (LANGUAGES_WITH_A_STATEMENT_PER_LINE.test(file) || (LANGUAGES_WITH_OPTIONAL_SEMICOLONS.test(file) && startsTheNextStatement(tokens, at))));

const findEndOfTheValue = (tokens, assignAt, file) => {
  let depth = 0;
  for (let at = assignAt + 1; at < tokens.length; at += 1) {
    if (isOpeningMark(tokens[at])) depth += 1;
    else if (isClosingMark(tokens[at])) depth -= 1;
    else if (depth === 0 && endsTheStatementAt(tokens, at, file)) return at;
  }
  return tokens.length - 1;
};

const findNameBeforeItsType = (tokens, colonAt) => {
  const before = MARKS_BEFORE_A_TYPE.has(tokens[colonAt - 1]?.text) ? colonAt - 2 : colonAt - 1;
  return isAName(tokens[before]) ? tokens[before] : null;
};

const findNameWithAType = (tokens, assignAt) => {
  let depth = 0;
  for (let at = assignAt - 1; at >= 0; at -= 1) {
    if (isClosingMark(tokens[at])) depth += 1;
    else if (isOpeningMark(tokens[at])) depth -= 1;
    else if (depth === 0 && (isTheMark(tokens[at], ";") || isALineEnd(tokens[at]))) return null;
    else if (depth === 0 && isTheMark(tokens[at], ":")) return findNameBeforeItsType(tokens, at);
  }
  return null;
};

const findAssignedName = (tokens, assignAt) => findNameWithAType(tokens, assignAt) ?? (isAName(tokens[assignAt - 1]) ? tokens[assignAt - 1] : null);

const holdsAFunction = valueTokens => valueTokens.some(token => isTheMark(token, "=>") || (isAName(token) && token.text === FUNCTION_WORD));

export const listAssignedValues = (tokens, file) => {
  const assignedValues = [];
  let depth = 0;
  for (let at = 0; at < tokens.length; at += 1) {
    if (isOpeningMark(tokens[at])) depth += 1;
    else if (isClosingMark(tokens[at])) depth -= 1;
    else if (depth === 0 && isTheMark(tokens[at], "=")) {
      const nameToken = findAssignedName(tokens, at);
      if (!nameToken) continue;

      const end = findEndOfTheValue(tokens, at, file);
      const valueTokens = tokens.slice(at + 1, end + 1);
      assignedValues.push({ nameToken, valueTokens, lastToken: tokens[end], isAFunction: holdsAFunction(valueTokens) });
      at = end;
    }
  }
  return assignedValues;
};
