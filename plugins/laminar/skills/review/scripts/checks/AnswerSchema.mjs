import { isPlainObject } from "../collections/PlainObject.mjs";

const CHECK_OF_THE_TYPE_MAP = new Map([
  ["object", isPlainObject],
  ["array", Array.isArray],
  ["string", value => typeof value === "string"],
  ["integer", Number.isInteger],
  ["number", value => typeof value === "number"],
  ["boolean", value => typeof value === "boolean"],
]);

const CHECKED_WORDS = Object.freeze(["type", "properties", "required", "items", "enum", "minItems"]);

export function stopOnAnUncheckedSchema(schema, schemaKey) {
  if (!isPlainObject(schema)) throw schemaKey.createStop("takes a JSON schema, which is an object");

  const uncheckedWord = Object.keys(schema).find(word => !CHECKED_WORDS.includes(word));
  if (uncheckedWord !== undefined) throw schemaKey.createInnerKey(uncheckedWord).createStop(`is a word of a JSON schema that the script does not check; it checks ${CHECKED_WORDS.join(", ")}`);
  if (schema.type !== undefined && !CHECK_OF_THE_TYPE_MAP.has(schema.type)) {
    throw schemaKey.createInnerKey("type").createStop(`names "${schema.type}"; the script checks the types ${[...CHECK_OF_THE_TYPE_MAP.keys()].join(", ")}`);
  }
  for (const [name, property] of Object.entries(schema.properties ?? {})) stopOnAnUncheckedSchema(property, schemaKey.createInnerKey("properties").createInnerKey(name));
  if (schema.items !== undefined) stopOnAnUncheckedSchema(schema.items, schemaKey.createInnerKey("items"));
}

function findProblemsOfTheProperties({ properties = {}, required = [] }, value, valuePath) {
  const missing = required.filter(name => !Object.hasOwn(value, name)).map(name => `"${valuePath}.${name}" is missing`);
  const inside = Object.entries(properties)
    .filter(([name]) => Object.hasOwn(value, name))
    .flatMap(([name, property]) => findProblemsOfTheSchema(property, value[name], `${valuePath}.${name}`));
  return [...missing, ...inside];
}

function findProblemsOfTheItems({ items, minItems = 0 }, value, valuePath) {
  const tooFew = value.length < minItems ? [`"${valuePath}" holds fewer than ${minItems} item(s)`] : [];
  const inside = items === undefined ? [] : value.flatMap((item, index) => findProblemsOfTheSchema(items, item, `${valuePath}[${index}]`));
  return [...tooFew, ...inside];
}

export function findProblemsOfTheSchema(schema, value, valuePath = "answer") {
  if (schema.type !== undefined && !CHECK_OF_THE_TYPE_MAP.get(schema.type)(value)) return [`"${valuePath}" is no ${schema.type}`];
  if (schema.enum !== undefined && !schema.enum.includes(value)) return [`"${valuePath}" is none of ${schema.enum.join(", ")}`];

  if (Array.isArray(value)) return findProblemsOfTheItems(schema, value, valuePath);
  return isPlainObject(value) ? findProblemsOfTheProperties(schema, value, valuePath) : [];
}
