import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const SKILL_PATH = "plugins/laminar/skills/review/SKILL.md";
const REFERENCE_PATH = "plugins/laminar/skills/review/cost-check.md";
const CODE_STYLE_SKILL_PATH = "plugins/laminar/skills/code-style/SKILL.md";
const AGENT_PATH = "plugins/laminar/agents/review/judge.md";
const CODE_STYLE_SKILL = "---\nname: code-style\ndescription: Gives the design directions for code.\n---\n# Code style\n";
const PLAIN_FRONTMATTER = "---\nname: review\ndescription: Reviews code for design quality.\n---\n";
const COMPATIBLE_FRONTMATTER = "---\nname: review\ndescription: Reviews code for design quality.\ncompatibility: Needs Claude Code with the Workflow tool.\n---\n";

test("should report nothing when no skill line holds a host construct", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nAsk the user which scope to review.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a defect when a reference file line leads with a host-only construct", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n`)
    .writeFile(REFERENCE_PATH, "# Cost check\n\nCall `AskUserQuestion` with 1 question about the scope.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${REFERENCE_PATH}:3 host-only-construct`]);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when the line names the action first and the construct in parentheses after it", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nAsk the user which scope to review (\`AskUserQuestion\`).\nRun the judge workflow (\`Workflow({ name: "laminar:laminar-review-judge" })\`).\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a defect when the parentheses open before any word of the action", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\n- (\`AskUserQuestion\`) the scope of the review.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-only-construct`]);
});

test("should report a defect when a code block calls a construct outside parentheses", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\n\`\`\`js\nWorkflow({ name: "laminar:laminar-review-judge" })\n\`\`\`\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:8 host-only-construct`]);
});

test("should report an advisory only when a line holds a construct whose host support is unconfirmed", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig((config) => ({ ...config, hostConstructs: { ...config.hostConstructs, advisory: ["TodoWrite"] } }))
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nCall \`TodoWrite\` with the steps of the review.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-construct-unconfirmed`]);
  assert.equal(result.exitCode, 0);
});

test("should report a defect that asks for a path relative to the skill folder when a line holds the skill folder variable", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nRead \`\${CLAUDE_SKILL_DIR}/reference.md\` before the first step.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-only-construct`]);
  assert.match(result.items[0].message, /path relative to the skill folder/);
  assert.equal(result.exitCode, 1);
});

test("should report nothing when the skill declares a compatibility field", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${COMPATIBLE_FRONTMATTER}# Review\n\nThe argument is \`$ARGUMENTS\`.\n`)
    .writeFile(REFERENCE_PATH, "# Cost check\n\nCall `AskUserQuestion` with 1 question about the scope.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report nothing when the config moves a construct out of both groups", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig((config) => ({ ...config, hostConstructs: { ...config.hostConstructs, defect: ["$ARGUMENTS"], advisory: [] } }))
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nCall \`AskUserQuestion\` with 1 question about the scope.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report nothing when a shipped file names a skill by its bare name", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nShape the fix with the skill \`code-style\` of the plugin laminar.\n`)
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a prefixed skill name when plain prose names it with the plugin prefix", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(SKILL_PATH, `${COMPATIBLE_FRONTMATTER}# Review\n\nShape the fix with laminar:code-style.\n`)
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:8 host-skill-prefix`]);
  assert.equal(result.exitCode, 1);
});

test("should report a prefixed skill name when an agent file or the readme names it with the plugin prefix", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile(AGENT_PATH, "# Judge\n\nFollow laminar:code-style for every name.\n")
    .writeFile("README.md", "# Laminar\n\nInstall the plugin and run laminar:code-style.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places.sort(), ["README.md:3 host-skill-prefix", `${AGENT_PATH}:3 host-skill-prefix`]);
});

test("should report nothing when the line of a prefixed skill name names Claude Code", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile("README.md", "# Laminar\n\nIn Claude Code, run laminar:code-style.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a prefixed skill name only outside the section that names Claude Code", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile("README.md", "# Laminar\n\nRun laminar:code-style.\n\n## Install in Claude Code\n\nRun laminar:code-style.\n\nThe command loads the plugin.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, ["README.md:3 host-skill-prefix"]);
});

test("should report nothing when the section shows both the prefixed and the bare skill name", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile("README.md", "# Laminar\n\n## Usage\n\nRun laminar:code-style.\n\nGitHub Copilot CLI loads it as `code-style`.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report nothing when the plugin prefix stands before a word that names no skill folder", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile("README.md", "# Laminar\n\nThe judge workflow runs laminar:laminar-review-judge and laminar:code-style-guide.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should report a prefixed skill name when the section holds the skill name only as a plain word", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CODE_STYLE_SKILL_PATH, CODE_STYLE_SKILL)
    .writeFile("README.md", "# Laminar\n\nRun laminar:code-style before the code-style review.\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, ["README.md:3 host-skill-prefix"]);
});

const TOOL_NAMES = ["Read", "Write", "Edit", "Grep", "Glob", "Bash", "WebFetch", "WebSearch", "Agent"].map((toolName) => ({ toolName }));

function writeToolNameConfig(config) {
  return { ...config, hostConstructs: { ...config.hostConstructs, advisory: TOOL_NAMES } };
}

test("should give advice when a tool name stands before the word tool", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig(writeToolNameConfig)
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nFind the marks with the Grep tool.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-construct-unconfirmed`]);
  assert.match(result.items[0].message, /holds Grep/);
  assert.equal(result.exitCode, 0);
});

test("should give advice when a tool name stands in backticks", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig(writeToolNameConfig)
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nRun the merge in 1 \`Bash\` call.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-construct-unconfirmed`]);
});

test("should give no advice when the tool name stands in parentheses after the action", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig(writeToolNameConfig)
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nOpen every changed file (the Read tool).\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should give no advice when a tool name is a plain word of the sentence", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig(writeToolNameConfig)
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nRead the file before the first step.\nWrite the message to the run folder.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, []);
});

test("should give advice for each tool name when 2 names share the word tool", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeConfig(writeToolNameConfig)
    .writeFile(SKILL_PATH, `${PLAIN_FRONTMATTER}# Review\n\nSave the result with the Write or Edit tool.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("host-constructs");

  // then
  assert.deepEqual(result.places, [`${SKILL_PATH}:7 host-construct-unconfirmed`, `${SKILL_PATH}:7 host-construct-unconfirmed`]);
  assert.deepEqual(result.items.map((item) => item.message.match(/holds (\w+)/)[1]).sort(), ["Edit", "Write"]);
});
