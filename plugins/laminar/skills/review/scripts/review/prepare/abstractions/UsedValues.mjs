import { RelationKind } from "../../../abstractions/Abstraction.mjs";
import { buildWholeWordPattern, Scale } from "../../../code/index.mjs";
import { ReviewedAbstractionStop } from "../../abstractions/ReviewedAbstractionStop.mjs";

function findTheMethod({ id, path, usedIn }, judgedAbstractions) {
  const method = judgedAbstractions.find(judged => judged.scale === Scale.METHOD.name && judged.path === path && judged.displayName === usedIn);
  if (method === undefined) throw new ReviewedAbstractionStop(`${id} is used in ${usedIn}, which the run does not hold`);
  return method;
}

function createStatementOfTheUse({ path: source, lines }, usedName, readFileLines) {
  const ownLines = (readFileLines(source) ?? []).slice(lines.from - 1, lines.to);
  const index = Math.max(ownLines.findIndex(line => buildWholeWordPattern(usedName).test(line)), 0);
  return { text: (ownLines[index] ?? usedName).trim(), place: { source, fromLine: lines.from + index } };
}

// The relation from a changed method to a value that the change only uses, at the first line of the method that names it.
export const createRelationsOfTheUsedValues = (judgedAbstractions, readFileLines) => judgedAbstractions.filter(({ usedIn }) => usedIn).map(used => {
  const method = findTheMethod(used, judgedAbstractions);
  return { kind: RelationKind.DEPENDS, fromId: method.id, toId: used.id, statement: createStatementOfTheUse(method, used.name, readFileLines) };
});
