import { ENTRY_BOUNDARY } from "../../../../enrichments/declarations/EntryBoundary.mjs";
import { IN_OUT_OPERATION } from "../../../../enrichments/declarations/InOutOperation.mjs";

const mayDecide = ({ items }) => items.findByRole("mayDecide") !== undefined;

const createReadPlace = readAt => ({
  path: readAt.place.source,
  line: readAt.place.fromLine,
  displayName: readAt.items.findByRole("method")?.name,
  decision: mayDecide(readAt),
  lines: readAt.items.listByRole("line").map(({ place }) => ({ line: place.fromLine })),
});

const createCaller = ({ items }) => ({
  reached: items.listByRole("reachedAt").map(createReadPlace),
  readPlaces: items.listByRole("readAt").map(createReadPlace),
});

// The lines of the in and out side and of the callers of an entry that may decide what the domain decides, as the enrichments of the run mark them.
export function readPlacesThatMayDecide(enrichments, abstractions) {
  const abstractionByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, abstraction]));
  const inOutOperations = enrichments.listEnrichments(IN_OUT_OPERATION).map(({ target, items }) => {
    const { name, places: [{ source }] } = abstractionByIdMap.get(target.ids[0]);
    return { path: source, name, decisionLines: items.listByRole("line").filter(mayDecide).map(({ place }) => place.fromLine) };
  });
  const entryBoundaries = enrichments.listEnrichments(ENTRY_BOUNDARY).map(({ items }) => ({ callers: items.listByRole("callerApplication").map(createCaller) }));
  return { inOutOperations, entryBoundaries };
}
