import { createKeyOfTheTextInItsPlace } from "../../abstractions/SourcePlace.mjs";
import { listDeclaredTypesAndLimits, LISTS_OF_STATED_TEXTS, LISTS_THAT_ARE_LEFT_OUT_WHEN_EMPTY, readIdOfTheDecision, RelationKind } from "../../abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { PIECES_OF_THE_INTERNALS } from "../../enrichments/declarations/PiecesOfTheInternals.mjs";
import { listPairsThatArePossiblyTheSame, createPossiblyTheSame, POSSIBLY_THE_SAME } from "../../enrichments/declarations/PossiblyTheSame.mjs";
import { TEXT_ON_THE_HEADING } from "../../enrichments/declarations/TextOnTheHeading.mjs";
import { listTextsThatCheckARule, TEXTS_THAT_CHECK_A_RULE } from "../../enrichments/declarations/TextsThatCheckARule.mjs";
import { EnrichmentsFile } from "../../enrichments/file/EnrichmentsFile.mjs";
import { isStatedInTheLines } from "../../abstractions/StatedTextMatch.mjs";

const FIELDS_THAT_REFUSE_THE_ABSTRACTION = Object.freeze(["name", "enclosingAbstraction"]);

const STATED_TEXT_FIELDS_OF_ONE_TEXT = Object.freeze(["visiblePart", "internals", "decision"]);

const ENRICHMENTS_WITH_TEXTS_OF_1_ABSTRACTION = Object.freeze([TEXT_ON_THE_HEADING.name, PIECES_OF_THE_INTERNALS.name]);

const formatPlace = ({ source, fromLine, toLine }) => (fromLine === undefined ? source : `${source} lines ${fromLine}-${toLine}`);

const holdsTheStatedText = (keys, statedText) => keys.has(createKeyOfTheTextInItsPlace(statedText));

const nameTheFieldOfTheRelation = ({ kind }) => (kind === RelationKind.RETURNS ? "return message" : "relation");

export class AbstractionsCheck {
  constructor(abstractionsFile, sourceTextByPathMap, enrichments = new EnrichmentsFile()) {
    this.abstractionsFile = abstractionsFile;
    this.enrichments = enrichments;
    this.sourceTextByPathMap = sourceTextByPathMap;
    this.indexedFile = new AbstractionsFile(abstractionsFile);
    this.itemPathByFailedSpanMap = new WeakMap();
    this.placeByFailedSpanMap = new WeakMap();
  }

  findPlaceInTheEnrichmentsFile(failedSpan) {
    return this.itemPathByFailedSpanMap.get(failedSpan);
  }

  listFailedSpans() {
    const failedSpans = this.listFailedSpansOfTheAbstractions();
    const directlyRefusedIds = this.listDirectlyRefusedAbstractionIds(failedSpans);
    const failedSpansBelow = this.listFailedSpansBelowTheRefused(directlyRefusedIds);
    const refusedIds = this.listRefusedAbstractionIds(failedSpans);
    const failedRelations = this.listFailedRelations(refusedIds).map(failedRelation => failedRelation.failedSpan);
    const failedCheckingTexts = this.listFailedCheckingTexts().map(failedCheckingText => failedCheckingText.failedSpan);
    return [...failedSpans, ...failedSpansBelow, ...failedRelations, ...failedCheckingTexts];
  }

  listLeftOutSpans() {
    const failedSpans = this.listFailedSpans();
    return [...failedSpans, ...this.listStatementsLeftOutWithTheirChange(failedSpans)];
  }

  listIncompleteChanges() {
    return this.indexedFile.listAbstractionsAndDecisions().flatMap(({ id }) => this.listMissingFieldsOfTheChange(id));
  }

