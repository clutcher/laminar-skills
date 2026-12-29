import { IN_OUT_OPERATION } from "../../../enrichments/declarations/InOutOperation.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatChangeWord, formatSpanInItsSource, writeRelationText } from "./RelationText.mjs";
import { holdsTheRole, quote } from "./ShownLines.mjs";

export const listSectionsOfAnInOutOperation = judged => [{ name: "inOutMethod", lines: judged.listItems(IN_OUT_OPERATION, "line") }];

export function writeInOutOperationText(target, judgeCall, given) {
  const judged = new JudgedAbstraction(target, given);
  const [side] = judged.listItems(IN_OUT_OPERATION, "side");
  const lines = judged.listItems(IN_OUT_OPERATION, "line");
  const decisionLines = lines.filter(line => holdsTheRole(line, "mayDecide")).map(({ place }) => place.fromLine);
  return writeRelationText({ judgeCall, relationWord: "in or out operation", shownName: judged.shownName, ownSource: judged.path }, {
    blocks: [[
      `Side: ${side.value} · ${side.text}`,
      `Operation: ${quote(judged.shownName)} · ${formatSpanInItsSource(judged.place)} · ${formatChangeWord(judged.changeWord)}`,
      `Decision lines: ${decisionLines.join(", ")}`,
      fenceLines(lines),
    ].join("\n")],
    places: lines.map(({ place }) => place),
  }, given);
}
