import { ChangeKind, isARemoval } from "../../../abstractions/AbstractionChange.mjs";
import { CHANGE_MODES, PUBLIC_CHANGE_KINDS } from "../../../code/index.mjs";
import { convertToScaleOfTheGraph } from "../../findings/names/ScalesOfTheGraph.mjs";
import { readKindOfTheLinesOfAShape } from "../../prepare/abstractions/ChangesOfTheRun.mjs";

const readFirstLine = ({ ownLines, line }) => ownLines?.from || line || 0;

// The change of each place that the report names, as its own lines say it. The finding of a record takes it from the change of the record. A shape has no lines, so the kind of its change says it, and a document has no change, because all of it is new.
export class ChangeKindsOfTheReport {
  constructor(publicChangeKinds, abstractionsFile, mode) {
    this.mode = mode;
    this.publicChangeKinds = publicChangeKinds;
    this.abstractionsFile = abstractionsFile;
  }

  readKindOfTheFinding(finding) {
    return this.#findKindOfTheAbstraction(finding) ?? this.publicChangeKinds.readKindAtTheScale(convertToScaleOfTheGraph(finding.scale), finding.file, readFirstLine(finding));
  }

  readKindAtThePlace({ file, line }) {
    return this.publicChangeKinds.readKindAtThePlace(file, line);
  }

  #findKindOfTheAbstraction({ recordId }) {
    const change = recordId === undefined ? undefined : this.abstractionsFile.findChange(recordId);
    if (isARemoval(change)) return this.#readKindOfTheEnclosing(recordId);
    if (recordId !== undefined && this.mode === CHANGE_MODES.DOCUMENT) return PUBLIC_CHANGE_KINDS.CREATED;
    if (change !== undefined && this.mode === CHANGE_MODES.SHAPE) return readKindOfTheLinesOfAShape(change.kind);
    return change?.kindByItsLines;
  }

  // An abstraction that is gone has no lines, and what held it changed by losing it.
  #readKindOfTheEnclosing(recordId) {
    const { enclosingAbstractionId } = this.abstractionsFile.findAbstractionOrDecision(recordId);
    const kind = this.#findKindOfTheAbstraction({ recordId: enclosingAbstractionId }) ?? ChangeKind.UNCHANGED;
    return kind === ChangeKind.UNCHANGED ? ChangeKind.MODIFIED : kind;
  }
}
