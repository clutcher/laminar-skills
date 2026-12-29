import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const CONTEXT_CHARACTER_LIMIT = 10_000;
const repositoryRoot = findRepositoryRoot(import.meta.dirname);
const subagentStartGroups = JSON.parse(fs.readFileSync(path.join(repositoryRoot, ".claude/settings.json"), "utf8")).hooks.SubagentStart;

function startsWithTheRules(agentType) {
  return subagentStartGroups.some((group) => group.matcher.split("|").includes(agentType));
}

test("should give the rules as context of the subagent and stay below the limit of the host", () => {
  // when
  const run = spawnSync(process.execPath, [path.join(import.meta.dirname, "../scripts/subagentRules.mjs")], { input: "{}", encoding: "utf8" });

  // then
  const { hookEventName, additionalContext } = JSON.parse(run.stdout).hookSpecificOutput;
  assert.equal(hookEventName, "SubagentStart");
  assert.match(additionalContext, /a subagent only reads git/);
  assert.ok(additionalContext.length < CONTEXT_CHARACTER_LIMIT);
});

test("should give the rules to an agent that works from a brief", () => {
  assert.ok(startsWithTheRules("general-purpose"));
});

test("should give no rules to an agent whose behavior is measured", () => {
  assert.ok(!startsWithTheRules("laminar:review-judge-simplicity-class"));
  assert.ok(!startsWithTheRules("ab-arm-shopdoc-a"));
});
