#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const AN_ABSOLUTE_PATH = /\/[^\s"'`)\]]+/g;

const usageBlockOf = message => (message && message.usage) || null;

const DOLLARS_PER_MILLION_TOKENS = {
  "claude-opus-5-5": { input: 4, cacheWriteFiveMinutes: 5, cacheWriteHour: 8, cacheRead: 0.2, output: 20 },
  "claude-sonnet-5-5": { input: 2, cacheWriteFiveMinutes: 2.5, cacheWriteHour: 4, cacheRead: 0.1, output: 10 },
  "claude-haiku-5-5": { input: 0.1, cacheWriteFiveMinutes: 0.125, cacheWriteHour: 0.2, cacheRead: 0.01, output: 0.5 },
};

const newTokensOf = usage => (usage.cache_creation_input_tokens || 0) + (usage.input_tokens || 0);

// A turn that carries a tool result is the code itself, and a path quoted inside code was never given to the agent.
const promptTextOf = content => {
  const blocks = [].concat(content || []);
  if (blocks.some(block => block && block.type === "tool_result")) return "";
  return blocks.map(block => (typeof block === "string" ? block : block.type === "text" ? block.text : "")).join("\n");
};

const isInside = (given, folders) => folders.some(folder => folder && (given === folder || given.startsWith(`${folder}/`)));

function openedPathsOf(entry, folders, outside) {
  for (const block of (entry.message && entry.message.content) || []) {
    if (block.type !== "tool_use" || block.name !== "Read") continue;
    const given = (block.input || {}).file_path;
    if (!given || !path.isAbsolute(given) || isInside(given, folders)) continue;
    outside.add(given);
  }
}

const CHARACTERS_PER_TOKEN = 3.7;

const tokensOfText = characters => Math.round(characters / CHARACTERS_PER_TOKEN);

const prefixOf = usage => (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0) + (usage.input_tokens || 0);

const completingUsage = usage => usage.iterations !== undefined || usage.output_tokens_details !== undefined;

const textLengthOf = content => {
  let characters = 0;
  for (const block of [].concat(content || [])) {
    if (typeof block === "string") { characters += block.length; continue; }
    if (block.type === "tool_result") characters += JSON.stringify(block.content || "").length;
  }
  return characters;
};

const toolUseLengthOf = entry => {
  let characters = 0;
  for (const block of (entry.message && entry.message.content) || []) {
    if (block.type === "tool_use") characters += JSON.stringify(block.input || {}).length;
  }
  return characters;
};

function recoverOutput(calls) {
  calls.forEach((call, at) => {
    if (call.complete) return;
    const next = calls[at + 1];
    const byIdentity = next ? prefixOf(next.usage) - prefixOf(call.usage) - tokensOfText(call.toolResultCharacters) : 0;
    const floor = tokensOfText(call.toolUseCharacters);
    call.recovered = Math.max(byIdentity, floor, call.usage.output_tokens || 0);
  });
  return calls;
}

function readOneCallPerRequestId(file) {
  const calls = new Map();
  const order = [];
  const entries = [];
  let prompt = "";
  let firstAt = "";
  let lastAt = "";
  let firstRead = null;
  let lastRequestId = "";
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    if (!line.trim()) continue;
    let entry;
    try { entry = JSON.parse(line); } catch { continue; }
    if (entry.timestamp) { firstAt = firstAt || entry.timestamp; lastAt = entry.timestamp; }
    if (entry.type === "user") {
      prompt += `\n${promptTextOf(entry.message && entry.message.content)}`;
      const held = calls.get(lastRequestId);
      if (held) held.toolResultCharacters += textLengthOf(entry.message && entry.message.content);
      continue;
    }
    if (entry.type !== "assistant") continue;
    entries.push(entry);
    const usage = usageBlockOf(entry.message);
    if (!usage) continue;
    lastRequestId = entry.requestId;
    const held = calls.get(entry.requestId);
    if (!held) {
      const call = { requestId: entry.requestId, model: (entry.message && entry.message.model) || "", usage: { ...usage }, complete: completingUsage(usage), toolUseCharacters: toolUseLengthOf(entry), toolResultCharacters: 0, recovered: 0 };
      calls.set(entry.requestId, call);
      order.push(call);
      if (firstRead === null) firstRead = usage.cache_read_input_tokens || 0;
    } else {
      held.usage.output_tokens = Math.max(held.usage.output_tokens || 0, usage.output_tokens || 0);
      held.complete = held.complete || completingUsage(usage);
      held.toolUseCharacters = Math.max(held.toolUseCharacters, toolUseLengthOf(entry));
    }
  }
  return { calls: recoverOutput(order), entries, prompt, firstAt, lastAt, firstRead: firstRead || 0 };
}

const outputOf = call => (call.complete ? (call.usage.output_tokens || 0) : call.recovered);

const tokenCountOf = call => prefixOf(call.usage) + outputOf(call);

function dollarsOf(call) {
  if (!tokenCountOf(call)) return 0;
  const prices = DOLLARS_PER_MILLION_TOKENS[call.model];
  if (!prices) throw new Error(`no price is known for model "${call.model}" of request ${call.requestId}; add it to DOLLARS_PER_MILLION_TOKENS`);
  const usage = call.usage;
  const writtenForAnHour = (usage.cache_creation || {}).ephemeral_1h_input_tokens || 0;
  const writtenForFiveMinutes = (usage.cache_creation_input_tokens || 0) - writtenForAnHour;
  return ((usage.input_tokens || 0) * prices.input + writtenForFiveMinutes * prices.cacheWriteFiveMinutes + writtenForAnHour * prices.cacheWriteHour + (usage.cache_read_input_tokens || 0) * prices.cacheRead + outputOf(call) * prices.output) / 1e6;
}

const secondsBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / 1000;

// An agent may open the files its own prompt names and the tree under review, so those places are the bar.
function placesTheRunGave(agents) {
  const places = new Set();
  for (const agent of agents) {
    for (const found of String(agent.prompt).matchAll(AN_ABSOLUTE_PATH)) {
      places.add(found[0]);
      places.add(path.dirname(found[0]));
    }
  }
  return [...places];
}

const DRAFT_LINES_FILES = ["draft-lines.md", "draft-lines.json"];

const TARGET_LABEL = "Target: ";

const PREPARE_FILE = "prepare.json";

function readJsonOrNothing(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); } catch { return null; }
}

function targetLineIn(file) {
  try {
    const line = fs.readFileSync(file, "utf8").split("\n").find(held => held.startsWith(TARGET_LABEL));
    return line ? line.slice(TARGET_LABEL.length) : "";
  } catch { return ""; }
}

function targetNamedIn(file) {
  if (file.endsWith(".md")) return targetLineIn(file);
  const held = readJsonOrNothing(file);
  return (held && held.target) || "";
}

const draftLinesFilesAmong = places => places.filter(place => DRAFT_LINES_FILES.includes(path.basename(place)));

const prepareFilesBeside = places => places.map(place => path.join(place, PREPARE_FILE)).filter(file => fs.existsSync(file));

function targetsTheRunReviewed(places) {
  const named = draftLinesFilesAmong(places);
  const files = named.length ? named : prepareFilesBeside(places);
  return [...new Set(files.map(targetNamedIn).filter(Boolean))];
}

const spanOf = agents => {
  const started = agents.map(agent => agent.firstAt).filter(Boolean).sort();
  const ended = agents.map(agent => agent.lastAt).filter(Boolean).sort();
  return started.length ? Math.round(secondsBetween(started[0], ended[ended.length - 1])) : 0;
};

function agentsOfFolder(folder) {
  const files = fs.readdirSync(folder).filter(name => /^agent-.*\.jsonl$/.test(name)).sort();
  return files.map(name => readOneCallPerRequestId(path.join(folder, name))).filter(agent => agent.calls.length);
}

function usageOfRun(folders) {
  const perFolder = folders.map(agentsOfFolder);
  const agents = perFolder.flat();
  const calls = agents.flatMap(agent => agent.calls);
  const cacheRead = calls.reduce((sum, call) => sum + (call.usage.cache_read_input_tokens || 0), 0);
  const logged = calls.reduce((sum, call) => sum + (call.complete ? (call.usage.output_tokens || 0) : 0), 0);
  const recovered = calls.reduce((sum, call) => sum + (call.complete ? 0 : call.recovered), 0);
  const unmeasured = calls.filter(call => !call.complete).length;
  const output = logged + recovered;
  const created = calls.reduce((sum, call) => sum + newTokensOf(call.usage), 0);
  const total = cacheRead + created + output;
  const dollars = calls.reduce((sum, call) => sum + dollarsOf(call), 0);
  const first = agents.slice().sort((left, right) => (left.firstAt < right.firstAt ? -1 : 1))[0];
  const folderPaths = placesTheRunGave(agents);
  const allowed = [...folderPaths, ...targetsTheRunReviewed(folderPaths)];
  const outside = new Set();
  for (const agent of agents) for (const entry of agent.entries) openedPathsOf(entry, allowed, outside);
  return {
    wall_seconds: perFolder.reduce((sum, held) => sum + spanOf(held), 0),
    total_tokens: total,
    new_tokens: created + output,
    output_tokens: output,
    output_recovered_tokens: recovered,
    output_unmeasured_turns: unmeasured,
    cache_read_share: total ? Number((cacheRead / total).toFixed(3)) : 0,
    agents: agents.length,
    cold: !first || first.firstRead === 0,
    files_opened_outside: outside.size,
    opened_outside: [...outside].sort(),
    dollars: Number(dollars.toFixed(4)),
  };
}

const given = process.argv.slice(2);
const out = given[given.length - 1];
const folders = given.slice(0, -1);
if (!folders.length || !out) { console.error("usage: node run-usage.mjs <workflow transcript folder> [<workflow transcript folder> ...] <out usage.json>"); process.exit(2); }
let usage;
try { usage = usageOfRun(folders.map(folder => path.resolve(folder))); } catch (error) { console.error(error.message); process.exit(1); }
fs.writeFileSync(path.resolve(out), `${JSON.stringify(usage, null, 2)}\n`);
console.log(`${usage.agents} agent(s), ${usage.wall_seconds} s, ${usage.total_tokens} token(s) in total, ${usage.new_tokens} new, ${usage.output_tokens} output of which ${usage.output_recovered_tokens} recovered over ${usage.output_unmeasured_turns} turn(s) the transcript did not complete, cache read share ${usage.cache_read_share}, $${usage.dollars}, ${usage.cold ? "cold" : "warm"}, ${usage.files_opened_outside} file(s) opened outside; written to ${path.resolve(out)}`);
