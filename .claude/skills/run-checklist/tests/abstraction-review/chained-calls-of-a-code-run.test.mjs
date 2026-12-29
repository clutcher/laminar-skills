import test, { after } from "node:test";
import assert from "node:assert/strict";
import { listAbstractionFields } from "./handBuiltFilesFixture.mjs";
import { findPlaceOfTheChain } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/statements/CallChain.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";
import { convertChange } from "./codeRunFixture.mjs";

const PRICE_FOLDER = "src/main/java/shop/price";

const BASE = { [`${PRICE_FOLDER}/Price.java`]: ["package shop.price;", "", "public record Price(long id) {", "}"] };

const CHANGE = {
  [`${PRICE_FOLDER}/PriceRepository.java`]: ["package shop.price;", "", "import org.springframework.data.jpa.repository.JpaRepository;", "", "public interface PriceRepository extends JpaRepository<Price, Long> {", "}"],
  [`${PRICE_FOLDER}/PriceReader.java`]: [
    "package shop.price;",
    "",
    "import org.springframework.web.client.RestClient;",
    "",
    "public class PriceReader {",
    "",
    "    private final RestClient priceClient;",
    "    private final PriceRepository priceRepository;",
    "",
    "    public void readOnOneLine(List<Long> ids) {",
    "        for (Long id : ids) {",
    "            priceClient.get().uri(\"/prices/\" + id).retrieve().body(Price.class);",
    "        }",
    "    }",
    "",
    "    public void readOnSeveralLines(List<Long> ids) {",
    "        for (Long id : ids) {",
    "            Price price = priceClient.get()",
    "                .uri(\"/prices/\" + id)",
    "                .retrieve()",
    "                .body(Price.class);",
    "        }",
    "    }",
    "",
    "    public void copyPrices(List<Long> ids) {",
    "        for (Long id : ids) {",
    "            priceRepository.save(priceRepository.findById(id).orElseThrow());",
    "        }",
    "    }",
    "}",
  ],
};

const shop = convertChange(BASE, CHANGE);

const readCallsOfTheMethod = name => listAbstractionFields(shop.abstractionsFile, shop.findMethod(name).id).calls;

after(removeScratchRepositories);

test("should list 1 call when 1 chained request stands on 1 line", () => {
  // when
  const calls = readCallsOfTheMethod("readOnOneLine");

  // then
  assert.deepEqual(calls.map(({ words }) => words), ["priceClient.get().uri(\"/prices/\" + id).retrieve().body(Price.class);"]);
});

test("should list 1 call with every line of the chain when 1 chained request stands on several lines", () => {
  // when
  const calls = readCallsOfTheMethod("readOnSeveralLines");

  // then
  assert.deepEqual(calls.map(({ words, place }) => [words, place.fromLine, place.toLine]), [["Price price = priceClient.get() .uri(\"/prices/\" + id) .retrieve() .body(Price.class);", 18, 21]]);
});

test("should keep 2 calls when 1 request stands in the arguments of another", () => {
  // when
  const names = readCallsOfTheMethod("copyPrices").map(({ to }) => to);

  // then
  assert.deepEqual(names, ["priceRepository.save", "priceRepository.findById"]);
});

for (const [form, line, call, start] of [
  ["a bracket stands in a text", "prices.get(\"a)b\").read()", "read", "prices"],
  ["a call names its type", "x = prices.get<Price>(id).read()", "read", "prices"],
  ["a call is optional", "x = prices?.get(id)?.read()", "read", "prices"],
  ["an arrow joins the calls", "$prices->get($id)->read()", "read", "$prices"],
  ["the chain starts in the arguments of another call", "keep(prices.get(id).read())", "read", "prices"],
]) {
  test(`should find the start of the chain when ${form}`, () => {
    // when
    const place = findPlaceOfTheChain([line], { line: 1, col: line.indexOf(call) });

    // then
    assert.deepEqual(place, { line: 1, col: line.indexOf(start) });
  });
}
