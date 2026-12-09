import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const fixture = name => path.join(here, "fixtures", `${name}.diff`);

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const NOTIFICATION = "shop/src/main/java/com/example/shop/notification/NotificationService.java";
const PERMISSION_TEST = "shop/src/test/java/com/example/shop/notification/EmailPermissionServiceTest.java";
const POSTPROCESSOR = "shop/src/main/java/com/example/shop/order/PlaceOrderPostprocessor.java";

const extractedFrom = name => {
  const step = new WalkedExtract(ChangeReader.createFromPatch(fixture(name), null, []));
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-review-test-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const flatten = abstractions => abstractions.flatMap(abstraction => [abstraction, ...flatten(abstraction.children)]);

const referencesOf = (extracted, displayName) => {
  const reviewAbstraction = flatten(extracted.abstractions).find(abstraction => abstraction.displayName === displayName);
  return (reviewAbstraction.slice.sections.find(section => section.section === "references") || { lines: [] }).lines;
};

test("should show the head of the calling method and the field its call line reads when a patch adds a call to the reviewed method", () => {
  // given
  const extracted = extractedFrom("permission-extracted-from-a-notification");

  // when
  const references = referencesOf(extracted, "EmailPermissionService#canSend");

  // then
  assert.ok(references.includes(`${NOTIFICATION}:14: public boolean notifyUser(long userId, String message) {`));
  assert.ok(references.includes(`${NOTIFICATION}:10: private final UserRepository userRepository;`));
  assert.ok(references.indexOf(`${NOTIFICATION}:14: public boolean notifyUser(long userId, String message) {`) < references.indexOf(`${NOTIFICATION}:16: if (!emailPermissionService.canSend(user)) {`));
});

test("should show the test class that holds a call of the reviewed method when a patch adds the test", () => {
  // given
  const extracted = extractedFrom("permission-extracted-from-a-notification");

  // when
  const references = referencesOf(extracted, "EmailPermissionService#canSend");

  // then
  assert.ok(references.includes(`${PERMISSION_TEST}:9: class EmailPermissionServiceTest {`));
  assert.ok(references.includes(`${PERMISSION_TEST}:19: boolean result = emailPermissionService.canSend(user);`));
});

test("should show the head of the class that holds the reviewed method when its own lines start below the class head", () => {
  // given
  const extracted = extractedFrom("postprocessor-over-two-named-steps");

  // when
  const references = referencesOf(extracted, "PlaceOrderPostprocessor#splitIntoConsignments");

  // then
  assert.ok(references.includes(`${POSTPROCESSOR}:12: class PlaceOrderPostprocessor {`));
});

test("should list the reference lines in the order the search keys of the added lines reach them when the call and the class head hold those keys", () => {
  // given
  const extracted = extractedFrom("postprocessor-over-two-named-steps");

  // when
  const references = referencesOf(extracted, "PlaceOrderPostprocessor#splitIntoConsignments");

  // then
  assert.deepEqual(references, [
    `${POSTPROCESSOR}:17: splitIntoConsignments(order);`,
    `${POSTPROCESSOR}:32: private List<Consignment> groupByWarehouse(List<LineItem> items) {`,
    `${POSTPROCESSOR}:36: .map(entry -> new Consignment(entry.getKey(), entry.getValue()))`,
    `${POSTPROCESSOR}:40: private List<Consignment> assignTrackingNumbers(List<Consignment> consignments) {`,
    `${POSTPROCESSOR}:41: return consignments.stream()`,
    `${POSTPROCESSOR}:16: void execute(Order order) {`,
    `${POSTPROCESSOR}:18: updateCustomerRewards(order);`,
    `${POSTPROCESSOR}:26: void updateCustomerRewards(Order order) {`,
    `${POSTPROCESSOR}:27: Customer customer = order.getCustomer();`,
    `${POSTPROCESSOR}:12: class PlaceOrderPostprocessor {`,
  ]);
});

test("should list a context line that no search key holds after every line the keys reach", () => {
  // given
  const extracted = extractedFrom("permission-extracted-from-a-notification");

  // when
  const references = referencesOf(extracted, "EmailPermissionService#canSend");

  // then
  const classHead = references.indexOf("shop/src/main/java/com/example/shop/notification/EmailPermissionService.java:6: class EmailPermissionService {");
  assert.ok(classHead > references.indexOf(`${PERMISSION_TEST}:19: boolean result = emailPermissionService.canSend(user);`));
  assert.ok(classHead > references.indexOf(`${NOTIFICATION}:19: return emailService.send(user.getEmailAddress(), message);`));
});

test("should show the head of the helper the patch declares when a shown line of the reviewed method's uses sits inside it", () => {
  // given
  const extracted = extractedFrom("postprocessor-over-two-named-steps");

  // when
  const references = referencesOf(extracted, "PlaceOrderPostprocessor#execute");

  // then
  assert.ok(references.includes(`${POSTPROCESSOR}:40: private List<Consignment> assignTrackingNumbers(List<Consignment> consignments) {`));
  assert.ok(!references.some(line => line.startsWith(`${POSTPROCESSOR}:12:`)));
});

test("should show no class head when the patch does not show the line of that head", () => {
  // given
  const extracted = extractedFrom("method-changed-below-its-class-head");

  // when
  const references = referencesOf(extracted, "OrderNotes#summaryOf");

  // then
  assert.ok(references.every(line => !/: $/.test(line)));
  assert.ok(!references.some(line => line.includes("public class OrderNotes {")));
});

const PRICING = "shop/src/main/java/com/example/shop/pricing/PriceList.java";

const pricingCodeUnderReview = (judgeType, checkId) => ({
  path: PRICING,
  judgeType,
  checks: [{ id: checkId }],
  slice: {
    need: "THE_MEMBER_AND_EVERY_REFERENCE",
    sections: [
      { section: "ownLines", lines: ["14:     Price priceOf(Product product) {", "15:         return prices.get(product.sku());", "16:     }"] },
      { section: "typeHeads", lines: ["8: public class PriceList {", "10: private final Map<String, Price> prices;"] },
      { section: "references", lines: [`${PRICING}:8: public class PriceList {`, "shop/src/main/java/com/example/shop/cart/Cart.java:21: total = total.plus(priceList.priceOf(product));"] },
    ],
  },
});

const referencesReadBy = codeUnderReview => selectSectionsReadByTheChecks(codeUnderReview).slice.sections.find(section => section.section === "references").lines;

test("should not repeat in the references a line the type heads already show to the same judge", () => {
  // given
  const codeUnderReview = pricingCodeUnderReview("judge-correctness-prevention", "CP3");

  // when
  const references = referencesReadBy(codeUnderReview);

  // then
  assert.deepEqual(references, ["shop/src/main/java/com/example/shop/cart/Cart.java:21: total = total.plus(priceList.priceOf(product));"]);
});

test("should keep the class head in the references for a judge that does not read the type heads", () => {
  // given
  const codeUnderReview = pricingCodeUnderReview("judge-simplicity-method", "S2");

  // when
  const references = referencesReadBy(codeUnderReview);

  // then
  assert.equal(references[0], `${PRICING}:8: public class PriceList {`);
});

test("should show the call of the reviewed method and its caller when the method's name is a word of the language", () => {
  // given
  const extracted = extractedFrom("call-of-a-method-named-by-a-language-word");

  // when
  const references = referencesOf(extracted, "LoanLength#from");

  // then
  assert.deepEqual(references.filter(line => line.startsWith("library/src/main/java/com/example/library/loan/LoanDesk.java")), [
    "library/src/main/java/com/example/library/loan/LoanDesk.java:3: class LoanDesk {",
    "library/src/main/java/com/example/library/loan/LoanDesk.java:5: int dueInDays(int requestedWeeks) {",
    "library/src/main/java/com/example/library/loan/LoanDesk.java:6: return LoanLength.from(requestedWeeks);",
  ]);
});
