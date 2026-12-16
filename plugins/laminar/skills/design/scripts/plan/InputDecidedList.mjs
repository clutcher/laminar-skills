import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { DECIDED_DEFECT_CODES } from "./DecidedList.mjs";
import { findLastPlan, getPlanFolder } from "./PlanFolder.mjs";

export const INPUT_DECIDED_LIST_FILE = "input-decided-list.json";

const NO_INPUT_DECIDED_LIST = Object.freeze({ path: null, sha256: null });

const computeSha256 = bytes => createHash("sha256").update(bytes).digest("hex");

const computeSha256OfTheFile = filePath => computeSha256(fs.readFileSync(filePath));

// The start command keeps the SHA-256 of the bytes of the decided list of the input, or that the input gave none, so the finish command and the design check take only that list.
export const readTheInputDecidedList = decidedPath => {
  if (!decidedPath) return NO_INPUT_DECIDED_LIST;

  const bytes = fs.readFileSync(path.resolve(decidedPath));
  JSON.parse(bytes.toString("utf8"));
  return { path: path.resolve(decidedPath), sha256: computeSha256(bytes) };
};

// A plan folder that the start command of an earlier version wrote holds no such file, and its plan is not checked.
const readTheInputDecidedListOrNull = planFolder => {
  const filePath = path.join(planFolder, INPUT_DECIDED_LIST_FILE);
  return fs.existsSync(filePath) ? JSON.parse(fs.readFileSync(filePath, "utf8")) : null;
};

const describeTheDifference = (inputDecidedList, decidedPath, plan) => (inputDecidedList.sha256
  ? `the decided list ${decidedPath} is not the decided list ${inputDecidedList.path} that the input gave to the start command of plan ${plan}, whose bytes have the SHA-256 ${inputDecidedList.sha256}`
  : `the input gave the start command of plan ${plan} no decided list, so the plan takes none`);

// A --decided whose bytes differ from the decided list of the input, or any --decided where the input gave none, is a list that the calling session never gave, so it decides nothing; a file that cannot be read is left to the reader of the list, which stops on it.
export const findDecidedListNotTheInputDefects = (resultsFolder, decidedPath, plan = findLastPlan(resultsFolder)) => {
  if (!decidedPath || plan < 1 || !fs.existsSync(path.resolve(decidedPath))) return [];

  const inputDecidedList = readTheInputDecidedListOrNull(getPlanFolder(resultsFolder, plan));
  if (!inputDecidedList) return [];
  if (inputDecidedList.sha256 && inputDecidedList.sha256 === computeSha256OfTheFile(path.resolve(decidedPath))) return [];
  return [{ code: DECIDED_DEFECT_CODES.DECIDED_LIST_NOT_THE_INPUT, name: "", sentence: `${describeTheDifference(inputDecidedList, path.resolve(decidedPath), plan)}; the designer never writes, extends or copies a decided list, and a ruling of the user that the list lacks is a question` }];
};
