import { isPlainObject } from "../collections/PlainObject.mjs";

const NUMBER_TYPES = Object.freeze(["number", "numberOrZero", "numbers"]);

const listLineNumbers = lines => lines.map(({ number }) => number);

function findNumberFieldOfTheSameItem(form, formsOfTheItem) {
  const sourceForm = formsOfTheItem[form.of];
  if (sourceForm === form || !NUMBER_TYPES.includes(sourceForm?.type)) return undefined;
  return sourceForm;
}

function stopOnAnUnknownNumberSource(key, form, { formsOfTheItem, numberedFields }) {
  const ofKey = key.createInnerKey("of");
  const source = ofKey.readText(form.of);
  const sourceForm = findNumberFieldOfTheSameItem(form, formsOfTheItem);
  if (sourceForm === undefined) {
    if (numberedFields.includes(source)) return;
    throw ofKey.createStop(`names "${source}", which is no numbered field that the step sees and no number field of the same item`);
  }
  if (findNumberFieldOfTheSameItem(sourceForm, formsOfTheItem) !== undefined) {
    throw ofKey.createStop(`names "${source}", which takes its numbers from another field of the same item, so no numbered field bounds them`);
  }
}

function stopOnAnEachOnceOutOfForm(key, eachOnce, itemForms, numberedFields) {
  key.stopOnUnknownOrMissingKeys(eachOnce, ["field", "of"]);
  if (!NUMBER_TYPES.includes(itemForms[eachOnce.field]?.type)) {
    throw key.createInnerKey("field").createStop(`names "${eachOnce.field}", which is no number field of the item`);
  }
  if (!numberedFields.includes(eachOnce.of)) {
    throw key.createInnerKey("of").createStop(`names "${eachOnce.of}", which is no numbered field and no answer of the type numbers that the step sees`);
  }
}

function createObjectSchema(forms) {
  const properties = {};
  for (const [name, form] of Object.entries(forms)) {
    properties[name] = ANSWER_TYPE_MAP[form.type].createSchema(form);
  }
  return { type: "object", additionalProperties: false, required: Object.keys(forms), properties };
}

function findProblemsOfTheObject(forms, value, valuePath, fields) {
  if (!isPlainObject(value)) return [`"${valuePath}" is no object`];

  const problems = [];
  for (const name of Object.keys(value)) {
    if (!Object.hasOwn(forms, name)) problems.push(`"${valuePath}.${name}" is no field of the answer form`);
  }
  for (const [name, form] of Object.entries(forms)) {
    const fieldPath = `${valuePath}.${name}`;
    if (!Object.hasOwn(value, name)) {
      problems.push(`"${fieldPath}" is missing`);
      continue;
    }
    const answerContext = { valuePath: fieldPath, formsOfTheItem: forms, fieldsOfTheItem: value, fields };
    problems.push(...ANSWER_TYPE_MAP[form.type].findProblems(form, value[name], answerContext));
  }
  return problems;
}

function findProblemsOfTheNumber(number, form, smallestNumber, { valuePath, formsOfTheItem, fieldsOfTheItem, fields }) {
  if (!Number.isInteger(number)) return [`"${valuePath}" is no whole number`];

  const isFromTheSameItem = findNumberFieldOfTheSameItem(form, formsOfTheItem) !== undefined;
  const sourceNumbers = isFromTheSameItem ? [fieldsOfTheItem[form.of]].flat().filter(sourceNumber => sourceNumber !== 0) : listLineNumbers(fields[form.of]);
  const allowedNumbers = smallestNumber === 0 ? [0, ...sourceNumbers] : sourceNumbers;
  if (!allowedNumbers.includes(number)) return [`"${valuePath}" is ${number}, which is no number of "${form.of}"`];
  return [];
}

function findProblemsOfTheNumbers(form, numbers, answerContext) {
  const { valuePath } = answerContext;
  if (!Array.isArray(numbers)) return [`"${valuePath}" is no list`];

  const problems = numbers.flatMap(number => findProblemsOfTheNumber(number, form, 1, answerContext));
  if (new Set(numbers).size !== numbers.length) problems.push(`"${valuePath}" holds 1 number twice`);
  return problems;
}

function findProblemsOfEachOnce({ field, of }, items, { valuePath, fields }) {
  const standingNumbers = items.flatMap(item => [item?.[field]].flat());
  const problems = [];
  for (const number of listLineNumbers(fields[of])) {
    const count = standingNumbers.filter(standing => standing === number).length;
    if (count !== 1) problems.push(`"${valuePath}" holds the number ${number} of "${of}" ${count} times under "${field}", and it takes it once`);
  }
  return problems;
}

function findProblemsOfTheList(form, items, answerContext) {
  const { valuePath, fields } = answerContext;
  if (!Array.isArray(items)) return [`"${valuePath}" is no list`];

  const { least = 0, eachOnce } = form;
  return [
    ...(items.length < least ? [`"${valuePath}" holds ${items.length} item(s), and it takes ${least} or more`] : []),
    ...items.flatMap((item, index) => findProblemsOfTheObject(form.item, item, `${valuePath}[${index}]`, fields)),
    ...(eachOnce === undefined ? [] : findProblemsOfEachOnce(eachOnce, items, answerContext)),
  ];
}

