import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const DESK = "src/main/java/org/shop/orders/app/domain/OrderDesk.java";

const buildTheCodeUnderReview = (judgeType, checkIds, scale) => ({
  path: DESK,
  judgeType,
  scale,
  checks: checkIds.map(id => ({ id })),
  slice: {
    sections: [
      { section: "ownLines", lines: ["4:     Customer customer = customerRepository.findCustomer(customerId);"] },
      { section: "existingTypeHeads", lines: ["src/main/java/org/shop/customers/Customer.java:3: public record Customer(String customerId, String email, Address address) {"] },
      { section: "shapeTypeHeads", lines: ["src/main/java/org/shop/orders/app/domain/model/Order.java:1: record Order {"] },
    ],
  },
});

const listReadSections = codeUnderReview => selectSectionsReadByTheChecks(codeUnderReview).slice.sections.map(section => section.section);

test("should give the performance judge no type head of a shape run on a method", () => {
  assert.deepEqual(listReadSections(buildTheCodeUnderReview("judge-performance-abstraction", ["P2", "P3", "P4"], "METHOD")), ["ownLines"]);
});

test("should give the performance judge the type heads of a shape run on a class", () => {
  assert.deepEqual(listReadSections(buildTheCodeUnderReview("judge-performance-abstraction", ["P2", "P3", "P4"], "CLASS")), ["ownLines", "existingTypeHeads", "shapeTypeHeads"]);
});

test("should keep the type heads of a shape run for the method judge on a method", () => {
  assert.deepEqual(listReadSections(buildTheCodeUnderReview("judge-simplicity-method", ["S2", "S4", "S5", "S6"], "METHOD")), ["ownLines", "existingTypeHeads", "shapeTypeHeads"]);
});
