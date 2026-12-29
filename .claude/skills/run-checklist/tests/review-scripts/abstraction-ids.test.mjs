import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "../abstraction-review/abstractionsFixture.mjs";

const { buildAbstractionId, buildAbstractionIdsByRefMap, convertToIdSegment, listSegmentsOfTheInnerAbstractions } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/AbstractionIds.mjs"));

const createDocumentAbstractions = () => [
  { ref: "root", name: "Orders architecture" },
  { ref: "s1", name: "3.2 Orders table", enclosingAbstractionRef: "root" },
  { ref: "s2", name: "Order lifecycle", enclosingAbstractionRef: "root" },
  { ref: "r1", name: "An order counts as closed when every shipment is delivered", enclosingAbstractionRef: "s2" },
];

test("should drop the section number and the markdown marks and lowercase the name when the name becomes a segment", () => {
  // given
  const name = "3.2 **Orders** table";

  // when
  const segment = convertToIdSegment(name);

  // then
  assert.equal(segment, "orders-table");
});

test("should keep the number when it is a part of the name and no number of a list or a heading", () => {
  // given
  const names = ["30 days", "7 days", "2FA settings", "3D Secure", "2.5 hours", "1.0", "200", "5xx", "30-day trial", "2024 roadmap"];

  // when
  const segments = names.map(convertToIdSegment);

  // then
  assert.deepEqual(segments, ["30-days", "7-days", "2fa-settings", "3d-secure", "2-5-hours", "1-0", "200", "5xx", "30-day-trial", "2024-roadmap"]);
});

test("should drop the number of a list or a heading when a dot, a bracket or a second number marks it", () => {
  // given
  const names = ["3. Orders", "3.2. orders", "3) Orders", "3.2 Orders", "**3.2 Orders**", "_3. Orders_"];

  // when
  const segments = names.map(convertToIdSegment);

  // then
  assert.deepEqual(segments, names.map(() => "orders"));
});

test("should turn an underscore inside a name into a hyphen and drop the underscores around a word when the name becomes a segment", () => {
  // given
  const names = ["gift_card_balances", "_Orders_ table", "_3.2 Orders_"];

  // when
  const segments = names.map(convertToIdSegment);

  // then
  assert.deepEqual(segments, ["gift-card-balances", "orders-table", "orders"]);
});

test("should keep the text of a link and the letters of any language when the name becomes a segment", () => {
  // given
  const linkName = "[Order Service](order-service.md) / Prüfung";

  // when
  const segment = convertToIdSegment(linkName);

  // then
  assert.equal(segment, "order-service-prüfung");
});

test("should turn each other run of characters into 1 hyphen and trim the hyphens at both ends", () => {
  // given
  const name = "  AD-1 — Each service writes only its own tables! ";

  // when
  const segment = convertToIdSegment(name);

  // then
  assert.equal(segment, "ad-1-each-service-writes-only-its-own-tables");
});

test("should give generic-abstraction when the name leaves nothing", () => {
  // given
  const emptyName = "";
  const marksOnlyName = "3.1 ***";

  // when
  const emptySegment = convertToIdSegment(emptyName);
  const marksOnlySegment = convertToIdSegment(marksOnlyName);

  // then
  assert.equal(emptySegment, "generic-abstraction");
  assert.equal(marksOnlySegment, "generic-abstraction");
});

test("should cut a long segment at a hyphen within 80 characters", () => {
  // given
  const name = "A service reads the data of another service only through the operations of that service";

  // when
  const segment = convertToIdSegment(name);

  // then
  assert.equal(segment, "a-service-reads-the-data-of-another-service-only-through-the-operations-of-that");
  assert.ok(segment.length <= 80);
});

test("should build the document root as document slash and a path with the tree and the segments", () => {
  // given
  const segments = ["order-lifecycle", "an-order-counts-as-closed-when-every-shipment-is-delivered"];

  // when
  const rootId = buildAbstractionId("document", []);
  const ruleId = buildAbstractionId("document", segments);
  const designId = buildAbstractionId("design", ["order-service", "order", "discount-value"]);

  // then
  assert.equal(rootId, "document:/");
  assert.equal(ruleId, "document:/order-lifecycle/an-order-counts-as-closed-when-every-shipment-is-delivered");
  assert.equal(designId, "design:/order-service/order/discount-value");
});

