import { THE_VERIFIER } from "../../../checks/CheckText.mjs";
import { formatCodeUnderReviewBlock, formatFindingLines, formatRulesBlock } from "./PossibleFindingText.mjs";
import { formatDocumentBlocks } from "./DocumentBlockText.mjs";
import { formatCoveredPathLines } from "./CoveredPathText.mjs";

const FIELDS_THE_REFUTER_NEVER_READS = Object.freeze(["confidence", "whatWouldConfirm", "consider"]);

const formatVerifierReviewConventionsBlocks = verifierReviewConventions => (verifierReviewConventions ? [formatRulesBlock(THE_VERIFIER, verifierReviewConventions)] : []);

const joinTheBlocks = (claimLines, { judgeType, rules, verifierReviewConventions, codeUnderReviewFile, documentPaths = [], calledUnchangedBodyFiles = [] }) => [
  claimLines.join("\n"),
  formatRulesBlock(judgeType, rules),
  ...formatVerifierReviewConventionsBlocks(verifierReviewConventions),
  ...formatDocumentBlocks(documentPaths),
  formatCodeUnderReviewBlock(codeUnderReviewFile),
  ...calledUnchangedBodyFiles.map(formatCodeUnderReviewBlock),
].join("\n\n");

export const buildRefuteFileText = ({ finding, group, ...rulesAndCode }) => joinTheBlocks(formatFindingLines(finding, group, FIELDS_THE_REFUTER_NEVER_READS), rulesAndCode);

export const buildCoveredPathFileText = ({ covered, ...rulesAndCode }) => joinTheBlocks(formatCoveredPathLines(covered), rulesAndCode);
