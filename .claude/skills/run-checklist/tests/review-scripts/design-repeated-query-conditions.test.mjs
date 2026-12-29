import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findRepeatedQueryConditionDefects } = await import(path.join(scripts, "check/RepeatedQueryConditions.mjs"));

const PARCELS = "src/main/java/parcels";

const createTheModel = ({ fields = [], methods = [] }) => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [{ name: "ParcelStore.java", kind: "created" }] }],
  classes: [{ file: `${PARCELS}/ParcelStore.java`, kindWord: "class", name: "ParcelStore", fields, methods }],
  decisions: {},
});

const createTheMethod = (name, query, more = {}) => ({ visibility: "public", name, parameters: [], returns: "void", body: `jdbcClient.sql("${query}").update();`, ...more });

const FIND_LATE_PARCELS = "select id from parcel where status = :status and depot_id = :depotId order by id";

const DELETE_LATE_PARCELS = "delete from parcel where parcel.depot_id = :depotId and parcel.status = :status";

test("should report a recheck case when 2 queries of a class test the same 2 conditions in another order", () => {
  // given
  const model = createTheModel({ methods: [createTheMethod("findLateParcels", FIND_LATE_PARCELS), createTheMethod("deleteLateParcels", DELETE_LATE_PARCELS)] });

  // when
  const defects = findRepeatedQueryConditionDefects(model);

  // then
  assert.deepEqual(defects.map(({ code, recheck, path: place }) => [code, recheck, place]), [["repeated-query-conditions", true, "classes[0]"]]);
  assert.match(defects[0].sentence, /^the queries findLateParcels and deleteLateParcels of ParcelStore test the same conditions, `depot_id = :depotid`, `status = :status`,/);
});

test("should report the queries that stand in constants after a with clause", () => {
  // given
  const fields = [
    { name: "EXISTS_SQL", type: "String", value: "WITH_PARCELS_SQL + \" select exists (select 1 from parcels where status = :status and depot_id = :depotId)\"" },
    { name: "RELEASE_SQL", type: "String", value: "with parcels as (select id, status, depot_id from parcel) update shelf set free = true from parcels where shelf.parcel_id = parcels.id and parcels.status = :status and parcels.depot_id = :depotId" },
  ];

  // when
  const defects = findRepeatedQueryConditionDefects(createTheModel({ fields }));

  // then
  assert.equal(defects.length, 1);
  assert.match(defects[0].sentence, /^the queries EXISTS_SQL and RELEASE_SQL /);
});

test("should report nothing for 1 shared condition, another value of a column, a join or a method marked unchanged", () => {
  // given
  const pairs = [
    ["select id from parcel where status = :status", DELETE_LATE_PARCELS],
    ["select id from parcel where status = 'LOST' and depot_id = :depotId", DELETE_LATE_PARCELS],
    ["select 1 from parcel, shelf where parcel.shelf_id = shelf.shelf_id and parcel.depot_id = shelf.depot_id", "select 2 from parcel, shelf where parcel.shelf_id = shelf.shelf_id and parcel.depot_id = shelf.depot_id"],
  ];
  const models = pairs.map(([first, second]) => createTheModel({ methods: [createTheMethod("findParcels", first), createTheMethod("deleteParcels", second)] }));
  const unchangedModel = createTheModel({ methods: [createTheMethod("findLateParcels", FIND_LATE_PARCELS, { unchanged: true }), createTheMethod("deleteLateParcels", DELETE_LATE_PARCELS)] });

  // when
  const defects = [...models, unchangedModel].flatMap(findRepeatedQueryConditionDefects);

  // then
  assert.deepEqual(defects, []);
});

test("should take only an answer that names 2 business rules", () => {
  // given
  const model = createTheModel({ methods: [createTheMethod("findLateParcels", FIND_LATE_PARCELS), createTheMethod("deleteLateParcels", DELETE_LATE_PARCELS)] });
  const [{ answerTest }] = findRepeatedQueryConditionDefects(model);

  // when
  const marks = [{}, { businessRules: ["a parcel is late", "a parcel may be deleted"] }].map(scriptCase => answerTest(model, null, "They only look alike.", scriptCase));

  // then
  assert.deepEqual(marks, [false, true]);
});

const countDefectsOfThePair = (first, second) => findRepeatedQueryConditionDefects(createTheModel({ methods: [createTheMethod("findParcels", first), createTheMethod("deleteParcels", second)] })).length;

test("should report nothing when the 2 queries only select by keys", () => {
  // given
  const pairs = [
    ["select name from parcel where shop_id = ? and id = ?", "delete from parcel where shop_id = ? and id = ?"],
    ["select name from parcel p where p.shop_id = :shopId and p.parcel_id = :parcelId", "delete from parcel where parcel_id = :parcelId and shop_id = :shopId"],
  ];

  // when
  const counts = pairs.map(([first, second]) => countDefectsOfThePair(first, second));

  // then
  assert.deepEqual(counts, [0, 0]);
});

test("should report nothing when the 2 queries read 2 tables", () => {
  // given
  const pairs = [
    [FIND_LATE_PARCELS, "delete from letter where depot_id = :depotId and status = :status"],
    ["select p.id from parcel p join depot d on d.id = p.depot_id where p.status = :status and p.size = :size", "select l.id from letter l join depot d on d.id = l.depot_id where l.status = :status and l.size = :size"],
  ];

  // when
  const counts = pairs.map(([first, second]) => countDefectsOfThePair(first, second));

  // then
  assert.deepEqual(counts, [0, 0]);
});

test("should report a key with another condition on 1 table that the queries name by an alias, in a subquery or in an update", () => {
  // given
  const pairs = [
    ["select p.id from shop.parcel as p where p.depot_id = :depotId and p.status = :status", DELETE_LATE_PARCELS],
    ["select exists (select 1 from parcel where depot_id = :depotId and status = :status)", "update shelf set free = true where id in (select shelf_id from parcel where status = :status and depot_id = :depotId)"],
    ["update parcel set size = :size, held = false where status = :status and depot_id = :depotId", FIND_LATE_PARCELS],
  ];

  // when
  const counts = pairs.map(([first, second]) => countDefectsOfThePair(first, second));

  // then
  assert.deepEqual(counts, [1, 1, 1]);
});
