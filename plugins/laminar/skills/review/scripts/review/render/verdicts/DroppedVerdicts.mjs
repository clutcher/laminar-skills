import { NotHoldingCombine } from "../../../results/second-look/Combining.mjs";
import { DroppedReason } from "../../../results/second-look/VerifierRulings.mjs";
import { readUnknownNumber } from "../../findings/names/ResultsWithNoFinding.mjs";

const NO_POSSIBLE_FINDING = "no possible finding has this number";

const WORDS_BY_REASON_MAP = new Map([
  [NotHoldingCombine.NO_SUMMARY, "the combine carries no shared summary, so each possible finding stays on its own"],
  [NotHoldingCombine.TOO_FEW_FAILURES, "the combine joins fewer than 2 possible findings of the item, so each stays on its own"],
  [DroppedReason.NOT_A_REFUTED_RESULT, "the refuter did not refute it in the item that this verifier call read"],
  [DroppedReason.SECOND_VERDICT, "it has a verdict already"],
]);

const listFindings = ({ groups, coveredPaths }) => [...groups.flatMap(({ findings }) => findings), ...coveredPaths];

// The verdicts of the verifier that changed nothing, each with the number of its possible finding, its checks and the reason in the words of the report.
// - found: the numbered groups and covered paths of the run;
export function readDroppedVerdicts(droppedVerdicts, found) {
  const findings = listFindings(found);
  const findingByIdMap = new Map(findings.map(finding => [finding.id, finding]));
  const numbers = new Set(findings.map(({ number }) => String(number)));

  return droppedVerdicts.map(({ verdict, reason }) => {
    const finding = findingByIdMap.get(verdict.resultId);
    const number = finding?.number ?? readUnknownNumber(verdict.resultId);
    return {
      number,
      checkIds: [...new Set([finding?.checkId, ...(verdict.checkIds ?? [])])].filter(Boolean),
      reason: numbers.has(String(number)) ? WORDS_BY_REASON_MAP.get(reason) ?? reason : NO_POSSIBLE_FINDING,
    };
  });
}
