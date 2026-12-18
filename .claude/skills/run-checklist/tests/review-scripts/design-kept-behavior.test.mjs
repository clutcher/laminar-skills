import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const KEPT_BEHAVIOR_SCRIPT = path.join(scripts, "checkKeptBehavior.mjs");

const { findLostBehavior, countNarrowingSteps, listModelBodiesOfMethodMap } = await import(path.join(scripts, "written/KeptBehavior.mjs"));

const PARCEL_DESK_FILE = "src/main/java/parcels/ParcelDesk.java";

const PARCEL_DESK_TEST_FILE = "src/test/java/parcels/ParcelDeskTest.java";

const PARCEL_REFUSALS_FILE = "src/main/java/parcels/ParcelRefusals.java";

const OLD_PARCEL_DESK = `class ParcelDesk {
  public Parcel holdParcel(String parcelId, int days) {
    if (days > 14) throw new IllegalArgumentException("a parcel is held at most 14 days, asked " + days);
    log.info("parcel {} held for {} days", parcelId, days);
    return parcels.hold(parcelId, days);
  }

  public List<Parcel> listWaitingParcels(String lockerId) {
    return jdbc.query("select * from parcels where locker_id = ? and status = 'WAITING'", lockerId);
  }
}
`;

const readTextOf = textOfFileMap => file => (textOfFileMap[file] === undefined ? null : textOfFileMap[file]);

const findLostOf = (oldTexts, writtenTexts, modelBodiesOfMethodMap = new Map()) => findLostBehavior({
  modelBodiesOfMethodMap,
  changedFiles: Object.keys(writtenTexts),
  readOldText: readTextOf(oldTexts),
  readWrittenText: readTextOf(writtenTexts),
  writtenProductionTexts: Object.entries(writtenTexts).filter(([file]) => !file.includes("/test/")).map(([, text]) => text),
});

test("should report a lost failure text when a fix rewrites the refusal of a method", () => {
  // given
  const writtenDesk = OLD_PARCEL_DESK.replace("a parcel is held at most 14 days, asked ", "too many days");

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk });

  // then
  assert.deepEqual(lost.map(item => `${item.kind} ${item.at}`), ["failure text ParcelDesk#holdParcel"]);
  assert.match(lost[0].says, /a parcel is held at most days asked/);
});

test("should keep a failure text when the fix moves it into another class of the written tree", () => {
  // given
  const writtenDesk = OLD_PARCEL_DESK.replace(/if \(days > 14\).*\n/, "    refusals.refuseLongHold(days);\n");
  const writtenRefusals = "class ParcelRefusals {\n  public void refuseLongHold(int days) {\n    if (days > 14) throw new IllegalArgumentException(\"a parcel is held at most 14 days, asked \" + days);\n  }\n}\n";

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk, [PARCEL_REFUSALS_FILE]: writtenRefusals });

  // then
  assert.deepEqual(lost, []);
});

test("should report a lost log text when the format of a log line changes", () => {
  // given
  const writtenDesk = OLD_PARCEL_DESK.replace("parcel {} held for {} days", "held parcel {}");

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk });

  // then
  assert.deepEqual(lost.map(item => `${item.kind} ${item.at}`), ["log text ParcelDesk#holdParcel"]);
});

test("should report fewer narrowing steps when a fix drops a condition of a query text", () => {
  // given
  const writtenDesk = OLD_PARCEL_DESK.replace(" and status = 'WAITING'", "");

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk });

  // then
  assert.deepEqual(lost.map(item => `${item.kind} ${item.at}`), ["narrowing steps ParcelDesk#listWaitingParcels"]);
  assert.match(lost[0].says, /fall from 2 to 1/);
});

test("should count filter calls and query conditions but no and of a refusal text when it counts narrowing steps", () => {
  // given
  const body = "return parcels.stream().filter(Parcel::isWaiting).filter(parcel -> parcel.fits(locker)).toList(); throw new IllegalStateException(\"locker and parcel do not fit\"); jdbc.update(\"delete from parcels where held_until < ? and status = 'GONE'\");";

  // when
  const count = countNarrowingSteps(body);

  // then
  assert.equal(count, 4);
});

test("should not read a test file or a method that the written file no longer declares", () => {
  // given
  const oldTest = "class ParcelDeskTest {\n  public void shouldHold() {\n    throw new AssertionError(\"the parcel was not held\");\n  }\n}\n";
  const writtenTest = oldTest.replace("the parcel was not held", "not held");
  const writtenDesk = OLD_PARCEL_DESK.replace(/  public List<Parcel> listWaitingParcels[\s\S]*?\n  }\n/, "");

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK, [PARCEL_DESK_TEST_FILE]: oldTest }, { [PARCEL_DESK_FILE]: writtenDesk, [PARCEL_DESK_TEST_FILE]: writtenTest });

  // then
  assert.deepEqual(lost, []);
});

const createCommittedRepository = filesByPath => {
  const repository = createTemporaryFolder("design-kept-behavior-");
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  for (const [file, text] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
    fs.writeFileSync(path.join(repository, file), text);
  }
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  return repository;
};

