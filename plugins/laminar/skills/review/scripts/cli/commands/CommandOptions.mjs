import { UsageStop } from "../UsageStop.mjs";

export const USAGE = [
  "usage: runReview.mjs <extract|plan|next|results> --run <folder> [options]",
  "extract takes 1 source, and --run is optional where it asks the small questions of each failure:",
  "  extract --repo <path> --range <a>..<b> [--kind-base <revision>] [--files <path ...>] [--whole-files <path ...>] [--exclude <list>]",
  "  extract --repo <path> --files <path ...> | --repo <path> --uncommitted <file,...> | --diff <patch> [--repo <path>]",
  '  extract --document <file.md> | --documents <folder> [--exclude <list>] | --text - [--title "<name>"] | --abstractions <file.json>',
  "  1 document and a text ask the small questions, and every other source asks the judges; --by-judges or --by-failure, with 1 of the sources above, chooses the other review",
  "  extract --by-failure --run <folder> [--return <file>]   save the return of a text stage of a document or a text, and open the next one or build the abstractions",
  "plan writes the files of the run and what is asked:",
  "  plan --run <folder> [--judges <type,...>] [--paths <prefix,...>] [--scales <scale,...>]",
  "  plan --repo <path> --shape <shape model> [--run <folder>] [--judges <type,...>] [--paths <prefix,...>] [--scales <scale,...>]",
  "  after an extract that asks the small questions: plan --run <folder> [--checks <check id or marker,...> | --only <check id>/<step> [--answers <file>]] [--under <abstraction id,...>] [--paths <prefix,...>] [--checks-folder <folder>]",
  "next --run <folder> --approved records the yes of the user on the plan and writes the first stage; next --run <folder> [--return <file>] saves the answers and writes the next stage",
  "results --run <folder> [--decided-review <file> [--repo <path> --range <a>..<b>]], and after an extract that asks the small questions: results --run <folder> [--decided <file>]",
].join("\n");

const splitList = given => given.split(",").map(piece => piece.trim()).filter(Boolean);

const STEP_NAME_FORM = /^([^/\s]+\/[^/\s]+)\/([^/\s]+)$/;

function parseStepOfACheck(given) {
  const [, checkId, stepName] = given.match(STEP_NAME_FORM) ?? [];
  if (checkId === undefined) throw new UsageStop(`--only takes 1 step as <check id>/<step>, such as PF/misleadingName/whatTheNamePredicts, and not ${given}`);
  return { checkId, stepName };
}

const readTheText = given => given;

const createValueOption = (key, parse = readTheText) => Object.freeze({ key, parse });

const keepTheWords = words => words;

const splitEachWord = words => words.flatMap(splitList);

const createWordsOption = (key, parse) => Object.freeze({ key, parse, takesSeveralWords: true });

const createFlag = key => Object.freeze({ key, isAFlag: true });

const RUN = Object.freeze({ "--run": createValueOption("run") });

const REVISIONS = Object.freeze({ "--repo": createValueOption("repository"), "--range": createValueOption("revisions") });

const OPTIONS_BY_COMMAND_MAP = new Map([
  ["extract", {
    ...RUN,
    ...REVISIONS,
    "--by-failure": createFlag("isAskedByFailure"),
    "--by-judges": createFlag("isAskedByJudges"),
    "--files": createWordsOption("files", keepTheWords),
    "--whole-files": createWordsOption("wholeFiles", splitEachWord),
    "--uncommitted": createValueOption("uncommitted", splitList),
    "--exclude": createValueOption("exclude", splitList),
    "--kind-base": createValueOption("kindBase"),
    "--diff": createValueOption("diff"),
    "--document": createValueOption("document"),
    "--documents": createValueOption("documents"),
    "--text": createValueOption("text"),
    "--title": createValueOption("title"),
    "--abstractions": createValueOption("abstractions"),
    "--return": createValueOption("returnFile"),
  }],
  ["plan", {
    ...RUN,
    "--repo": createValueOption("repository"),
    "--shape": createValueOption("shape"),
    "--judges": createValueOption("judges", splitList),
    "--paths": createValueOption("paths", splitList),
    "--scales": createValueOption("scales", splitList),
    "--checks": createValueOption("checks", splitList),
    "--under": createValueOption("under", splitList),
    "--checks-folder": createValueOption("checksFolder"),
    "--only": createValueOption("only", parseStepOfACheck),
    "--answers": createValueOption("answersFile"),
  }],
  ["next", { ...RUN, "--approved": createFlag("approved"), "--return": createValueOption("returnFile") }],
  ["results", { ...RUN, ...REVISIONS, "--decided-review": createValueOption("decidedReview"), "--decided": createValueOption("decided") }],
]);

export const COMMAND_NAMES = Object.freeze([...OPTIONS_BY_COMMAND_MAP.keys()]);

const isAnOptionName = word => word.startsWith("--");

function takeTheValue(command, name, { parse, takesSeveralWords }, remaining) {
  const words = [];
  while (remaining.length > 0 && !isAnOptionName(remaining[0]) && (takesSeveralWords || words.length === 0)) words.push(remaining.shift());

  const value = words.length === 0 ? "" : parse(takesSeveralWords ? words : words[0]);
  if (value.length === 0) throw new UsageStop(`the option ${name} of ${command} needs a value`);
  return value;
}

