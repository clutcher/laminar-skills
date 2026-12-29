import { CHANGE_MODES, chooseRepositoryToRead } from "../../../code/index.mjs";

export const quote = name => `\`${name}\``;

export const formatSpan = ({ fromLine, toLine = fromLine }) => (fromLine === toLine ? `${fromLine}` : `${fromLine}-${toLine}`);

export const formatPlace = ({ source, fromLine }) => `${source}:${fromLine}`;

export const formatPlaceWithItsText = ({ place, text }) => `${formatPlace(place)}: ${text}`;

export const formatLineWithItsText = ({ place, text }) => `${place.fromLine}: ${text}`;

export const listNames = (item, role) => item.items.listByRole(role).map(({ name }) => name);

export const holdsTheRole = (item, role) => item.items.findByRole(role) !== undefined;

export const joinBlocks = blocks => `${blocks.filter(block => block !== "").join("\n\n")}\n`;

// The folder that the judges may open files in; a patch and a shape hold no such folder.
export const readRepositoryRoot = ({ mode, target }) => chooseRepositoryToRead(mode, target) || "";

export const formatRootLine = runFacts => (readRepositoryRoot(runFacts) ? `Repository root: ${readRepositoryRoot(runFacts)}` : "Mode: patch");

export const isAReviewOfDocuments = ({ mode }) => mode === CHANGE_MODES.DOCUMENT;

export const isAReviewOfAShape = ({ mode }) => mode === CHANGE_MODES.SHAPE;

export const formatCountedWord = (count, singular, plural) => `${count} ${count === 1 ? singular : plural}`;

// How many of the named kind a limit left out. A limit of another kind is told by no message.
export const countLeftOut = (item, name) => item.items.listByRole("leftOut").find(leftOut => leftOut.name === name && leftOut.value !== undefined)?.value ?? 0;