test("should compare the head with the working folder and print the lost behavior as its result when the script runs on a written group", () => {
  // given
  const repository = createCommittedRepository({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK });
  fs.writeFileSync(path.join(repository, PARCEL_DESK_FILE), OLD_PARCEL_DESK.replace("parcel {} held for {} days", "held parcel {}"));

  // when
  const run = spawnSync(process.execPath, [KEPT_BEHAVIOR_SCRIPT, "--repo", repository, "--files", path.join(repository, PARCEL_DESK_FILE)], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0, run.stderr);
  const resultLine = run.stdout.split("\n").find(line => line.startsWith("RESULT "));
  assert.deepEqual(JSON.parse(resultLine.slice("RESULT ".length)).lost.map(item => `${item.kind} ${item.at} ${item.file}`), [`log text ParcelDesk#holdParcel ${PARCEL_DESK_FILE}`]);
});

const WAITING_PARCELS_WITH_FEWER_CONDITIONS = "jdbc.query(\"select * from parcels where locker_id = ?\", lockerId);";

const createModelOfWaitingParcels = body => ({ classes: [{ file: PARCEL_DESK_FILE, name: "ParcelDesk", methods: [{ name: "listWaitingParcels", body }] }] });

const findLostNarrowingOfWaitingParcels = model => findLostOf(
  { [PARCEL_DESK_FILE]: OLD_PARCEL_DESK },
  { [PARCEL_DESK_FILE]: OLD_PARCEL_DESK.replace(/jdbc\.query\(.*\);/, WAITING_PARCELS_WITH_FEWER_CONDITIONS) },
  model ? listModelBodiesOfMethodMap(model) : new Map(),
).map(item => item.kind);

test("should report no lost narrowing when the written body equals the body the model gives and holds fewer conditions", () => {
  // given
  const model = createModelOfWaitingParcels(`// I/O: read the parcels of the locker\n  return ${WAITING_PARCELS_WITH_FEWER_CONDITIONS}`);

  // when
  const kinds = findLostNarrowingOfWaitingParcels(model);

  // then
  assert.deepEqual(kinds, []);
});

test("should report no lost narrowing when the model gives the body with a short head and the written method has the full head", () => {
  // given
  const model = createModelOfWaitingParcels(`listWaitingParcels(lockerId) {\n  return ${WAITING_PARCELS_WITH_FEWER_CONDITIONS}\n}`);
  const writtenDesk = OLD_PARCEL_DESK.replace(/jdbc\.query\(.*\);/, WAITING_PARCELS_WITH_FEWER_CONDITIONS);

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk }, listModelBodiesOfMethodMap(model));

  // then
  assert.deepEqual(lost.map(item => item.kind), []);
});

test("should report a lost narrowing when the model gives no body for the method with fewer conditions", () => {
  // given
  const model = { classes: [{ file: PARCEL_DESK_FILE, name: "ParcelDesk", methods: [{ name: "listWaitingParcels" }] }] };

  // when
  const kinds = findLostNarrowingOfWaitingParcels(model);

  // then
  assert.deepEqual(kinds, ["narrowing steps"]);
  assert.deepEqual(findLostNarrowingOfWaitingParcels(null), ["narrowing steps"]);
});

test("should report a lost narrowing when the written body differs from the body the model gives and holds fewer conditions", () => {
  // given
  const model = createModelOfWaitingParcels("return jdbc.query(\"select * from parcels where locker_id = ? and status = 'WAITING'\", lockerId);");

  // when
  const kinds = findLostNarrowingOfWaitingParcels(model);

  // then
  assert.deepEqual(kinds, ["narrowing steps"]);
});

test("should report no lost narrowing when the model gives a query text in 1 line and the written body holds it as a text block", () => {
  // given
  const writtenDesk = OLD_PARCEL_DESK.replace(/jdbc\.query\(.*\);/, 'jdbc.query("""\n        select * from parcels\n        where locker_id = ?\n        """, lockerId);');
  const modelWithTextBlock = createModelOfWaitingParcels('return jdbc.query("select * from parcels where locker_id = ?", lockerId);');

  // when
  const lost = findLostOf({ [PARCEL_DESK_FILE]: OLD_PARCEL_DESK }, { [PARCEL_DESK_FILE]: writtenDesk }, listModelBodiesOfMethodMap(modelWithTextBlock));

  // then
  assert.deepEqual(lost, []);
});

const OLD_ORDER_DESK = `class OrderDesk {
  public Order cancelOrder(String orderId) {
    Order order = orders.find(orderId);
    String refusal = "an order that is shipped cannot be cancelled, asked " + orderId;
    if (order.isShipped()) throw new IllegalStateException(refusal);
    return orders.cancel(order);
  }
}
`;

const ORDER_DESK_FILE = "src/main/java/orders/OrderDesk.java";

test("should report a lost failure text of a kept method when the old text was held in a local and the written body throws a bare failure", () => {
  // given
  const writtenDesk = OLD_ORDER_DESK.replace(/    String refusal.*\n/, "").replace("new IllegalStateException(refusal)", "new IllegalStateException()");

  // when
  const lost = findLostOf({ [ORDER_DESK_FILE]: OLD_ORDER_DESK }, { [ORDER_DESK_FILE]: writtenDesk });

  // then
  assert.deepEqual(lost.map(item => `${item.kind} ${item.at}`), ["failure text OrderDesk#cancelOrder"]);
});

test("should keep a failure text of a kept method when the old text stays in a local of the written body", () => {
  // given
  const writtenDesk = OLD_ORDER_DESK.replace("orders.cancel(order)", "orders.cancelAndNotify(order)");

  // when
  const lost = findLostOf({ [ORDER_DESK_FILE]: OLD_ORDER_DESK }, { [ORDER_DESK_FILE]: writtenDesk });

  // then
  assert.deepEqual(lost, []);
});
