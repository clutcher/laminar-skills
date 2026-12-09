import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { findRepositoryRoot } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const REPOSITORY = findRepositoryRoot(path.dirname(new URL(import.meta.url).pathname));
const EVALS = path.join(REPOSITORY, "plugins/laminar/evals/review");
const GRADER = path.join(REPOSITORY, "plugins/laminar/evals/grade.mjs");
const CODE_UNDER_REVIEW = "code-under-review";

function usage() {
  console.error(`usage:
  node eval-frozen-compare.mjs prepare --scripts <scripts folder> --fixtures <folder> --out <folder> [--cache <folder>] [--cases <case,...>]
  node eval-frozen-compare.mjs compare --left <runs folder> --right <runs folder> [--cases <case,...>] [--json <file>] [--quiet]`);
  process.exit(2);
}

function optionsOf(words) {
  const options = {};
  for (let index = 0; index < words.length; index++) {
    const word = words[index];
    if (!word.startsWith("--")) usage();
    const key = word.slice(2);
    const next = words[index + 1];
    if (next === undefined || next.startsWith("--")) options[key] = true;
    else { options[key] = next; index++; }
  }
  return options;
}

const evalCases = () => fs.readdirSync(EVALS, { withFileTypes: true })
  .filter(entry => entry.isDirectory())
  .filter(entry => fs.existsSync(path.join(EVALS, entry.name, "expected.md")) && fs.existsSync(path.join(EVALS, entry.name, "change.diff")))
  .map(entry => entry.name)
  .sort();

const casesOf = options => (typeof options.cases === "string" ? options.cases.split(",").filter(Boolean) : evalCases());

function run(command, args, environment = {}) {
  const finished = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...environment } });
  return { status: finished.status, stdout: finished.stdout || "", stderr: finished.stderr || "" };
}

function judgesFlagOf(caseName) {
  const printed = run("node", [GRADER, "--judges", path.join(EVALS, caseName)]);
  if (printed.status !== 0) throw new Error(`no judges flag for ${caseName}: ${printed.stderr}`);
  return printed.stdout.trim().split(/\s+/).filter(Boolean);
}

const hasBuiltTarget = (fixtures, caseName) => fs.existsSync(path.join(fixtures, `${caseName}.target`));

function changeArgumentsOf(fixtures, caseName) {
  const fixture = path.join(fixtures, caseName);
  const target = fs.readFileSync(`${fixture}.target`, "utf8").trim().split("\n").pop();
  return target.endsWith(".diff") ? ["--diff", target] : ["--repo", fixture, "--range", target];
}

function prepareAll(options) {
  if (typeof options.scripts !== "string" || typeof options.fixtures !== "string" || typeof options.out !== "string") usage();
  const review = ["runReview.mjs", "review.mjs"].map(entry => path.join(path.resolve(options.scripts), entry)).find(entry => fs.existsSync(entry));
  const fixtures = path.resolve(options.fixtures);
  const out = path.resolve(options.out);
  const cache = path.resolve(typeof options.cache === "string" ? options.cache : path.join(out, "_cache"));
  fs.rmSync(cache, { recursive: true, force: true });
  fs.mkdirSync(cache, { recursive: true });
  const environment = { XDG_CACHE_HOME: cache };
  const skipped = [];
  let prepared = 0;
  let failed = 0;
  for (const caseName of casesOf(options)) {
    if (!hasBuiltTarget(fixtures, caseName)) {
      skipped.push(caseName);
      console.log(`SKIPPED ${caseName}: no built target ${caseName}.target in ${fixtures}`);
      continue;
    }

    const runFolder = path.join(out, caseName);
    fs.rmSync(runFolder, { recursive: true, force: true });
    fs.mkdirSync(runFolder, { recursive: true });
    const extract = run("node", [review, "extract", "--run", runFolder, ...changeArgumentsOf(fixtures, caseName)], environment);
    const prepare = extract.status === 0 ? run("node", [review, "prepare", "--run", runFolder, ...judgesFlagOf(caseName)], environment) : null;
    fs.writeFileSync(path.join(runFolder, "prepare.stdout"), prepare ? prepare.stdout : "");
    const failure = extract.status !== 0 ? `extract: ${extract.stderr.trim().split("\n").pop()}` : prepare.status !== 0 ? `prepare: ${prepare.stderr.trim().split("\n").pop()}` : "";
    console.log(failure ? `FAILED ${caseName}: ${failure}` : `prepared ${caseName}`);
    if (failure) failed++;
    else prepared++;
  }

  console.log(`\n${prepared} case(s) prepared, ${failed} failed, ${skipped.length} skipped without a built target${skipped.length ? `: ${skipped.join(", ")}` : ""}`);
}

const withoutRunFolder = (text, runFolder) => text.split(runFolder).join("<run>");

function filesOf(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => path.relative(folder, path.join(entry.parentPath ?? entry.path, entry.name)))
    .sort();
}

