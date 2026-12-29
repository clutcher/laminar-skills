import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export function importFromTheSkills(plugin, file, fileOfAnEarlierVersion = file) {
  const presentPath = path.join(plugin, "skills", file);
  return import(pathToFileURL(fs.existsSync(presentPath) ? presentPath : path.join(plugin, "skills", fileOfAnEarlierVersion)).href);
}

export const importFromThePlugin = (plugin, file, fileOfAnEarlierVersion = file) => importFromTheSkills(plugin, `review/scripts/${file}`, `review/scripts/${fileOfAnEarlierVersion}`);

// The command plan writes the files of a run and then plans what is asked. This plans what is asked from the files as they stand, such as those of a sample or those whose review scope an eval made smaller.
export async function planTheFilesOfTheRun(plugin, runFolder, { options = {}, workingFolder = runFolder } = {}) {
  const { runPlanCommand } = await importFromThePlugin(plugin, "cli/LaterCommands.mjs");
  const { writeSourceHashes } = await importFromThePlugin(plugin, "run-files/sources/SourceHashes.mjs", "ask/SourceHashes.mjs");
  writeSourceHashes(runFolder);
  const { result } = await runPlanCommand(runFolder, options, workingFolder);
  return result;
}
