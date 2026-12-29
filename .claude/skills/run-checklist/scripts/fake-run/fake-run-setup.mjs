import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findRepositoryRoot, readMaintainerSettings } from "../settings/MaintainerSettings.mjs";

export const REPO = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
export const MAINTAINER_CONFIG = readMaintainerSettings({ repositoryRoot: REPO });
export const PLUGIN_MANIFEST = path.join(REPO, MAINTAINER_CONFIG.scopes.manifests.plugin);
export const PLUGIN_ROOT = path.dirname(path.dirname(PLUGIN_MANIFEST));
export const SKILL = path.join(PLUGIN_ROOT, "skills/review");
export const WORKFLOWS = path.join(PLUGIN_ROOT, "workflows");

const AGENTS = path.join(PLUGIN_ROOT, "agents");

export function createScratchFolder(name) {
  const scratchFolder = fs.mkdtempSync(path.join(os.tmpdir(), `laminar-${name}-`));
  process.on("exit", () => fs.rmSync(scratchFolder, { recursive: true, force: true }));
  return scratchFolder;
}

export function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

export const readAgentFilesByName = () => new Map(fs.readdirSync(AGENTS, { recursive: true })
  .filter(file => file.endsWith(".md"))
  .map(file => path.join(AGENTS, file))
  .map(file => [/^name: (\S+)$/m.exec(fs.readFileSync(file, "utf8"))?.[1] || file, file]));

export const listAgentNames = () => [...readAgentFilesByName().keys()];

export const listListedAgentFiles = () => (JSON.parse(fs.readFileSync(PLUGIN_MANIFEST, "utf8")).agents || []).map(listed => path.resolve(PLUGIN_ROOT, listed)).sort();

export function listListedAgentNames() {
  const listedAgentFiles = listListedAgentFiles();
  return new Set([...readAgentFilesByName().entries()].filter(([, file]) => listedAgentFiles.includes(file)).map(([name]) => name));
}

// --bodies <agent name>=<file>,... runs the fake run with these bodies in place of the agent files, such as the arm of an A/B.
export const BODY_FILE_GIVEN_BY_AGENT_NAME_MAP = new Map(parseArgs({ options: { bodies: { type: "string", default: "" } } }).values.bodies.split(",").filter(Boolean).map(pair => pair.split("=")));

export const readBodyOfAgent = name => fs.readFileSync(BODY_FILE_GIVEN_BY_AGENT_NAME_MAP.get(name) || readAgentFilesByName().get(name) || path.join(AGENTS, `${name}.md`), "utf8");

export function readToolsOfAgent(name) {
  const found = /^tools: \[(.*)\]$/m.exec(readBodyOfAgent(name));
  return found ? found[1].split(",").map(word => word.trim()).filter(Boolean) : ["(no tools line)"];
}
