import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { AGENTS_FOLDER, CHECK_PATH, QUESTION_AGENT_FRAME, QUESTION_AGENT_FRAME_PATH, createCheckText, createQuestionAgentText } from "./support/CheckFolderFixture.mjs";

const MANIFEST_PATH = "plugins/laminar/.claude-plugin/plugin.json";
const TEXT_QUESTION_NAMES = ["EA1-what-each-column-holds", "EA2-what-each-list-item-is", "EA3-which-things-are-named", "EA4-which-rules-are-stated", "EA5-how-things-relate", "EA6-what-is-said-of-each-thing", "EA7-which-things-are-described", "EA8-whether-it-states-a-rule"];
const PF1_QUESTION_NAME = "PF1-what-the-name-predicts";
const QUESTION_NAMES = [PF1_QUESTION_NAME, ...TEXT_QUESTION_NAMES];
const agentPathOf = questionName => `${AGENTS_FOLDER}/${TEXT_QUESTION_NAMES.includes(questionName) ? "find-abstractions" : "analyse-abstractions/simplicity/prediction-failure"}/${questionName}.md`;
const agentTextOf = questionName => createQuestionAgentText(questionName, `What is ${questionName}?\n`);
const AGENT_PATHS = QUESTION_NAMES.map(agentPathOf);
const manifestTextOf = agentPaths => JSON.stringify({ agents: agentPaths.map(agentPath => agentPath.replace("plugins/laminar", ".")) });

function createRepositoryWithTheAgents(context) {
  const repository = new FixtureRepository()
    .writeFile(QUESTION_AGENT_FRAME_PATH, QUESTION_AGENT_FRAME)
    .writeFile(CHECK_PATH, createCheckText())
    .writeFile(MANIFEST_PATH, manifestTextOf(AGENT_PATHS));
  QUESTION_NAMES.forEach(questionName => repository.writeFile(agentPathOf(questionName), agentTextOf(questionName)));
  context.after(() => repository.remove());
  return repository;
}

test("should report nothing when every question has 1 listed agent file that starts with the frame", (context) => {
  // given
  const repository = createRepositoryWithTheAgents(context);

  // when
  const result = repository.check("question-agents");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report an agent file that differs from the frame and an agent file that no question uses", (context) => {
  // given
  const extraPath = agentPathOf("PF9-removed-question");
  const repository = createRepositoryWithTheAgents(context)
    .writeFile(agentPathOf(PF1_QUESTION_NAME), agentTextOf("PF1-another-name"))
    .writeFile(extraPath, agentTextOf("PF9-removed-question"))
    .writeFile(MANIFEST_PATH, manifestTextOf([...AGENT_PATHS, extraPath]));

  // when
  const result = repository.check("question-agents");

  // then
  assert.deepEqual(result.places.toSorted(), [`${agentPathOf(PF1_QUESTION_NAME)}:1 question-agent-out-of-frame`, `${extraPath}:1 question-agent-without-user`].toSorted());
});

test("should report a question that stands twice in another folder and an agent file that the manifest does not list", (context) => {
  // given
  const secondPath = `${AGENTS_FOLDER}/find-abstractions/${PF1_QUESTION_NAME}.md`;
  const repository = createRepositoryWithTheAgents(context).writeFile(secondPath, agentTextOf(PF1_QUESTION_NAME));

  // when
  const result = repository.check("question-agents");

  // then
  assert.deepEqual(result.places.toSorted(), [`${secondPath}:1 question-agent-in-another-folder`, `${secondPath}:1 question-agent-not-listed`, `${secondPath}:1 question-agent-twice`].toSorted());
});

test("should report the check file whose step has no agent file", (context) => {
  // given
  const repository = createRepositoryWithTheAgents(context)
    .writeFile(CHECK_PATH, createCheckText().replace(`"${PF1_QUESTION_NAME}"`, '"PF8-new-question"'));

  // when
  const result = repository.check("question-agents");

  // then
  assert.deepEqual(result.places.toSorted(), [`${CHECK_PATH}:1 question-agent-missing`, `${agentPathOf(PF1_QUESTION_NAME)}:1 question-agent-without-user`].toSorted());
});

test("should report an agent file whose name starts with no question id", (context) => {
  // given
  const namelessPath = `${AGENTS_FOLDER}/find-abstractions/what-else-stands-there.md`;
  const repository = createRepositoryWithTheAgents(context)
    .writeFile(namelessPath, agentTextOf("what-else-stands-there"))
    .writeFile(MANIFEST_PATH, manifestTextOf([...AGENT_PATHS, namelessPath]));

  // when
  const result = repository.check("question-agents");

  // then
  assert.deepEqual(result.places.toSorted(), [`${namelessPath}:1 question-agent-without-id`, `${namelessPath}:1 question-agent-without-user`]);
});
