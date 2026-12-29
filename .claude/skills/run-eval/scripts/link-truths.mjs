// What the folders, the context abstractions, the shown names and the listed-under ids of the abstractions.json of a run say beside the lines: that a folder stands right in its enclosing folder, that no file and no folder stands 2 times and that no fact stands beside the link that says it.
import path from "node:path";
import { ReviewScope, Scale } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { readSourceOfTheFile } from "./judged-of-the-run.mjs";
import { SCALES_OF_A_FOLDER, ShownNames, buildShownName, findListedUnderByTheEnclosing, readTheTypeOfAShownName } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/ReviewedAbstractions.mjs";
import { FOLDER_LISTING_FILE } from "../../../../plugins/laminar/skills/review/scripts/review/abstractions/FolderListing.mjs";

// The check sees no fault that leaves each of these true: an enclosing class, method or context type that holds the lines and is not the innermost one, an enclosing folder that holds the file and is not the one the tree names, a missing link to a class or a file, a listed-under id of another judged abstraction, and a wrong shown name that holds the name.
export const LinkUntruth = Object.freeze({
  CONTEXT_ABSTRACTION_IS_JUDGED: "a context abstraction is judged",
  SYSTEM_IS_ENCLOSED: "a system has an enclosing abstraction",
  FOLDER_NOT_RIGHT_IN_ITS_ENCLOSING: "a folder does not stand right in its enclosing folder",
  FOLDER_MISSES_ITS_ENCLOSING: "a folder below a folder of the run has no enclosing abstraction",
  FOLDER_STANDS_TWO_TIMES: "a folder stands 2 times",
  OUTSIDE_THE_ENCLOSING_FOLDER: "stands outside the folder that encloses it",
  CONTEXT_WITH_ANOTHER_NAME: "a context abstraction of a file or a folder has another name than its path",
  CONTEXT_FILE_STANDS_TWO_TIMES: "a file stands as context and as a file of functions",
  SHOWN_NAME_WITHOUT_THE_NAME: "a shown name does not hold the name",
  SHOWN_NAME_SAYS_THE_LINK: "a shown name stands where the link gives it",
  LISTED_UNDER_SAYS_THE_LINK: "a listed-under id stands where the link gives it",
});

const TOP = ".";

const isAFolder = ({ scale }) => SCALES_OF_A_FOLDER.has(scale);

const isContext = ({ reviewScope }) => reviewScope === ReviewScope.CONTEXT_ONLY;

// The listing of the folders places a folder by its path, and the folder at the top by a point.
const readPathOfTheFolder = ({ places: [place] }) => place.heading ?? "";

const readFolderAbove = folderPath => (folderPath === TOP || path.posix.dirname(folderPath) === folderPath ? undefined : path.posix.dirname(folderPath));

const isInside = (filePath, folderPath) => folderPath === TOP || filePath.startsWith(`${folderPath}/`);

const isAContextFile = abstraction => isContext(abstraction) && !isAFolder(abstraction) && abstraction.namePlace?.source === FOLDER_LISTING_FILE;

class LinkCheck {
  constructor(file) {
    this.file = file;
    this.abstractionByIdMap = new Map(file.abstractions.map(abstraction => [abstraction.id, abstraction]));
    const folders = file.abstractions.filter(isAFolder);
    this.moduleByPathMap = new Map(folders.filter(folder => folder.scale !== Scale.SYSTEM).map(folder => [readPathOfTheFolder(folder), folder]));
    this.systemPaths = new Set(folders.filter(folder => folder.scale === Scale.SYSTEM).map(readPathOfTheFolder));
    this.shownNames = new ShownNames(this.abstractionByIdMap);
    this.untruths = [];
  }

  run() {
    this.checkThatNoFolderStandsTwoTimes();
    for (const abstraction of this.file.abstractions) this.checkTheAbstraction(abstraction);
    for (const inputs of this.file.judgedOrder) this.checkTheItem(inputs);
    return { untruths: this.untruths, exceptions: [] };
  }

  checkThatNoFolderStandsTwoTimes() {
    const seen = new Set();
    for (const folder of this.file.abstractions.filter(abstraction => isAFolder(abstraction) && abstraction.scale !== Scale.SYSTEM)) {
      if (seen.has(readPathOfTheFolder(folder))) this.tell(LinkUntruth.FOLDER_STANDS_TWO_TIMES, folder, readPathOfTheFolder(folder));
      seen.add(readPathOfTheFolder(folder));
    }
  }

  checkTheAbstraction(abstraction) {
    this.checkTheShownName(abstraction);
    if (isContext(abstraction)) this.checkTheContext(abstraction);
    if (abstraction.scale === Scale.SYSTEM) return abstraction.enclosingAbstractionId === undefined ? undefined : this.tell(LinkUntruth.SYSTEM_IS_ENCLOSED, abstraction);
    if (isAFolder(abstraction)) return this.checkTheFolder(abstraction);
    return this.checkTheFolderAround(abstraction);
  }

