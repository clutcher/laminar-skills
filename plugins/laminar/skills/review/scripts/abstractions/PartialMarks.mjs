import { ChangeKind, isARemoval } from "./AbstractionChange.mjs";
import { AbstractionsFile } from "./file/AbstractionsFile.mjs";

export class PartialMarks {
  constructor(abstractionsFile) {
    this.abstractionsFile = abstractionsFile;
    this.indexedFile = new AbstractionsFile(abstractionsFile);
  }

  listAbstractionIdsToMarkPartial() {
    return this.abstractionsFile.abstractions.filter(abstraction => this.isModifiedWithNoStatedInternals(abstraction)).map(abstraction => abstraction.id);
  }

  createAbstractionsFileWithThePartialMarks() {
    const idsToMark = new Set(this.listAbstractionIdsToMarkPartial());
    const changes = this.abstractionsFile.changes.map(change => (idsToMark.has(change.abstractionId) ? { ...change, isStatedOnlyInPart: true } : change));
    return { ...this.abstractionsFile, changes };
  }

  isModifiedWithNoStatedInternals(abstraction) {
    const change = this.indexedFile.findChange(abstraction.id);
    if (change?.kind !== ChangeKind.MODIFIED || change.isStatedOnlyInPart !== undefined) return false;
    return abstraction.internals === undefined && !this.hasStatedInnerAbstraction(abstraction);
  }

  hasStatedInnerAbstraction(abstraction) {
    return this.indexedFile.listInnerAbstractionsAndDecisions(abstraction.id).some(inner => !isARemoval(this.indexedFile.findChange(inner.id)));
  }
}
