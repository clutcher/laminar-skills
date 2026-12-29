import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findSimplestFormDefects } = await import(path.join(scripts, "check/SimplestForm.mjs"));

const SHOP = "src/main/java/org/example/shop";

const createAClass = (folder, name, extra = {}) => ({ file: `${SHOP}/${folder}/${name}.java`, kindWord: "class", name, exposed: true, fields: [], methods: [], ...extra });

const createTheModel = classes => {
  const folders = [...new Set(classes.map(theClass => path.dirname(theClass.file)))].map(folder => ({
    path: folder, kind: "created", innerAbstractions: classes.filter(theClass => path.dirname(theClass.file) === folder).map(theClass => ({ name: path.basename(theClass.file), kind: "created" })),
  }));
  return createDesignModel({ version: 1, folders, classes, decisions: { owners: [], scriptCases: [] } });
};

const listCodes = defects => defects.map(defect => `${defect.code} ${defect.recheck}`);

const createALookup = (name, returns, collectionName) => ({ visibility: "public", name, parameters: [{ name: "key", type: "String" }], returns, body: `${returns} found = ${collectionName}.get(key);\nif (found == null) {\n    throw new UnknownShipmentFeedException(key);\n}\n\nreturn found;` });

const FEED_BY_NAME_FIELD = { name: "feedByNameMap", type: "Map<String, ShipmentFeed>" };

const LABEL_WRITER_BY_FEED_NAME_FIELD = { name: "labelWriterByFeedNameMap", type: "Map<String, LabelWriter>" };

const createTwoMapClass = extra => createAClass("feeds", "ShipmentFeedLookup", {
  fields: [FEED_BY_NAME_FIELD, LABEL_WRITER_BY_FEED_NAME_FIELD],
  methods: [createALookup("getFeed", "ShipmentFeed", "feedByNameMap"), createALookup("getLabelWriter", "LabelWriter", "labelWriterByFeedNameMap")],
  ...extra,
});

const createTheContract = (name, implementationNames) => [
  createAClass("feeds", name, { kindWord: "interface" }),
  ...implementationNames.map(implementationName => createAClass("feeds", implementationName, { implements: [name] })),
];

test("should report a recheck case when a created type holds 2 maps of the language and only looks 1 entry up in each", () => {
  // given
  const model = createTheModel([createTwoMapClass({ represents: "support" })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
  assert.equal(defects[0].sentence, "ShipmentFeedLookup is a created type whose fields that are no constant are each a collection of the language, Map<String, ShipmentFeed>, Map<String, LabelWriter>, and its methods only fill them at creation or read them; hold each collection as a field of the service that uses it and make each lookup a method of that service; keep the type only where it decides something the services could not");
});

test("should report no case when a created type holds 2 collections and an id that is no collection", () => {
  // given
  const model = createTheModel([createTwoMapClass({ fields: [FEED_BY_NAME_FIELD, LABEL_WRITER_BY_FEED_NAME_FIELD, { name: "warehouseId", type: "String" }] })]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report no case when a type marked work holds 2 maps of the implementations of 1 and the same contract", () => {
  // given
  const picker = createAClass("feeds", "LabelWriterResolver", {
    represents: "work",
    fields: [{ name: "labelWriterByCarrierMap", type: "Map<String, LabelWriter>" }, { name: "labelWriterByCountryMap", type: "Map<String, LabelWriter>" }],
    methods: [createALookup("getByCarrier", "LabelWriter", "labelWriterByCarrierMap"), createALookup("getByCountry", "LabelWriter", "labelWriterByCountryMap")],
  });
  const model = createTheModel([picker, ...createTheContract("LabelWriter", ["ParcelLabelWriter", "PalletLabelWriter"])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a type marked work holds a map of the implementations of 1 contract beside a map of data", () => {
  // given
  const model = createTheModel([createTwoMapClass({ represents: "work" }), ...createTheContract("LabelWriter", ["ParcelLabelWriter", "PalletLabelWriter"])]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
});

test("should report a recheck case when a type marked work holds the implementations of 2 different contracts", () => {
  // given
  const model = createTheModel([
    createTwoMapClass({ represents: "work" }),
    ...createTheContract("LabelWriter", ["ParcelLabelWriter", "PalletLabelWriter"]),
    ...createTheContract("ShipmentFeed", ["CarrierShipmentFeed", "WarehouseShipmentFeed"]),
  ]);

  // when
  const defects = findSimplestFormDefects(model);

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection true"]);
});

test("should report a defect when a domain object holds 2 lists and only answers yes or no about their elements", () => {
  // given
  const cart = createAClass("cart", "Cart", {
    represents: "domain object",
    fields: [{ name: "lines", type: "List<CartLine>" }, { name: "coupons", type: "Set<Coupon>" }],
    methods: [
      { visibility: "public", name: "holdsLine", parameters: [{ name: "line", type: "CartLine" }], returns: "boolean", body: "return lines.contains(line);" },
      { visibility: "public", name: "holdsCoupon", parameters: [{ name: "coupon", type: "Coupon" }], returns: "boolean", body: "return coupons.contains(coupon);" },
    ],
  });

  // when
  const defects = findSimplestFormDefects(createTheModel([cart]));

  // then
  assert.deepEqual(listCodes(defects), ["type-holds-only-a-collection false"]);
  assert.match(defects[0].sentence, /^Cart is a created type marked domain object whose fields that are no constant are each a collection of the language, List<CartLine>, Set<Coupon>, and no method computes over their elements/);
});

test("should report no defect when a domain object of 2 collections adds to 1 of them under a rule that reads the other", () => {
  // given
  const applyCoupon = { visibility: "public", name: "applyCoupon", parameters: [{ name: "coupon", type: "Coupon" }], returns: "void", body: "if (lines.size() < coupon.minimumLines()) {\n    throw new CouponNotApplicableException(coupon);\n}\ncoupons.add(coupon);" };
  const cart = createAClass("cart", "Cart", { represents: "domain object", fields: [{ name: "lines", type: "List<CartLine>" }, { name: "coupons", type: "Set<Coupon>" }], methods: [applyCoupon] });

  // when
  const defects = findSimplestFormDefects(createTheModel([cart]));

  // then
  assert.deepEqual(defects, []);
});
