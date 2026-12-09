import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const PLUGIN_MANIFEST_PATH = "plugins/laminar/.claude-plugin/plugin.json";
const AGENT_PATH = "plugins/laminar/agents/review/refuter.md";
const UNLISTED_AGENT_PATH = "plugins/laminar/agents/review/draft-judge.md";
const SKILL_PATH = "plugins/laminar/skills/code-style/SKILL.md";
const SKILL_BODY = "# Code style\n\nWrite each method name with a verb first.\n";

function skillFile(frontmatterLines) {
  return `---\n${frontmatterLines.join("\n")}\n---\n${SKILL_BODY}`;
}

function agentFile(descriptionLine) {
  return `---\nname: review-refuter\n${descriptionLine}\nmodel: sonnet\n---\nTry to show 1 possible finding wrong.\n`;
}

function repositoryWithAgents(agentPaths) {
  const pluginManifest = { name: "laminar", version: "0.71.0", agents: agentPaths.map((agentPath) => `./${agentPath.replace("plugins/laminar/", "")}`) };

  return new FixtureRepository().writeFile(PLUGIN_MANIFEST_PATH, JSON.stringify(pluginManifest));
}

test("should report nothing when every skill and listed agent has a frontmatter the host accepts", (context) => {
  // given
  const repository = repositoryWithAgents([AGENT_PATH])
    .writeFile(AGENT_PATH, agentFile('description: "Internal to the Laminar review workflow: tries to show 1 possible finding is wrong."'))
    .writeFile(SKILL_PATH, skillFile(["name: code-style", "description: Gives the design directions of the book for any code that is written or changed.", "compatibility: Claude Code"]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a parse defect when an agent description holds an unquoted colon and space", (context) => {
  // given
  const repository = repositoryWithAgents([AGENT_PATH])
    .writeFile(AGENT_PATH, agentFile("description: Internal to the Laminar review workflow: tries to show 1 possible finding is wrong."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${AGENT_PATH}:3 frontmatter-does-not-parse`]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when an agent file the Claude Code manifest does not list breaks its frontmatter", (context) => {
  // given
  const repository = repositoryWithAgents([AGENT_PATH])
    .writeFile(AGENT_PATH, agentFile('description: "Tries to show 1 possible finding is wrong."'))
    .writeFile(UNLISTED_AGENT_PATH, agentFile("description: Draft: judges 1 method."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect when an agent description parses as a list rather than 1 string", (context) => {
  // given
  const repository = repositoryWithAgents([AGENT_PATH])
    .writeFile(AGENT_PATH, agentFile("description: [judges, refutes]"));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${AGENT_PATH} description-not-a-string`]);
});

test("should report a defect when a file holds no frontmatter", (context) => {
  // given
  const repository = repositoryWithAgents([]).writeFile(SKILL_PATH, SKILL_BODY);
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} frontmatter-missing`]);
});

test("should report a defect when a skill name differs from its folder name", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(SKILL_PATH, skillFile(["name: coding-style", "description: Gives the design directions of the book."]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-name-differs-from-folder`]);
});

test("should report a defect when a skill name breaks the lowercase and hyphen pattern", (context) => {
  // given
  const skillPath = "plugins/laminar/skills/Code_Style/SKILL.md";
  const repository = repositoryWithAgents([])
    .writeFile(skillPath, skillFile(["name: Code_Style", "description: Gives the design directions of the book."]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${skillPath} skill-name-out-of-pattern`]);
});

test("should report a defect when a skill name holds more than 64 characters", (context) => {
  // given
  const longName = "design-directions-of-the-book-for-every-change-in-every-language-x";
  const skillPath = `plugins/laminar/skills/${longName}/SKILL.md`;
  const repository = repositoryWithAgents([])
    .writeFile(skillPath, skillFile([`name: ${longName}`, "description: Gives the design directions of the book."]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${skillPath} skill-name-too-long`]);
});

test("should report a defect when a skill description is empty", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(SKILL_PATH, skillFile(["name: code-style", 'description: ""']));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-description-empty`]);
});

test("should report a defect when a skill description holds more than 1024 characters", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(SKILL_PATH, skillFile(["name: code-style", `description: ${"Gives a design direction. ".repeat(40)}`]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-description-too-long`]);
  assert.equal(result.exitCode, 1);
});

test("should report an advisory only when a skill description holds between 901 and 1024 characters", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(SKILL_PATH, skillFile(["name: code-style", `description: ${"Gives a design direction. ".repeat(38)}`]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-description-near-the-limit`]);
  assert.equal(result.totals.advisory, 1);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a skill compatibility field holds more than 500 characters", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(SKILL_PATH, skillFile(["name: code-style", "description: Gives the design directions of the book.", `compatibility: ${"Needs Claude Code. ".repeat(30)}`]));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH} skill-compatibility-too-long`]);
});

const COPILOT_MANIFEST_PATH = "plugins/laminar/plugin.json";

function copilotManifestWithDescription(description) {
  return JSON.stringify({ name: "laminar", version: "0.71.1", description, extensions: { "com.github.copilot": {} } });
}

test("should report nothing when the Copilot manifest holds a description within the limit", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(COPILOT_MANIFEST_PATH, copilotManifestWithDescription("Code review and code style by the design directions of the book Laminar Software Design."));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when the Copilot manifest description holds more than 1024 characters", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(COPILOT_MANIFEST_PATH, copilotManifestWithDescription("Reviews code against the book. ".repeat(34)));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter", ["--file", `${repository.repositoryRoot}/${COPILOT_MANIFEST_PATH}`]);

  // then
  assert.deepEqual(result.places, [`${COPILOT_MANIFEST_PATH} copilot-manifest-description-too-long`]);
  assert.equal(result.exitCode, 1);
});

test("should report an advisory only when the Copilot manifest description holds between 901 and 1024 characters", (context) => {
  // given
  const repository = repositoryWithAgents([])
    .writeFile(COPILOT_MANIFEST_PATH, copilotManifestWithDescription("Reviews code against the book. ".repeat(31)));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [`${COPILOT_MANIFEST_PATH} copilot-manifest-description-near-the-limit`]);
  assert.equal(result.exitCode, 0);
});

test("should report a name that differs from its folder when a maintainer skill under .claude/skills holds it", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(".claude/skills/set-up-clone/SKILL.md", skillFile(["name: laminar-setting-up", 'description: "Sets up a clone of this repository."']));
  context.after(() => repository.remove());

  // when
  const result = repository.check("frontmatter");

  // then
  assert.deepEqual(result.places, [".claude/skills/set-up-clone/SKILL.md skill-name-differs-from-folder"]);
  assert.equal(result.exitCode, 1);
});
