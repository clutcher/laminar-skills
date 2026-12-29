import { Strategy } from "./Strategy.mjs";
import { listDeclarationHeads, NO_ENCLOSING_HEAD } from "../../inputs/source/declarations/SourceHeads.mjs";

export const readEnclosingHeadOrder = enclosingAbstraction => (enclosingAbstraction ? enclosingAbstraction.order : NO_ENCLOSING_HEAD);

export const findHeadsEnclosedBy = (enclosingAbstraction, source, scaleName) => listDeclarationHeads(source)
  .filter(head => head.enclosingHeadOrder === readEnclosingHeadOrder(enclosingAbstraction) && head.scale === scaleName);

export class AbstractionFinder extends Strategy {
  findIn(enclosingAbstraction, source) {
    return findHeadsEnclosedBy(enclosingAbstraction, source, this.scale.name);
  }
}
