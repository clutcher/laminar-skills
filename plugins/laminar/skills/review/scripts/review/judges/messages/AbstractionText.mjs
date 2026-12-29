import { Scale } from "../../../abstractions/Abstraction.mjs";
import { NAMED_DECLARATIONS } from "../../../enrichments/declarations/NamedDeclarations.mjs";
import { CALLS_INSIDE_CALL_ARGUMENTS, FUNCTIONS_INSIDE_CALL_ARGUMENTS, OPEN_CONSTRUCTS } from "../../../enrichments/declarations/OpenConstructs.mjs";
import { OUTSIDE_DECLARATION } from "../../../enrichments/declarations/OutsideDeclaration.mjs";
import { SIGNS_IN_THE_REVIEWED_LINES } from "../../../enrichments/declarations/SignsInTheReviewedLines.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { TEST_FRICTION } from "../../../enrichments/declarations/TestFriction.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { formatListFileLine } from "./ListFile.mjs";
import { formatPlaceList } from "./PlaceList.mjs";
import { createReadAtLines } from "./ReadAtList.mjs";
import { isReadByTheJudge } from "./SectionsByJudge.mjs";
import { formatLineWithItsText, formatPlaceWithItsText, formatRootLine, joinBlocks, quote } from "./ShownLines.mjs";
import { formatSliceBlock, leaveOutRepeatedReferences, listShownPlaces, readPathFromTheSourceFolder } from "./SliceSections.mjs";

const SCALE_WORD_BY_SCALE_MAP = new Map([[Scale.SYSTEM, "application"]]);

const SCALE_WORD_OF_A_NAMESPACE = "class";

function readScaleWord(judged) {
  if (judged.isAFileOfFunctions) return "file";
  if (judged.isADocumentSection) return "section";
  return SCALE_WORD_BY_SCALE_MAP.get(judged.scale) ?? judged.scale ?? SCALE_WORD_OF_A_NAMESPACE;
}

export const formatHeadLine = (judged, judgeCall) => `### ${judgeCall.id} · ${readScaleWord(judged)} ${quote(judged.shownName)}`;

const formatPlaceLine = judged => [
  `Change: ${judged.changeWord}`,
  `path: ${judged.path}`,
  `boundary rank: ${judged.rankWord}`,
  judged.isTest ? "test code" : "production code",
].join(" · ");

const JUDGES_OF_A_MODULE = Object.freeze(["judge-simplicity-module", "judge-simplicity-module-inner-abstractions"]);

const readSourceFolder = (judged, { judgeType }) => (JUDGES_OF_A_MODULE.includes(judgeType) ? judged.listItems(SLICE, "sourceFolder")[0]?.place.source ?? "" : undefined);

const formatPathFromTheSourceFolder = (judged, judgeCall) => {
  const sourceFolder = readSourceFolder(judged, judgeCall);
  if (sourceFolder === undefined || judged.findEnrichment(SLICE) === undefined) return "";
  return `Path from the source root: ${readPathFromTheSourceFolder(judged.path, sourceFolder)}`;
};

const formatOpenConstructs = judged => {
  const [deepestLine] = judged.listItems(OPEN_CONSTRUCTS, "deepestLine");
  if (deepestLine === undefined) return "";
  return [`Deepest line: ${formatLineWithItsText(deepestLine)}`, "Open constructs:", ...judged.listItems(OPEN_CONSTRUCTS, "openConstruct").map(openConstruct => `- ${formatLineWithItsText(openConstruct)}`)].join("\n");
};

const formatFunctionLine = ({ place, text, items }) => `- ${place.fromLine} · depth ${items.findByRole("depth").value}: ${text}`;

const formatFunctionsInsideCallArguments = judged => {
  const functions = judged.listItems(FUNCTIONS_INSIDE_CALL_ARGUMENTS, "function");
  if (functions.length === 0) return "";
  const nested = functions.filter(({ items }) => items.findByRole("outerFunction") !== undefined);
  return [
    "Functions inside call arguments:",
    ...functions.map(formatFunctionLine),
    ...(nested.length > 0 ? ["Functions inside a function:", ...nested.map(({ place, items }) => `- inner ${place.fromLine} · outer ${items.findByRole("outerFunction").place.fromLine}`)] : []),
  ].join("\n");
};

const formatCallsInsideCallArguments = judged => {
  const calls = judged.listItems(CALLS_INSIDE_CALL_ARGUMENTS, "innerCall");
  return calls.length > 0 ? ["Calls inside call arguments:", ...calls.map(({ name, place, items }) => `- ${place.fromLine} · outer ${items.findByRole("outerCall").name} · inner ${name}`)].join("\n") : "";
};

const listFacts = judged => [
  ...["hiddenDependency", "interactionAssertion"].filter(sign => judged.holdsAnItem(SIGNS_IN_THE_REVIEWED_LINES, sign)).map(name => ({ name, words: name })),
  ...(judged.lacksATestRunner ? [{ name: "hasNoTestRunner", words: "hasNoTestRunner" }] : []),
  ...(judged.outerTypeNameThatACallerLeavesOut === undefined ? [] : [{ name: "nestedUsedBare", words: `nestedUsedBare: ${judged.outerTypeNameThatACallerLeavesOut}` }]),
];

