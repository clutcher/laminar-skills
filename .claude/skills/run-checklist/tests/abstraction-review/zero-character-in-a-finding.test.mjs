import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { withTheEnrichments } from "./abstractionsFixture.mjs";
import { FREE_SHIPPING_ID, RESULTS_FOLDER, createShippingRules } from "./resultsFixture.mjs";

const { ShownFindings } = await import(path.join(RESULTS_FOLDER, "../report/ShownFindings.mjs"));
const { AbstractionPaths } = await import(path.join(RESULTS_FOLDER, "../report/AbstractionPaths.mjs"));

const ZERO_CHARACTER = "\u0000";

function createShownSentence(why, changeTheSource = text => text) {
  const { abstractionsFile, documentLines } = createShippingRules();
  const changeTheStatement = statedText => ({ ...statedText, text: changeTheSource(statedText.text) });
  const decisions = abstractionsFile.decisions.map(decision => ({ ...decision, statements: decision.statements.map(changeTheStatement) }));
  const file = withTheEnrichments({ ...abstractionsFile, decisions });
  const [{ path: sourcePath }] = file.sources;
  const { place } = decisions[0].statements[0];
  const shownFindings = new ShownFindings(file, new Map([[sourcePath, documentLines.map(changeTheSource)]]), new AbstractionPaths(file), []);
  const citations = [{ field: "decision", recordId: FREE_SHIPPING_ID, place }];
  const finding = { checkId: "IM/decisionInSeveralPlaces", failure: "Incomplete Mental Model", state: "fail", claim: why, citations, reportedAt: { recordId: FREE_SHIPPING_ID }, joinedRecordIds: [] };
  return shownFindings.createShownFinding(finding).sentence;
}

test("should name the line of the quote when the sentence holds zero characters", () => {
  assert.equal(createShownSentence(`The rule "orders ship free above 50 euros" says a${ZERO_CHARACTER}b and c${ZERO_CHARACTER}d.`), "The rule line 1 says ab and cd.");
  assert.equal(createShownSentence(`The rule "orders ship free above 50 euros" says ${ZERO_CHARACTER}7${ZERO_CHARACTER}.`), "The rule line 1 says 7.");
});

test("should name the line of the quote when the quoted text of the source holds a zero character", () => {
  // given
  const addAZeroCharacter = text => text.replace("orders", `or${ZERO_CHARACTER}ders`);

  // when
  const sentence = createShownSentence(`The rule "${addAZeroCharacter("orders ship free above 50 euros")}" differs.`, addAZeroCharacter);

  // then
  assert.equal(sentence, "The rule line 1 differs.");
});
