import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createRelation, createText } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings, separateNamedOnlyThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));

const { DeclaredForm } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "reading/Reading.mjs"));

const HEADINGS = [createHeading("document:/", "Cheese shop", 1), createHeading("document:/services", "Services", 3, "document:/")];

const listThingsBesideTheHeadings = things => things.filter(thing => !thing.isHeading);

const createStatusColumnsReading = () =>
  createReading(ReadingOrigin.BLOCK, [
    createAbstraction("orders", "orders", 5),
    createAbstraction("orders.status", "status", 6, { enclosingKey: "orders" }),
    createAbstraction("parcels", "parcels", 8),
    createAbstraction("parcels.status", "status", 9, { enclosingKey: "parcels" }),
  ]);

test("should join names with an equal key into 1 thing with the first spelling and every place", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "order service", 12, { internals: createText("The order service packs.", 12) })]),
    createReading(ReadingOrigin.BLOCK, [createAbstraction("o", "OrderService", 7)]),
  ];

  // when
  const things = listThingsBesideTheHeadings(joinThings(readings, HEADINGS).things);

  // then
  assert.deepEqual(things.map(thing => [thing.name, thing.places.map(place => place.fromLine)]), [["OrderService", [7, 12]]]);
});

test("should keep 2 things apart when their keys differ by a word", () => {
  // given
  const readings = [createReading(ReadingOrigin.BLOCK, [createAbstraction("a", "Order service", 7), createAbstraction("b", "Orders service", 8)])];

  // when
  const things = listThingsBesideTheHeadings(joinThings(readings, HEADINGS).things);

  // then
  assert.deepEqual(things.map(thing => thing.name), ["Order service", "Orders service"]);
});

test("should keep the column status of 2 tables as 2 things", () => {
  // given
  const readings = [createStatusColumnsReading()];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  const columns = things.filter(thing => thing.name === "status");
  const tableNames = columns.map(column => things.find(thing => thing.ref === column.statedEnclosingRef).name);
  assert.deepEqual(tableNames, ["orders", "parcels"]);
});

test("should join a mention to the column whose table the sentence names and list the mention that names none", () => {
  // given
  const readings = [
    createStatusColumnsReading(),
    createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "status", 12, { internals: createText("The status of parcels turns to sent.", 12) })]),
    createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "status", 14, { internals: createText("The status turns to paid.", 14) })]),
  ];

  // when
  const { things, unclearMentions } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.filter(thing => thing.name === "status").map(thing => thing.places.map(place => place.fromLine)), [[6], [9, 12]]);
  assert.deepEqual(unclearMentions.map(mention => [mention.name.place.fromLine, mention.candidateRefs.length]), [[14, 2]]);
});

test("should join every mention of a parameter to the endpoint that its sentence names", () => {
  // given
  const createParameterMention = (line, sentence) => createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "ids", line, { internals: createText(sentence, line) })]);
  const readings = [
    createReading(ReadingOrigin.BLOCK, [
      createAbstraction("repairs", "GET /repairs", 5),
      createAbstraction("repairs.ids", "ids", 6, { enclosingKey: "repairs", joinsOnlyInItsOwner: true }),
      createAbstraction("bookings", "GET /bookings", 8),
      createAbstraction("bookings.ids", "ids", 9, { enclosingKey: "bookings", joinsOnlyInItsOwner: true }),
    ]),
    createParameterMention(12, "The app sends the ids to GET /repairs."),
    createParameterMention(14, "GET /repairs takes 100 ids at most."),
    createParameterMention(16, "The wall screen sends the ids to GET /bookings."),
  ];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.filter(thing => thing.name === "ids").map(thing => thing.places.map(place => place.fromLine)), [[6, 12, 14], [9, 16]]);
});

test("should join under the enclosing abstraction of the formal block when only a sentence states another", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.BLOCK, [createAbstraction("s", "Shop", 5), createAbstraction("c", "Cart", 6, { enclosingKey: "s" })]),
    createReading(ReadingOrigin.SENTENCE, [createAbstraction("w", "Warehouse", 12), createAbstraction("c", "Cart", 12, { enclosingKey: "w" })]),
  ];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  const carts = things.filter(thing => thing.name === "Cart");
  assert.deepEqual(carts.map(cart => [cart.statedEnclosingRef === things.find(thing => thing.name === "Shop").ref, cart.alsoSaidToStandIn]), [[true, ["Warehouse"]]]);
});

test("should make a thing that equals the whole name of 1 heading that heading", () => {
  // given
  const readings = [createReading(ReadingOrigin.LIST, [createAbstraction("i1", "services", 8, { visiblePart: createText("the parts of the shop", 8) })])];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(things.map(thing => [thing.ref, thing.name, thing.visiblePart?.text]), [
    ["document:/", "Cheese shop", undefined],
    ["document:/services", "Services", "the parts of the shop"],
  ]);
});

test("should set apart a name of a sentence that has no statement and no relation", () => {
  // given
  const readings = [
    createReading(
      ReadingOrigin.SENTENCE,
      [createAbstraction("n1", "carrier", 12), createAbstraction("n2", "parcel job", 12), createAbstraction("n3", "order status", 12)],
      [createRelation("writes", "n2", "n3", "The parcel job writes the order status.", 12)],
    ),
  ];
  const { things } = joinThings(readings, HEADINGS);
  const relations = [{ fromRef: things.find(thing => thing.name === "parcel job").ref, toRef: things.find(thing => thing.name === "order status").ref }];

  // when
  const separated = separateNamedOnlyThings(things, relations);

  // then
  assert.deepEqual(separated.namedOnly.map(named => named.name), ["carrier"]);
  assert.deepEqual(listThingsBesideTheHeadings(separated.things).map(thing => thing.name), ["parcel job", "order status"]);
});

