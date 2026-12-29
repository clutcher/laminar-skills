import { buildEnrichment } from "./Enrichment.mjs";
import { EnrichmentItems } from "./EnrichmentItems.mjs";
import { EnrichmentStop } from "./EnrichmentStop.mjs";

const nameTheTarget = target => (target === undefined ? "the whole run" : JSON.stringify(target.ids));

export class EnrichmentDeclaration {
  #words;
  #targetIdCount;

  constructor(name, words, { targetIdCount } = {}) {
    this.name = name;
    this.#words = words;
    this.#targetIdCount = targetIdCount;
  }

  createEnrichment(items, target) {
    const where = `the enrichment "${this.name}" about ${nameTheTarget(target)}`;
    this.#stopOnATargetOfAnotherSize(target, where);
    const enrichmentItems = EnrichmentItems.createFromContent(items, this.#words, where);
    if (!enrichmentItems.isEmpty()) enrichmentItems.stopOnRolesOfAWrongCount(where);
    return buildEnrichment(this.name, target, enrichmentItems);
  }

  #stopOnATargetOfAnotherSize(target, where) {
    const idCount = target?.ids.length ?? 0;
    if (this.#targetIdCount === undefined || idCount === this.#targetIdCount) return;
    const wanted = this.#targetIdCount === 0 ? "takes no target, because it is about the whole run" : `takes a target with ${this.#targetIdCount} id(s)`;
    throw new EnrichmentStop(`${where} ${wanted}`);
  }
}
