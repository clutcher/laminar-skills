import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { writeAbstractionText } = await import(path.join(scripts, "review/judges/messages/AbstractionText.mjs"));
const { TEST_FRICTION } = await import(path.join(scripts, "enrichments/declarations/TestFriction.mjs"));
const { OPEN_CONSTRUCTS } = await import(path.join(scripts, "enrichments/declarations/OpenConstructs.mjs"));

// A line that names its path keeps it, and a line that starts with its number is a line of the own file.
export function createPlacedLine(ownPath, written) {
  const [, source, fromLine, text] = /^(?:(\S+?):)?(\d+): (.*)$/.exec(written);
  return { place: { source: source ?? ownPath, fromLine: Number(fromLine) }, text };
}

const createPlacedFriction = ({ kind, path: source, line, text }) => ({ kind, place: { source, fromLine: line }, text });

const createJudged = ({ name, path: ownPath, sections = [], friction = [], openConstructs = [], isRemoved = false }) => {
  const itemsByDeclarationMap = new Map([[TEST_FRICTION, friction.map(createPlacedFriction)], [OPEN_CONSTRUCTS, openConstructs]]);
  return {
    shownName: name,
    scale: "class",
    scaleWord: "CLASS",
    path: ownPath,
    changeWord: isRemoved ? "REMOVED" : "CREATED",
    rankWord: "UNKNOWN",
    isRemoved,
    isAFolder: false,
    isTest: false,
    lacksATestRunner: false,
    listSections: () => sections.map(section => ({ name: section.name, lines: section.lines.map(line => createPlacedLine(ownPath, line)), joinsAnotherApplication: false })),
    listItems: declaration => itemsByDeclarationMap.get(declaration) ?? [],
    holdsAnItem: () => false,
    findEnrichment: () => undefined,
  };
};

const NOTHING_PREPARED = Object.freeze({ findEnrichmentOfTheRun: () => undefined });

// The message that a judge of 1 abstraction reads, written for an abstraction that holds only what the test gives.
export const writeTextOfAHandMadeAbstraction = ({ judgeType, checkIds, ...abstraction }) => writeAbstractionText(
  createJudged(abstraction), { id: "U1", judgeType, checkIds }, { enrichments: NOTHING_PREPARED, runFacts: {} });

// The lines of 1 section of a written message.
export function readSectionOfTheText(text, sectionName) {
  const lines = text.split("\n");
  const start = lines.indexOf(`--- ${sectionName}`);
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  return rest.slice(0, rest.findIndex(line => line.startsWith("--- ") || line === "```"));
}