test("should give the same ids when 1 document is read twice", () => {
  // given
  const firstRead = createDocumentAbstractions();
  const secondRead = createDocumentAbstractions();

  // when
  const firstIds = buildAbstractionIdsByRefMap("document", firstRead);
  const secondIds = buildAbstractionIdsByRefMap("document", secondRead);

  // then
  assert.deepEqual([...firstIds.entries()], [...secondIds.entries()]);
  assert.equal(firstIds.get("root"), "document:/");
  assert.equal(firstIds.get("s1"), "document:/orders-table");
  assert.equal(firstIds.get("r1"), "document:/order-lifecycle/an-order-counts-as-closed-when-every-shipment-is-delivered");
});

test("should give an empty name in an enclosing abstraction the segment generic-abstraction in each read", () => {
  // given
  const abstractions = [
    { ref: "root", name: "Orders architecture" },
    { ref: "a", name: "", enclosingAbstractionRef: "root" },
    { ref: "b", name: "***", enclosingAbstractionRef: "root" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("document", abstractions);
  const secondIds = buildAbstractionIdsByRefMap("document", abstractions);

  // then
  assert.equal(ids.get("a"), "document:/generic-abstraction");
  assert.equal(ids.get("b"), "document:/generic-abstraction~2");
  assert.deepEqual([...ids.entries()], [...secondIds.entries()]);
});

test("should give the untitled root of text from the request the id document slash", () => {
  // given
  const abstractions = [
    { ref: "root", name: "" },
    { ref: "s1", name: "Shipping", enclosingAbstractionRef: "root" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("document", abstractions);

  // then
  assert.equal(ids.get("root"), "document:/");
  assert.equal(ids.get("s1"), "document:/shipping");
});

test("should give a rule with no owner 1 id under each section that states it", () => {
  // given
  const abstractions = [
    ...createDocumentAbstractions(),
    { ref: "s3", name: "Shipping", enclosingAbstractionRef: "root" },
    { ref: "r2", name: "An order counts as closed when every shipment is delivered", enclosingAbstractionRef: "s3" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("document", abstractions);

  // then
  assert.equal(ids.get("r2"), "document:/shipping/an-order-counts-as-closed-when-every-shipment-is-delivered");
  assert.notEqual(ids.get("r1"), ids.get("r2"));
});

test("should give the suffix ~2 to the second of 2 namesakes in 1 enclosing abstraction in the order of the source", () => {
  // given
  const abstractions = [
    { ref: "p", name: "Order Service" },
    { ref: "a", name: "Place order", enclosingAbstractionRef: "p" },
    { ref: "b", name: "Place Order", enclosingAbstractionRef: "p" },
    { ref: "c", name: "Cancel order", enclosingAbstractionRef: "p" },
    { ref: "d", name: "place order", enclosingAbstractionRef: "p" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("design", abstractions);

  // then
  assert.equal(ids.get("a"), "design:/order-service/place-order");
  assert.equal(ids.get("b"), "design:/order-service/place-order~2");
  assert.equal(ids.get("c"), "design:/order-service/cancel-order");
  assert.equal(ids.get("d"), "design:/order-service/place-order~3");
});

test("should keep the namesake segment in the ids of its inner abstractions", () => {
  // given
  const abstractions = [
    { ref: "a", name: "Order Service" },
    { ref: "b", name: "Order Service" },
    { ref: "b1", name: "Place order", enclosingAbstractionRef: "b" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("design", abstractions);

  // then
  assert.equal(ids.get("b"), "design:/order-service~2");
  assert.equal(ids.get("b1"), "design:/order-service~2/place-order");
});

test("should not give a suffix to the same name in 2 enclosing abstractions", () => {
  // given
  const abstractions = [
    { ref: "p1", name: "Order Service" },
    { ref: "p2", name: "Delivery Service" },
    { ref: "a", name: "Cancel", enclosingAbstractionRef: "p1" },
    { ref: "b", name: "Cancel", enclosingAbstractionRef: "p2" },
  ];

  // when
  const ids = buildAbstractionIdsByRefMap("design", abstractions);

  // then
  assert.equal(ids.get("a"), "design:/order-service/cancel");
  assert.equal(ids.get("b"), "design:/delivery-service/cancel");
});

test("should list the segments of the inner abstractions with the suffix on each namesake after the first", () => {
  // given
  const innerAbstractions = [{ name: "Orders" }, { name: "orders" }];

  // when
  const segments = listSegmentsOfTheInnerAbstractions(innerAbstractions);

  // then
  assert.deepEqual(segments, ["orders", "orders~2"]);
});
