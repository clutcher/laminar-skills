import { isATestFileOfTheModel, isAText, isMarkedUnchanged, readList } from "../model/DesignModel.mjs";
import { DEFECT_CODES, createRecheckDefect } from "./DesignDefect.mjs";
import { namesTwoBusinessRules } from "./RepeatedConditions.mjs";

const CONDITIONS_OF_A_REPEAT = 2;

const JOINED_TEXTS = /"\s*\+\s*"/g;

const TEXT_OR_TEXT_BLOCK = /"""([\s\S]*?)"""|"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)'|`([^`]*)`/g;

const WHERE = /\bwhere\b/i;

const END_OF_THE_CONDITIONS = /^(?:group\s+by|order\s+by|having|limit|offset|returning|union|for\s+update|on\s+conflict|fetch)\b/i;

const QUALIFIER = /\b(?:[a-z_][\w$]*\.)*([a-z_][\w$]*)\.(?=[a-z_"])/gi;

const TABLE_IN_A_QUERY = /(?:\b(?:from|join|update|using)\s+(?:only\s+)?|,\s*)((?:[a-z_][\w$]*\.)*[a-z_][\w$]*|\(\s*\))(?:\s+(?:as\s+)?(?!(?:where|set|join|on|inner|left|right|full|cross|natural|using|as|order|group)\b)([a-z_][\w$]*))?/gi;

const SELECTED_OR_SET = /\b(?:select\b[\s\S]*?(?=\bfrom\b|$)|set\b[\s\S]*?(?=\bfrom\b|$))/gi;

const KEY_COLUMN = /^"?(?:id|[\w$]+_id)"?\s*=\s/i;

const PLACE_OF_A_VALUE = /\?\d*|\$\d+|%s/g;

const COMPARISON = /^("?[a-z_][\w$]*"?)\s*(=|<>|!=|<=|>=|<|>|is\b|in\b|not\s+in\b|like\b|ilike\b|between\b|@>)\s*(.+)$/is;

const COLUMN_ALONE = /^"?[a-z_][\w$]*"?$/i;

const WORDS_THAT_ARE_VALUES = new Set(["true", "false", "null", "current_date", "current_timestamp"]);

const splitAtTheTopLevelAnd = text => {
  const pieces = [""];
  let depth = 0;
  for (const word of text.split(/(\band\b|[()])/i)) {
    if (word === "(") depth += 1;
    if (word === ")") depth -= 1;
    if (depth === 0 && /^and$/i.test(word)) pieces.push("");
    else pieces[pieces.length - 1] += word;
  }
  return pieces;
};

const readConditionsText = (queryText, startAt) => {
  let depth = 0;
  for (let at = startAt; at < queryText.length; at += 1) {
    if (queryText[at] === "(") depth += 1;
    if (queryText[at] === ")") depth -= 1;
    const startsAWord = /\W/.test(queryText[at - 1] ?? " ");
    if (depth < 0 || queryText[at] === ";" || (depth === 0 && startsAWord && END_OF_THE_CONDITIONS.test(queryText.slice(at)))) return queryText.slice(startAt, at);
  }
  return queryText.slice(startAt);
};

const readTextOfTheSameLevelBefore = (queryText, endAt) => {
  let depth = 0;
  let text = "";
  for (let at = endAt - 1; at >= 0; at -= 1) {
    const character = queryText[at];
    if (character === ";" || (character === "(" && depth === 0)) break;
    if (character === ")") depth += 1;
    if (depth === 0 || (depth === 1 && "()".includes(character))) text = `${character}${text}`;
    if (character === "(") depth -= 1;
  }
  return text;
};

const readTableOfNameMap = textBefore => {
  const tableOfNameMap = new Map();
  for (const [, table, alias] of textBefore.slice(textBefore.lastIndexOf(" union ") + 1).replace(SELECTED_OR_SET, match => (/^set/i.test(match) ? "" : " ")).matchAll(TABLE_IN_A_QUERY)) {
    const tableName = /^\(/.test(table) ? alias : table.split(".").pop();
    if (!tableName) continue;

    tableOfNameMap.set(tableName.toLowerCase(), tableName.toLowerCase());
    if (alias) tableOfNameMap.set(alias.toLowerCase(), tableName.toLowerCase());
  }
  return tableOfNameMap;
};

const listTablesOfTheCondition = (conditionText, tableOfNameMap) => {
  const qualifier = new RegExp(QUALIFIER.source, "i").exec(conditionText)?.[1].toLowerCase();
  return qualifier ? [tableOfNameMap.get(qualifier) ?? qualifier] : [...new Set(tableOfNameMap.values())];
};

const readCondition = (conditionText, tableOfNameMap) => {
  const comparison = COMPARISON.exec(conditionText.replace(QUALIFIER, "").replace(PLACE_OF_A_VALUE, "?").replace(/\s+/g, " ").trim().toLowerCase());
  if (!comparison) return [];

  const [, column, operator, value] = comparison;
  if (COLUMN_ALONE.test(value) && !WORDS_THAT_ARE_VALUES.has(value)) return [];
  return [{ key: `${column} ${operator} ${value}`, tables: listTablesOfTheCondition(conditionText, tableOfNameMap) }];
};

const listConditions = queryText => [...queryText.matchAll(new RegExp(WHERE, "gi"))].flatMap(where => {
  const tableOfNameMap = readTableOfNameMap(readTextOfTheSameLevelBefore(queryText, where.index));
  return splitAtTheTopLevelAnd(readConditionsText(queryText, where.index + where[0].length)).flatMap(conditionText => readCondition(conditionText, tableOfNameMap));
});

const listQueryTexts = code => [...code.replace(JOINED_TEXTS, "").matchAll(TEXT_OR_TEXT_BLOCK)]
  .map(match => match[1] ?? match[2] ?? match[3] ?? match[4])
  .filter(text => WHERE.test(text));

const readTextsOfTheValue = value => (WHERE.test(value) && !/^\s*["'`\w]+\s*\+|^\s*["`]/.test(value) ? [value] : listQueryTexts(value));

const listQueriesOfTheClass = theClass => [
  ...readList(theClass.fields).filter(field => isAText(field.value)).map(field => ({ name: field.name, texts: readTextsOfTheValue(field.value) })),
  ...readList(theClass.methods).filter(method => isAText(method.body) && !isMarkedUnchanged(method)).map(method => ({ name: method.name, texts: listQueryTexts(method.body) })),
].filter(({ texts }) => texts.length).map(({ name, texts }) => ({ name, conditions: texts.flatMap(listConditions) }));

const readsTheSameTable = (first, second) => !first.tables.length || !second.tables.length || first.tables.some(table => second.tables.includes(table));

const listSharedKeys = (first, second) => [...new Set(first.conditions
  .filter(condition => second.conditions.some(other => other.key === condition.key && readsTheSameTable(condition, other)))
  .map(({ key }) => key))].sort();

const listRepeatedConditions = queries => {
  const namesBySharedKeysMap = new Map();
  queries.forEach((first, at) => {
    for (const second of queries.slice(at + 1)) {
      const sharedKeys = listSharedKeys(first, second);
      if (sharedKeys.length < CONDITIONS_OF_A_REPEAT || sharedKeys.every(key => KEY_COLUMN.test(key))) continue;

      const joinedKeys = sharedKeys.map(key => `\`${key}\``).join(", ");
      namesBySharedKeysMap.set(joinedKeys, new Set([...(namesBySharedKeysMap.get(joinedKeys) || []), first.name, second.name]));
    }
  });
  return [...namesBySharedKeysMap].map(([joinedKeys, names]) => ({ joinedKeys, names: [...names] }));
};

const describeTheRepeat = (model, theClass, { joinedKeys, names }) => `the queries ${names.join(" and ")} of ${model.getClassDisplayName(theClass)} test the same conditions, ${joinedKeys}, so the rule for which rows these are can stand in ${names.length} places: give these rows 1 name that each of the queries reads, such as 1 with clause, or answer under scriptCases with businessRules, the 2 business rules, and a reason that says why the queries only look alike`;

export const findRepeatedQueryConditionDefects = model => model.classes
  .filter(theClass => model.isChangedClass(theClass) && !isATestFileOfTheModel(model, theClass.file || ""))
  .flatMap(theClass => listRepeatedConditions(listQueriesOfTheClass(theClass)).map(repeat => ({
    ...createRecheckDefect(DEFECT_CODES.REPEATED_QUERY_CONDITIONS, model.getClassPath(theClass), describeTheRepeat(model, theClass, repeat)),
    answerTest: (_model, _theClass, _reason, scriptCase) => namesTwoBusinessRules(scriptCase),
  })));