const formatFacts = (judged, judgeCall) => {
  const facts = listFacts(judged).filter(({ name }) => isReadByTheJudge(name, judgeCall, judged));
  return facts.length > 0 ? `Facts: ${facts.map(({ words }) => words).join(", ")}` : "";
};

const FRICTION_WORDS_BY_KIND_MAP = Object.freeze({
  SETUP_GREW: "setup grew",
  PARTIAL_SUBSTITUTE: "partial substitute",
  SUBSTITUTE_RETURNS_SUBSTITUTE: "substitute returns substitute",
  PRIVATE_METHOD_REACHED: "private method reached",
});

export const formatTestFriction = frictions => (frictions.length > 0
  ? ["Test friction:", ...frictions.map(friction => `- ${FRICTION_WORDS_BY_KIND_MAP[friction.kind] ?? friction.kind} · ${formatPlaceWithItsText(friction)}`)].join("\n")
  : "");

const JUDGES_THAT_READ_NO_NAMES = Object.freeze(["judge-correctness-prevention", "judge-performance-abstraction", "judge-simplicity-decision"]);

const readsNames = ({ judgeType }) => !JUDGES_THAT_READ_NO_NAMES.includes(judgeType);

function formatReadAtLine(enrichment, given) {
  const lines = createReadAtLines(enrichment);
  return lines.length > 0 ? formatListFileLine("Read at", given.writeFileBeside(`${lines.join("\n")}\n`), lines.length) : "Read at: none";
}

function formatNamedDeclarations(judged, given) {
  const enrichment = judged.findEnrichment(NAMED_DECLARATIONS);
  if (enrichment === undefined) return "";
  const declarations = enrichment.items.listByRole("declaration");
  if (declarations.length === 0) return "Declarations: none";
  const isStopped = enrichment.items.listByRole("leftOut").some(({ name }) => name === "declarations");
  return [
    formatRootLine(given.runFacts),
    "Declarations:",
    ...declarations.map(declaration => `- ${quote(declaration.name)} · ${formatPlaceWithItsText(declaration)}`),
    ...(isStopped ? [`Stopped: limit ${declarations.length}`] : []),
    formatReadAtLine(enrichment, given),
  ].join("\n");
}

function formatOutsideDeclaration(judged) {
  const enrichment = judged.findEnrichment(OUTSIDE_DECLARATION);
  if (enrichment === undefined) return "";
  const lines = enrichment.items.listByRole("line");
  return lines.length > 0 ? ["Declaration:", ...lines.map(line => `- ${formatPlaceWithItsText(line)}`)].join("\n") : "Declaration: none";
}

// A removed file or folder of code keeps every section, because its references are all that is left to read.
const isAllThatIsLeft = judged => judged.isRemoved && !judged.isAFolder;

const listSectionsForTheJudge = (judged, judgeCall) => (isAllThatIsLeft(judged)
  ? judged.listSections()
  : leaveOutRepeatedReferences(judged.listSections().filter(section => isReadByTheJudge(section.name, judgeCall, judged, section))));

const formatWhereRead = (name, format) => (judged, judgeCall) => (isReadByTheJudge(name, judgeCall, judged) ? format(judged) : "");

const BLOCKS_BEFORE_THE_FACTS = Object.freeze([
  formatWhereRead("openConstructs", formatOpenConstructs),
  formatWhereRead("functionsInsideCallArguments", formatFunctionsInsideCallArguments),
  formatWhereRead("callsInsideCallArguments", formatCallsInsideCallArguments),
]);

const formatFrictionWhereRead = formatWhereRead("testFriction", judged => formatTestFriction(judged.listItems(TEST_FRICTION, "friction")));

const JUDGE_OF_THE_DECISIONS = "judge-simplicity-decision";

// The file that a judge of 1 abstraction reads.
export function writeAbstractionText(judged, judgeCall, given) {
  const sections = listSectionsForTheJudge(judged, judgeCall);
  const { homeModule, placeList } = judgeCall.judgeType === JUDGE_OF_THE_DECISIONS ? formatPlaceList(judged, given) : { homeModule: "", placeList: "" };
  return joinBlocks([
    formatHeadLine(judged, judgeCall),
    formatPlaceLine(judged),
    formatPathFromTheSourceFolder(judged, judgeCall),
    homeModule,
    ...BLOCKS_BEFORE_THE_FACTS.map(formatBlock => formatBlock(judged, judgeCall)),
    formatFacts(judged, judgeCall),
    formatFrictionWhereRead(judged, judgeCall),
    placeList,
    readsNames(judgeCall) ? formatNamedDeclarations(judged, given) : "",
    readsNames(judgeCall) ? formatOutsideDeclaration(judged) : "",
    formatSliceBlock(sections, { ownSource: judged.path, sourceFolder: readSourceFolder(judged, judgeCall) }),
    new ChangedLinesOfAMessage(given.enrichments).formatLine(judged.path, listShownPlaces(sections)),
  ]);
}