function readOptions(command, words) {
  const optionByNameMap = OPTIONS_BY_COMMAND_MAP.get(command);
  const options = {};
  const remaining = [...words];
  while (remaining.length > 0) {
    const name = remaining.shift();
    if (!Object.hasOwn(optionByNameMap, name)) throw new UsageStop(`${command} takes no option ${name}`);

    const option = optionByNameMap[name];
    if (option.key in options) throw new UsageStop(`the option ${name} of ${command} stands twice`);
    options[option.key] = option.isAFlag ? true : takeTheValue(command, name, option, remaining);
  }
  return options;
}

function stopOnOptionsThatExcludeEachOther(options, names) {
  const given = Object.keys(names).filter(key => options[key] !== undefined);
  if (given.length > 1) throw new UsageStop(`${given.map(key => names[key]).join(" and ")} exclude each other`);
}

const SOURCES_OF_A_DOCUMENT = Object.freeze({ document: "--document", documents: "--documents", text: "--text", abstractions: "--abstractions" });

const SOURCES_OF_CODE = Object.freeze({ revisions: "--range", files: "--files", uncommitted: "--uncommitted", diff: "--diff" });

const namesASourceOf = (options, sources) => Object.keys(sources).some(key => options[key] !== undefined);

export const namesADocument = options => namesASourceOf(options, SOURCES_OF_A_DOCUMENT);

const namesNoSource = options => !namesADocument(options) && !namesASourceOf(options, SOURCES_OF_CODE);

export const goesOnWithTheTextStages = options => options.isAskedByFailure === true && namesNoSource(options);

const isAskedByFailureByDefault = ({ document, text }) => document !== undefined || text !== undefined;

function chooseTheReview({ isAskedByJudges, ...options }) {
  return !isAskedByJudges && isAskedByFailureByDefault(options) ? { ...options, isAskedByFailure: true } : options;
}

function stopOnTextOptionsOutOfForm({ text, title }) {
  if (text !== undefined && text !== "-") throw new UsageStop("--text takes - only, because the text comes on standard input");
  if (title !== undefined && text === undefined) throw new UsageStop("--title goes with --text only");
}

function stopOnAWrongExtract(options) {
  stopOnOptionsThatExcludeEachOther(options, SOURCES_OF_A_DOCUMENT);
  if (namesADocument(options) && namesASourceOf(options, SOURCES_OF_CODE)) throw new UsageStop("extract takes a document or code, never both");
  stopOnTextOptionsOutOfForm(options);
  if (options.returnFile !== undefined && !goesOnWithTheTextStages(options)) throw new UsageStop("--return goes with extract --by-failure --run <folder> and no source");
  if (goesOnWithTheTextStages(options) && options.run === undefined) throw new UsageStop("no source was given; extract --by-failure takes 1 source, or --run <folder> of a run whose text stages are open");
  if (!options.isAskedByFailure && namesNoSource(options)) throw new UsageStop("no source was given; extract takes 1 source");
  if (!options.isAskedByFailure && options.run === undefined) throw new UsageStop("extract needs --run <folder>");
}

function stopOnAWrongPlan(options) {
  stopOnOptionsThatExcludeEachOther(options, { only: "--only", checks: "--checks" });
  if (options.answersFile !== undefined && options.only === undefined) throw new UsageStop("--answers goes with --only only");
  if (options.shape !== undefined && options.repository === undefined) throw new UsageStop("plan --shape needs --repo <path>");
  if (options.shape === undefined && options.run === undefined) throw new UsageStop("plan needs --run <folder>");
}

function stopOnAWrongNext(options) {
  if (options.run === undefined) throw new UsageStop("next needs --run <folder>");
  stopOnOptionsThatExcludeEachOther(options, { approved: "--approved", returnFile: "--return" });
}

function stopOnWrongResults(options) {
  if (options.run === undefined) throw new UsageStop("results needs --run <folder>");
}

const STOP_BY_COMMAND_MAP = new Map([["extract", stopOnAWrongExtract], ["plan", stopOnAWrongPlan], ["next", stopOnAWrongNext], ["results", stopOnWrongResults]]);

export function parseCommandOptions(command, words) {
  const given = readOptions(command, words);
  stopOnOptionsThatExcludeEachOther(given, { isAskedByFailure: "--by-failure", isAskedByJudges: "--by-judges" });
  const options = command === "extract" ? chooseTheReview(given) : given;
  STOP_BY_COMMAND_MAP.get(command)(options);
  return options;
}

const OPTIONS_OF_A_REVIEW_BY_FAILURE = Object.freeze({ checks: "--checks", under: "--under", checksFolder: "--checks-folder", only: "--only", answersFile: "--answers", decided: "--decided" });

const OPTIONS_OF_THE_JUDGES = Object.freeze({ judges: "--judges", scales: "--scales", shape: "--shape", decidedReview: "--decided-review" });

// The run folder says which review it is, so an option of the other review would be ignored in silence.
export function stopOnOptionsOfTheOtherReview(options, isAskedByFailure) {
  const optionsOfTheOther = isAskedByFailure ? OPTIONS_OF_THE_JUDGES : OPTIONS_OF_A_REVIEW_BY_FAILURE;
  const given = Object.keys(optionsOfTheOther).filter(key => options[key] !== undefined).map(key => optionsOfTheOther[key]);
  if (given.length === 0) return;
  throw new UsageStop(isAskedByFailure
    ? `${given.join(", ")} chooses among the judges, and this run asks the small questions; extract with --by-judges starts a run that asks the judges`
    : `${given.join(", ")} goes only with a run that asks the small questions, which extract starts for 1 document, for a text and with --by-failure`);
}
