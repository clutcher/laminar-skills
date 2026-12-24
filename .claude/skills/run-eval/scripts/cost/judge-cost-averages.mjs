#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const USAGE = "usage: node judge-cost-averages.mjs <transcript project folder> [...] [--since <ISO time>] [--json <out.json>] [--calls <out.json>]";

const CHARACTERS_PER_TOKEN = 3.7;

const RUN_FOLDER_PARTS = ["/code-under-review/", "/screen-batches/"];

const ROLE_ORDER = [
  "screen",
  "simplicity-variable",
  "simplicity-method",
  "simplicity-class",
  "simplicity-class-inner-abstractions",
  "simplicity-module",
  "simplicity-module-inner-abstractions",
  "simplicity-decision",
  "simplicity-comment",
  "design",
  "performance",
  "correctness-simplicity-test-method",
  "correctness-test-plan",
  "reader",
];

const RENAMED_ROLES = { "simplicity-correctness-test-method": "correctness-simplicity-test-method", "screen-presence": "screen" };

const PRESENCE_CLOSED_TYPES = { "judge-design": "design", "judge-performance": "performance" };

function argumentsOf(given) {
  const held = { folders: [], since: "", json: "", calls: "" };
  for (let at = 0; at < given.length; at += 1) {
    if (given[at] === "--since") held.since = given[++at];
    else if (given[at] === "--json") held.json = given[++at];
    else if (given[at] === "--calls") held.calls = given[++at];
    else held.folders.push(given[at]);
  }
  return held;
}

function roleOf(meta) {
  const type = String(meta.agentType || "").split(":").pop().replace(/^(laminar-)?review-/, "");
  const description = String(meta.description || "");
  if (/^screen(-presence)?$/.test(type) && /^screen\b/.test(description)) return "screen";
  if (type === "reader" && /^read (the draft|\d+ item)/.test(description)) return "reader";
  const judged = /^judge ([a-z-]+) U\d+$/.exec(description);
  if (!judged || type !== `judge-${judged[1]}`) return "";
  const role = RENAMED_ROLES[judged[1]] || judged[1];
  return ROLE_ORDER.includes(role) ? role : "";
}

const prefixOf = usage => (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.input_tokens || 0);

const completingUsage = usage => usage.iterations !== undefined || usage.output_tokens_details !== undefined;

const tokensOfText = characters => Math.round(characters / CHARACTERS_PER_TOKEN);

function toolResultLengthOf(content) {
  let characters = 0;
  for (const block of [].concat(content || [])) {
    if (typeof block === "string") characters += block.length;
    else if (block.type === "tool_result") characters += JSON.stringify(block.content || "").length;
  }
  return characters;
}

function toolUseLengthOf(entry) {
  let characters = 0;
  for (const block of (entry.message && entry.message.content) || []) {
    if (block.type === "tool_use") characters += JSON.stringify(block.input || {}).length;
  }
  return characters;
}

function recoverOutput(calls) {
  calls.forEach((call, at) => {
    if (call.complete) return;
    const next = calls[at + 1];
    const byIdentity = next ? prefixOf(next.usage) - prefixOf(call.usage) - tokensOfText(call.toolResultCharacters) : 0;
    call.recovered = Math.max(byIdentity, tokensOfText(call.toolUseCharacters), call.usage.output_tokens || 0);
  });
  return calls;
}

const computedTaskOf = content => (typeof content === "string" && content.startsWith("[Workflow harness — computed task]") ? content : "");

function readAgent(file) {
  const calls = new Map();
  const order = [];
  let task = "";
  let firstAt = "";
  let lastAt = "";
  let cwd = "";
  let sessionContextCharacters = 0;
  let lastRequestId = "";
  const models = new Set();
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    if (entry.timestamp) { firstAt = firstAt || entry.timestamp; lastAt = entry.timestamp; }
    cwd = cwd || entry.cwd || "";
    if (entry.type === "attachment" && entry.attachment && entry.attachment.type === "session_context") {
      sessionContextCharacters = (entry.rendered || []).reduce((sum, part) => sum + String(part.content || "").length, 0);
    }
    if (entry.type === "user") {
      task = task || computedTaskOf(entry.message && entry.message.content);
      const held = calls.get(lastRequestId);
      if (held) held.toolResultCharacters += toolResultLengthOf(entry.message && entry.message.content);
      continue;
    }
    if (entry.type !== "assistant" || !entry.message || !entry.message.usage) continue;
    const usage = entry.message.usage;
    if (entry.message.model) models.add(entry.message.model);
    lastRequestId = entry.requestId;
    const held = calls.get(entry.requestId);
    if (!held) {
      const call = { usage: { ...usage }, complete: completingUsage(usage), toolUseCharacters: toolUseLengthOf(entry), toolResultCharacters: 0, recovered: 0 };
      calls.set(entry.requestId, call);
      order.push(call);
    } else {
      held.usage.output_tokens = Math.max(held.usage.output_tokens || 0, usage.output_tokens || 0);
      held.complete = held.complete || completingUsage(usage);
      held.toolUseCharacters = Math.max(held.toolUseCharacters, toolUseLengthOf(entry));
    }
  }
  return { calls: recoverOutput(order), task, firstAt, lastAt, cwd, sessionContextCharacters, models: [...models] };
}

