const TEXT_TYPE = "text";

const NUMBERS_TYPE = "numbers";

const LIST_TYPE = "list";

const NUMBER_TYPE = "number";

function formatClosedValue(form, value) {
  if (form.type !== NUMBERS_TYPE) return JSON.stringify(value);
  return JSON.stringify([...new Set(value)].sort((left, right) => left - right));
}

const isTheNumberThatEachItemStandsFor = (itemName, itemForm, eachOnce) => itemName === eachOnce?.field && itemForm.type === NUMBER_TYPE;

function formatTheNumberOfTheItem(item, itemForms, eachOnce) {
  const numberName = Object.keys(itemForms).find(itemName => isTheNumberThatEachItemStandsFor(itemName, itemForms[itemName], eachOnce));
  return numberName === undefined ? "" : `${item[numberName]}: `;
}

function listClosedValuesOfTheList(listName, { item: itemForms, eachOnce }, items) {
  const values = [];
  for (const [itemName, itemForm] of Object.entries(itemForms)) {
    if (isTheNumberThatEachItemStandsFor(itemName, itemForm, eachOnce)) continue;
    if (itemForm.type === TEXT_TYPE || !items.every(item => item[itemName] !== undefined)) continue;

    const itemValues = items.map(item => `${formatTheNumberOfTheItem(item, itemForms, eachOnce)}${formatClosedValue(itemForm, item[itemName])}`).sort();
    values.push([`${listName}.${itemName}`, `[${itemValues.join(",")}]`]);
  }
  return values;
}

export function listClosedValuesByFieldNameMap(answerForm, answer) {
  if (answerForm === undefined) throw new Error("the call answers in a JSON schema (answerSchema), and closed fields are read from an answer form only");

  const values = [];
  for (const [fieldName, form] of Object.entries(answerForm)) {
    if (form.type === TEXT_TYPE || answer[fieldName] === undefined) continue;

    if (form.type === LIST_TYPE) values.push(...listClosedValuesOfTheList(fieldName, form, answer[fieldName]));
    else values.push([fieldName, formatClosedValue(form, answer[fieldName])]);
  }
  return new Map(values);
}
