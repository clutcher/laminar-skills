import test, { after } from "node:test";
import assert from "node:assert/strict";
import { listAbstractionFields } from "./handBuiltFilesFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";
import { convertChange } from "./codeRunFixture.mjs";

const SOURCE_FOLDER = "src/main/java/shop/order";

const createRepositoryLines = (name, storedType) => [
  "package shop.order;",
  "",
  "import org.springframework.data.jpa.repository.JpaRepository;",
  "",
  `public interface ${name} extends JpaRepository<${storedType}, Long> {`,
  "}",
];

const BASE = {
  [`${SOURCE_FOLDER}/OrderRepository.java`]: createRepositoryLines("OrderRepository", "Order"),
  [`${SOURCE_FOLDER}/CustomerRepository.java`]: createRepositoryLines("CustomerRepository", "Customer"),
  [`${SOURCE_FOLDER}/Order.java`]: ["package shop.order;", "", "public record Order(Customer customer) {", "}"],
};

const CHANGE = {
  [`${SOURCE_FOLDER}/OrderImport.java`]: [
    "package shop.order;",
    "",
    "import java.util.List;",
    "",
    "public class OrderImport {",
    "",
    "    private final OrderRepository orderRepository;",
    "    private final CustomerRepository customerRepository;",
    "",
    "    public void importOrders(List<Order> orders, List<Customer> customers) {",
    "        for (Order order : orders) {",
    "            orderRepository.save(order);",
    "            customerRepository.save(order.customer());",
    "        }",
    "        for (Customer customer : customers) {",
    "            customerRepository.delete(customer);",
    "        }",
    "    }",
    "}",
  ],
};

const shop = convertChange(BASE, CHANGE);

const readCallsOfTheImport = () => listAbstractionFields(shop.abstractionsFile, shop.findMethod("importOrders").id).calls;

const listInsideByWords = () => new Map(readCallsOfTheImport().map(({ words, inside }) => [words, inside]));

after(removeScratchRepositories);

test("should show each call only inside the loop when 2 calls stand in 1 loop", () => {
  // when
  const insideByWordsMap = listInsideByWords();

  // then
  assert.equal(insideByWordsMap.get("orderRepository.save(order);"), "loop for (Order order : orders) {");
  assert.equal(insideByWordsMap.get("customerRepository.save(order.customer());"), "loop for (Order order : orders) {");
});

test("should show a call inside its own loop when the method holds 2 loops", () => {
  // when
  const insideByWordsMap = listInsideByWords();

  // then
  assert.equal(insideByWordsMap.get("customerRepository.delete(customer);"), "loop for (Customer customer : customers) {");
});

test("should list no getter when it stands in the arguments of a call", () => {
  // when
  const names = readCallsOfTheImport().map(({ to }) => to);

  // then
  assert.ok(!names.some(name => name.includes("customer()") || name === "order.customer"), names.join("; "));
});
