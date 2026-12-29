import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { writeOutlineFiles } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "OutlineStep.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));

export function readDocument(lines) {
  const sourcePath = path.join(createTemporaryFolder("read-document-source-"), "design.md");
  fs.writeFileSync(sourcePath, `${lines.join("\n")}\n`);
  const runFolder = createTemporaryFolder("read-document-run-");
  writeOutlineFiles(runFolder, sourcePath);
  const outlineJson = JSON.parse(fs.readFileSync(path.join(runFolder, "outline.json"), "utf8"));
  return createDocumentAbstractions(outlineJson, { readings: outlineJson.blockReadings, dropped: [] }, lines);
}