test("should give the thing of a name the place of a mention of the name", () => {
  // given
  const readings = [createReading(ReadingOrigin.BLOCK, [createAbstraction("c", "Cart", 5)], [], { mentions: [createText("cart", 12)] })];

  // when
  const things = listThingsBesideTheHeadings(joinThings(readings, HEADINGS).things);

  // then
  assert.deepEqual(things.map(thing => [thing.name, thing.places.map(place => place.fromLine)]), [["Cart", [5, 12]]]);
});

test("should return the same things on every run", () => {
  // given
  const readings = [createStatusColumnsReading()];

  // when
  const firstRun = joinThings(readings, HEADINGS);
  const secondRun = joinThings(readings, HEADINGS);

  // then
  assert.deepEqual(secondRun, firstRun);
});

test("should keep the box of a formal block and print the nested list item that says another one", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.LIST, [createAbstraction("p", "Profile", 5), createAbstraction("h", "Point history", 6, { enclosingKey: "p" })]),
    createReading(ReadingOrigin.BLOCK, [createAbstraction("l", "Ledger", 7), createAbstraction("h", "Point history", 8, { enclosingKey: "l" })]),
  ];

  // when
  const { things } = joinThings(readings, HEADINGS);

  // then
  const histories = things.filter(thing => thing.name === "Point history");
  assert.deepEqual(histories.map(history => history.alsoSaidToStandIn), [["Profile"]]);
});

const createBerthReadings = () => [
  createReading(ReadingOrigin.BLOCK, [
    createAbstraction("Berth", "Berth", 5, { declaredForm: DeclaredForm.TYPE_OF_A_SCHEMA }),
    createAbstraction("Berth.fee", "fee", 6, { enclosingKey: "Berth" }),
  ]),
  createReading(ReadingOrigin.BLOCK, [
    createAbstraction("berth", "berth", 9, { declaredForm: DeclaredForm.TABLE_OF_A_DATABASE }),
    createAbstraction("berth.fee", "fee", 10, { enclosingKey: "berth" }),
    createAbstraction("berth.length", "length", 11, { enclosingKey: "berth" }),
  ]),
];

test("should keep a type of a schema and a table of a database with 1 name as 2 things, each with its own fields", () => {
  // when
  const { things } = joinThings(createBerthReadings(), HEADINGS);

  // then
  const listFieldLines = line => {
    const { ref } = things.find(thing => thing.places[0].fromLine === line);
    return things.filter(thing => thing.statedEnclosingRef === ref).map(({ name, places }) => [name, places.map(place => place.fromLine)]);
  };
  assert.deepEqual(listFieldLines(5), [["fee", [6]]]);
  assert.deepEqual(listFieldLines(9), [["fee", [10]], ["length", [11]]]);
});

test("should join 2 tables of a database with 1 name", () => {
  // given
  const createTableReading = line => createReading(ReadingOrigin.BLOCK, [createAbstraction("berth", "berth", line, { declaredForm: DeclaredForm.TABLE_OF_A_DATABASE })]);

  // when
  const { things } = joinThings([createTableReading(5), createTableReading(9)], HEADINGS);

  // then
  assert.deepEqual(listThingsBesideTheHeadings(things).map(({ places }) => places.map(place => place.fromLine)), [[5, 9]]);
});

const HOTEL_HEADINGS = [createHeading("document:/", "Hotel", 1), createHeading("document:/input", "Input", 2, "document:/"), createHeading("document:/front-desk", "Front desk", 7, "document:/")];

const createPhoneFieldReading = () =>
  createReading(ReadingOrigin.BLOCK, [
    createAbstraction("Booking", "BookingInput", 4, { declaredForm: DeclaredForm.TYPE_OF_A_SCHEMA }),
    createAbstraction("Booking.phone", "phone", 5, { enclosingKey: "Booking" }),
  ]);

const listLinesOfThePhones = things => things.filter(thing => thing.name.toLowerCase() === "phone").map(thing => thing.places.map(place => place.fromLine));

test("should keep a list item apart from a field of a schema that stands under another heading", () => {
  // given
  const item = createReading(ReadingOrigin.LIST, [createAbstraction("item-9", "Phone", 9, { isARowOrItem: true })]);

  // when
  const { things } = joinThings([createPhoneFieldReading(), item], HOTEL_HEADINGS);

  // then
  assert.deepEqual(listLinesOfThePhones(things), [[5], [9]]);
});

test("should join a sentence to a field of a schema when it names the type of the field", () => {
  // given
  const sentence = createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "phone", 9, { internals: createText("The phone of BookingInput is optional.", 9) })]);

  // when
  const { things } = joinThings([createPhoneFieldReading(), sentence], HOTEL_HEADINGS);

  // then
  assert.deepEqual(listLinesOfThePhones(things), [[5, 9]]);
});

test("should keep a sentence apart from a field of a schema when it names no type of the field", () => {
  // given
  const sentence = createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "phone", 9, { internals: createText("The phone at the desk rings.", 9) })]);

  // when
  const { things } = joinThings([createPhoneFieldReading(), sentence], HOTEL_HEADINGS);

  // then
  assert.deepEqual(listLinesOfThePhones(things), [[5], [9]]);
});

test("should join a mention to a field of a schema when the sentence of the mention names the type of the field", () => {
  // given
  const mention = createReading(ReadingOrigin.SENTENCE, [createAbstraction("n1", "phone", 9, { mentioningSentences: ["BookingInput takes a phone."] })]);

  // when
  const { things } = joinThings([createPhoneFieldReading(), mention], HOTEL_HEADINGS);

  // then
  assert.deepEqual(listLinesOfThePhones(things), [[5, 9]]);
});
