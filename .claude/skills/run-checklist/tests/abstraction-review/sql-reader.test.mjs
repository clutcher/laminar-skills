import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { SQL_READER } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/schemas/SqlReader.mjs"));

const readSql = lines => SQL_READER.readBlock({ formWord: "sql", lines, firstLine: 1 });

const createText = (text, fromLine, toLine = fromLine) => ({ text, fromLine, toLine });

const findAbstraction = (reading, key) => reading.abstractions.find(abstraction => abstraction.key === key);

test("should make an abstraction of a table and drop the schema name", () => {
  // when
  const reading = readSql(['CREATE TABLE IF NOT EXISTS shop."orders" (', "  id INT", ");"]);

  // then
  assert.deepEqual(findAbstraction(reading, "orders"), {
    key: "orders",
    name: createText("orders", 1),
    sourceWord: createText("TABLE", 1),
    limits: [],
    declaredForm: "table of a database",
    reason: "table of a SQL block",
  });
  assert.deepEqual(reading.unread, []);
});

test("should take the line of a column without its comment as limit and the comment as internals", () => {
  // when
  const reading = readSql(["CREATE TABLE orders (", "  status VARCHAR(20) NOT NULL, -- set by the shop", "  total INT", ");"]);

  // then
  assert.deepEqual(findAbstraction(reading, "orders.status"), {
    key: "orders.status",
    enclosingKey: "orders",
    name: createText("status", 2),
    internals: createText("set by the shop", 2),
    limits: [{ ...createText("status VARCHAR(20) NOT NULL", 2), isTheTypeOfAField: true }],
    isAFieldOfStoredData: true,
    reason: "column of a SQL table",
  });
  assert.deepEqual(reading.unread, []);
});

test("should make the table depend on the table that a foreign key names", () => {
  // when
  const reading = readSql(["CREATE TABLE lines (", "  order_id INT REFERENCES orders(id),", "  cheese_id INT,", "  FOREIGN KEY (cheese_id) REFERENCES cheeses(id)", ");"]);

  // then
  assert.deepEqual(reading.relations, [
    { relation: "depends", fromKey: "lines", toKey: "orders", text: createText("order_id INT REFERENCES orders(id)", 2) },
    { relation: "depends", fromKey: "lines", toKey: "cheeses", text: createText("FOREIGN KEY (cheese_id) REFERENCES cheeses(id)", 4) },
  ]);
  assert.deepEqual(findAbstraction(reading, "orders").name, createText("orders", 2));
  assert.deepEqual(reading.unread, []);
});

test("should give a check to the column that it names and else to the table", () => {
  // when
  const reading = readSql(["CREATE TABLE orders (", "  total INT,", "  paid INT,", "  CHECK (total > 0),", "  CHECK (paid <= total)", ");"]);

  // then
  assert.deepEqual(findAbstraction(reading, "orders.total").limits, [{ ...createText("total INT", 2), isTheTypeOfAField: true }, createText("CHECK (total > 0)", 4)]);
  assert.deepEqual(findAbstraction(reading, "orders").limits, [createText("CHECK (paid <= total)", 5)]);
  assert.deepEqual(reading.unread, []);
});

test("should make a column of the table that ALTER TABLE adds one to", () => {
  // when
  const reading = readSql(["ALTER TABLE orders ADD COLUMN note TEXT;"]);

  // then
  assert.equal(findAbstraction(reading, "orders.note").enclosingKey, "orders");
  assert.equal(findAbstraction(reading, "orders.note").reason, "column that ALTER TABLE adds");
  assert.deepEqual(reading.unread, []);
});

test("should make an abstraction of a view and list its select as not read", () => {
  // when
  const reading = readSql(["CREATE VIEW open_orders AS", "SELECT * FROM orders;"]);

  // then
  assert.deepEqual(findAbstraction(reading, "open_orders").sourceWord, createText("VIEW", 1));
  assert.deepEqual(reading.unread, [{ fromLine: 2, toLine: 2, reason: "the select of a view is not read" }]);
});

for (const statement of ["SELECT * FROM orders;", "INSERT INTO orders VALUES (1);", "CREATE INDEX by_total ON orders (total);", "CREATE PROCEDURE close_day() AS $$ DELETE FROM carts; $$;"]) {
  test(`should list the statement as not read when it is ${statement.split(" ").slice(0, 2).join(" ")}`, () => {
    // when
    const reading = readSql([statement]);

    // then
    assert.deepEqual(reading, { abstractions: [], relations: [], unread: [{ fromLine: 1, toLine: 1, reason: "the statement is not read" }] });
  });
}

test("should lose no line of a block where a bracket does not close", () => {
  // when
  const reading = readSql(["CREATE TABLE orders (", "  id INT,", "  total INT"]);

  // then
  assert.deepEqual(reading, { abstractions: [], relations: [], unread: [{ fromLine: 1, toLine: 3, reason: "the brackets or quotes of the statement do not close" }] });
});

