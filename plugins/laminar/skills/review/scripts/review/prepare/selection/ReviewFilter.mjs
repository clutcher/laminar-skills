import { Scale, SHAPE_SHOWS } from "../../../code/index.mjs";
import { convertToPathPrefix } from "../../../files/paths.mjs";
import { DESIGN_JUDGE_TYPES, INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP, JUDGE_TYPE_BY_SCALE_MAP, JUDGE_TYPE_BY_TRACK_MAP } from "../../../checks/JudgeType.mjs";
import { TRACKS } from "../../../checks/CheckCatalog.mjs";

export const JUDGE_TYPES = Object.freeze([...new Set([...Object.values(JUDGE_TYPE_BY_SCALE_MAP), ...Object.values(INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP), ...DESIGN_JUDGE_TYPES, ...Object.values(JUDGE_TYPE_BY_TRACK_MAP)])]);

const isUnder = (given, prefix) => given === prefix || given.startsWith(`${prefix}/`);

export class FilterStop extends Error {}

const JUDGE_TYPES_BY_RETIRED_NAME_MAP = Object.freeze({
  "judge-design-abstraction": DESIGN_JUDGE_TYPES,
});

const isNamed = (known, bare) => known === bare || known === `judge-${bare}`;

const resolveJudgeTypesNamed = name => {
  const bare = name.replace(/^(laminar-)?review-/, "");
  const retired = Object.keys(JUDGE_TYPES_BY_RETIRED_NAME_MAP).find(known => isNamed(known, bare));
  if (retired) return JUDGE_TYPES_BY_RETIRED_NAME_MAP[retired];
  const judgeType = JUDGE_TYPES.find(known => isNamed(known, bare));
  if (!judgeType) throw new FilterStop(`unknown judge type ${name}, known: ${JUDGE_TYPES.join(", ")}`);
  return [judgeType];
};

const formatScaleName = scale => scale.name.toLowerCase();

const resolveScaleNamed = name => {
  const scale = Scale.findNamed(name.toUpperCase());
  if (!scale) throw new FilterStop(`unknown scale ${name}, known: ${Scale.ALL.map(formatScaleName).join(", ")}`);
  return scale.name;
};

// The decision judge of a shape reads the values of the constants a body names and the bodies of the methods of its class that it calls, so it can see that 2 lists are 1.
const DECISION_JUDGE_IN_SHAPE_MODE = true;

const CLASS_JUDGES = [JUDGE_TYPE_BY_SCALE_MAP[Scale.CLASS.name], INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP[Scale.CLASS.name]];

const MODULE_JUDGES = [JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name], INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name]];

const VARIABLE_JUDGE = JUDGE_TYPE_BY_SCALE_MAP[Scale.VARIABLE.name];

const JUDGE_TYPES_OF_A_BODY = DECISION_JUDGE_IN_SHAPE_MODE
  ? [JUDGE_TYPE_BY_SCALE_MAP[Scale.METHOD.name], VARIABLE_JUDGE, JUDGE_TYPE_BY_TRACK_MAP[TRACKS.DECISION]]
  : [JUDGE_TYPE_BY_SCALE_MAP[Scale.METHOD.name], VARIABLE_JUDGE];

const PERFORMANCE_JUDGE = JUDGE_TYPE_BY_TRACK_MAP[TRACKS.PERFORMANCE];

// The prevention judge of a shape reads the field types and the method signatures of a class, and a body where the model gives one.
const PREVENTION_JUDGE_IN_SHAPE_MODE = true;

const JUDGE_TYPES_OF_A_CLASS = PREVENTION_JUDGE_IN_SHAPE_MODE
  ? [...CLASS_JUDGES, VARIABLE_JUDGE, PERFORMANCE_JUDGE, JUDGE_TYPE_BY_TRACK_MAP[TRACKS.PREVENTION]]
  : [...CLASS_JUDGES, VARIABLE_JUDGE, PERFORMANCE_JUDGE];

