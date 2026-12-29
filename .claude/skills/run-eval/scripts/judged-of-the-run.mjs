import fs from "node:fs";
import path from "node:path";
import { CHANGE_KINDS } from "../../../../plugins/laminar/skills/review/scripts/code/index.mjs";
import { ABSTRACTIONS_FILE } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { ChangeKind } from "../../../../plugins/laminar/skills/review/scripts/abstractions/AbstractionChange.mjs";
import { ENRICHMENTS_FILE } from "../../../../plugins/laminar/skills/review/scripts/enrichments/file/EnrichmentsFile.mjs";
import { FOLDER_LISTING_FILE } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";
import { RUN_FACTS_FILE } from "../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";

function findChangeKind(change) {
  if (change?.kind === ChangeKind.REMOVED) return CHANGE_KINDS.REMOVED;
  return change?.isReferencedByTheChange ? CHANGE_KINDS.REFERENCE : undefined;
}

// An abstractions file says what stands in the code, and the facts beside it say what is judged and in which order. The truth check reads both as 1 list.
export function addWhatIsJudged(abstractionsFile, { mode, wholeFiles, judgedOrder }) {
  const changeByIdMap = new Map((abstractionsFile.changes ?? []).map(change => [change.abstractionId, change]));
  const judged = judgedOrder.map(({ id, ...listed }) => ({ judgedId: id, changeKind: findChangeKind(changeByIdMap.get(id)), ...listed }));
  return { ...abstractionsFile, mode, wholeFiles, judgedOrder: judged };
}

// The place of a file that stands as context for its folder is its line in the listing.
export const readSourceOfTheFile = ({ places: [{ source, heading }] }) => (source === FOLDER_LISTING_FILE && heading !== undefined ? heading : source);

const listSourcesOfTheEnrichments = enrichmentsText => [...enrichmentsText.matchAll(/"source": ?("(?:[^"\\]|\\.)*")/g)].map(([, source]) => JSON.parse(source));

export function readFileWithWhatIsJudged(filePath) {
  if (path.basename(filePath) !== ABSTRACTIONS_FILE) throw new Error(`the truth check reads the ${ABSTRACTIONS_FILE} of a run`);

  const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
  const readBeside = fileName => fs.readFileSync(path.join(path.dirname(filePath), fileName), "utf8");
  return { ...addWhatIsJudged(content, JSON.parse(readBeside(RUN_FACTS_FILE))), sourcesOfTheEnrichments: listSourcesOfTheEnrichments(readBeside(ENRICHMENTS_FILE)) };
}