test("should keep 2 tables apart when their names differ only in the schema", () => {
  // when
  const reading = readSql([
    "-- Orders of the shop, kept 30 days",
    'CREATE TABLE IF NOT EXISTS shop."orders" (',
    "  id BIGSERIAL PRIMARY KEY,",
    "  status VARCHAR(20) NOT NULL DEFAULT 'open', -- set by the shop, never by mail",
    "  -- in cents",
    "  total INT CHECK (total > 0),",
    "  customer_id BIGINT REFERENCES shop.customers(id),",
    "  CONSTRAINT one_open UNIQUE (customer_id, status),",
    "  CONSTRAINT total_max CHECK (total < 100000)",
    ") PARTITION BY RANGE (id);",
    "CREATE TABLE archive.orders (",
    "  id BIGINT,",
    "  archived_at TIMESTAMPTZ",
    ");",
    "CREATE INDEX by_status ON shop.orders (status) WHERE status = 'open';",
    "COMMENT ON COLUMN shop.orders.status IS 'set by the shop';",
    "ALTER TABLE shop.orders ADD COLUMN note TEXT, ADD CONSTRAINT note_size CHECK (length(note) < 200);",
  ]);

  // then
  assert.deepEqual(reading.abstractions.map(({ key }) => key), [
    "shop.orders",
    "shop.orders.id",
    "shop.orders.status",
    "shop.orders.total",
    "shop.orders.customer_id",
    "shop.orders.note",
    "customers",
    "archive.orders",
    "archive.orders.id",
    "archive.orders.archived_at",
  ]);
  assert.deepEqual(findAbstraction(reading, "shop.orders").name, createText('shop."orders"', 2));
  assert.deepEqual(findAbstraction(reading, "archive.orders").name, createText("archive.orders", 11));
  assert.deepEqual(reading.unread.map(({ fromLine, reason }) => `${fromLine} ${reason}`), [
    "1 a comment of no column is not read",
    "5 a comment of no column is not read",
    "10 the options of a table are not read",
    "15 the statement is not read",
    "16 the statement is not read",
  ]);
});

test("should not choose a table when a name with no schema fits tables of 2 schemas", () => {
  // when
  const reading = readSql(["CREATE TABLE shop.orders (id INT);", "CREATE TABLE archive.orders (id INT);", "CREATE TABLE lines (order_id INT REFERENCES orders(id));", "ALTER TABLE orders ADD note TEXT;"]);

  // then
  assert.deepEqual(reading.relations, []);
  assert.equal(findAbstraction(reading, "orders"), undefined);
  assert.deepEqual(reading.unread.map(({ fromLine, reason }) => `${fromLine} ${reason}`), ["3 the name fits tables of 2 schemas", "4 the name fits tables of 2 schemas"]);
});

test("should read each column of a list and no partition when an Oracle statement adds them", () => {
  // when
  const reading = readSql([
    'CREATE TABLE "Order Lines" (',
    "  order_id NUMBER(19) NOT NULL,",
    "  line_no  NUMBER(5),",
    "  CONSTRAINT pk_lines PRIMARY KEY (order_id, line_no),",
    "  CONSTRAINT fk_order FOREIGN KEY (order_id) REFERENCES orders (id)",
    ") TABLESPACE shop_data;",
    "/",
    "ALTER TABLE orders ADD (gift NUMBER(1) DEFAULT 0, note VARCHAR2(200));",
    "ALTER TABLE orders ADD PARTITION p2027 VALUES LESS THAN (TO_DATE('2027-01-01', 'YYYY-MM-DD'));",
  ]);

  // then
  assert.deepEqual(reading.abstractions.map(({ name }) => name.text), ["Order Lines", "order_id", "line_no", "orders", "gift", "note"]);
  assert.deepEqual(findAbstraction(reading, "orders.gift").limits, [createText("gift NUMBER(1) DEFAULT 0", 8)]);
  assert.deepEqual(reading.unread.map(({ fromLine }) => fromLine), [6, 9]);
});

test("should keep a comment behind the head or the closing bracket of a table on the table", () => {
  // when
  const reading = readSql(["CREATE TABLE parcels ( -- sent by a courier", "  id INT -- as sent", "); -- kept 30 days", "CREATE TABLE totals (count INT); -- 1 for each courier"]);

  // then
  assert.deepEqual(findAbstraction(reading, "parcels").furtherStatements, [createText("sent by a courier", 1), createText("kept 30 days", 3)]);
  assert.deepEqual(findAbstraction(reading, "parcels.id").internals, createText("as sent", 2));
  assert.deepEqual(findAbstraction(reading, "totals").furtherStatements, [createText("1 for each courier", 4)]);
  assert.equal(findAbstraction(reading, "totals.count").internals, undefined);
  assert.deepEqual(reading.unread, []);
});

for (const [condition, column, expectedMark] of [
  ["only its type and its key", "berth_id INT NOT NULL PRIMARY KEY", true],
  ["a default value", "fee INT DEFAULT 9", undefined],
  ["a check", "fee INT CHECK (fee > 0)", undefined],
  ["a comment", "fee INT COMMENT 'paid at noon'", undefined],
]) {
  test(`should ${expectedMark ? "" : "not "}mark the line of a column as the type of a field when it states ${condition}`, () => {
    // when
    const reading = readSql(["CREATE TABLE berths (", `  ${column}`, ");"]);

    // then
    const [limit] = reading.abstractions.find(({ enclosingKey }) => enclosingKey === "berths").limits;
    assert.equal(limit.isTheTypeOfAField, expectedMark);
  });
}
