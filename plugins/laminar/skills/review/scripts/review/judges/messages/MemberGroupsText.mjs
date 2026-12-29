import { MEMBER_GROUPS } from "../../../enrichments/declarations/MemberGroups.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { TEST_FRICTION } from "../../../enrichments/declarations/TestFriction.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { formatTestFriction } from "./AbstractionText.mjs";
import { formatChangeWord, formatNames, formatSpanInItsSource, writeRelationText } from "./RelationText.mjs";
import { formatSpan, holdsTheRole, listNames, quote } from "./ShownLines.mjs";
import { formatSliceBlock, listShownPlaces } from "./SliceSections.mjs";

const NOT_READ = "not read";

function formatField({ name, place, items }) {
  const type = items.findByRole("type");
  return `Field: ${quote(name)} · line ${place.fromLine} · type ${type === undefined ? NOT_READ : quote(type.name)}`;
}

function formatMethod(method) {
  const returnedTypes = listNames(method, "returnedType");
  const memberGroup = method.items.findByRole("memberGroup");
  return [
    `Method: ${quote(method.items.findByRole("displayName").name)} · ${formatSpan(method.place)} · ${holdsTheRole(method, "isExposed") ? "exposed" : "private"}`,
    `reads: ${formatNames(listNames(method, "readField"))}`,
    `writes: ${formatNames(listNames(method, "writtenField"))}`,
    `takes: ${formatNames(listNames(method, "takenType"))}`,
    `returns: ${returnedTypes.length > 0 ? formatNames(returnedTypes) : NOT_READ}`,
    `calls types: ${formatNames(listNames(method, "calledType"))}`,
    `calls: ${formatNames(listNames(method, "calledMethod"))}`,
    `called by: ${formatNames(listNames(method, "callingMethod"))}`,
    memberGroup === undefined ? "member group none" : `member group ${memberGroup.value}`,
  ].join(" · ");
}

const formatCallInto = ({ name, place, items }) => `${quote(items.findByRole("caller").name)} calls ${quote(name)} at ${place.fromLine}`;

function formatMemberGroup(memberGroup) {
  const callsInto = memberGroup.items.listByRole("callInto");
  return [
    `Member group ${memberGroup.value}: methods ${formatNames(listNames(memberGroup, "method"))}`,
    `fields: ${formatNames(listNames(memberGroup, "field"))}`,
    `types: ${formatNames(listNames(memberGroup, "type"))}`,
    `calls into: ${callsInto.length > 0 ? callsInto.map(formatCallInto).join(", ") : "none"}`,
  ].join(" · ");
}

export function writeMemberGroupsText(target, judgeCall, given) {
  const groups = given.enrichments.findEnrichment(MEMBER_GROUPS, target);
  const judged = new JudgedAbstraction(target, given);
  const fields = groups.items.listByRole("field");
  const sections = judged.listSections();
  return writeRelationText({ judgeCall, relationWord: "member groups", shownName: judged.name, ownSource: judged.path }, {
    blocks: [
      [`Class: ${quote(judged.name)} · ${formatSpanInItsSource(judged.place)} · ${formatChangeWord(judged.changeWord)}`, ...fields.map(formatField)].join("\n"),
      groups.items.listByRole("method").map(formatMethod).join("\n"),
      [`Shared by every method: ${formatNames(listNames(groups, "sharedField"))}`, ...groups.items.listByRole("memberGroup").map(formatMemberGroup)].join("\n"),
      formatTestFriction(judged.listItems(TEST_FRICTION, "friction")),
      judged.findEnrichment(SLICE) === undefined ? "" : formatSliceBlock(sections, { ownSource: judged.path }),
    ],
    places: [...fields.map(({ place }) => place), ...listShownPlaces(sections)],
  }, given);
}
