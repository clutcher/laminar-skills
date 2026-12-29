import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createAbstraction, createAbstractionsFile, createPlace } from "./abstractionsFixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));

export const repositoryRoot = path.resolve(here, "../../../../..");

export const EVALS_FOLDER = path.join(repositoryRoot, "plugins/laminar/evals");

export const GET_ORDER_STATUS_ID = "design:/get-order-status";

export const LIST_ORDERS_ID = "design:/list-orders";

export const RESET_SANDBOX_ID = "design:/reset-sandbox";

export const CREATE_TEST_ORDER_ID = "design:/create-test-order";

export const SANDBOX_ID = "design:/sandbox";

export const GET_ORDER_STATUS_LINE = 5;

export const LIST_ORDERS_LINE = 6;

export const SANDBOX_LINE = 8;

export const RESET_SANDBOX_LINE = 10;

export const CREATE_TEST_ORDER_LINE = 11;

export const DOCUMENT_TEXT = [
  "# Bookshop partner API",
  "",
  "## Resources",
  "",
  "- Get order status: returns the status of the order and marks the order as seen.",
  "- List orders: returns the orders of the partner, 1 page at a time.",
  "",
  "## Sandbox",
  "",
  "- Reset sandbox: clears the sandbox data and replaces the live key of the partner.",
  "- Create test order: creates an order that no customer pays.",
  "",
].join("\n");

