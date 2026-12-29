import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createRelation, createText } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings, separateNamedOnlyThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { joinRelations } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/RelationJoin.mjs"));
const { setEnclosingAbstractions } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/EnclosingAbstractions.mjs"));
const { listPossiblePairs } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/PossiblePairs.mjs"));
const { formatFound } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "found/FoundText.mjs"));

const HEADINGS = [
  createHeading("document:/", "Delivery of toy orders", 1),
  createHeading("document:/services", "Services", 5, "document:/"),
  createHeading("document:/sending-a-parcel", "Sending a parcel", 13, "document:/"),
];

const CHECKOUT_RULE = "The checkout service works out free delivery above 50 euros.";

const ORDER_RULE = "the order service works out free delivery above 50 euros again and prints it";

const NOT_READ = [{ fromLine: 29, toLine: 29, form: "picture packing-table.png", reason: "no reader for pictures yet" }];

const createRow = (key, name, line, column) => createAbstraction(key, name, line, { reason: column });

const createTableReading = () =>
  createReading(
    ReadingOrigin.TABLE,
    [
      createRow("checkout", "Checkout service", 9, "table: the column Service holds names"),
      createRow("cart", "cart", 9, "table: the column Owns names what the row owns"),
      createRow("order", "Order service", 10, "table"),
      createRow("status", "order status", 10, "table: the column Owns"),
      createRow("job", "Parcel job", 11, "table"),
      createRow("number", "parcel number", 11, "table: the column Owns"),
    ].map(row => (row.key === "cart" ? { ...row, visiblePart: createText("the cart until it is paid", 9) } : row)),
    [
      createRelation("owns", "checkout", "cart", "the cart until it is paid", 9),
      createRelation("owns", "order", "status", "the order status", 10),
      createRelation("owns", "job", "number", "the parcel number", 11),
    ],
  );

const createListReading = () =>
  createReading(ReadingOrigin.LIST, [
    createAbstraction("pick", "Pick list", 15, { visiblePart: createText("the toys of 1 order, printed for the packing table", 15), reason: "list: the bold words are names" }),
    createAbstraction("invoice", "Invoice", 16, { reason: "list: the bold words are names" }),
  ]);

const createRule = (key, rule, line, enclosingKey, decider) =>
  createAbstraction(key, rule, line, { enclosingKey, decision: createText(rule, line), reason: `rules question: decides, by ${decider}` });

const createSentenceReading = () =>
  createReading(
    ReadingOrigin.SENTENCE,
    [
      createAbstraction("checkout", "checkout service", 3),
      createRule("checkout-rule", CHECKOUT_RULE, 3, "checkout", "checkout service"),
      createAbstraction("order-16", "order service", 16),
      createRule("order-rule", ORDER_RULE, 16, "order-16", "Order service"),
      createAbstraction("order", "order service", 18),
      createAbstraction("status", "order status", 18),
      createAbstraction("job", "parcel job", 18),
      createAbstraction("carrier", "carrier", 18),
      createAbstraction("address", "address", 24),
      createAbstraction("orders", "orders service", 27, { internals: createText("The orders service mails the invoice to the customer.", 27), reason: "names question" }),
      createAbstraction("customer", "customer", 27),
    ],
    [
      createRelation("writes", "order", "status", "The order service writes the order status.", 18),
      createRelation("writes", "job", "status", "When the carrier takes the parcel, the parcel job also writes the order status.", 18),
    ],
  );

const createDiagramReading = () =>
  createReading(
    ReadingOrigin.BLOCK,
    [createAbstraction("O", "Order service", 22), createAbstraction("J", "Parcel job", 23)],
    [createRelation("calls", "J", "O", "ask for the address", 24)],
    { form: "sequence diagram" },
  );

function formatFoundOfTheReadings(readings) {
  const joined = joinThings(readings, HEADINGS);
  const { relations } = joinRelations(readings, joined.things, HEADINGS);
  const { things, namedOnly } = separateNamedOnlyThings(joined.things, relations);
  const enclosedThings = setEnclosingAbstractions(things, HEADINGS, relations);
  return formatFound({
    things: enclosedThings,
    relations,
    checkingTexts: joined.checkingTexts,
    possiblePairs: listPossiblePairs(enclosedThings, relations),
    unclearMentions: joined.unclearMentions,
    namedOnly,
    notRead: NOT_READ,
  });
}

const WORKED_EXAMPLE = `FOUND: 14 abstractions, 6 relations

Delivery of toy orders                                line 1   heading
├─ Services                                           line 5   heading
│  ├─ checkout service                                line 3   table: the column Service holds names; also line 9
│  │  ├─ cart                                         line 9   table: the column Owns names what the row owns
│  │  │    is for: "the cart until it is paid"
│  │  └─ RULE "The checkout service works out free
│  │     delivery above 50 euros."                    line 3   rules question: decides, by checkout service
│  ├─ Order service                                   line 10  table; also lines 16, 18, 22
│  │  ├─ order status                                 line 10  table: the column Owns; also line 18
│  │  └─ RULE "the order service works out free
│  │     delivery above 50 euros again and prints it" line 16  rules question: decides, by Order service
│  └─ Parcel job                                      line 11  table; also lines 18, 23
│     └─ parcel number                                line 11  table: the column Owns
└─ Sending a parcel                                   line 13  heading
   ├─ Pick list                                       line 15  list: the bold words are names
   │    is for: "the toys of 1 order, printed for the packing table"
   ├─ Invoice                                         line 16  list: the bold words are names
   │    nothing said of what it is for
   └─ orders service                                  line 27  names question
        does: "The orders service mails the invoice to the customer."

RELATIONS
checkout service  owns    cart            line 9   "the cart until it is paid"
Order service     owns    order status    line 10  "the order status"
Parcel job        owns    parcel number   line 11  "the parcel number"
Order service     writes  order status    line 18  "The order service writes the order status."
Parcel job        writes  order status    line 18  "When the carrier takes the parcel, the parcel job also writes the order status."
Parcel job        calls   Order service   line 24  "ask for the address" (sequence diagram)

MAY BE 1 THING, NOT JOINED
Order service (line 10) and orders service (line 27): they differ only by a plural

NOT READ
line 29  picture packing-table.png: no reader for pictures yet

NAMED, BUT NOTHING SAID OF THEM
carrier (line 18), address (line 24), customer (line 27)
`;

test("should print the tree, the relations, the pair, the unread and the bare names of the worked example", () => {
  // given
  const readings = [createTableReading(), createListReading(), createSentenceReading(), createDiagramReading()];

  // when
  const found = formatFoundOfTheReadings(readings);

  // then
  assert.equal(found, WORKED_EXAMPLE);
});

test("should print that nothing is unread when every line was read", () => {
  // given
  const found = { things: [], relations: [], checkingTexts: [], possiblePairs: [], unclearMentions: [], namedOnly: [], notRead: [] };

  // when
  const text = formatFound(found);

  // then
  assert.equal(text, "FOUND: 0 abstractions, 0 relations\n\nNOT READ\nnothing\n");
});
