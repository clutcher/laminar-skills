import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { isPlainObject } from "../../collections/PlainObject.mjs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { EnrichmentStop } from "../EnrichmentStop.mjs";

export const ENRICHMENTS_FILE = "enrichments.json";

const createKey = (name, target) => `${name}\n${target === undefined ? "" : target.createKey()}`;

function stopOnAnUnknownKey(object, allowedKeys, where) {
  if (!isPlainObject(object)) throw new EnrichmentStop(`${where} must be an object`);
  const unknownKey = Object.keys(object).find(key => !allowedKeys.includes(key));
  if (unknownKey !== undefined) throw new EnrichmentStop(`${where} holds the unknown key "${unknownKey}"`);
}

function createTarget(content, where) {
  if (content === undefined) return undefined;
  stopOnAnUnknownKey(content, ["ids"], `${where}.target`);
  const { ids } = content;
  const areIds = Array.isArray(ids) && ids.length > 0 && ids.every(id => typeof id === "string") && new Set(ids).size === ids.length;
  if (!areIds) throw new EnrichmentStop(`${where}.target must hold 1 or more different ids in the key "ids"`);
  return new TargetAbstractionIds(ids);
}

export class EnrichmentsFile {
  #enrichmentByKeyMap = new Map();

  constructor(filePath) {
    this.filePath = filePath;
  }

  static readFile(filePath, declarations) {
    const content = readJsonFile(filePath);
    try {
      return EnrichmentsFile.createFromJson(content, declarations, filePath);
    } catch (error) {
      if (!(error instanceof EnrichmentStop)) throw error;
      throw new EnrichmentStop(`${filePath}: ${error.message}`);
    }
  }

  static createFromJson(content, declarations, filePath) {
    stopOnAnUnknownKey(content, ["enrichments"], "the enrichments file");
    if (!Array.isArray(content.enrichments)) throw new EnrichmentStop('the key "enrichments" of the enrichments file must be a list');
    const declarationByNameMap = new Map(declarations.map(declaration => [declaration.name, declaration]));
    const enrichmentsFile = new EnrichmentsFile(filePath);
    content.enrichments.forEach((enrichment, index) => {
      const where = `enrichments[${index}]`;
      stopOnAnUnknownKey(enrichment, ["name", "target", "items"], where);
      const declaration = declarationByNameMap.get(enrichment.name);
      if (declaration === undefined) throw new EnrichmentStop(`${where} has the name ${JSON.stringify(enrichment.name)}, which no declaration has`);
      enrichmentsFile.addEnrichment(declaration.createEnrichment(enrichment.items, createTarget(enrichment.target, where)));
    });
    return enrichmentsFile;
  }

  addEnrichment(enrichment) {
    const key = createKey(enrichment.name, enrichment.target);
    if (this.#enrichmentByKeyMap.has(key)) throw new EnrichmentStop(`the enrichment "${enrichment.name}" stands 2 times about the same target`);
    this.#enrichmentByKeyMap.set(key, enrichment);
  }

  findEnrichment(declaration, target) {
    return this.#enrichmentByKeyMap.get(createKey(declaration.name, target));
  }

  findEnrichmentOfTheRun(declaration) {
    return this.findEnrichment(declaration, undefined);
  }

  listEnrichments(declaration) {
    return this.listEveryEnrichment().filter(enrichment => enrichment.name === declaration.name);
  }

  listEveryEnrichment() {
    return [...this.#enrichmentByKeyMap.values()];
  }

  createFileWithTheChanged(changeEnrichment) {
    const changedFile = new EnrichmentsFile(this.filePath);
    for (const enrichment of this.listEveryEnrichment()) {
      const changedEnrichment = changeEnrichment(enrichment);
      if (changedEnrichment !== undefined) changedFile.addEnrichment(changedEnrichment);
    }
    return changedFile;
  }

  convertToJson() {
    return {
      enrichments: this.listEveryEnrichment().map(({ name, target, items }) => ({ name, ...(target === undefined ? {} : { target: { ids: target.ids } }), items: items.convertToJson() })),
    };
  }

  toJSON() {
    return this.convertToJson();
  }
}
