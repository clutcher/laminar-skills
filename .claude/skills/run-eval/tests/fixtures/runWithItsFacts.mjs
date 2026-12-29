import fs from "node:fs";
import path from "node:path";

// Writes what the truth check reads of a run into the folder, and gives the path of its abstractions file. The facts name what is judged by its id.
export function writeRunWithItsFacts(folder, { judgedOrder = [], mode, ...abstractionsFile }) {
  const factsOfTheRun = { mode, judgedOrder: judgedOrder.map(({ judgedId, ...listed }) => ({ id: judgedId, ...listed })) };
  const contentByNameMap = { "abstractions.json": abstractionsFile, "run-facts.json": factsOfTheRun, "enrichments.json": { enrichments: [] } };
  for (const [name, content] of Object.entries(contentByNameMap)) fs.writeFileSync(path.join(folder, name), JSON.stringify(content));
  return path.join(folder, "abstractions.json");
}
