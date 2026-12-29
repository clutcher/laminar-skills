import { Scale } from "../../graph/abstractions/Scale.mjs";

export const PUBLIC_CHANGE_KINDS = Object.freeze({ UNCHANGED: "unchanged", MOVED: "moved", MODIFIED: "modified", CREATED: "created" });

const SCALES_THAT_HOLD_A_PLACE = Object.freeze([Scale.METHOD.name, Scale.CLASS.name]);

const lengthOfSpan = declaration => declaration.to - declaration.from;

const holdsTheLine = (declaration, line) => declaration.from <= line && line <= declaration.to;

const findTheSmallestHolding = (declarations, scale, line) => declarations
  .filter(declaration => declaration.scale === scale && holdsTheLine(declaration, line))
  .sort((left, right) => lengthOfSpan(left) - lengthOfSpan(right))[0] || null;

const stripLeadingDotSlash = given => String(given || "").replace(/^\.\//, "");

const stripTrailingSlash = given => given.replace(/\/+$/, "");

const readTheEnclosingFolder = listedPath => listedPath.includes("/") ? listedPath.slice(0, listedPath.lastIndexOf("/")) : "";

const isDirectlyInsideTheFolder = (listedPath, folder) => readTheEnclosingFolder(listedPath) === stripTrailingSlash(stripLeadingDotSlash(folder));

const isNamedBy = (listedPath, named) => listedPath === named || listedPath.endsWith(`/${named}`);

const isTheInnerAbstractionOfTheFolder = (listedPath, folder, named) => isDirectlyInsideTheFolder(listedPath, folder) && isNamedBy(listedPath, named);

const indexByPath = listedKinds => new Map(listedKinds.map(listedKind => [listedKind.path, listedKind]));

const isTheEndOf = (listedPath, ending) => listedPath === ending || listedPath.endsWith(`/${ending}`);

export class PublicChangeKinds {
  constructor({ kindBase = null, files = [], folders = [], applications = [], renames = [], removedPaths = [], pathsMovedAway = [] } = {}) {
    Object.assign(this, { kindBase, files, folders, applications, renames, removedPaths, pathsMovedAway });
    this.filesByPathMap = indexByPath(files);
    this.foldersByPathMap = indexByPath(folders);
    this.applicationsByPathMap = indexByPath(applications);
  }

  readKindOfTheFile(filePath) {
    const file = this.filesByPathMap.get(stripLeadingDotSlash(filePath));
    return file ? file.kind : PUBLIC_CHANGE_KINDS.UNCHANGED;
  }

  readKindOfTheFolder(folder) {
    const found = this.foldersByPathMap.get(stripLeadingDotSlash(folder));
    return found ? found.kind : PUBLIC_CHANGE_KINDS.UNCHANGED;
  }

  readKindOfTheApplication(folder) {
    const found = this.applicationsByPathMap.get(stripLeadingDotSlash(folder));
    return found ? found.kind : PUBLIC_CHANGE_KINDS.UNCHANGED;
  }

  readKindOfTheInnerAbstractionOfTheFolder(folder, innerAbstraction) {
    const named = stripTrailingSlash(stripLeadingDotSlash(innerAbstraction));
    const found = [...this.files, ...this.folders].find(listed => isTheInnerAbstractionOfTheFolder(listed.path, folder, named));
    return found ? found.kind : PUBLIC_CHANGE_KINDS.UNCHANGED;
  }

  isTakenAway(listedPath) {
    const given = stripTrailingSlash(stripLeadingDotSlash(listedPath));
    return this.removedPaths.includes(given) || this.pathsMovedAway.includes(given);
  }

  listThePathsEndingIn(ending) {
    const listedPaths = [...this.files, ...this.folders].map(listed => listed.path).concat(this.removedPaths, this.pathsMovedAway);
    return [...new Set(listedPaths.filter(listedPath => isTheEndOf(listedPath, ending)))];
  }

  namesAKindBase() {
    return this.kindBase !== null;
  }

  holdsAnyKind() {
    return this.files.length > 0 || this.folders.length > 0;
  }

  readKindAtThePlace(filePath, line) {
    const file = this.filesByPathMap.get(stripLeadingDotSlash(filePath));
    if (!file) return this.readKindOfTheFolder(stripTrailingSlash(stripLeadingDotSlash(filePath)));
    for (const scale of SCALES_THAT_HOLD_A_PLACE) {
      const holding = findTheSmallestHolding(file.declarations, scale, Number(line));
      if (holding) return holding.kind;
    }
    return file.kind;
  }

  readKindAtTheScale(scale, filePath, line) {
    if (scale === Scale.APPLICATION.name) return this.readKindOfTheApplication(filePath);
    if (scale === Scale.MODULE.name) return this.readKindOfTheFolder(filePath);
    const file = this.filesByPathMap.get(stripLeadingDotSlash(filePath));
    const holding = file ? findTheSmallestHolding(file.declarations, scale, Number(line)) : null;
    return holding ? holding.kind : this.readKindAtThePlace(filePath, line);
  }

  toJSON() {
    return { kindBase: this.kindBase, renames: this.renames, applications: this.applications, folders: this.folders, files: this.files, removedPaths: this.removedPaths, pathsMovedAway: this.pathsMovedAway };
  }

  static createFromJSON(saved) {
    return new PublicChangeKinds(saved || {});
  }
}
