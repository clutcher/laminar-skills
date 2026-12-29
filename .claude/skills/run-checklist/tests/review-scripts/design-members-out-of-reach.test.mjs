import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const ORDERS = "src/main/java/shop/orders";
const ARCHIVE = `${ORDERS}/archive`;

const CLOCK_TEXT = `package shop.orders;

public class OrderClock {
    static final Instant FAR_FUTURE = Instant.parse("9999-12-31T00:00:00Z");
    public static final Instant START = Instant.EPOCH;

    OrderClock(Zone zone) {
    }

    @Deprecated(since = "2")
    Instant findCloseTime(String orderId) {
        return FAR_FUTURE;
    }

    protected Instant findOpenTime() {
        return START;
    }

    public Instant findNow() {
        return START;
    }

    static class Reading {
    }
}
`;

const LEDGER_TEXT = "package shop.orders;\n\nclass OrderLedger {\n    public void close() {\n    }\n}\n";

const STORE_TEXT = "package shop.orders;\n\npublic class OrderStore {\n    public Instant findEnd() {\n        return OrderClock.FAR_FUTURE;\n    }\n}\n";

const writeTheTree = (otherFiles = {}) => {
  const repositoryRoot = createTemporaryFolder("members-out-of-reach-");
  const textOfFileMap = { [`${ORDERS}/OrderClock.java`]: CLOCK_TEXT, [`${ORDERS}/OrderLedger.java`]: LEDGER_TEXT, [`${ORDERS}/OrderStore.java`]: STORE_TEXT, ...otherFiles };
  for (const [file, text] of Object.entries(textOfFileMap)) {
    fs.mkdirSync(path.join(repositoryRoot, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

const createTheModel = ({ folder = ARCHIVE, body = "return null;", theClass = {}, otherClasses = [], otherFolders = [] }) => createDesignModel({
  version: 1,
  folders: [{ path: folder, kind: "created", innerAbstractions: [{ name: "OrderArchive.java", kind: "created" }] }, ...otherFolders],
  classes: [
    { file: `${folder}/OrderArchive.java`, kindWord: "class", name: "OrderArchive", fields: [{ name: "orderClock", type: "OrderClock" }], methods: [{ visibility: "public", name: "findEnd", parameters: [], returns: "Instant", body }], ...theClass },
    ...otherClasses,
  ],
  decisions: {},
});

const listReads = (given, otherFiles) => checkDesignModel(createTheModel(given), writeTheTree(otherFiles)).defects
  .filter(({ code }) => code === "member-out-of-reach").map(({ sentence }) => sentence.split(", and the model")[0]);

test("should report a defect when a planned body reads a package-private constant of another package", () => {
  // given
  const model = createTheModel({ body: "return OrderClock.FAR_FUTURE;" });

  // when
  const defects = checkDesignModel(model, writeTheTree()).defects.filter(({ code }) => code === "member-out-of-reach");

  // then
  assert.deepEqual(defects.map(({ recheck, path: place }) => [Boolean(recheck), place]), [[false, "classes[0].methods[0]"]]);
  assert.match(defects[0].sentence, /^OrderArchive#findEnd reads OrderClock\.FAR_FUTURE, which is package-private in src\/main\/java\/shop\/orders, and the model places OrderArchive in src\/main\/java\/shop\/orders\/archive, another package, so the code cannot compile;/);
});

const CLOSED_READS = Object.freeze([
  ["a method on a field", { body: "return orderClock.findCloseTime(id);" }, "OrderArchive#findEnd reads OrderClock.findCloseTime, which is package-private in src/main/java/shop/orders"],
  ["a method reference", { body: "return ids.map(orderClock::findCloseTime);" }, "OrderArchive#findEnd reads OrderClock.findCloseTime, which is package-private in src/main/java/shop/orders"],
  ["a protected method with no superclass", { body: "OrderClock clock = open(); return clock.findOpenTime();" }, "OrderArchive#findEnd reads OrderClock.findOpenTime, which is protected in src/main/java/shop/orders"],
  ["a constructor", { body: "return new OrderClock(zone).findNow();" }, "OrderArchive#findEnd reads the constructor of OrderClock, which is package-private in src/main/java/shop/orders"],
  ["a nested type", { body: "return OrderClock.Reading.class;" }, "OrderArchive#findEnd reads OrderClock.Reading, which is package-private in src/main/java/shop/orders"],
  ["the value of a constant", { theClass: { fields: [{ name: "END", type: "Instant", value: "OrderClock.FAR_FUTURE" }] } }, "OrderArchive#END reads OrderClock.FAR_FUTURE, which is package-private in src/main/java/shop/orders"],
  ["a type in a signature", { theClass: { fields: [{ name: "ledger", type: "OrderLedger" }] } }, "OrderArchive#ledger reads the type OrderLedger, which is package-private in src/main/java/shop/orders"],
]);

for (const [subject, given, read] of CLOSED_READS) {
  test(`should report the read when a class of another package reads ${subject} that is closed to it`, () => {
    // when
    const reads = listReads(given);

    // then
    assert.deepEqual(reads, [read]);
  });
}

test("should report an unchanged body when the move of its class cuts it off from a constant", () => {
  // given
  const movedStore = {
    otherFolders: [{ path: ARCHIVE, kind: "created", innerAbstractions: [{ name: "OrderStore.java", kind: "moved", oldPath: `${ORDERS}/OrderStore.java` }] }],
    otherClasses: [{ file: `${ARCHIVE}/OrderStore.java`, kindWord: "class", name: "OrderStore", fields: [], methods: [{ visibility: "public", name: "findEnd", parameters: [], returns: "Instant", unchanged: true }] }],
  };

  // when
  const reads = listReads(movedStore);

  // then
  assert.deepEqual(reads, ["OrderStore#findEnd reads OrderClock.FAR_FUTURE, which is package-private in src/main/java/shop/orders"]);
});

const FAR_FUTURE_BODY = "return OrderClock.FAR_FUTURE;";

const createClockInTheModel = fields => ({
  otherFolders: [{ path: ORDERS, kind: "modified", innerAbstractions: [{ name: "OrderClock.java", kind: "modified" }] }],
  otherClasses: [{ file: `${ORDERS}/OrderClock.java`, kindWord: "class", name: "OrderClock", fields, methods: [] }],
});

const OPEN_READS = Object.freeze([
  ["the reader stands in the same package", { folder: ORDERS, body: FAR_FUTURE_BODY }],
  ["the test source set holds the same package", { folder: "src/test/java/shop/orders", body: FAR_FUTURE_BODY }],
  ["the member is public", { body: "return OrderClock.START.plus(orderClock.findNow());" }],
  ["a subclass reads a protected method", { body: "return orderClock.findOpenTime();", theClass: { extends: ["OrderClock"] } }],
  ["the tree declares no such member", { body: "return OrderClock.UNKNOWN_TIME;" }],
  ["the type of the receiver is not known", { body: "var clock = open(); return clock.findCloseTime(id);" }],
  ["the model makes the constant public", { body: FAR_FUTURE_BODY, ...createClockInTheModel([{ name: "FAR_FUTURE", type: "Instant", visibility: "public" }]) }],
]);

for (const [situation, given] of OPEN_READS) {
  test(`should report nothing when ${situation}`, () => {
    // when
    const reads = listReads(given);

    // then
    assert.deepEqual(reads, []);
  });
}

test("should report nothing when a file of the tree imports another type of that name", () => {
  // given
  const otherFiles = { "src/main/java/shop/pay/PayDesk.java": "package shop.pay;\n\nimport vendor.time.OrderClock;\n\npublic class PayDesk {\n}\n" };

  // when
  const reads = listReads({ body: FAR_FUTURE_BODY }, otherFiles);

  // then
  assert.deepEqual(reads, []);
});