const JUDGE_TYPES_BY_WHAT_THE_SHAPE_SHOWS_MAP = Object.freeze({
  [SHAPE_SHOWS.FOLDERS]: MODULE_JUDGES,
  [SHAPE_SHOWS.CLASSES]: JUDGE_TYPES_OF_A_CLASS,
  [SHAPE_SHOWS.BODIES]: [...JUDGE_TYPES_OF_A_BODY, PERFORMANCE_JUDGE],
});

export const listJudgeTypesAllowedByTheShape = shows => [...new Set(shows.flatMap(shown => JUDGE_TYPES_BY_WHAT_THE_SHAPE_SHOWS_MAP[shown]))];

// A path may carry the methods of its file after a hash mark, as src/Cart.java#addLine#removeLine: the method and variable judges of that file then read only those methods.
const MEMBER_MARK = "#";

const splitPathAndMembers = given => {
  const [path, ...members] = String(given).split(MEMBER_MARK);
  return { path: convertToPathPrefix(path), members: members.filter(Boolean) };
};

const readMethodNameOf = abstraction => {
  const methodDisplayName = abstraction.scale === Scale.VARIABLE.name ? abstraction.enclosingTypeName : abstraction.displayName;
  return String(methodDisplayName || "").split("#").pop();
};

const isAMemberScale = scale => scale === Scale.METHOD.name || scale === Scale.VARIABLE.name;

export class ReviewFilter {
  static createForAShapeRun({ judges = [], paths = [], scales = [] }, shows) {
    const allowed = listJudgeTypesAllowedByTheShape(shows);
    const asked = new ReviewFilter({ judges, paths, scales });
    const outside = asked.judges.filter(judgeType => !allowed.includes(judgeType));
    if (outside.length) throw new FilterStop(`the shape model allows only the judge types ${allowed.join(", ")}, so ${outside.join(", ")} cannot run`);
    return new ReviewFilter({ judges: asked.judges.length ? asked.judges : allowed, paths, scales });
  }

  constructor({ judges = [], paths = [], scales = [] } = {}) {
    this.judges = [...new Set(judges.flatMap(resolveJudgeTypesNamed))];
    const splitPaths = paths.map(splitPathAndMembers).filter(({ path }) => path);
    this.paths = [...new Set(splitPaths.map(({ path }) => path))];
    this.membersByPath = new Map(splitPaths.filter(({ members }) => members.length).map(({ path, members }) => [path, new Set(members)]));
    this.scales = [...new Set(scales.map(resolveScaleNamed))];
  }

  isEmpty() {
    return !this.judges.length && !this.paths.length && !this.scales.length;
  }

  keepsJudgeType(judgeType) {
    return !this.judges.length || this.judges.includes(judgeType);
  }

  keepsPath(given) {
    return !this.paths.length || this.paths.some(prefix => isUnder(String(given || ""), prefix));
  }

  keepsMember(abstraction) {
    if (!this.membersByPath.size || !isAMemberScale(abstraction.scale)) return true;
    const members = this.membersByPath.get(abstraction.path);
    return !members || members.has(readMethodNameOf(abstraction));
  }

  namesAPathInside(folder) {
    return this.paths.some(prefix => prefix !== folder && isUnder(prefix, String(folder || "")));
  }

  keepsScale(scale) {
    return !this.scales.length || this.scales.includes(String(scale));
  }

  keepsOnlyScalesAmong(scales) {
    return this.scales.length > 0 && this.scales.every(scale => scales.includes(scale));
  }

  copyWithScales(scales) {
    return new ReviewFilter({ judges: this.judges, paths: this.convertToPathArguments(), scales });
  }

  // The path arguments the filter was made from, so a copy keeps the members of a path.
  convertToPathArguments() {
    return this.paths.map(path => [path, ...(this.membersByPath.get(path) || [])].join(MEMBER_MARK));
  }

  convertToFields() {
    return this.isEmpty() ? null : { judges: this.judges, paths: this.paths, scales: this.scales };
  }
}

export const NO_FILTER = new ReviewFilter();
