import { namesTheSubject } from "./Abstraction.mjs";
import { AbstractionsFile } from "./file/AbstractionsFile.mjs";

const isARoot = ({ enclosingAbstractionId }) => enclosingAbstractionId === undefined;

const isTheRootOfADocument = abstraction => isARoot(abstraction) && namesTheSubject(abstraction);

export class EnclosingChains {
  constructor(abstractions) {
    this.indexedFile = new AbstractionsFile({ abstractions });
    this.holdsTheRootOfADocument = abstractions.some(isTheRootOfADocument);
  }

  isUnderPrefix(abstractionId, prefix) {
    const chain = [abstractionId, ...this.indexedFile.listEnclosingAbstractions(abstractionId).map(({ id }) => id)];
    return chain.some(id => id === prefix || id.startsWith(`${prefix}/`));
  }

  isAnOutermostName(abstractionId) {
    const enclosing = this.indexedFile.findAbstractionOrDecision(this.indexedFile.findAbstractionOrDecision(abstractionId).enclosingAbstractionId);
    return enclosing !== undefined && this.standsForTheSource(enclosing);
  }

  standsForTheSource(abstraction) {
    return isTheRootOfADocument(abstraction) || (isARoot(abstraction) && !this.holdsTheRootOfADocument);
  }
}
