import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { REBUILT_VALUE } from "../../../enrichments/declarations/RebuiltValue.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatChangeWord, formatSpanInItsSource, listLines, listPlacesOfTheLines, writeRelationText } from "./RelationText.mjs";
import { formatPlace, quote } from "./ShownLines.mjs";

function formatCallsOutsideTheValue(item) {
  const calls = item.items.listByRole("callOutsideTheValue");
  return `Calls outside the value: ${calls.length > 0 ? calls.map(({ name, place }) => `${quote(name)} at line ${place.fromLine}`).join(", ") : "none"}`;
}

const formatCaller = caller => [`Called at: ${quote(caller.name)} · ${formatPlace(caller.place)}`, fenceLines([caller])].join("\n");

const formatOtherInnerAbstraction = other => [
  `Other inner abstraction: ${quote(other.name)} · ${formatSpanInItsSource(other.place)} · ${formatCallsOutsideTheValue(other)}`,
  fenceLines(listLines(other)),
].join("\n");

export function writeRebuiltValueText(target, judgeCall, given) {
  const rebuilt = given.enrichments.findEnrichment(REBUILT_VALUE, target);
  // The target holds the method first, and the type of the value after it.
  const method = new JudgedAbstraction(new TargetAbstractionIds([target.ids[0]]), given);
  const valueType = rebuilt.items.findByRole("valueType");
  const callers = rebuilt.items.listByRole("caller");
  const otherInnerAbstractions = rebuilt.items.listByRole("otherInnerAbstraction");
  return writeRelationText({ judgeCall, relationWord: "rebuilt value", shownName: method.shownName, ownSource: method.path }, {
    blocks: [
      [`Value type: ${quote(valueType.name)} · ${formatSpanInItsSource(valueType.place)}`, fenceLines(listLines(valueType))].join("\n"),
      [
        `Rebuilt by: ${quote(method.shownName)} · ${formatSpanInItsSource(method.place)} · ${formatChangeWord(method.changeWord)} · takes ${quote(rebuilt.items.findByRole("parameterType").name)}`,
        formatCallsOutsideTheValue(rebuilt),
        fenceLines(listLines(rebuilt)),
      ].join("\n"),
      ...(callers.length > 0 ? callers.map(formatCaller) : ["Called at: none"]),
      `Other inner abstractions: ${otherInnerAbstractions.length}`,
      ...otherInnerAbstractions.map(formatOtherInnerAbstraction),
    ],
    places: [...[rebuilt, valueType].flatMap(listPlacesOfTheLines), ...callers.map(({ place }) => place), ...otherInnerAbstractions.flatMap(listPlacesOfTheLines)],
  }, given);
}