function sectionOf(lines, index) {
  for (let at = index; at >= 0; at--) {
    const line = lines[at];
    if (line.startsWith("--- ")) return line.slice(4).trim();
    if (/^```/.test(line) && at < index) return "outside slice";
  }
  return "head";
}

const lineCounts = lines => lines.reduce((counts, line) => counts.set(line, (counts.get(line) || 0) + 1), new Map());

function lostFrom(fromLines, toLines) {
  const left = lineCounts(toLines);
  const lost = [];
  fromLines.forEach((line, index) => {
    const remaining = left.get(line) || 0;
    if (remaining > 0) left.set(line, remaining - 1);
    else lost.push({ line, section: sectionOf(fromLines, index) });
  });
  return lost;
}

function linesBySectionOf(lines) {
  const bySection = new Map();
  lines.forEach((line, index) => {
    const section = sectionOf(lines, index);
    bySection.set(section, [...(bySection.get(section) || []), line]);
  });
  return bySection;
}

function sharedLinesOf(fromLines, toLines) {
  const left = lineCounts(toLines);
  return fromLines.filter(line => {
    const remaining = left.get(line) || 0;
    if (remaining > 0) left.set(line, remaining - 1);
    return remaining > 0;
  });
}

function fileDifference(leftText, rightText) {
  const leftLines = leftText.split("\n");
  const rightLines = rightText.split("\n");
  const lost = lostFrom(leftLines, rightLines);
  const gained = lostFrom(rightLines, leftLines);
  const leftSections = linesBySectionOf(leftLines);
  const rightSections = linesBySectionOf(rightLines);
  const sectionsOutOfOrder = [...leftSections.keys()].filter(section => rightSections.has(section)).filter(section => {
    const leftHeld = leftSections.get(section);
    const rightHeld = rightSections.get(section);
    return sharedLinesOf(leftHeld, rightHeld).join("\n") !== sharedLinesOf(rightHeld, leftHeld).join("\n");
  });
  const sharedInOrder = !sectionsOutOfOrder.length;
  return { lost, gained, orderOnly: !lost.length && !gained.length, sharedInOrder, sectionsOutOfOrder };
}

const UNIT_FILE = /^(U\d+)-(.*)$/;

function keyedItemsOf(folder) {
  const names = filesOf(folder);
  const titleByUnit = new Map();
  for (const name of names) {
    const unit = UNIT_FILE.exec(name);
    if (!unit) continue;
    const firstLine = fs.readFileSync(path.join(folder, name), "utf8").split("\n", 1)[0];
    if (firstLine.startsWith(`### ${unit[1]} `)) titleByUnit.set(unit[1], firstLine.slice(`### ${unit[1]} `.length));
  }
  return new Map(names.map(name => {
    const unit = UNIT_FILE.exec(name);
    const title = unit && titleByUnit.get(unit[1]);
    return [title ? `${unit[2]} ${title}` : name, { name, unit: unit ? unit[1] : "" }];
  }));
}

const withoutOwnUnit = (text, unit) => (unit ? text.replace(new RegExp(`\\b${unit}\\b`, "g"), "U#") : text);

const textOf = (folder, runFolder, held) => withoutOwnUnit(withoutRunFolder(fs.readFileSync(path.join(folder, held.name), "utf8"), runFolder), held.unit);

function compareCase(leftRuns, rightRuns, caseName) {
  const leftFolder = path.join(leftRuns, caseName);
  const rightFolder = path.join(rightRuns, caseName);
  const leftItems = keyedItemsOf(path.join(leftFolder, CODE_UNDER_REVIEW));
  const rightItems = keyedItemsOf(path.join(rightFolder, CODE_UNDER_REVIEW));
  const keys = [...new Set([...leftItems.keys(), ...rightItems.keys()])].sort();
  const files = [];
  for (const key of keys) {
    const left = leftItems.get(key);
    const right = rightItems.get(key);
    if (!left || !right) {
      files.push({ name: (left || right).name, key, onlyIn: left ? "left" : "right" });
      continue;
    }
    const leftText = textOf(path.join(leftFolder, CODE_UNDER_REVIEW), leftFolder, left);
    const rightText = textOf(path.join(rightFolder, CODE_UNDER_REVIEW), rightFolder, right);
    const name = left.name === right.name ? left.name : `${left.name} -> ${right.name}`;
    if (leftText !== rightText) files.push({ name, key, ...fileDifference(leftText, rightText) });
  }
  return { caseName, files };
}

function describe(file) {
  if (file.onlyIn) return `  ${file.name}: only in ${file.onlyIn} (${file.key})`;
  if (file.orderOnly) return `  ${file.name}: order only`;
  return `  ${file.name}: -${file.lost.length} +${file.gained.length}${file.sharedInOrder ? "" : `, shared lines out of order in ${file.sectionsOutOfOrder.join(", ")}`}`;
}

function compareAll(options) {
  if (typeof options.left !== "string" || typeof options.right !== "string") usage();
  const leftRuns = path.resolve(options.left);
  const rightRuns = path.resolve(options.right);
  const results = casesOf(options).map(caseName => compareCase(leftRuns, rightRuns, caseName));
  for (const result of results) {
    if (!result.files.length) { if (!options.quiet) console.log(`SAME ${result.caseName}`); continue; }
    console.log(`DIFF ${result.caseName}`);
    for (const file of result.files) {
      console.log(describe(file));
      if (options.quiet || file.onlyIn) continue;
      for (const { line, section } of file.lost) console.log(`    - [${section}] ${line}`);
      for (const { line, section } of file.gained) console.log(`    + [${section}] ${line}`);
    }
  }
  const differing = results.filter(result => result.files.length);
  const files = differing.flatMap(result => result.files);
  const outOfOrder = files.filter(file => !file.onlyIn && !file.sharedInOrder).length;
  const orderOnly = files.filter(file => file.orderOnly).length;
  console.log(`\n${orderOnly} file(s) order only, ${outOfOrder} file(s) with shared lines out of order`);
  console.log(`${results.length - differing.length} case(s) same, ${differing.length} differ, ${differing.reduce((total, result) => total + result.files.length, 0)} file(s) differ`);
  if (typeof options.json === "string") fs.writeFileSync(options.json, `${JSON.stringify(results, null, 2)}\n`);
  process.exitCode = differing.length ? 1 : 0;
}

const [command, ...rest] = process.argv.slice(2);
const options = optionsOf(rest);
if (command === "prepare") prepareAll(options);
else if (command === "compare") compareAll(options);
else usage();
