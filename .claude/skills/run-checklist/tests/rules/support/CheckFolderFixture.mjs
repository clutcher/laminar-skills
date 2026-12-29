import fs from "node:fs";

export const CHECKS_FOLDER = "plugins/laminar/skills/review/analyse-abstractions";
export const CHECK_PATH = `${CHECKS_FOLDER}/simplicity/prediction-failure/PF.mjs`;
export const AGENTS_FOLDER = "plugins/laminar/agents/abstraction-review";
export const PREDICTION_QUESTION_PATH = `${AGENTS_FOLDER}/analyse-abstractions/simplicity/prediction-failure/PF1-what-the-name-predicts.md`;
export const QUESTION_AGENT_FRAME_PATH = ".claude/skills/run-checklist/data/question-agent.md";

export const PF_QUESTION = "Does my prediction from the name match what happens inside?";
export const PF_GUIDE = "Write what the name predicts before you write the internals.";
export const PREDICTION_FAILURE_QUESTION = "What does a reader expect of this name, before reading anything else?";

export const QUESTION_LINE_NUMBER = 3;
export const GUIDE_LINE_NUMBER = 6;

export const createCheckText = ({ guideSource = "the review's own" } = {}) => [
  "export const PF = {",
  '  failure: "Prediction Failure",',
  `  question: "${PF_QUESTION}",`,
  "  checks: {",
  "    misleadingName: {",
  `      guide: "${PF_GUIDE}",`,
  `      guideSource: "${guideSource}",`,
  "      needs: { name: 1 },",
  "      steps: {",
  '        whatTheNamePredicts: { ask: "PF1-what-the-name-predicts", sees: ["name"], answer: { prediction: { type: "text", words: 15 } } },',
  "      },",
  "      decide: () => undefined,",
  "    },",
  "  },",
  "  search: null,",
  "  decideByModel: null,",
  "};",
  "",
].join("\n");

export const QUESTION_AGENT_FRAME = fs.readFileSync(new URL("../../../data/question-agent.md", import.meta.url), "utf8");
export const QUESTION_START_LINE = QUESTION_AGENT_FRAME.split("\n").length;

export const createQuestionAgentText = (questionName, questionText) => `${QUESTION_AGENT_FRAME.replace("{agentName}", `abstraction-review-${questionName.toLowerCase()}`)}${questionText}`;

export const createPredictionAgentText = questionText => createQuestionAgentText("PF1-what-the-name-predicts", questionText);

export const createQuestionText = (question = PREDICTION_FAILURE_QUESTION) => createPredictionAgentText(`${question}\n\n- \`prediction\`: what the abstraction does or holds, as 1 sentence.\n`);

export const writeCheckFolder = (repository, checkText = createCheckText()) =>
  repository.writeFile(CHECK_PATH, checkText).writeFile(PREDICTION_QUESTION_PATH, createQuestionText());
