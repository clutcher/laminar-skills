import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const DOCUMENT_SCRIPTS_FOLDER = path.join(here, "../../../../../plugins/laminar/skills/review/scripts/document/abstractions");

const SOURCE = "shop.md";

const createPlace = (heading, line) => ({ source: SOURCE, heading, fromLine: line, toLine: line });

export function createHeading(id, name, line, enclosingAbstractionId = undefined) {
  const namePlace = createPlace(name, line);
  return {
    id,
    name,
    namePlace,
    ...(enclosingAbstractionId === undefined ? {} : { enclosingAbstractionId }),
    limits: [],
    places: [namePlace],
  };
}

export const createText = (text, line) => ({ text, fromLine: line, toLine: line });

export const createAbstraction = (key, name, line, extra = {}) => ({ key, name: createText(name, line), limits: [], ...extra });

export const createRelation = (relation, fromKey, toKey, text, line) => ({ ...(relation === undefined ? {} : { relation }), fromKey, toKey, text: createText(text, line) });

export const createReading = (origin, abstractions, relations = [], extra = {}) => ({ origin, abstractions, relations, unread: [], ...extra });

export const findThingByName = (things, name) => things.find(thing => thing.name === name);

export const findNameOfTheEnclosing = (things, thing) => things.find(candidate => candidate.ref === thing.enclosingRef)?.name;