  createAbstractionsFileWithoutTheFailedSpans() {
    const failedSpans = this.listFailedSpansOfTheAbstractions();
    const refusedIds = this.listRefusedAbstractionIds(failedSpans);
    const keptAbstractions = this.abstractionsFile.abstractions
      .filter(abstraction => !refusedIds.has(abstraction.id))
      .map(abstraction => this.createAbstractionWithoutTheFailedSpans(abstraction, failedSpans.filter(failed => failed.abstractionId === abstraction.id)));
    return {
      ...this.abstractionsFile,
      abstractions: keptAbstractions,
      decisions: this.listKeptDecisions(failedSpans, refusedIds),
      changes: this.listKeptChanges(failedSpans, refusedIds),
      relations: this.listKeptRelations(refusedIds),
    };
  }

  createEnrichmentsWithoutTheFailedSpans() {
    const failedSpans = this.listFailedSpansOfTheAbstractions();
    const refusedIds = this.listRefusedAbstractionIds(failedSpans);
    return this.enrichments.createFileWithTheChanged(enrichment => {
      if (enrichment.name === TEXTS_THAT_CHECK_A_RULE.name) return this.createCheckingTextsWithoutTheFailedSpans(enrichment);
      if (enrichment.name === POSSIBLY_THE_SAME.name) return this.createPairsWithoutTheRefused(refusedIds);
      if (ENRICHMENTS_WITH_TEXTS_OF_1_ABSTRACTION.includes(enrichment.name)) return this.createEnrichmentOfAnAbstractionWithoutTheFailedSpans(enrichment, failedSpans, refusedIds);
      return enrichment;
    });
  }

  createCheckingTextsWithoutTheFailedSpans(enrichment) {
    const failedIndices = new Set(this.listFailedCheckingTexts().map(({ index }) => index));
    return { ...enrichment, items: enrichment.items.createItemsWhere((item, index) => !failedIndices.has(index)) };
  }

  createPairsWithoutTheRefused(refusedIds) {
    return createPossiblyTheSame(listPairsThatArePossiblyTheSame(this.enrichments).filter(pair => !pair.ids.some(id => refusedIds.has(id))));
  }

  createEnrichmentOfAnAbstractionWithoutTheFailedSpans(enrichment, failedSpans, refusedIds) {
    const [abstractionId] = enrichment.target.ids;
    if (refusedIds.has(abstractionId)) return undefined;

    const failedTexts = this.listKeysOfTheFailedTexts(failedSpans.filter(failed => failed.abstractionId === abstractionId && failed.field === enrichment.name));
    return { ...enrichment, items: enrichment.items.createItemsWhere(item => !holdsTheStatedText(failedTexts, item)) };
  }

  listFailedSpansOfTheAbstractions() {
    return this.indexedFile.listAbstractionsAndDecisions().flatMap(abstraction => [
      ...this.listFailedNames(abstraction),
      ...this.listFailedSourceWords(abstraction),
      ...this.listFailedChanges(abstraction),
      ...this.listFailedStatedTexts(abstraction),
    ]);
  }

  listDirectlyRefusedAbstractionIds(failedSpans) {
    return new Set(failedSpans.filter(failed => FIELDS_THAT_REFUSE_THE_ABSTRACTION.includes(failed.field)).map(failed => failed.abstractionId));
  }

  listRefusedAbstractionIds(failedSpans) {
    const refusedIds = this.listDirectlyRefusedAbstractionIds(failedSpans);
    for (const idBelow of this.listIdsBelowTheRefused(refusedIds)) refusedIds.add(idBelow);
    return refusedIds;
  }

  listIdsBelowTheRefused(refusedIds) {
    const refusedOrBelowIds = new Set(refusedIds);
    const idsBelow = new Set();
    let hasGrown = true;
    while (hasGrown) {
      hasGrown = false;
      for (const abstraction of this.indexedFile.listAbstractionsAndDecisions()) {
        if (abstraction.enclosingAbstractionId !== undefined && refusedOrBelowIds.has(abstraction.enclosingAbstractionId) && !refusedOrBelowIds.has(abstraction.id)) {
          refusedOrBelowIds.add(abstraction.id);
          idsBelow.add(abstraction.id);
          hasGrown = true;
        }
      }
    }
    return idsBelow;
  }

