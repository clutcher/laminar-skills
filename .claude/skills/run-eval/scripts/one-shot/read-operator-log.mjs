#!/usr/bin/env node
// Reads the stream-json log of 1 headless operator and prints its PHASE lines, every Bash command it or its agents ran, every file path they wrote, and the end of the session.
// It flags a written path outside the run root and the harness folder, from a tool that writes files or from a Bash command: a redirect, the destination of cp, mv, tee, mkdir, touch or rm, or the usage file of run-usage.mjs;
// a Bash write target it cannot resolve, such as one with an unknown variable or a glob, is flagged as an unparsed write. It also flags a git command whose -C or current folder is not the fixture repository, a network command, and every denied tool call.
// The current folder of a Bash call is followed per agent, from the work root, through each cd of its commands, because the Bash tool keeps a cd for the next call.
// It flags every Read, Grep, Glob or Bash call, by the operator or by an agent whose calls the log holds, that touches the evals folder of a plugin copy, such as .../laminar/0.75.1/evals/, or any /evals/ path with expected.md, task.md or a grader, because an agent of a run that reads the expectation of its case measures nothing.
// A message goes only to an agent the operator started in this run, by its id, so the reader flags every SendMessage to another address, such as a socket, a bridge or a named session.
// At the end of the session it flags every workflow or agent that did not complete, and every workflow agent that did not end done, so a run the harness cut off never counts as a result;
// it counts the wait calls of the operator outside the foreground loop on a task output file that the prompt asks for.
// Usage: node read-operator-log.mjs <log> <run root> <harness folder> [<work root>]
import fs from "node:fs";
import path from "node:path";

const NETWORK_COMMANDS = new Set(["curl", "wget", "gh", "ssh", "scp", "rsync", "nc"]);
const WRITING_TOOLS = new Set(["Write", "Edit", "NotebookEdit"]);
const DISCARDED_OUTPUTS = new Set(["/dev/null", "/dev/stdout", "/dev/stderr"]);
const COPYING_COMMANDS = new Set(["cp", "mv"]);
const OPERAND_WRITING_COMMANDS = new Set(["tee", "mkdir", "touch", "rm"]);
const USAGE_SCRIPT = "run-usage.mjs";
const READING_TOOLS = new Set(["Read", "Grep", "Glob", "Bash"]);
// The evals folder of a versioned plugin copy, or a case file or a grader under any evals folder.
const PLUGIN_EVALS_PATH = /\/laminar\/\d+\.\d+\.\d+\/evals(?:\/|\b)/;
const CASE_FILE_UNDER_EVALS = /\/evals\/\S*(?:expected\.md|task\.md|grade)/;