const NUMBER_TYPE_MAP = Object.freeze({
  number: Object.freeze({
    requiredKeys: ["of"],
    stopOnAFormOutOfForm: stopOnAnUnknownNumberSource,
    createSchema: () => ({ type: "integer", minimum: 1 }),
    findProblems: (form, value, answerContext) => findProblemsOfTheNumber(value, form, 1, answerContext),
  }),
  numberOrZero: Object.freeze({
    requiredKeys: ["of"],
    stopOnAFormOutOfForm: stopOnAnUnknownNumberSource,
    createSchema: () => ({ type: "integer", minimum: 0 }),
    findProblems: (form, value, answerContext) => findProblemsOfTheNumber(value, form, 0, answerContext),
  }),
  numbers: Object.freeze({
    requiredKeys: ["of"],
    stopOnAFormOutOfForm: stopOnAnUnknownNumberSource,
    createSchema: () => ({ type: "array", items: { type: "integer", minimum: 1 } }),
    findProblems: findProblemsOfTheNumbers,
  }),
});

const ANSWER_TYPE_MAP = Object.freeze({
  text: Object.freeze({
    requiredKeys: ["words"],
    stopOnAFormOutOfForm: (key, form) => key.createInnerKey("words").readCount(form.words),
    createSchema: form => ({ type: "string", description: `${form.words} words or fewer` }),
    findProblems: (form, value, { valuePath }) => (typeof value === "string" ? [] : [`"${valuePath}" is no text`]),
  }),
  yesOrNo: Object.freeze({
    requiredKeys: [],
    stopOnAFormOutOfForm: () => {},
    createSchema: () => ({ type: "boolean" }),
    findProblems: (form, value, { valuePath }) => (typeof value === "boolean" ? [] : [`"${valuePath}" is no yes or no`]),
  }),
  oneOf: Object.freeze({
    requiredKeys: ["values"],
    stopOnAFormOutOfForm: (key, form) => key.createInnerKey("values").readList(form.values),
    createSchema: form => ({ type: "string", enum: [...form.values] }),
    findProblems: (form, value, { valuePath }) => (form.values.includes(value) ? [] : [`"${valuePath}" is none of ${form.values.join(", ")}`]),
  }),
  ...NUMBER_TYPE_MAP,
  list: Object.freeze({
    requiredKeys: ["item"],
    optionalKeys: ["eachOnce", "least"],
    stopOnAFormOutOfForm(key, form, { numberedFields }) {
      stopOnAnAnswerFormOutOfForm(key.createInnerKey("item"), form.item, numberedFields);
      if (form.least !== undefined) key.createInnerKey("least").readCount(form.least);
      if (form.eachOnce !== undefined) stopOnAnEachOnceOutOfForm(key.createInnerKey("eachOnce"), form.eachOnce, form.item, numberedFields);
    },
    createSchema: form => ({ type: "array", items: createObjectSchema(form.item) }),
    findProblems: findProblemsOfTheList,
  }),
});

export function stopOnAnAnswerFormOutOfForm(key, forms, numberedFields) {
  for (const [name, form] of key.readEntries(forms)) {
    const fieldKey = key.createInnerKey(name);
    fieldKey.readEntries(form);
    if (!Object.hasOwn(ANSWER_TYPE_MAP, form.type)) {
      throw fieldKey.createInnerKey("type").createStop(`holds the unknown answer type "${form.type}"; the answer types are ${Object.keys(ANSWER_TYPE_MAP).join(", ")}`);
    }
    const answerType = ANSWER_TYPE_MAP[form.type];
    fieldKey.stopOnUnknownOrMissingKeys(form, ["type", ...answerType.requiredKeys], answerType.optionalKeys);
    answerType.stopOnAFormOutOfForm(fieldKey, form, { formsOfTheItem: forms, numberedFields });
  }
}

export function createAnswerSchema(form) {
  return createObjectSchema(form);
}

function listItemsOfTheAskedNumbers(form, items, answerContext) {
  if (form.eachOnce === undefined || !Array.isArray(items) || findProblemsOfEachOnce(form.eachOnce, items, answerContext).length > 0) return items;

  const { field, of } = form.eachOnce;
  const { fields } = answerContext;
  if (form.item[field].type !== "number") return items;

  const askedNumbers = listLineNumbers(fields[of]);
  const isAnItemTooMany = item => !askedNumbers.includes(item?.[field]);
  const isWrongOnlyInItsNumber = item => Number.isInteger(item?.[field]) && findProblemsOfTheObject(form.item, item, "item", fields).length === 1;
  return items.filter(isAnItemTooMany).every(isWrongOnlyInItsNumber) ? items.filter(item => !isAnItemTooMany(item)) : items;
}

export function createAnswerWithoutTheItemsTooMany(form, answer, fields) {
  if (!isPlainObject(answer)) return answer;

  const keptAnswer = { ...answer };
  for (const [name, fieldForm] of Object.entries(form)) {
    if (Object.hasOwn(answer, name)) keptAnswer[name] = listItemsOfTheAskedNumbers(fieldForm, answer[name], { valuePath: name, fields });
  }
  return keptAnswer;
}

export function findProblemsOfTheAnswer(form, answer, fields) {
  return findProblemsOfTheObject(form, answer, "answer", fields);
}
