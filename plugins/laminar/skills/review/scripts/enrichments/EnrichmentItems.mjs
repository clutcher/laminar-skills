import { REQUIRED_SOURCE_PLACE_KEYS, SOURCE_PLACE_KEYS } from "../abstractions/Abstraction.mjs";
import { createPlaceWithItsLastLine } from "../abstractions/SourcePlace.mjs";
import { isPlainObject } from "../collections/PlainObject.mjs";
import { EnrichmentStop } from "./EnrichmentStop.mjs";

const isAText = value => typeof value === "string";

const isAPlace = value => isPlainObject(value)
  && Object.keys(value).every(key => SOURCE_PLACE_KEYS.includes(key))
  && REQUIRED_SOURCE_PLACE_KEYS.every(key => key in value)
  && !("toLine" in value && !("fromLine" in value));

const VALUE_CHECK_BY_FIELD_MAP = new Map([
  ["kind", { holds: isAText, words: "a text" }],
  ["id", { holds: isAText, words: "a text" }],
  ["recordId", { holds: isAText, words: "a text" }],
  ["name", { holds: isAText, words: "a text" }],
  ["text", { holds: isAText, words: "a text" }],
  ["value", { holds: value => isAText(value) || typeof value === "number", words: "a text or a number" }],
  ["place", { holds: isAPlace, words: `a place with "source", and beside it only "heading", "fromLine" and, after a "fromLine", "toLine"` }],
]);

const listDeclaredFields = ({ has = [], mayHave = [] }) => [...has, ...mayHave];

function stopOnAFieldThatIsNotAllowed(fields, word, role, where) {
  const declaredFields = listDeclaredFields(word);
  for (const [field, value] of Object.entries(fields)) {
    if (!declaredFields.includes(field)) throw new EnrichmentStop(`${where}: the role "${role}" holds the field "${field}", which its declaration does not name`);
    const { holds, words } = VALUE_CHECK_BY_FIELD_MAP.get(field);
    if (!holds(value)) throw new EnrichmentStop(`${where}: the field "${field}" of the role "${role}" must hold ${words}`);
  }
  const missingField = (word.has ?? []).find(field => !(field in fields));
  if (missingField !== undefined) throw new EnrichmentStop(`${where}: the role "${role}" lacks the field "${missingField}"`);
}

export const ANY_NUMBER_OF_TIMES = Number.POSITIVE_INFINITY;

const countItems = count => `${count} item${count === 1 ? "" : "s"}`;

function stopOnARoleOfAWrongCount(role, { mayBeMissing, times = 1 }, count, where) {
  if (count === 0) {
    if (mayBeMissing) return;
    throw new EnrichmentStop(`${where} lacks the role "${role}"`);
  }
  if (times === ANY_NUMBER_OF_TIMES || count === times) return;
  throw new EnrichmentStop(`${where} must hold ${countItems(times)} of the role "${role}" and holds ${count}`);
}

export class EnrichmentItems {
  #items;
  #words;
  #where;

  constructor(items, words, where) {
    this.#items = items;
    this.#words = words;
    this.#where = where;
  }

  static createFromContent(content, words, where, itemsPath = "items") {
    if (!Array.isArray(content)) throw new EnrichmentStop(`${where} must hold its items in a list, at ${itemsPath}`);
    const items = content.map((item, index) => EnrichmentItems.#createItem(item, words, where, `${itemsPath}[${index}]`));
    return new EnrichmentItems(items, words, where);
  }

  static #createItem(content, words, where, itemPath) {
    const whereTheItemStands = `${where}, at ${itemPath}`;
    if (!isPlainObject(content)) throw new EnrichmentStop(`${whereTheItemStands}: the item is no object`);
    const { role, items = [], ...fields } = content;
    if (!Object.hasOwn(words, role)) throw new EnrichmentStop(`${whereTheItemStands}: the role ${JSON.stringify(role)} is not declared at this place`);
    const word = words[role];
    stopOnAFieldThatIsNotAllowed(fields, word, role, whereTheItemStands);
    const innerItems = EnrichmentItems.createFromContent(items, word.items ?? {}, where, `${itemPath}.items`);
    innerItems.stopOnRolesOfAWrongCount(`${whereTheItemStands}: the item of the role "${role}"`);
    const completeFields = fields.place === undefined ? fields : { ...fields, place: createPlaceWithItsLastLine(fields.place) };
    return Object.freeze({ role, ...completeFields, items: innerItems });
  }

  stopOnRolesOfAWrongCount(where) {
    for (const [role, word] of Object.entries(this.#words)) {
      stopOnARoleOfAWrongCount(role, word, this.#items.filter(item => item.role === role).length, where);
    }
  }

  isEmpty() {
    return this.#items.length === 0;
  }

  findByRole(role) {
    return this.listByRole(role)[0];
  }

  listByRole(role) {
    if (!Object.hasOwn(this.#words, role)) throw new EnrichmentStop(`${this.#where}: a reader asks for the role "${role}", which is not declared at this place`);
    return this.#items.filter(item => item.role === role);
  }

  listPlacedTexts(itemsPath = "items") {
    return this.#items.flatMap(({ text, place, items }, index) => {
      const itemPath = `${itemsPath}[${index}]`;
      const placedText = text === undefined || place === undefined ? [] : [{ text, place, itemPath }];
      return [...placedText, ...items.listPlacedTexts(`${itemPath}.items`)];
    });
  }

  createItemsWhere(isKept) {
    return new EnrichmentItems(this.#items.filter(isKept), this.#words, this.#where);
  }

  convertToJson() {
    return this.#items.map(({ items, ...fields }) => (items.isEmpty() ? fields : { ...fields, items: items.convertToJson() }));
  }

  toJSON() {
    return this.convertToJson();
  }
}