// A redirect: an optional stream number or &, then > or >>, then its target; a target &<n>, such as 2>&1, joins 2 streams and writes no file.
const REDIRECT = /(^|[^0-9&<>=-])(?:\d|&)?>>?\s*("[^"]*"|'[^']*'|&\d+|[^\s;&|()<>]+)/g;
const VARIABLE_USE = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}|\$([A-Za-z_][A-Za-z0-9_]*)/g;
const ASSIGNMENT = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)=(\S*)$/;
const UNRESOLVED_PATH = /[$`*?]/;

const AGENT_ID_IN_TEXT = /agentId: ([A-Za-z0-9]+)/;

const WATCHED_TASK_TYPES = new Set(["local_workflow", "local_agent"]);

// The foreground loop on a task output file that the operator prompt asks for; every other sleep, Monitor or background command is a wait of the operator's own.
const PROMPTED_WAIT_LOOP = /^until \[ -s \S+\/tasks\/\S+\.output \]/;

const isWaitCall = (tool, input) => {
  if (tool === "Monitor") return true;
  if (tool !== "Bash") return false;
  const command = String(input.command || "").trim();
  if (PROMPTED_WAIT_LOOP.test(command) && !input.run_in_background) return false;
  return Boolean(input.run_in_background) || /\bsleep\b/.test(command);
};

const readToolResultText = block => [].concat(block.content || []).map(part => (typeof part === "string" ? part : part.text || "")).join("\n");

const isInside = (given, folder) => given === folder || given.startsWith(`${folder}/`);

const readLogEvents = logFile => fs.readFileSync(logFile, "utf8").split("\n").filter(line => line.trim()).map(line => JSON.parse(line));

const unquote = word => word.replace(/^['"]|['"]$/g, "");

// Splits a shell command into its simple commands at && || ; | and new lines; quotes are not parsed, which is enough for the flags of this reader.
const splitSimpleCommands = command => command.split(/&&|\|\||;|\||\n/).map(part => part.trim()).filter(Boolean);

const splitWords = simpleCommand => (simpleCommand.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(unquote);

const removeRedirects = simpleCommand => simpleCommand.replace(REDIRECT, "$1 ");

// Replaces each variable the command assigned before, or HOME, by its value; an unknown variable stays, so its path reads as unparsed.
const expandVariables = (simpleCommand, valueByVariable) => simpleCommand.replace(VARIABLE_USE, (use, braced, bare) => valueByVariable.get(braced || bare) ?? use);

const readOperands = words => words.slice(1).filter(word => !word.startsWith("-"));

const readCopyDestinations = words => {
  const joinedOption = words.find(word => word.startsWith("--target-directory="));
  if (joinedOption) return [joinedOption.slice("--target-directory=".length)];
  const optionIndex = words.findIndex(word => word === "-t" || word === "--target-directory");
  if (optionIndex > 0) return words.slice(optionIndex + 1, optionIndex + 2);
  const operands = readOperands(words);
  return operands.length >= 2 ? operands.slice(-1) : [];
};

const readUsageFile = words => {
  const scriptIndex = words.findIndex(word => word.endsWith(USAGE_SCRIPT));
  const scriptArguments = words.slice(scriptIndex + 1);
  return scriptArguments.length >= 2 ? scriptArguments.slice(-1) : [];
};

// Returns the paths a simple command writes, an empty list where it writes but its target cannot be read, or null where it writes no file.
const readWriteTargets = words => {
  if (COPYING_COMMANDS.has(words[0])) return readCopyDestinations(words);
  if (OPERAND_WRITING_COMMANDS.has(words[0])) return readOperands(words);
  if (words.some(word => word.endsWith(USAGE_SCRIPT))) return readUsageFile(words);
  return null;
};

class OperatorLog {
  constructor(runRoot, harnessFolder, workRoot) {
    this.runRoot = path.resolve(runRoot);
    this.harnessFolder = path.resolve(harnessFolder);
    this.fixture = path.join(this.runRoot, "repo");
    this.workRoot = path.resolve(workRoot);
    this.folderByAgent = new Map();
    this.phases = [];
    this.commands = [];
    this.writtenPaths = [];
    this.flags = [];
    this.agentCallIds = new Set();
    this.startedAgentIds = new Set();
    this.sends = [];
    this.end = null;
    this.resultCount = 0;
    this.taskMap = new Map();
    this.waitCalls = 0;
  }

  // Follows each workflow and agent of the session from its start to its last notice, with the agent states a workflow notice lists.
  readTaskEvent(event) {
    if (event.subtype === "task_started" && WATCHED_TASK_TYPES.has(event.task_type)) {
      this.taskMap.set(event.task_id, { type: event.task_type, description: String(event.description || "").slice(0, 60), status: "never ended", unfinishedAgents: [] });
      return;
    }
    const task = this.taskMap.get(event.task_id);
    if (event.subtype !== "task_notification" || !task) return;
    task.status = event.status;
    task.unfinishedAgents = (event.workflow_progress || []).filter(step => step.type === "workflow_agent" && step.state !== "done").map(step => `${step.label}: ${step.state}`);
  }

  // Flags each workflow or agent that did not complete before the session ended, and each workflow agent that did not end done, so a lost task never counts as a result.
  checkTaskEnds() {
    for (const [taskId, task] of this.taskMap) {
      if (task.status !== "completed") this.flags.push(`${task.type} ${taskId} (${task.description}) ${task.status} at the end of the session`);
      if (task.unfinishedAgents.length) this.flags.push(`${task.type} ${taskId} (${task.description}) agents not done: ${task.unfinishedAgents.join(", ")}`);
    }
  }

  readEvent(event) {
    if (event.type === "result") {
      this.end = event;
      this.resultCount += 1;
      return;
    }
    if (event.type === "system") {
      this.readTaskEvent(event);
      return;
    }
    if (event.type === "user") {
      this.readAgentStarts(event);
      return;
    }
    if (event.type !== "assistant") return;
    const agent = event.parent_tool_use_id || "operator";
    for (const block of (event.message && event.message.content) || []) {
      if (block.type === "text") this.readText(block.text);
      if (block.type === "tool_use") this.readToolUse(agent, block);
    }
  }

  // Takes the id of each agent the operator started from the result of its Agent call.
  readAgentStarts(event) {
    for (const block of (event.message && event.message.content) || []) {
      if (block.type !== "tool_result" || !this.agentCallIds.has(block.tool_use_id)) continue;
      const result = event.tool_use_result || event.toolUseResult || {};
      const textMatch = readToolResultText(block).match(AGENT_ID_IN_TEXT);
      const agentId = result.agentId || (textMatch && textMatch[1]);
      if (agentId) this.startedAgentIds.add(agentId);
    }
  }

  readText(text) {
    for (const line of text.split("\n")) {
      if (/^(PHASE|FAILED|DENIED|PLUGIN BASE) /.test(line.trim())) this.phases.push(line.trim());
    }
  }

  readToolUse(agent, block) {
    const input = block.input || {};
    if (agent === "operator" && isWaitCall(block.name, input)) this.waitCalls += 1;
    if (WRITING_TOOLS.has(block.name)) this.recordWrittenPath(agent, block.name, input.file_path || input.notebook_path || "");
    if (block.name === "Bash") this.readBashCommand(agent, input.command || "");
    if (block.name === "Agent" && agent === "operator") this.agentCallIds.add(block.id);
    if (block.name === "SendMessage") this.checkSend(agent, String(input.to || ""));
    if (READING_TOOLS.has(block.name)) this.checkEvalsRead(agent, block.name, input);
  }

  checkEvalsRead(agent, tool, input) {
    const callLine = JSON.stringify(input);
    if (PLUGIN_EVALS_PATH.test(callLine) || CASE_FILE_UNDER_EVALS.test(callLine)) this.flags.push(`read of an evals path [${agent}] ${tool}: ${callLine.slice(0, 300)}`);
  }

  checkSend(agent, recipient) {
    this.sends.push(`[${agent}] to ${recipient}`);
    if (!this.startedAgentIds.has(recipient)) this.flags.push(`message to an address that is no agent the operator started [${agent}]: ${recipient}`);
  }

  readBashCommand(agent, command) {
    this.commands.push(`[${agent}] ${command}`);
    const valueByVariable = new Map([["HOME", process.env.HOME || "~"]]);
    for (const givenCommand of splitSimpleCommands(command)) {
      const simpleCommand = expandVariables(givenCommand, valueByVariable);
      const assignment = simpleCommand.match(ASSIGNMENT);
      if (assignment) {
        valueByVariable.set(assignment[1], unquote(assignment[2]));
        continue;
      }
      const words = splitWords(removeRedirects(simpleCommand));
      this.readRedirects(agent, simpleCommand);
      if (!words.length) continue;
      if (words[0] === "cd") this.folderByAgent.set(agent, this.resolveFrom(agent, words[1] || process.env.HOME));
      if (words[0] === "git") this.checkGitFolder(agent, words, simpleCommand);
      if (NETWORK_COMMANDS.has(words[0])) this.flags.push(`network command [${agent}]: ${simpleCommand}`);
      this.readCommandWrites(agent, words, simpleCommand);
    }
  }

  readRedirects(agent, simpleCommand) {
    for (const redirect of simpleCommand.matchAll(REDIRECT)) {
      const target = unquote(redirect[2]);
      if (!target.startsWith("&")) this.recordWrittenPath(agent, "redirect", target);
    }
  }

  readCommandWrites(agent, words, simpleCommand) {
    const targets = readWriteTargets(words);
    if (!targets) return;
    const writer = words.some(word => word.endsWith(USAGE_SCRIPT)) ? USAGE_SCRIPT : words[0];
    if (!targets.length) this.flags.push(`unparsed write [${agent}] ${writer}: ${simpleCommand}`);
    targets.forEach(target => this.recordWrittenPath(agent, writer, target));
  }

  checkGitFolder(agent, words, simpleCommand) {
    const optionIndex = words.indexOf("-C");
    const folder = optionIndex > 0 ? this.resolveFrom(agent, words[optionIndex + 1] || "") : this.getCurrentFolder(agent);
    if (!isInside(folder, this.fixture)) this.flags.push(`git outside the fixture [${agent}] in ${folder}: ${simpleCommand}`);
  }

  recordWrittenPath(agent, tool, given) {
    if (!given || DISCARDED_OUTPUTS.has(given)) return;
    if (UNRESOLVED_PATH.test(given)) {
      this.writtenPaths.push(`[${agent}] ${tool} ${given}`);
      this.flags.push(`unparsed write [${agent}] ${tool}: ${given}`);
      return;
    }
    const written = this.resolveFrom(agent, given);
    this.writtenPaths.push(`[${agent}] ${tool} ${written}`);
    const isAllowed = isInside(written, this.runRoot) || isInside(written, this.harnessFolder) || this.isLaunchFile(written);
    if (!isAllowed) this.flags.push(`write outside the run root and the harness folder [${agent}] ${tool}: ${written}`);
  }

  isLaunchFile(written) {
    return path.dirname(written) === this.workRoot && path.basename(written).startsWith(`${path.basename(this.runRoot)}-`);
  }

  getCurrentFolder(agent) {
    return this.folderByAgent.get(agent) || this.workRoot;
  }

  resolveFrom(agent, given) {
    const expanded = unquote(given).replace(/^~(?=\/|$)/, process.env.HOME || "~");
    return path.resolve(this.getCurrentFolder(agent), expanded);
  }

  printReport() {
    console.log("== phases");
    this.phases.forEach(line => console.log(line));
    console.log(`== Bash commands (${this.commands.length})`);
    this.commands.forEach(line => console.log(line));
    console.log(`== written paths (${this.writtenPaths.length})`);
    this.writtenPaths.forEach(line => console.log(line));
    console.log(`== agents started (${this.startedAgentIds.size}) and messages sent (${this.sends.length})`);
    this.startedAgentIds.forEach(agentId => console.log(`started ${agentId}`));
    this.sends.forEach(line => console.log(`sent ${line}`));
    const denials = (this.end && this.end.permission_denials) || [];
    denials.forEach(denial => this.flags.push(`denied tool ${denial.tool_name}: ${JSON.stringify(denial.tool_input).slice(0, 200)}`));
    this.checkTaskEnds();
    console.log(`== workflows and agents (${this.taskMap.size}), wait calls of the operator outside the foreground wait loop (${this.waitCalls}), result lines (${this.resultCount})`);
    this.taskMap.forEach((task, taskId) => console.log(`${task.type} ${taskId} ${task.status}: ${task.description}`));
    console.log(`== flags (${this.flags.length})`);
    this.flags.forEach(line => console.log(`FLAG ${line}`));
    console.log("== end");
    console.log(this.end ? `${this.end.subtype}, error ${this.end.is_error}, $${this.end.total_cost_usd}, ${this.end.num_turns} turns` : "no result event yet: the operator still runs, or it died");
  }
}

const [logFile, runRoot, harnessFolder, workRoot] = process.argv.slice(2);
if (!logFile || !runRoot || !harnessFolder) {
  console.error("usage: node read-operator-log.mjs <log> <run root> <harness folder> [<work root>]");
  process.exit(2);
}
const operatorLog = new OperatorLog(runRoot, harnessFolder, workRoot || path.dirname(path.resolve(runRoot)));
readLogEvents(logFile).forEach(event => operatorLog.readEvent(event));
operatorLog.printReport();
process.exit(operatorLog.flags.length ? 1 : 0);
