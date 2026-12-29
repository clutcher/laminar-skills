import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

export const PIECES_OF_THE_INTERNALS = new EnrichmentDeclaration("piecesOfTheInternals", {
  piece: { times: ANY_NUMBER_OF_TIMES, has: ["place", "text"], mayHave: ["name"], items: { cell: { mayBeMissing: true, times: ANY_NUMBER_OF_TIMES, has: ["text"], mayHave: ["name"] } } },
}, { targetIdCount: 1 });

const createNameField = name => (name === undefined ? {} : { name });

function createItemOfThePiece({ text, name, cells = [], place }) {
  const items = cells.map(cell => ({ role: "cell", ...createNameField(cell.columnName), text: cell.text }));
  return { role: "piece", ...createNameField(name), place, text, ...(items.length === 0 ? {} : { items }) };
}

function readPieceOfTheItem({ text, name, place, items }) {
  const cells = items.listByRole("cell").map(cell => ({ ...(cell.name === undefined ? {} : { columnName: cell.name }), text: cell.text }));
  return { text, ...createNameField(name), ...(cells.length === 0 ? {} : { cells }), place };
}

export const createPiecesOfTheInternals = (abstractionId, pieces) =>
  PIECES_OF_THE_INTERNALS.createEnrichment(pieces.map(createItemOfThePiece), new TargetAbstractionIds([abstractionId]));

export function findPiecesOfTheInternals(enrichments, abstractionId) {
  const enrichment = enrichments.findEnrichment(PIECES_OF_THE_INTERNALS, new TargetAbstractionIds([abstractionId]));
  return enrichment?.items.listByRole("piece").map(readPieceOfTheItem);
}
