import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));
const { isTheSameNameAcrossConventions } = await import(path.join(scripts, "code/inputs/source/names/NamingConventions.mjs"));

after(removeScratchRepositories);

const MARINA = "marina-desk/src/berths";

const BASE = {
  [`${MARINA}/BerthCode.ts`]: [
    "export const BERTH_CODE_LENGTH = 6;",
  ],
};

const RECTANGLE_CLASS = [
  "export class Rectangle {",
  "  constructor(readonly widthMetres: number, readonly lengthMetres: number) {}",
  "",
  "  area(): number {",
  "    return this.widthMetres * this.lengthMetres;",
  "  }",
  "}",
];

const BERTH_PLANNER_CLASS = [
  "export class BerthPlanner {",
  "  planBerth(vesselLengthMetres: number): string {",
  "    return vesselLengthMetres > 40 ? \"outer\" : \"inner\";",
  "  }",
  "}",
];

const MOORING_LOG_PY = [
  "class MooringLog:",
  "    def __init__(self):",
  "        self.entries = []",
  "",
  "    def record_mooring(self, berth_code):",
  "        self.entries.append(berth_code)",
];

const writtenExtract = step => {
  const folder = createTemporaryFolder("laminar-file-named-for-its-class-run-");
  const written = step.writeTo(folder, step.run());
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const prepareTheChange = change => {
  const { repository } = scratchChange(BASE, change);
  return new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])))).run();
};

const headsOfTheClassItemsIn = (prepared, filePath) => prepared.codeUnderReview
  .filter(item => item.judgeType === "judge-simplicity-class" && item.path === filePath)
  .map(item => formatCodeUnderReviewText(selectSectionsReadByTheChecks(item), { changedLines: prepared.changedLines }).split("\n")[0].replace(/^### U\d+ · /, ""));

test("should judge the file name and the class apart where a new file names one thing and its only class names another", () => {
  // given
  const carFile = `${MARINA}/car.ts`;

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [carFile]: RECTANGLE_CLASS }), carFile);

  // then
  assert.deepEqual(heads.sort(), ["class `Rectangle`", "file `car`"]);
});

test("should show the class the file holds in the file's slice, so the file name can be read against it", () => {
  // given
  const carFile = `${MARINA}/car.ts`;
  const prepared = prepareTheChange({ [carFile]: RECTANGLE_CLASS });
  const fileItem = prepared.codeUnderReview.find(item => item.judgeType === "judge-simplicity-class" && item.path === carFile && item.kind === "FILE");

  // when
  const text = formatCodeUnderReviewText(selectSectionsReadByTheChecks(fileItem), { changedLines: prepared.changedLines });

  // then
  assert.match(text, /export class Rectangle \{/);
});

test("should judge only the class where a kebab-case file is named for the class it holds", () => {
  // given
  const plannerFile = `${MARINA}/berth-planner.ts`;

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [plannerFile]: BERTH_PLANNER_CLASS }), plannerFile);

  // then
  assert.deepEqual(heads, ["class `BerthPlanner`"]);
});

test("should judge only the class where a dotted file name is named for the class it holds", () => {
  // given
  const plannerFile = `${MARINA}/berth.planner.ts`;

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [plannerFile]: BERTH_PLANNER_CLASS }), plannerFile);

  // then
  assert.deepEqual(heads, ["class `BerthPlanner`"]);
});

test("should judge only the class where a snake_case python file is named for the class it holds", () => {
  // given
  const logFile = "marina-desk/berths/mooring_log.py";

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [logFile]: MOORING_LOG_PY }), logFile);

  // then
  assert.deepEqual(heads, ["class `MooringLog`"]);
});

test("should judge only the class where a lowercase file is named for the class it holds", () => {
  // given
  const logFile = "marina-desk/berths/mooringlog.py";

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [logFile]: MOORING_LOG_PY }), logFile);

  // then
  assert.deepEqual(heads, ["class `MooringLog`"]);
});