function tokensOfAgent(calls) {
  let cacheRead = 0;
  let cacheWrite = 0;
  let uncached = 0;
  let output = 0;
  for (const call of calls) {
    cacheRead += call.usage.cache_read_input_tokens || 0;
    cacheWrite += call.usage.cache_creation_input_tokens || 0;
    uncached += call.usage.input_tokens || 0;
    output += call.complete ? (call.usage.output_tokens || 0) : call.recovered;
  }
  return { cacheRead, cacheWrite, uncached, output, newTokens: cacheWrite + uncached + output, total: cacheRead + cacheWrite + uncached + output, apiCalls: calls.length };
}

const NAMED_FILE = /\/\S+?\.(md|json)\b/;

function namedFileOf(task) {
  const found = NAMED_FILE.exec(task);
  return found ? found[0] : "";
}

function runFolderOf(namedFile) {
  for (const part of RUN_FOLDER_PARTS) {
    const at = namedFile.indexOf(part);
    if (at > 0) return namedFile.slice(0, at);
  }
  return namedFile ? path.dirname(namedFile) : "";
}

function sizeOfNamedFile(namedFile, startedAt) {
  try {
    const stat = fs.statSync(namedFile);
    if (stat.mtimeMs > Date.parse(startedAt) + 1000) return { bytes: null, lines: null, state: "rewritten after the call" };
    const text = fs.readFileSync(namedFile, "utf8");
    return { bytes: stat.size, lines: text.split("\n").length, state: "linked" };
  } catch {
    return { bytes: null, lines: null, state: namedFile ? "missing" : "no file named" };
  }
}

function workflowFoldersUnder(projectFolder) {
  const found = [];
  for (const session of fs.readdirSync(projectFolder)) {
    const workflows = path.join(projectFolder, session, "subagents", "workflows");
    if (!fs.existsSync(workflows)) continue;
    for (const run of fs.readdirSync(workflows)) found.push({ session, folder: path.join(workflows, run), runId: run });
  }
  return found;
}

function callsOfWorkflow({ session, folder, runId }) {
  const records = [];
  for (const name of fs.readdirSync(folder).filter(held => /^agent-.*\.meta\.json$/.test(held))) {
    const meta = JSON.parse(fs.readFileSync(path.join(folder, name), "utf8"));
    const role = roleOf(meta);
    if (!role) continue;
    const agent = readAgent(path.join(folder, name.replace(/\.meta\.json$/, ".jsonl")));
    if (!agent.calls.length) continue;
    const namedFile = namedFileOf(agent.task);
    records.push({
      session: session.slice(0, 8),
      runId,
      role,
      description: meta.description,
      models: agent.models,
      startedAt: agent.firstAt,
      wallSeconds: Math.round((Date.parse(agent.lastAt) - Date.parse(agent.firstAt)) / 1000),
      cwd: agent.cwd,
      sessionContextCharacters: agent.sessionContextCharacters,
      runFolder: runFolderOf(namedFile),
      namedFile,
      ...sizeOfNamedFile(namedFile, agent.firstAt),
      ...tokensOfAgent(agent.calls),
    });
  }
  return records;
}

const sum = values => values.reduce((total, value) => total + value, 0);

const mean = values => (values.length ? sum(values) / values.length : 0);

