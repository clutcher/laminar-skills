import { formatCodeUnderReviewBlock, formatFindingLines, formatRulesBlock } from "./PossibleFindingText.mjs";
import { formatDocumentBlocks } from "./DocumentBlockText.mjs";

const formatPossibleFindingBlock = (finding, group) => [
  `Possible finding: ${finding.number} · ${finding.checkId} · ${finding.shownName}`,
  ...formatFindingLines(finding, group),
].join("\n");

export const buildVerifyFileText = ({ group, findings, rulesByJudgeType, documentPaths, codeUnderReviewFiles }) => [
  group.format(),
  ...findings.map(finding => formatPossibleFindingBlock(finding, group)),
  ...Object.entries(rulesByJudgeType).map(([judgeType, rules]) => formatRulesBlock(judgeType, rules)),
  ...formatDocumentBlocks(documentPaths),
  ...codeUnderReviewFiles.map(formatCodeUnderReviewBlock),
].join("\n\n");