test("should judge the class named for a kebab-case file as the file itself where the file holds a second type beside it", () => {
  // given
  const tariffFile = `${MARINA}/berth-tariff.ts`;
  const tariffTypes = ["export interface TariffRow {", "  readonly euros: number;", "}", "", ...BERTH_PLANNER_CLASS.map(line => line.replace("BerthPlanner", "BerthTariff"))];

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [tariffFile]: tariffTypes }), tariffFile);

  // then
  assert.deepEqual(heads.sort(), ["class `BerthTariff`", "class `TariffRow`"]);
});

test("should read a file name and a type name as the same name whatever their case and separators", () => {
  // given
  const sameNames = [["order-service", "OrderService"], ["order_service", "OrderService"], ["order.service", "OrderService"], ["rectangle", "Rectangle"]];

  // when
  const answers = sameNames.map(([fileStem, typeName]) => isTheSameNameAcrossConventions(fileStem, typeName));

  // then
  assert.deepEqual(answers, [true, true, true, true]);
});

test("should read a file name and a type name as different names where their words differ", () => {
  // given
  const differentNames = [["car", "Rectangle"], ["order-services", "OrderService"], ["SavedReferences", "WalkedReferenceConverter"]];

  // when
  const answers = differentNames.map(([fileStem, typeName]) => isTheSameNameAcrossConventions(fileStem, typeName));

  // then
  assert.deepEqual(answers, [false, false, false]);
});

const TIDE_FUNCTIONS = [
  "export function convertTideReadingsToJson(readings: number[]): string {",
  "  return JSON.stringify(readings);",
  "}",
  "",
  "export function parseTideReadings(text: string): number[] {",
  "  return JSON.parse(text);",
  "}",
];

const MOORING_LOG_AND_BERTH_CHART_PY = [
  ...MOORING_LOG_PY,
  "",
  "",
  "class BerthChart:",
  "    def list_free_berths(self, berths):",
  "        return [berth for berth in berths if berth.is_free]",
];

const namesOfTheMethodItemsIn = (prepared, filePath) => prepared.codeUnderReview
  .filter(item => item.judgeType === "judge-simplicity-method" && item.path === filePath)
  .map(item => item.name);

test("should judge the only class of an index file as the file's class where the class names another thing than index", () => {
  // given
  const indexFile = `${MARINA}/index.ts`;

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [indexFile]: RECTANGLE_CLASS }), indexFile);

  // then
  assert.deepEqual(heads, ["class `Rectangle`"]);
});

test("should judge the only class of a python package's __init__ file as the file's class", () => {
  // given
  const initFile = "marina-desk/berths/__init__.py";

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [initFile]: MOORING_LOG_PY }), initFile);

  // then
  assert.deepEqual(heads, ["class `MooringLog`"]);
});

test("should not judge the name of a new index file of functions while its functions are still judged as methods", () => {
  // given
  const indexFile = `${MARINA}/index.ts`;

  // when
  const prepared = prepareTheChange({ [indexFile]: TIDE_FUNCTIONS });

  // then
  assert.deepEqual(headsOfTheClassItemsIn(prepared, indexFile), []);
  assert.deepEqual(namesOfTheMethodItemsIn(prepared, indexFile).sort(), ["convertTideReadingsToJson", "parseTideReadings"]);
});

test("should judge only the classes of an __init__ file that holds 2 classes and never the file name", () => {
  // given
  const initFile = "marina-desk/berths/__init__.py";

  // when
  const heads = headsOfTheClassItemsIn(prepareTheChange({ [initFile]: MOORING_LOG_AND_BERTH_CHART_PY }), initFile);

  // then
  assert.deepEqual(heads.sort(), ["class `BerthChart`", "class `MooringLog`"]);
});

test("should not judge the name of a changed index file of functions where the change adds a function to it", () => {
  // given
  const indexFile = `${MARINA}/index.ts`;
  const { repository } = scratchChange({ ...BASE, [indexFile]: TIDE_FUNCTIONS.slice(0, 3) }, { [indexFile]: TIDE_FUNCTIONS });

  // when
  const prepared = new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])))).run();

  // then
  assert.deepEqual(headsOfTheClassItemsIn(prepared, indexFile), []);
  assert.deepEqual(namesOfTheMethodItemsIn(prepared, indexFile), ["parseTideReadings"]);
});
