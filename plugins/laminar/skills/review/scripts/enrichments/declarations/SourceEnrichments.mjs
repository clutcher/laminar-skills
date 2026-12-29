import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_FILE } from "../../abstractions/Abstraction.mjs";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { EnrichmentStop } from "../EnrichmentStop.mjs";
import { ENRICHMENTS_FILE, EnrichmentsFile } from "../file/EnrichmentsFile.mjs";
import { CHAIN_GROUP } from "./ChainGroup.mjs";
import { CHANGED_BRANCHES } from "./ChangedBranches.mjs";
import { CHANGED_LINES_OF_THE_FILES } from "./ChangedLinesOfTheFiles.mjs";
import { COMMENTS_WITH_THE_CODE_BELOW } from "./CommentsWithTheCodeBelow.mjs";
import { CORE_OPERATION } from "./CoreOperation.mjs";
import { DECLARED_BY_THE_SCHEMA } from "./DeclaredByTheSchema.mjs";
import { ENTRY_BOUNDARY } from "./EntryBoundary.mjs";
import { IN_OUT_OPERATION } from "./InOutOperation.mjs";
import { IO_RULES } from "./IoRules.mjs";
import { LOOPS_THAT_REACH_THE_END_METHOD } from "./LoopsThatReachTheEndMethod.mjs";
import { LOOPS_THROUGH_THE_METHOD } from "./LoopsThroughTheMethod.mjs";
import { MEMBER_GROUPS } from "./MemberGroups.mjs";
import { MODULE_AROUND_THE_FOLDER } from "./ModuleAroundTheFolder.mjs";
import { NAMED_DECLARATIONS } from "./NamedDeclarations.mjs";
import { CALLS_INSIDE_CALL_ARGUMENTS, FUNCTIONS_INSIDE_CALL_ARGUMENTS, OPEN_CONSTRUCTS } from "./OpenConstructs.mjs";
import { OUTSIDE_DECLARATION } from "./OutsideDeclaration.mjs";
import { PATH_BEHIND_THE_ENTRY_METHOD, PATH_FROM_THE_ENTRY_METHOD } from "./BoundaryPath.mjs";
import { PIECES_OF_THE_INTERNALS } from "./PiecesOfTheInternals.mjs";
import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "./PossiblePlacesOfTheSameDecision.mjs";
import { listPairsThatArePossiblyTheSame, POSSIBLY_THE_SAME } from "./PossiblyTheSame.mjs";
import { REACHING_TESTS } from "./ReachingTests.mjs";
import { REBUILT_VALUE } from "./RebuiltValue.mjs";
import { SIGNS_IN_THE_REVIEWED_LINES } from "./SignsInTheReviewedLines.mjs";
import { SLICE } from "./Slice.mjs";
import { TEST_FRICTION } from "./TestFriction.mjs";
import { TEXT_ON_THE_HEADING } from "./TextOnTheHeading.mjs";
import { TEXTS_THAT_CHECK_A_RULE } from "./TextsThatCheckARule.mjs";
import { TYPES_NAMED_BY_A_VARIANT_WORD } from "./TypesNamedByAVariantWord.mjs";
import { TYPE_USED_AS_A_PARAMETER } from "./TypeUsedAsAParameter.mjs";

