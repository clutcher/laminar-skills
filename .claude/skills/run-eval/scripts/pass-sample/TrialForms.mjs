import path from "node:path";
import { pathToFileURL } from "node:url";

// The trial scripts of the move, which stand in an ignored folder of the checkout of the main branch. They import that checkout, so they read the forms of the present review and give plain data.
export async function readTrialForms(trialsFolder) {
  const load = file => import(pathToFileURL(path.join(trialsFolder, file)).href);
  const [changes, enrichments, lists, order] = await Promise.all([
    load("design-steps-11-12/form11.mjs"),
    load("design-steps-11-12/form12.mjs"),
    load("design-steps-13-14/form13.mjs"),
    load("design-steps-13-14/b14/rules14.mjs"),
  ]);
  const { convertPrepared, addWhatTheTargetsNeed } = await load("design-steps-13-14/new6/plugins/laminar/skills/review/scripts/review/preparedFile.mjs");
  return {
    createChanges: changes.createChanges,
    hasNoChange: changes.hasNoChange,
    createEnrichments: enrichments.createEnrichments,
    readOldInputs: enrichments.readOldInputs,
    readWhatScriptsRead: enrichments.readWhatScriptsRead,
    convertTheLists: lists.convertTheLists,
    listNames: lists.LISTS,
    declarationByListMap: lists.D,
    putInTreeOrder: order.putInTreeOrder,
    convertPrepared,
    addWhatTheTargetsNeed,
  };
}