function median(values) {
  if (!values.length) return 0;
  const sorted = values.slice().sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function linearFit(points) {
  if (points.length < 3) return null;
  const xs = points.map(point => point[0]);
  const ys = points.map(point => point[1]);
  const meanX = mean(xs);
  const meanY = mean(ys);
  const covariance = sum(points.map(([x, y]) => (x - meanX) * (y - meanY)));
  const varianceX = sum(xs.map(x => (x - meanX) ** 2));
  const varianceY = sum(ys.map(y => (y - meanY) ** 2));
  if (!varianceX || !varianceY) return null;
  const slope = covariance / varianceX;
  return { slope, intercept: meanY - slope * meanX, r: covariance / Math.sqrt(varianceX * varianceY) };
}

function sizeBands(records) {
  const linked = records.filter(record => record.bytes !== null).sort((left, right) => left.bytes - right.bytes);
  if (linked.length < 6) return [];
  const third = Math.ceil(linked.length / 3);
  return [linked.slice(0, third), linked.slice(third, 2 * third), linked.slice(2 * third)].map(band => ({
    calls: band.length,
    bytesFrom: band[0].bytes,
    bytesTo: band[band.length - 1].bytes,
    meanNewTokens: Math.round(mean(band.map(record => record.newTokens))),
    meanOutput: Math.round(mean(band.map(record => record.output))),
    meanWallSeconds: Math.round(mean(band.map(record => record.wallSeconds))),
  }));
}

function summaryOfRole(records) {
  const linked = records.filter(record => record.bytes !== null);
  const fit = linearFit(linked.map(record => [record.bytes / 1000, record.newTokens]));
  const models = {};
  for (const record of records) for (const model of record.models) models[model] = (models[model] || 0) + 1;
  return {
    calls: records.length,
    runs: new Set(records.map(record => record.runId)).size,
    newTokensMean: Math.round(mean(records.map(record => record.newTokens))),
    newTokensMedian: Math.round(median(records.map(record => record.newTokens))),
    cacheWriteMean: Math.round(mean(records.map(record => record.cacheWrite))),
    uncachedMean: Math.round(mean(records.map(record => record.uncached))),
    cacheReadMean: Math.round(mean(records.map(record => record.cacheRead))),
    totalTokensMean: Math.round(mean(records.map(record => record.total))),
    totalTokensMedian: Math.round(median(records.map(record => record.total))),
    outputMean: Math.round(mean(records.map(record => record.output))),
    outputMedian: Math.round(median(records.map(record => record.output))),
    wallSecondsMean: Math.round(mean(records.map(record => record.wallSeconds))),
    wallSecondsMedian: Math.round(median(records.map(record => record.wallSeconds))),
    apiCallsMean: Number(mean(records.map(record => record.apiCalls)).toFixed(1)),
    linkedToFile: linked.length,
    fileBytesMedian: Math.round(median(linked.map(record => record.bytes))),
    newTokensPerFileKilobyte: fit ? Math.round(fit.slope) : null,
    newTokensAtZeroBytes: fit ? Math.round(fit.intercept) : null,
    sizeCorrelation: fit ? Number(fit.r.toFixed(2)) : null,
    sizeBands: sizeBands(records),
    models,
  };
}

function summaryByRole(records) {
  const summary = {};
  for (const role of ROLE_ORDER) {
    const held = records.filter(record => record.role === role);
    if (held.length) summary[role] = summaryOfRole(held);
  }
  return summary;
}

function readJsonOrNothing(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

function closingOfRunFolder(runFolder) {
  const prepared = readJsonOrNothing(path.join(runFolder, "prepare-return.json")) || readJsonOrNothing(path.join(runFolder, "prepare.json"));
  const returned = readJsonOrNothing(path.join(runFolder, "returns", "possible-findings.json")) || readJsonOrNothing(path.join(runFolder, "returns", "rows.json"));
  if (!prepared || !returned || !Array.isArray(prepared.codeUnderReview) || !Array.isArray(returned.notRun)) return null;
  const closedByScreen = new Set(returned.notRun.filter(item => item.field).map(item => `${item.codeUnderReviewId} ${item.check}`));
  const perType = {};
  for (const [unitId, , judgeType, checks] of prepared.codeUnderReview) {
    const role = PRESENCE_CLOSED_TYPES[judgeType];
    if (!role || !Array.isArray(checks)) continue;
    const held = perType[role] || (perType[role] = { units: 0, unitsEmptied: 0, checks: 0, checksClosed: 0 });
    const closed = checks.filter(check => closedByScreen.has(`${unitId} ${check}`)).length;
    held.units += 1;
    held.checks += checks.length;
    held.checksClosed += closed;
    if (closed === checks.length) held.unitsEmptied += 1;
  }
  return perType;
}

function closingByRun(records) {
  const runFolders = [...new Set(records.filter(record => record.role !== "reader" && record.runFolder).map(record => record.runFolder))];
  const perRun = [];
  for (const runFolder of runFolders) {
    const closing = closingOfRunFolder(runFolder);
    if (closing && Object.keys(closing).length) perRun.push({ runFolder, closing });
  }
  return perRun;
}

function closingTotals(perRun) {
  const totals = {};
  for (const { closing } of perRun) {
    for (const [role, held] of Object.entries(closing)) {
      const total = totals[role] || (totals[role] = { runs: 0, units: 0, unitsEmptied: 0, checks: 0, checksClosed: 0 });
      total.runs += 1;
      for (const key of ["units", "unitsEmptied", "checks", "checksClosed"]) total[key] += held[key];
    }
  }
  for (const total of Object.values(totals)) {
    total.checkClosedShare = total.checks ? Number((total.checksClosed / total.checks).toFixed(3)) : 0;
    total.unitEmptiedShare = total.units ? Number((total.unitsEmptied / total.units).toFixed(3)) : 0;
  }
  return totals;
}

function workflowsOf(records) {
  const held = new Map();
  for (const record of records) {
    const workflow = held.get(record.runId) || { runId: record.runId, session: record.session, startedAt: record.startedAt, cwd: record.cwd, contexts: [], roles: {}, runFolder: "" };
    workflow.startedAt = record.startedAt < workflow.startedAt ? record.startedAt : workflow.startedAt;
    workflow.contexts.push(record.sessionContextCharacters);
    workflow.roles[record.role] = (workflow.roles[record.role] || 0) + 1;
    workflow.runFolder = workflow.runFolder || record.runFolder;
    held.set(record.runId, workflow);
  }
  return [...held.values()].map(workflow => ({ ...workflow, contexts: undefined, sessionContextCharacters: median(workflow.contexts) })).sort((left, right) => (left.startedAt < right.startedAt ? -1 : 1));
}

function measure(records) {
  const perRun = closingByRun(records);
  return { byRole: summaryByRole(records), closing: closingTotals(perRun), closingPerRun: perRun, workflows: workflowsOf(records) };
}

const thousands = value => (value === null || value === undefined ? "-" : `${(value / 1000).toFixed(1)}K`);

function printTable(title, byRole) {
  console.log(`\n## ${title}\n`);
  console.log("| Role | Calls | Runs | New mean | New median | Total mean | Output mean | Wall mean s | Wall median s | Linked | File median B | New per KB | r |");
  console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  for (const [role, held] of Object.entries(byRole)) {
    console.log(`| ${role} | ${held.calls} | ${held.runs} | ${thousands(held.newTokensMean)} | ${thousands(held.newTokensMedian)} | ${thousands(held.totalTokensMean)} | ${held.outputMean} | ${held.wallSecondsMean} | ${held.wallSecondsMedian} | ${held.linkedToFile} | ${held.fileBytesMedian} | ${held.newTokensPerFileKilobyte ?? "-"} | ${held.sizeCorrelation ?? "-"} |`);
  }
}

const given = argumentsOf(process.argv.slice(2));
if (!given.folders.length) { console.error(USAGE); process.exit(2); }
const records = given.folders.flatMap(folder => workflowFoldersUnder(path.resolve(folder))).flatMap(callsOfWorkflow);
const recent = given.since ? records.filter(record => record.startedAt >= given.since) : records;
const measured = { since: given.since || null, recent: measure(recent), all: measure(records) };
if (given.json) fs.writeFileSync(path.resolve(given.json), `${JSON.stringify(measured, null, 2)}\n`);
if (given.calls) fs.writeFileSync(path.resolve(given.calls), `${JSON.stringify(records, null, 2)}\n`);
if (given.since) printTable(`Since ${given.since}`, measured.recent.byRole);
printTable("All workflows", measured.all.byRole);
console.log("\n## Closed by the presence screen\n");
for (const [label, set] of [["recent", measured.recent], ["all", measured.all]]) {
  for (const [role, total] of Object.entries(set.closing)) console.log(`${label} ${role}: ${total.checksClosed}/${total.checks} checks closed (${total.checkClosedShare}), ${total.unitsEmptied}/${total.units} abstractions emptied (${total.unitEmptiedShare}) over ${total.runs} run(s)`);
}