  listFailedSpansBelowTheRefused(directlyRefusedIds) {
    return [...this.listIdsBelowTheRefused(directlyRefusedIds)].map(abstractionId => ({
      abstractionId,
      field: "enclosingAbstraction",
      reason: "an abstraction above it was refused, so the abstraction has no place in the tree",
    }));
  }

  listFailedNames(abstraction) {
    if (abstraction.name === "") return [];
    return this.listFailureOfTheText("name", abstraction, abstraction.name, abstraction.namePlace);
  }

  listFailedSourceWords(abstraction) {
    if (abstraction.sourceWord === undefined) return [];
    // A file that stands for itself has its lines as its places and its name in the listing of the folders.
    const isStatedInAPlace = [...abstraction.places, abstraction.namePlace].some(place => this.isStated(abstraction.sourceWord.text, place));
    if (isStatedInAPlace) return [];
    return [{ abstractionId: abstraction.id, field: "sourceWord", reason: `the source word "${abstraction.sourceWord.text}" does not stand word for word in any place of the abstraction` }];
  }

  listFailedChanges(abstraction) {
    const statement = this.indexedFile.findChange(abstraction.id)?.statements?.[0];
    const failedStatement = statement === undefined ? [] : this.listFailureOfTheText(this.nameTheStatementsOfTheChange(abstraction.id), abstraction, statement.text, statement.place);
    return [...failedStatement, ...this.listMissingFieldsOfTheChange(abstraction.id)];
  }

  listMissingFieldsOfTheChange(id) {
    const change = this.indexedFile.findChange(id);
    if (change === undefined) return [];

    const where = this.nameTheChange(id);
    if (change.kind !== undefined && change.statements === undefined) {
      return [{ abstractionId: id, field: this.nameTheStatementsOfTheChange(id), reason: `${where} holds the "kind" "${change.kind}" and no "statements" that state it` }];
    }
    if (change.statements !== undefined && change.kind === undefined) {
      return [{ abstractionId: id, field: `${where}.kind`, reason: `${where} holds "statements" and no "kind"` }];
    }
    return [];
  }

  nameTheChange(abstractionId) {
    return `changes[${this.abstractionsFile.changes.indexOf(this.indexedFile.findChange(abstractionId))}]`;
  }

  nameTheStatementsOfTheChange(abstractionId) {
    return `${this.nameTheChange(abstractionId)}.statements`;
  }

  listStatementsLeftOutWithTheirChange(failedSpans) {
    return this.abstractionsFile.changes
      .filter(change => this.isLeftOutAsAWhole(change))
      .flatMap(change => this.listStatementsWithNoFailureOfTheirOwn(change, failedSpans));
  }

  listStatementsWithNoFailureOfTheirOwn({ abstractionId, statements = [] }, failedSpans) {
    const field = this.nameTheStatementsOfTheChange(abstractionId);
    const failedTexts = this.listKeysOfTheFailedTexts(failedSpans.filter(failed => failed.abstractionId === abstractionId && failed.field === field));
    const reason = `${this.nameTheChange(abstractionId)} is left out as a whole, and this statement with it`;
    return statements.filter(statedText => !holdsTheStatedText(failedTexts, statedText)).map(({ text }) => ({ abstractionId, field, text, reason }));
  }

  isLeftOutAsAWhole({ abstractionId, statements }) {
    const isTheFirstStatementStated = statements === undefined || this.isStated(statements[0].text, statements[0].place);
    return !isTheFirstStatementStated || this.listMissingFieldsOfTheChange(abstractionId).length > 0;
  }