  checkTheFolder(folder) {
    const folderPath = readPathOfTheFolder(folder);
    const above = readFolderAbove(folderPath);
    const enclosing = this.abstractionByIdMap.get(folder.enclosingAbstractionId);
    if (enclosing) {
      const isRightAbove = enclosing.scale === Scale.MODULE && readPathOfTheFolder(enclosing) === above;
      return isRightAbove ? undefined : this.tell(LinkUntruth.FOLDER_NOT_RIGHT_IN_ITS_ENCLOSING, folder, `${folderPath} in ${enclosing.name}`);
    }
    return this.standsBelowAFolderOfTheRun(folderPath) ? this.tell(LinkUntruth.FOLDER_MISSES_ITS_ENCLOSING, folder, folderPath) : undefined;
  }

  // A folder directly in a system has no enclosing abstraction, so the way up ends at a system.
  standsBelowAFolderOfTheRun(folderPath) {
    if (this.systemPaths.has(folderPath)) return false;
    for (let above = readFolderAbove(folderPath); above !== undefined; above = readFolderAbove(above)) {
      if (this.moduleByPathMap.has(above)) return true;
      if (this.systemPaths.has(above)) return false;
    }
    return false;
  }

  checkTheFolderAround(abstraction) {
    const enclosing = this.abstractionByIdMap.get(abstraction.enclosingAbstractionId);
    if (!enclosing || !isAFolder(enclosing)) return;
    const source = readSourceOfTheFile(abstraction);
    if (!isInside(source, readPathOfTheFolder(enclosing))) this.tell(LinkUntruth.OUTSIDE_THE_ENCLOSING_FOLDER, abstraction, `${source} in ${readPathOfTheFolder(enclosing)}`);
  }

  checkTheContext(context) {
    if (isAContextFile(context)) this.checkTheContextFile(context);
    if (isAFolder(context) && ![path.posix.basename(readPathOfTheFolder(context)), readPathOfTheFolder(context)].includes(context.name)) this.tell(LinkUntruth.CONTEXT_WITH_ANOTHER_NAME, context, readPathOfTheFolder(context));
  }

  checkTheContextFile(context) {
    const source = readSourceOfTheFile(context);
    if (![path.posix.basename(source), path.posix.parse(source).name].includes(context.name)) this.tell(LinkUntruth.CONTEXT_WITH_ANOTHER_NAME, context, source);
    if (this.file.abstractions.some(other => other.isAFileOfFunctions && other.places[0].source === source)) this.tell(LinkUntruth.CONTEXT_FILE_STANDS_TWO_TIMES, context, source);
  }

  checkTheShownName(abstraction) {
    const { shownName, name, scale } = abstraction;
    // A context abstraction may hold the name that an enrichment gives it, also where the link says it.
    if (shownName === undefined || isContext(abstraction)) return;
    // A group of fields is shown with its fields after the name of its type.
    if (!shownName.includes(name)) return this.tell(LinkUntruth.SHOWN_NAME_WITHOUT_THE_NAME, abstraction, shownName);
    const nameOfTheEnclosing = this.shownNames.findNameOfTheEnclosing(abstraction);
    const isKnownScale = scale === undefined || Object.values(Scale).includes(scale);
    if (isKnownScale && buildShownName(abstraction, nameOfTheEnclosing) === shownName && readTheTypeOfAShownName(abstraction, shownName) === nameOfTheEnclosing) this.tell(LinkUntruth.SHOWN_NAME_SAYS_THE_LINK, abstraction, shownName);
  }

  checkTheContextIsNotJudged(context, inputs) {
    if (isContext(context)) this.tell(LinkUntruth.CONTEXT_ABSTRACTION_IS_JUDGED, context, inputs.judgedId);
  }

  checkTheItem(inputs) {
    const judged = this.abstractionByIdMap.get(inputs.judgedId);
    if (!judged) return;
    this.checkTheContextIsNotJudged(judged, inputs);
    if (!Object.hasOwn(inputs, "listedUnderAbstractionId")) return;
    const byTheLink = findListedUnderByTheEnclosing(judged, this.abstractionByIdMap.get(judged.enclosingAbstractionId));
    if (inputs.listedUnderAbstractionId === (byTheLink ?? null)) this.tell(LinkUntruth.LISTED_UNDER_SAYS_THE_LINK, judged, String(inputs.listedUnderAbstractionId));
  }

  tell(kind, abstraction, detail = "") {
    this.untruths.push({ kind, abstractionId: abstraction.id, detail: `${abstraction.name} ${detail}`.trim() });
  }
}

export const findUntruthsOfTheLinks = file => new LinkCheck(file).run();
