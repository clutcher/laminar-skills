import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AGENTS_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), "agents-of-the-review.json");

const freezeDeep = value => {
  if (value !== null && typeof value === "object") Object.values(value).forEach(freezeDeep);
  return Object.freeze(value);
};

// The 25 agents of the code review, each named as a step or a slot of the engine names it, with the question, the model, the effort and the answer schema of each. A judge also has the ids of its checks, which stand in a message and a report, and beside each id the marker of its failure script.
const AGENTS_OF_THE_REVIEW = freezeDeep(JSON.parse(fs.readFileSync(AGENTS_FILE, "utf8")));

export const JUDGES = Object.freeze(AGENTS_OF_THE_REVIEW.filter(({ checkIds }) => checkIds.length > 0));

export function getAgentOfTheReview(role) {
  const agent = AGENTS_OF_THE_REVIEW.find(each => each.role === role);
  if (agent === undefined) throw new Error(`the code review has no agent ${role}; its agents are ${AGENTS_OF_THE_REVIEW.map(each => each.role).join(", ")}`);
  return agent;
}

const JUDGE_ROLE_PREFIX = "judge-";

const convertToCamelCase = name => name.replace(/-([a-z])/g, (_, letter) => letter.toUpperCase());

export const createCheckIdOfTheJudge = (marker, role) => `${marker}/${convertToCamelCase(role.slice(JUDGE_ROLE_PREFIX.length))}`;

export const listMarkersByCheckId = ({ checkIds, markers }) => checkIds.map((checkId, index) => ({ checkId, marker: markers[index] }));
