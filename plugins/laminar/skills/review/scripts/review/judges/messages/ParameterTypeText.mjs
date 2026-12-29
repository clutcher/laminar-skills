import { TYPE_USED_AS_A_PARAMETER } from "../../../enrichments/declarations/TypeUsedAsAParameter.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatNames, formatSpanInItsSource, listLines, listPlacesOfTheLines, writeRelationText } from "./RelationText.mjs";
import { countLeftOut, formatPlace, holdsTheRole, listNames, quote } from "./ShownLines.mjs";

const formatPassedOn = ({ name, place }) => (name === undefined ? `line ${place.fromLine}, not followed` : `line ${place.fromLine} to ${quote(name)}`);

function formatReads(operation) {
  if (holdsTheRole(operation, "hasNoBody")) return "no body";
  const passedOn = operation.items.listByRole("passedOn");
  return [`reads: ${formatNames(listNames(operation, "readMember"))}`, ...(passedOn.length > 0 ? [`passed on: ${passedOn.map(formatPassedOn).join(", ")}`] : [])].join(" · ");
}

const formatOperation = operation => [
  `Operation: ${quote(operation.name)} · ${formatSpanInItsSource(operation.place)} · parameter ${quote(operation.items.findByRole("parameter").name)} · ${formatReads(operation)}`,
  fenceLines(listLines(operation)),
].join("\n");

const listOperations = type => type.items.listByRole("operation");

function formatOperationCount(type) {
  const shownCount = listOperations(type).length;
  const leftOutCount = countLeftOut(type, "operations");
  return leftOutCount > 0 ? `${shownCount + leftOutCount} · left out: ${leftOutCount}` : `${shownCount}`;
}

const listBlocksOfTheOperations = (name, type) => [`Operations of ${quote(name)}: ${formatOperationCount(type)}`, ...listOperations(type).map(formatOperation)];

const formatCarriedMember = ({ name, place, items }) => `${quote(name)} as ${quote(items.findByRole("nameInTheCarrier").name)} at ${formatPlace(place)}`;

const listBlocksOfACarrier = carrier => [
  [
    `Carried into: ${quote(carrier.name)} · ${formatSpanInItsSource(carrier.place)}`,
    `Carried: ${carrier.items.listByRole("carriedMember").map(formatCarriedMember).join(", ")}`,
    `Read after carrying: ${formatNames(listNames(carrier, "memberReadAfterCarrying"))}`,
    fenceLines(listLines(carrier)),
  ].join("\n"),
  `Operations of ${quote(carrier.name)} called by the operations above: ${formatOperationCount(carrier)}`,
  ...listOperations(carrier).map(formatOperation),
];

const listBlocksOfATwin = twin => [
  [`Same members: ${quote(twin.name)} · ${formatSpanInItsSource(twin.place)}`, fenceLines(listLines(twin))].join("\n"),
  ...listBlocksOfTheOperations(twin.name, twin),
];

const formatFilledName = ({ name, items }) => `${quote(name)} at ${items.listByRole("filledAt").map(({ place }) => place.fromLine).join(", ")}`;

const formatFilledTogether = filled => [
  `Place: ${filled.name === undefined ? "" : `${quote(filled.name)} · `}${formatSpanInItsSource(filled.place)} · ${filled.items.listByRole("filledName").map(formatFilledName).join(" · ")}`,
  fenceLines(listLines(filled)),
].join("\n");

const listPlacesOfAType = type => [type, ...listOperations(type)].flatMap(listPlacesOfTheLines);

export function writeParameterTypeText(target, judgeCall, given) {
  const type = given.enrichments.findEnrichment(TYPE_USED_AS_A_PARAMETER, target);
  const judged = new JudgedAbstraction(target, given);
  const carriers = type.items.listByRole("carrier");
  const twins = type.items.listByRole("twin");
  const filledTogether = type.items.listByRole("filledTogether");
  return writeRelationText({ judgeCall, relationWord: "parameter type", shownName: judged.shownName, ownSource: judged.path, isPathShown: false }, {
    blocks: [
      [
        `Type: ${quote(judged.name)} · ${formatSpanInItsSource(judged.place)}`,
        `Members: ${formatNames(listNames(type, "member"))}`,
        `Added by the change: ${formatNames(listNames(type, "addedMember"))}`,
        fenceLines(listLines(type)),
      ].join("\n"),
      ...listBlocksOfTheOperations(judged.name, type),
      ...carriers.flatMap(listBlocksOfACarrier),
      ...twins.flatMap(listBlocksOfATwin),
      ...(twins.length > 0 ? [`Filled together: ${filledTogether.length}`, ...filledTogether.map(formatFilledTogether)] : []),
    ],
    places: [...[type, ...carriers, ...twins].flatMap(listPlacesOfAType), ...filledTogether.flatMap(listPlacesOfTheLines)],
  }, given);
}
