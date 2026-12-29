import { RelationKind, Scale } from "../../abstractions/Abstraction.mjs";
import { ChangeKind } from "../../abstractions/AbstractionChange.mjs";
import { CHANGE_MODES } from "../../code/index.mjs";
import { ENTRY_BOUNDARY_JUDGE, IO_PATHS_JUDGE, JUDGE_TYPE_BY_DESIGN_CHECK_MAP, readTrackOfTheJudge, TEST_PLAN_JUDGE } from "../../checks/JudgeType.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { DESIGN_RELATION_KINDS } from "../../checks/DesignRelationKinds.mjs";
import { findEnclosingName, formatShownName, readShownName } from "../abstractions/ShownNames.mjs";
import { TOP_FOLDER } from "../abstractions/TopFolder.mjs";

const NAME_SEPARATOR = ", ";

const SCALES_OF_A_FOLDER = Object.freeze([Scale.MODULE, Scale.SYSTEM]);

const DESIGN_RELATION_BY_ENRICHMENT_MAP = Object.freeze({
  chainGroup: DESIGN_RELATION_KINDS.CHAIN_GROUP,
  typeUsedAsAParameter: DESIGN_RELATION_KINDS.PARAMETER_TYPE,
  coreOperation: DESIGN_RELATION_KINDS.CORE_OPERATION,
  inOutOperation: DESIGN_RELATION_KINDS.IN_OUT_OPERATION,
  rebuiltValue: DESIGN_RELATION_KINDS.REBUILT_VALUE,
  memberGroups: DESIGN_RELATION_KINDS.MEMBER_GROUPS,
  typesNamedByAVariantWord: DESIGN_RELATION_KINDS.VARIANT_TYPES,
});

// These judges read several abstractions beside each other, and no 1 of them says whether the whole is new.
const JUDGES_OF_CODE_WITH_NO_CHANGE_OF_ITS_OWN = Object.freeze([JUDGE_TYPE_BY_DESIGN_CHECK_MAP.D1, JUDGE_TYPE_BY_DESIGN_CHECK_MAP.D2, TEST_PLAN_JUDGE, IO_PATHS_JUDGE, ENTRY_BOUNDARY_JUDGE]);

const isAFolder = ({ scale }) => SCALES_OF_A_FOLDER.includes(scale);

const readLines = ({ fromLine, toLine }) => (fromLine === undefined ? null : { from: fromLine, to: toLine ?? fromLine });

const isCreated = ({ kind, isReferencedByTheChange }) => kind === ChangeKind.CREATED && !isReferencedByTheChange;

export function readPathOfTheAbstraction(abstraction) {
  const [place] = abstraction.places;
  if (!isAFolder(abstraction)) return place.source;
  return place.heading === TOP_FOLDER ? "" : place.heading ?? "";
}

// 1 abstraction, or the fields of 1 group, with the names and the lines that a finding shows of it.
export class ReportedCode {
  constructor(ids, { abstractionsFile, runFacts }) {
    this.abstractionsFile = abstractionsFile;
    this.runFacts = runFacts;
    this.abstractions = abstractionsFile.listAbstractionsAndDecisionsOfTheIds(ids);
    [this.first] = this.abstractions;
  }

  get id() {
    return this.first.id;
  }

  // A section of a document has no scale, and the report counts it as a class.
  get scale() {
    return this.first.scale ?? Scale.CLASS;
  }

  get isAModule() {
    return this.first.scale === Scale.MODULE;
  }

  get isADocumentSection() {
    return this.first.scale === undefined && this.runFacts.mode === CHANGE_MODES.DOCUMENT;
  }

  // The fields of 1 group are read as 1 thing, and of the abstractions of a relation the first one gives the name.
  listNamedAbstractions() {
    return this.abstractions.every(({ scale }) => scale === Scale.VARIABLE) ? this.abstractions : [this.first];
  }

  get name() {
    return this.listNamedAbstractions().map(({ name }) => name).join(NAME_SEPARATOR);
  }

  get enclosingName() {
    return findEnclosingName(this.first, this.abstractionsFile) ?? "";
  }

  get shownName() {
    if (this.listNamedAbstractions().length === 1 && this.first.shownName !== undefined) return this.first.shownName;
    return formatShownName(this.first.scale, this.name, findEnclosingName(this.first, this.abstractionsFile));
  }

  // A type that the change only uses is reported with the first changed method that names it.
  get usedIn() {
    if (this.first.scale !== Scale.CLASS) return undefined;
    const use = this.abstractionsFile.relations.find(({ kind, toId }) => kind === RelationKind.DEPENDS && toId === this.id);
    return use && readShownName(this.abstractionsFile.findAbstractionOrDecision(use.fromId), this.abstractionsFile);
  }

  get path() {
    return readPathOfTheAbstraction(this.first);
  }

  get lines() {
    if (isAFolder(this.first)) return null;
    const spans = this.listNamedAbstractions().map(({ places }) => readLines(places[0])).filter(Boolean);
    return spans.length ? { from: Math.min(...spans.map(({ from }) => from)), to: Math.max(...spans.map(({ to }) => to)) } : null;
  }

  get isTest() {
    return this.first.applicationRole?.testRole !== undefined;
  }

  // A run that names whole files holds no change, and the judges read each line of them as new.
  get isCreatedInTheChange() {
    const change = this.abstractionsFile.findChange(this.id);
    return change === undefined ? !isAFolder(this.first) : isCreated(change);
  }

  listFields() {
    const fields = this.listNamedAbstractions();
    return fields.length === 1 ? [] : fields.map(({ id }) => new ReportedCode([id], this));
  }
}

// What 1 judge was asked about, with the enrichments of its target.
export class JudgedCode extends ReportedCode {
  constructor(judgeCall, given) {
    super(judgeCall.target.ids, given);
    this.judgeCall = judgeCall;
    this.enrichments = given.enrichments;
    this.target = new TargetAbstractionIds(judgeCall.target.ids);
  }

  get judgeType() {
    return this.judgeCall.judgeType;
  }

  get track() {
    return readTrackOfTheJudge(this.judgeType);
  }

  get isCreatedInTheChange() {
    return !JUDGES_OF_CODE_WITH_NO_CHANGE_OF_ITS_OWN.includes(this.judgeType) && super.isCreatedInTheChange;
  }

  get designRelation() {
    return readDesignRelationOfTheCall(this.judgeCall);
  }

  listItems(declaration, role) {
    return this.enrichments.findEnrichment(declaration, this.target)?.items.listByRole(role) ?? [];
  }

  findItem(declaration, role) {
    return this.listItems(declaration, role)[0];
  }

  listItemsOfEachAbstraction(declaration) {
    return this.abstractions.map(({ id }) => this.enrichments.findEnrichment(declaration, new TargetAbstractionIds([id]))).filter(Boolean).map(({ items }) => items);
  }
}

export const readDesignRelationOfTheCall = ({ enrichment }) => DESIGN_RELATION_BY_ENRICHMENT_MAP[enrichment];
