import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

const SCRIPTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review/scripts");

const AGENTS_FOLDER = path.join(repositoryRoot, "plugins/laminar/agents/abstraction-review/find-abstractions");

const FRAME_PATH = path.join(repositoryRoot, ".claude/skills/run-checklist/data/question-agent.md");

const { TEXT_QUESTIONS } = await import(path.join(SCRIPTS_FOLDER, "document/abstractions/text/TextQuestions.mjs"));
const { DEFAULT_MODEL, DEFAULT_EFFORT } = await import(path.join(SCRIPTS_FOLDER, "checks/CheckFolder.mjs"));

const readFrontmatterValueOfTheFile = (filePath, key) => {
  const [, frontmatter] = fs.readFileSync(filePath, "utf8").split("---\n");
  return frontmatter.match(new RegExp(`^${key}: (.+)$`, "m"))?.[1];
};

const readFrontmatterValue = (agentFileName, key) => readFrontmatterValueOfTheFile(path.join(AGENTS_FOLDER, agentFileName), key);

test("should name the default model and the default effort of a step in the frontmatter of the frame", () => {
  // given
  const scriptDefaults = [DEFAULT_MODEL, DEFAULT_EFFORT];

  // when
  const frameDefaults = [readFrontmatterValueOfTheFile(FRAME_PATH, "model"), readFrontmatterValueOfTheFile(FRAME_PATH, "effort")];

  // then
  assert.deepEqual(frameDefaults, scriptDefaults);
});

const AGENT_DEFAULTS = Object.values(TEXT_QUESTIONS).map(({ ask, model, effort }) => [`${ask}.md`, model, effort]);

for (const [agentFileName, model, effort] of AGENT_DEFAULTS) {
  test(`should name the model and the effort of the scripts in the frontmatter of ${agentFileName}`, () => {
    // given
    const scriptDefaults = [model, effort];

    // when
    const agentDefaults = [readFrontmatterValue(agentFileName, "model"), readFrontmatterValue(agentFileName, "effort")];

    // then
    assert.deepEqual(agentDefaults, scriptDefaults);
  });
}