  listFailedStatedTexts(abstraction) {
    const statedTexts = STATED_TEXT_FIELDS_OF_ONE_TEXT.flatMap(field =>
      abstraction[field] === undefined ? [] : this.listFailureOfTheText(field, abstraction, abstraction[field].text, abstraction[field].place),
    );
    const listFailures = (field, statedTextsOfTheList) => statedTextsOfTheList.flatMap(statedText => this.listFailureOfTheText(field, abstraction, statedText.text, statedText.place));
    const listFailuresOfTheField = field => listFailures(field, abstraction[field] ?? []);
    const furtherStatementsOfTheChange = this.indexedFile.findChange(abstraction.id)?.statements?.slice(1) ?? [];
    return [
      ...statedTexts,
      ...listFailures("decision", this.listFurtherStatementsOfTheDecision(abstraction.id)),
      ...this.listFailedDeclaredTypesAndLimits(abstraction),
      ...this.listFailedTextsOfTheEnrichment(TEXT_ON_THE_HEADING, abstraction),
      ...listFailuresOfTheField("furtherStatements"),
      ...(furtherStatementsOfTheChange.length === 0 ? [] : listFailures(this.nameTheStatementsOfTheChange(abstraction.id), furtherStatementsOfTheChange)),
      ...this.listFailedTextsOfTheEnrichment(PIECES_OF_THE_INTERNALS, abstraction),
    ];
  }

  listFurtherStatementsOfTheDecision(id) {
    return this.findStoredDecision(id)?.statements.slice(1) ?? [];
  }

  findStoredDecision(id) {
    return this.abstractionsFile.decisions.find(decision => readIdOfTheDecision(decision) === id);
  }

  listKeptDecisions(failedSpans, refusedIds) {
    return this.abstractionsFile.decisions.flatMap(decision => {
      const decisionId = readIdOfTheDecision(decision);
      if (refusedIds.has(decisionId)) return [];

      const failedTexts = this.listKeysOfTheFailedTexts(failedSpans.filter(failed => failed.abstractionId === decisionId && failed.field === "decision"));
      const [firstStatement, ...furtherStatements] = decision.statements;
      if (holdsTheStatedText(failedTexts, firstStatement)) return [];
      return [{ ...decision, statements: [firstStatement, ...furtherStatements.filter(statedText => !holdsTheStatedText(failedTexts, statedText))] }];
    });
  }

  listFailedTextsOfTheEnrichment(declaration, abstraction) {
    const enrichment = this.enrichments.findEnrichment(declaration, new TargetAbstractionIds([abstraction.id]));
    const statedTexts = enrichment?.items.listPlacedTexts() ?? [];
    return statedTexts.flatMap(({ text, place, itemPath }) => this.listFailureOfTheItem(declaration.name, abstraction, text, place, itemPath));
  }

  listFailureOfTheItem(field, abstraction, text, place, itemPath) {
    const failures = this.listFailureOfTheText(field, abstraction, text, place);
    failures.forEach(failedSpan => this.itemPathByFailedSpanMap.set(failedSpan, itemPath));
    return failures;
  }

  listFailedDeclaredTypesAndLimits(abstraction) {
    const { declaredTypes = [] } = abstraction;
    return listDeclaredTypesAndLimits(abstraction).flatMap(statedText => {
      const field = declaredTypes.includes(statedText) ? "declaredTypes" : "limits";
      return this.listFailureOfTheText(field, abstraction, statedText.text, statedText.place);
    });
  }

  listFailedCheckingTexts() {
    return listTextsThatCheckARule(this.enrichments).flatMap(({ text, place }, index) =>
      this.listFailureOfTheItem(TEXTS_THAT_CHECK_A_RULE.name, { id: `${TEXTS_THAT_CHECK_A_RULE.name}[${index}]` }, text, place, `items[${index}]`).map(failedSpan => ({ index, failedSpan })),
    );
  }

  listKeptRelations(refusedIds) {
    const failedIndices = new Set(this.listFailedRelations(refusedIds).map(failedRelation => failedRelation.index));
    return this.abstractionsFile.relations.filter((relation, index) => !failedIndices.has(index));
  }

