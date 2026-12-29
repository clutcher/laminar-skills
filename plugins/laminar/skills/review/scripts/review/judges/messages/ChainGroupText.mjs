import { CHAIN_GROUP } from "../../../enrichments/declarations/ChainGroup.mjs";
import { fenceLines, formatSpanInItsSource, listLines, listPlacesOfTheLines, writeRelationText } from "./RelationText.mjs";
import { formatPlace, holdsTheRole, quote } from "./ShownLines.mjs";

const formatCallersOutside = method => `callers outside the group: ${method.items.findByRole("callersOutside")?.value ?? 0}`;

function formatCalledAt(method) {
  const callers = method.items.listByRole("calledAt");
  return callers.length > 0 ? ["Called at:", ...callers.map(({ name, place }) => `- ${quote(name)} · ${formatPlace(place)}`)].join("\n") : "Called at: none";
}

const formatMethodHead = method => [`Method: ${quote(method.name)} · ${formatSpanInItsSource(method.place)}`, ...(holdsTheRole(method, "start") ? ["start"] : []), formatCallersOutside(method)].join(" · ");

const formatStopHead = stop => `Stop: ${quote(stop.name)} · ${formatPlace(stop.place)} · ${formatCallersOutside(stop)}`;

const formatBlock = formatHead => method => [formatHead(method), formatCalledAt(method), fenceLines(listLines(method))].join("\n");

export function writeChainGroupText(target, judgeCall, given) {
  const { items } = given.enrichments.findEnrichment(CHAIN_GROUP, target);
  const methods = items.listByRole("method");
  const stops = items.listByRole("stop");
  const start = methods.find(method => holdsTheRole(method, "start")) ?? methods[0];
  return writeRelationText({ judgeCall, relationWord: "chain group", shownName: start.name, ownSource: start.place.source, isPathShown: false }, {
    blocks: [`Methods: ${methods.length} · Stops: ${stops.length}`, ...methods.map(formatBlock(formatMethodHead)), ...stops.map(formatBlock(formatStopHead))],
    places: [...methods, ...stops].flatMap(listPlacesOfTheLines),
  }, given);
}
