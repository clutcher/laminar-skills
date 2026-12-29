import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { TYPES_NAMED_BY_A_VARIANT_WORD } from "../../../enrichments/declarations/TypesNamedByAVariantWord.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { fenceLines, formatChangeWord, formatSpanInItsSource, listLines, listPlacesOfTheLines, writeRelationText } from "./RelationText.mjs";
import { formatPlace, quote } from "./ShownLines.mjs";

const createJudged = ({ recordId }, given) => new JudgedAbstraction(new TargetAbstractionIds([recordId]), given);

// A type of the pattern stands beside the changed ones also where the change left its boundary as it was.
const isLeftAsItWas = judged => judged.isGivenAsContext || !(judged.isChangedAtItsBoundary || judged.isJudgedWhole);

function formatType(type, given) {
  const judged = createJudged(type, given);
  const members = type.items.listByRole("member");
  return [
    `Type: ${quote(judged.name)} · ${formatSpanInItsSource(type.place)} · ${isLeftAsItWas(judged) ? "unchanged" : formatChangeWord(judged.changeWord)} · variant word ${quote(type.items.findByRole("variantWord").name)}`,
    `Members: ${members.length > 0 ? members.map(({ name, place }) => `${quote(name)} at ${place.fromLine}`).join(", ") : "none"}`,
    fenceLines(listLines(type)),
  ].join("\n");
}

const formatNamedTogether = lines => (lines.length > 0 ? ["Named together:", ...lines.map(({ place, text }) => `- ${formatPlace(place)} · ${text.trim()}`)].join("\n") : "Named together: none");

// A type that the change left as it is has no name of the review, so it shows its own name.
const readShownNameInTheHead = judged => (isLeftAsItWas(judged) ? judged.name : judged.shownName);

export function writeVariantTypesText(target, judgeCall, given) {
  const { items } = given.enrichments.findEnrichment(TYPES_NAMED_BY_A_VARIANT_WORD, target);
  const types = items.listByRole("type");
  const namedTogether = items.listByRole("namedTogether");
  return writeRelationText({ judgeCall, relationWord: "variant types", shownName: readShownNameInTheHead(createJudged(types[0], given)), ownSource: types[0].place.source }, {
    blocks: [`Name pattern: ${quote(items.findByRole("namePattern").text)}`, ...types.map(type => formatType(type, given)), formatNamedTogether(namedTogether)],
    places: [...types.flatMap(listPlacesOfTheLines), ...namedTogether.map(({ place }) => place)],
  }, given);
}
