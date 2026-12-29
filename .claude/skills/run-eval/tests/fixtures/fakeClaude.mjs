import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { answerTheShopCall } from "../../../run-checklist/scripts/fake-run/ask-fake-shop.mjs";
import { runFakeWorkflow } from "../../../run-checklist/scripts/fake-run/workflow-runtime.mjs";

const sessionArguments = process.argv.slice(2);
const valueOf = option => sessionArguments[sessionArguments.indexOf(option) + 1];
const pluginRoot = valueOf("--plugin-dir");
const runFolder = valueOf("--add-dir");
const manifest = JSON.parse(fs.readFileSync(path.join(pluginRoot, ".claude-plugin/plugin.json"), "utf8"));
const agentTypes = new Set(manifest.agents.map(listed => `laminar:${/^name: (\S+)$/m.exec(fs.readFileSync(path.resolve(pluginRoot, listed), "utf8"))[1]}`));
const prompt = fs.readFileSync(0, "utf8");
const [, firstArguments] = prompt.match(/ and args (\{.*\})\. Wait until/);
const [, returnCommand] = prompt.match(/Run in Bash: node (.*) --return <the output/);
const [script, ...commandArguments] = [...returnCommand.matchAll(/"([^"]*)"|(\S+)/g)].map(match => match[1] ?? match[2]);

if (process.env.FAKE_CLAUDE_CALLS) fs.appendFileSync(process.env.FAKE_CLAUDE_CALLS, `${JSON.stringify({ sessionArguments, temporaryFolder: process.env.TMPDIR })}\n`);

let workflowArgs = JSON.parse(firstArguments);
for (let round = 1; workflowArgs !== undefined && round <= 8; round++) {
  const asked = await runFakeWorkflow(path.join(pluginRoot, "workflows/abstraction-review-ask.js"), workflowArgs, { agentTypes, answerTheCall: answerTheShopCall });
  if (process.env.FAKE_CLAUDE_ASKED) fs.appendFileSync(process.env.FAKE_CLAUDE_ASKED, asked.returned.answers.map(({ callHash }) => `${callHash}\n`).join(""));
  // A session that dies after its workflow ended leaves only the output of the workflow, under its temporary folder.
  if (process.env.FAKE_DIES_AFTER_THE_WORKFLOW !== undefined) {
    fs.writeFileSync(path.join(process.env.CLAUDE_CODE_TMPDIR, "workflow.output"), JSON.stringify({ result: asked.returned }));
    process.exit(1);
  }
  const returnFile = path.join(runFolder, `task-${process.pid}-${round}.output`);
  fs.writeFileSync(returnFile, JSON.stringify({ result: asked.returned }));
  const printed = execFileSync("node", [script, ...commandArguments, "--return", returnFile], { encoding: "utf8" });
  workflowArgs = JSON.parse(printed.split("\n").find(line => line.startsWith("RESULT ")).slice("RESULT ".length)).workflowArgs;
}
console.log(JSON.stringify({ type: "result", total_cost_usd: Number(process.env.FAKE_CLAUDE_DOLLARS ?? "0.1") }));
