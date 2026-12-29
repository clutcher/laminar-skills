#!/usr/bin/env node
// Stands in for claude in a small eval: it gives each call the smallest answer of its schema, and prints the cost of a session.
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createSmallestValue } from "../../scripts/pass-sample/PlantedAnswers.mjs";

fs.writeFileSync("claude-arguments.json", JSON.stringify(process.argv.slice(2)));
fs.writeFileSync("claude-environment.json", JSON.stringify({ ceiling: process.env.CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS }));

const prompt = fs.readFileSync(0, "utf8");
const returnCommand = /Run in Bash: (.*) --return </.exec(prompt)[1];

const readCalls = stageFile => fs.readFileSync(stageFile, "utf8").split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line.replace(/,$/, "")));

const answer = ({ callHash, schema }) => ({ callHash, answer: createSmallestValue(schema) });

let workflowArgs = JSON.parse(/args (\{.*\})\. Wait/.exec(prompt)[1]);
while (workflowArgs) {
  const [firstStageFile] = workflowArgs.stageFiles;
  const answers = workflowArgs.stageFiles.flatMap(readCalls).map(answer);
  if (process.env.FAKE_CLAUDE_ASKED) fs.appendFileSync(process.env.FAKE_CLAUDE_ASKED, answers.map(({ callHash }) => `${callHash}\n`).join(""));
  // A session that dies after its workflow ended leaves only the output of the workflow, under its temporary folder.
  if (process.env.FAKE_DIES_AFTER_THE_WORKFLOW !== undefined) {
    const taskFolder = path.join(process.env.CLAUDE_CODE_TMPDIR, "tasks");
    fs.mkdirSync(taskFolder, { recursive: true });
    fs.writeFileSync(path.join(taskFolder, "workflow.output"), JSON.stringify({ result: { answers } }));
    process.exit(1);
  }
  const returnFile = `${firstStageFile}.return.json`;
  fs.writeFileSync(returnFile, JSON.stringify({ answers }));
  const output = execSync(`${returnCommand} --return ${returnFile}`, { encoding: "utf8" });
  workflowArgs = JSON.parse(output.split("\n").find(line => line.startsWith("RESULT ")).slice("RESULT ".length)).workflowArgs;
}
console.log(JSON.stringify({ type: "result", total_cost_usd: 0.01 }));