  listFailedRelations(refusedIds) {
    return this.abstractionsFile.relations.flatMap((relation, index) => {
      const field = nameTheFieldOfTheRelation(relation);
      const reason = this.findReasonOfTheFailedRelation(relation, field, refusedIds);
      return reason === undefined ? [] : [{ index, failedSpan: { abstractionId: relation.fromId, field, text: relation.statement.text, reason } }];
    });
  }

  findReasonOfTheFailedRelation({ fromId, toId, statement: { text, place } }, field, refusedIds) {
    const refusedEndId = [fromId, toId].find(endId => refusedIds.has(endId));
    if (refusedEndId !== undefined) return `the end "${refusedEndId}" was refused, so the ${field} has no end`;
    const failures = this.listFailureOfTheText(field, { id: fromId }, text, place);
    return failures.length === 0 ? undefined : failures[0].reason;
  }

  listFailureOfTheText(field, abstraction, text, place) {
    if (!this.sourceTextByPathMap.has(place.source)) {
      return [{ abstractionId: abstraction.id, field, text, reason: `the source "${place.source}" is not among the source texts` }];
    }
    if (this.isStated(text, place)) return [];
    const failedSpan = { abstractionId: abstraction.id, field, text, reason: `"${text}" does not stand word for word in ${formatPlace(place)}` };
    this.placeByFailedSpanMap.set(failedSpan, place);
    return [failedSpan];
  }

  listKeysOfTheFailedTexts(failedSpans) {
    return new Set(failedSpans.filter(failed => this.placeByFailedSpanMap.has(failed)).map(failed => createKeyOfTheTextInItsPlace({ text: failed.text, place: this.placeByFailedSpanMap.get(failed) })));
  }

  // A source that the run holds no copy of has no text to compare with, so what it states is taken as read.
  isStated(text, place) {
    const sourceLines = this.sourceTextByPathMap.get(place.source);
    return sourceLines === undefined || isStatedInTheLines(text, sourceLines, place);
  }

  listKeptChanges(failedSpans, refusedIds) {
    return this.abstractionsFile.changes
      .filter(change => !refusedIds.has(change.abstractionId) && !this.isLeftOutAsAWhole(change))
      .map(change => this.createChangeWithoutTheFailedSpans(change, failedSpans.filter(failed => failed.abstractionId === change.abstractionId)));
  }

  createChangeWithoutTheFailedSpans(change, failedSpansOfTheAbstraction) {
    if (change.statements === undefined) return change;

    const field = this.nameTheStatementsOfTheChange(change.abstractionId);
    const failedTexts = this.listKeysOfTheFailedTexts(failedSpansOfTheAbstraction.filter(failed => failed.field === field));
    const [firstStatement, ...furtherStatements] = change.statements;
    return { ...change, statements: [firstStatement, ...furtherStatements.filter(statedText => !holdsTheStatedText(failedTexts, statedText))] };
  }

  createAbstractionWithoutTheFailedSpans(abstraction, failedSpansOfTheAbstraction) {
    const failedFields = new Set(failedSpansOfTheAbstraction.map(failed => failed.field));
    const listFailedTexts = field => this.listKeysOfTheFailedTexts(failedSpansOfTheAbstraction.filter(failed => failed.field === field));
    const keptAbstraction = { ...abstraction };
    for (const field of LISTS_OF_STATED_TEXTS.filter(listField => abstraction[listField] !== undefined)) {
      const failedTexts = listFailedTexts(field);
      keptAbstraction[field] = abstraction[field].filter(statedText => !holdsTheStatedText(failedTexts, statedText));
      if (keptAbstraction[field].length === 0 && LISTS_THAT_ARE_LEFT_OUT_WHEN_EMPTY.includes(field)) delete keptAbstraction[field];
    }
    for (const field of ["sourceWord", ...STATED_TEXT_FIELDS_OF_ONE_TEXT]) {
      if (failedFields.has(field)) delete keptAbstraction[field];
    }
    return keptAbstraction;
  }
}
