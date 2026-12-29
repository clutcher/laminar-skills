#!/usr/bin/env node
import path from "node:path";
import { parseArgs } from "node:util";
import { createResult, formatResultLine } from "../../../../plugins/laminar/skills/review/scripts/cli/ResultLine.mjs";
import { SharedStage } from "./headless/SharedStage.mjs";

const USAGE = [
  "usage: next-of-shared-runs.mjs --shared <folder of the shared session> --return <file>",
  "gives each run of the session its own answers of the workflow return, and opens the next stage of all of them as 1 workflow call",
].join("\n");

const { values } = parseArgs({ options: { shared: { type: "string" }, return: { type: "string" } } });
if (values.shared === undefined || values.return === undefined) {
  console.error(USAGE);
  process.exit(2);
}

const sharedFolder = path.resolve(values.shared);
const sharedStage = new SharedStage(sharedFolder);
await sharedStage.saveReturn(path.resolve(values.return));
console.log(formatResultLine(createResult("next", sharedFolder, [], sharedStage.open())));
