export const TreeName = Object.freeze({
  DESIGN: "design",
  DOCUMENT: "document",
});

export const MAXIMUM_SEGMENT_LENGTH = 80;

const SEGMENT_OF_A_NAME_THAT_LEAVES_NOTHING = "generic-abstraction";

const SEGMENT_SEPARATOR = "/";

const NAMESAKE_MARK = "~";

const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;

const MARKS_THAT_VANISH_PATTERN = /[*`~]/g;

const LEADING_LIST_OR_HEADING_NUMBER_PATTERN = /^_*(?:\d+(?:\.\d+)*[.)](?!\d)\s*|\d+(?:\.\d+)+\s+(?!\p{Ll}))/u;

const RUN_OF_OTHER_CHARACTERS_PATTERN = /[^\p{L}\p{N}]+/gu;

const HYPHENS_AT_BOTH_ENDS_PATTERN = /^-+|-+$/g;

const cutAtAHyphen = text => {
  if (text.length <= MAXIMUM_SEGMENT_LENGTH || text[MAXIMUM_SEGMENT_LENGTH] === "-") return text.slice(0, MAXIMUM_SEGMENT_LENGTH);
  const start = text.slice(0, MAXIMUM_SEGMENT_LENGTH);
  const lastHyphen = start.lastIndexOf("-");
  return lastHyphen > 0 ? start.slice(0, lastHyphen) : start;
};

export function convertToIdSegment(name) {
  const idName = name
    .trim()
    .replace(LINK_PATTERN, "$1")
    .replace(MARKS_THAT_VANISH_PATTERN, "")
    .replace(LEADING_LIST_OR_HEADING_NUMBER_PATTERN, "")
    .toLowerCase()
    .replace(RUN_OF_OTHER_CHARACTERS_PATTERN, "-")
    .replace(HYPHENS_AT_BOTH_ENDS_PATTERN, "");
  const cutName = cutAtAHyphen(idName).replace(HYPHENS_AT_BOTH_ENDS_PATTERN, "");
  return cutName === "" ? SEGMENT_OF_A_NAME_THAT_LEAVES_NOTHING : cutName;
}

export const buildAbstractionId = (tree, segmentsFromTheRoot) => `${tree}:${SEGMENT_SEPARATOR}${segmentsFromTheRoot.join(SEGMENT_SEPARATOR)}`;

export function listSegmentsOfTheInnerAbstractions(innerAbstractions) {
  const countsBySegmentMap = new Map();
  return innerAbstractions.map(innerAbstraction => {
    const segment = convertToIdSegment(innerAbstraction.name);
    const count = (countsBySegmentMap.get(segment) ?? 0) + 1;
    countsBySegmentMap.set(segment, count);
    return count === 1 ? segment : `${segment}${NAMESAKE_MARK}${count}`;
  });
}

const isTheDocumentRoot = (tree, abstraction) => tree === TreeName.DOCUMENT && abstraction.enclosingAbstractionRef === undefined;

function listInnerAbstractionsByEnclosingRef(abstractions) {
  const innerAbstractionsByEnclosingRefMap = new Map();
  for (const abstraction of abstractions) {
    const innerAbstractions = innerAbstractionsByEnclosingRefMap.get(abstraction.enclosingAbstractionRef) ?? [];
    innerAbstractions.push(abstraction);
    innerAbstractionsByEnclosingRefMap.set(abstraction.enclosingAbstractionRef, innerAbstractions);
  }
  return innerAbstractionsByEnclosingRefMap;
}

export function buildAbstractionIdsByRefMap(tree, abstractions, segmentsOfTheRoot = []) {
  const innerAbstractionsByEnclosingRefMap = listInnerAbstractionsByEnclosingRef(abstractions);
  const idsByRefMap = new Map();

  const assignIdsToTheInnerAbstractions = (enclosingAbstractionRef, segmentsOfTheEnclosingAbstraction) => {
    const innerAbstractions = innerAbstractionsByEnclosingRefMap.get(enclosingAbstractionRef) ?? [];
    const segments = listSegmentsOfTheInnerAbstractions(innerAbstractions);
    innerAbstractions.forEach((innerAbstraction, index) => {
      const segmentsOfTheInnerAbstraction = isTheDocumentRoot(tree, innerAbstraction)
        ? segmentsOfTheEnclosingAbstraction
        : [...segmentsOfTheEnclosingAbstraction, segments[index]];
      idsByRefMap.set(innerAbstraction.ref, buildAbstractionId(tree, segmentsOfTheInnerAbstraction));
      assignIdsToTheInnerAbstractions(innerAbstraction.ref, segmentsOfTheInnerAbstraction);
    });
  };

  assignIdsToTheInnerAbstractions(undefined, segmentsOfTheRoot);
  return idsByRefMap;
}