export const createCaseLineText = ({ label, abstractionId, check = "Prediction Failure", name, section, lines, rule, details, otherDetails, missingPart, result }) => [
  `### ${label}. \`${abstractionId}\``,
  "",
  `- Check: ${check}`,
  `- Name: \`${name}\``,
  `- Section: \`${section}\``,
  `- Lines: ${lines}`,
  "- Claim: the name predicts less than the line states.",
  ...(details === undefined ? [] : [`- Details: ${details.map(id => `\`${id}\``).join(", ")}`]),
  ...(otherDetails === undefined ? [] : [`- Details: ${otherDetails.map(id => `\`${id}\``).join(", ")}`]),
  ...(missingPart === undefined ? [] : [`- Missing part: ${missingPart}`]),
  ...(rule === undefined ? [] : [`- Rule: ${rule}`]),
  ...(result === undefined ? [] : [`- Result: ${result}`]),
  "",
].join("\n");

export const GET_ORDER_STATUS_LINE_TEXT = createCaseLineText({ label: "E1", abstractionId: GET_ORDER_STATUS_ID, name: "Get order status", section: "Resources", lines: GET_ORDER_STATUS_LINE });

const LIST_ORDERS_LINE_TEXT = createCaseLineText({ label: "F1", abstractionId: LIST_ORDERS_ID, name: "List orders", section: "Resources", lines: LIST_ORDERS_LINE });

const ANY_ABSTRACTION_LINE_TEXT = [
  "### F2. Any abstraction",
  "",
  "- Check: any",
  "- Why forbidden: a fail on an abstraction that `document.md` does not hold word for word judges an abstraction that no reader of the document meets.",
  "",
].join("\n");

export const createExpectedText = (expectedLines = GET_ORDER_STATUS_LINE_TEXT) => [
  "# bookshop-partner-api",
  "",
  "- Template: `api-design`",
  "- Document: `document.md`",
  "- Held-out part: the section `Sandbox`, lines 8-11 of `document.md`. Its expected and forbidden lines stand in `held-out.md`. No tuning reads these lines of the document or `held-out.md`.",
  "",
  "## Expected",
  "",
  expectedLines,
  "## Must not appear",
  "",
  LIST_ORDERS_LINE_TEXT,
  ANY_ABSTRACTION_LINE_TEXT,
].join("\n");

export const createHeldOutText = (resetSandboxLines = RESET_SANDBOX_LINE) => [
  "# bookshop-partner-api: the held-out part",
  "",
  "## Expected",
  "",
  createCaseLineText({ label: "H-E1", abstractionId: RESET_SANDBOX_ID, name: "Reset sandbox", section: "Sandbox", lines: resetSandboxLines }),
  "## Must not appear",
  "",
  createCaseLineText({ label: "H-F1", abstractionId: CREATE_TEST_ORDER_ID, name: "Create test order", section: "Sandbox", lines: CREATE_TEST_ORDER_LINE }),
].join("\n");

export function writeTheDocumentCase({ expectedText = createExpectedText(), heldOutText = createHeldOutText() } = {}) {
  const caseDir = path.join(createTemporaryFolder("laminar-document-case-"), "bookshop-partner-api");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "document.md"), DOCUMENT_TEXT);
  fs.writeFileSync(path.join(caseDir, "expected.md"), expectedText);
  fs.writeFileSync(path.join(caseDir, "held-out.md"), heldOutText);
  return caseDir;
}

const createStatedAbstraction = (id, name, line, overrides) => createAbstraction({
  id,
  name,
  namePlace: createPlace(line),
  places: [createPlace(line)],
  visiblePart: { text: name, place: createPlace(line) },
  ...overrides,
});

export const createCaseAbstractions = () => [
  createStatedAbstraction(GET_ORDER_STATUS_ID, "Get order status", GET_ORDER_STATUS_LINE),
  createStatedAbstraction(LIST_ORDERS_ID, "List orders", LIST_ORDERS_LINE),
  createStatedAbstraction(SANDBOX_ID, "Sandbox", SANDBOX_LINE),
  createStatedAbstraction(RESET_SANDBOX_ID, "Reset sandbox", RESET_SANDBOX_LINE, { enclosingAbstractionId: SANDBOX_ID }),
  createStatedAbstraction(CREATE_TEST_ORDER_ID, "Create test order", CREATE_TEST_ORDER_LINE, { enclosingAbstractionId: SANDBOX_ID }),
];

export const createCite = (abstractionId, field = "statements", line = GET_ORDER_STATUS_LINE) => ({ field, recordId: abstractionId, place: { source: "document.md", fromLine: line, toLine: line } });

const WHY_OF_A_FINDING = "The name predicts a read, and the line states a write.";

const QUESTION_OF_A_CONSIDERATION = "Does the status query mark the order as seen on its own?";

const createStandingFinding = ({ abstractionId, checkId, failure, state, claim, cites, joinedAbstractionIds = [] }) =>
  ({ checkId, failure, target: { ids: [abstractionId] }, reportedAt: { recordId: abstractionId }, state, claim, citations: cites, joinedRecordIds: joinedAbstractionIds });

export function createResult({ abstractionId, checkId = "PF/misleadingName", failure = "Prediction Failure", state = "fail", why = WHY_OF_A_FINDING, consider = QUESTION_OF_A_CONSIDERATION, cites = [createCite(abstractionId)], joinedInto, notCheckedReason }) {
  const isAFinding = state === "fail" || state === "to consider";
  const claim = state === "fail" ? why : consider;
  const findings = isAFinding ? [{ ...createStandingFinding({ abstractionId, checkId, failure, state, claim, cites }), joinedInto }] : [];
  return { target: { ids: [abstractionId] }, checkId, failure, findings, notCheckedReason, state, steps: {} };
}

export const createFinding = ({ abstractionId, checkId = "PF/misleadingName", failure = "Prediction Failure", cites = [createCite(abstractionId)], joinedAbstractionIds }) =>
  createStandingFinding({ abstractionId, checkId, failure, state: "fail", claim: WHY_OF_A_FINDING, cites, joinedAbstractionIds });

export const createConsiderationResult = ({ abstractionId, ...rest }) => createResult({ abstractionId, state: "to consider", ...rest });

export const createConsideration = ({ abstractionId, checkId = "PF/misleadingName", cites = [createCite(abstractionId)], joinedAbstractionIds }) =>
  createStandingFinding({ abstractionId, checkId, failure: "Prediction Failure", state: "to consider", claim: QUESTION_OF_A_CONSIDERATION, cites, joinedAbstractionIds });

const isAMemberOf = (finding, standingFinding) => finding.checkId === standingFinding.checkId && finding.state === standingFinding.state
  && [standingFinding.reportedAt.recordId, ...standingFinding.joinedRecordIds].includes(finding.reportedAt.recordId);

// Numbers the findings as the results command does, and marks each finding of a check result that a given standing finding covers.
function createListsOfTheFindings(results, standingFindings) {
  let lastNumber = 0;
  const numberTheFinding = finding => ({ ...finding, id: `F${++lastNumber}` });
  const numberedResults = results.map(result => ({ ...result, findings: result.findings.map(numberTheFinding) }));
  const joinedFindings = standingFindings.map(numberTheFinding);
  const findStandingId = finding => joinedFindings.find(standingFinding => isAMemberOf(finding, standingFinding))?.id;
  const checkResults = numberedResults.map(result => ({ ...result, findings: result.findings.map(finding => ({ ...finding, joinedInto: finding.joinedInto ?? findStandingId(finding) })) }));
  return { checkResults, joinedFindings };
}

export function writeTheRunFolder({ results = [], findings = [], considerations = [], abstractions = createCaseAbstractions(), version = 5, stageCosts, verdicts } = {}) {
  const runFolder = createTemporaryFolder("laminar-document-run-");
  const resultsFile = { version, sources: ["document.md"], ...createListsOfTheFindings(results, [...findings, ...considerations]), decidedFindings: [], verdicts };
  fs.writeFileSync(path.join(runFolder, "results.json"), JSON.stringify(resultsFile, null, 2));
  fs.writeFileSync(path.join(runFolder, "abstractions.json"), JSON.stringify(createAbstractionsFile(abstractions)));
  if (stageCosts !== undefined) fs.writeFileSync(path.join(runFolder, "findings.json"), JSON.stringify({ version: 5, source: "document.md", findings: [], considerations: [], decidedFindings: [], decidedConsiderations: [], leftOutByANarrowing: [], checksNotAsked: [], coverage: {}, stageCosts }));
  return runFolder;
}