export const DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE = Object.freeze([
  TEXTS_THAT_CHECK_A_RULE,
  POSSIBLY_THE_SAME,
  TEXT_ON_THE_HEADING,
  PIECES_OF_THE_INTERNALS,
  CHANGED_LINES_OF_THE_FILES,
  SLICE,
  SIGNS_IN_THE_REVIEWED_LINES,
  OUTSIDE_DECLARATION,
  TEST_FRICTION,
  OPEN_CONSTRUCTS,
  CALLS_INSIDE_CALL_ARGUMENTS,
  FUNCTIONS_INSIDE_CALL_ARGUMENTS,
  CHANGED_BRANCHES,
  COMMENTS_WITH_THE_CODE_BELOW,
  NAMED_DECLARATIONS,
  POSSIBLE_PLACES_OF_THE_SAME_DECISION,
  MODULE_AROUND_THE_FOLDER,
  REACHING_TESTS,
  LOOPS_THROUGH_THE_METHOD,
  LOOPS_THAT_REACH_THE_END_METHOD,
  IO_RULES,
  IN_OUT_OPERATION,
  REBUILT_VALUE,
  TYPES_NAMED_BY_A_VARIANT_WORD,
  CHAIN_GROUP,
  PATH_FROM_THE_ENTRY_METHOD,
  PATH_BEHIND_THE_ENTRY_METHOD,
  MEMBER_GROUPS,
  TYPE_USED_AS_A_PARAMETER,
  CORE_OPERATION,
  ENTRY_BOUNDARY,
  DECLARED_BY_THE_SCHEMA,
]);

export const findEnrichmentsPathBeside = abstractionsPath => path.join(path.dirname(fs.realpathSync(abstractionsPath)), ENRICHMENTS_FILE);

const readTheEnrichmentsFile = (enrichmentsPath, addedDeclarations = []) => EnrichmentsFile.readFile(enrichmentsPath, [...DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE, ...addedDeclarations]);

export const isADeclarationOfASource = name => DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE.some(declaration => declaration.name === name);

export function readEnrichmentsBeside(abstractionsPath) {
  const enrichmentsPath = findEnrichmentsPathBeside(abstractionsPath);
  return fs.existsSync(enrichmentsPath) ? readTheEnrichmentsFile(enrichmentsPath) : new EnrichmentsFile();
}

export function readEnrichmentsOfTheRunFolder(runFolder, addedDeclarations) {
  const enrichmentsPath = path.join(runFolder, ENRICHMENTS_FILE);
  if (!fs.existsSync(enrichmentsPath)) {
    throw new EnrichmentStop(`the run folder ${runFolder} holds no ${ENRICHMENTS_FILE}, which every run writes beside ${ABSTRACTIONS_FILE}; make the run folder again`);
  }
  return readTheEnrichmentsFile(enrichmentsPath, addedDeclarations);
}

export const formatTheReadEnrichmentsFile = (enrichments, abstractionsPath) => (enrichments.filePath === undefined
  ? `enrichments: none stands beside the abstractions file ${abstractionsPath}`
  : `enrichments: read ${enrichments.filePath}`);

const nameTheFileOfTheEnrichments = ({ filePath }) => (filePath === undefined ? "" : `${filePath}: `);

const createStopOnAnUnknownId = (enrichments, fault) =>
  new EnrichmentStop(`${nameTheFileOfTheEnrichments(enrichments)}${fault}, which is no abstraction of the file; the enrichments file may belong to another abstractions file`);

function stopOnATargetThatIsNotInTheFile(enrichments, ids, addedDeclarations) {
  for (const declaration of [...DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE, ...addedDeclarations]) {
    for (const { name, target } of enrichments.listEnrichments(declaration)) {
      const unknownId = target?.ids.find(id => !ids.has(id));
      if (unknownId !== undefined) throw createStopOnAnUnknownId(enrichments, `the enrichment "${name}" is about "${unknownId}"`);
    }
  }
}

function stopOnAPairThatDoesNotFit(enrichments, ids) {
  listPairsThatArePossiblyTheSame(enrichments).forEach((pair, index) => {
    const unknownId = pair.ids.find(id => !ids.has(id));
    if (unknownId !== undefined) throw createStopOnAnUnknownId(enrichments, `the pair at items[${index}] of the enrichment "${POSSIBLY_THE_SAME.name}" has the id "${unknownId}"`);
  });
}

export function stopOnEnrichmentsThatDoNotFitTheFile(enrichments, abstractionsFile, addedDeclarations = []) {
  const ids = new Set(new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().map(({ id }) => id));
  stopOnATargetThatIsNotInTheFile(enrichments, ids, addedDeclarations);
  stopOnAPairThatDoesNotFit(enrichments, ids);
}
