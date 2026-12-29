import test from "node:test";
import assert from "node:assert/strict";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const THE_SHOP_BEFORE = { "README.md": ["# Shop"] };

const JAVA_FOLDER = "shop/src/main/java/com/example/shop/shipping";

const KOTLIN_FOLDER = "shop/src/main/kotlin/com/example/shop/shipping";

const SHIPPING_COSTS_THAT_MULTIPLY_BY_A_RATE = [
  "package com.example.shop.shipping;",
  "",
  "public class ShippingCosts {",
  "",
  "    private final JdbcTemplate jdbcTemplate;",
  "",
  "    public long sumCosts(List<String> countries, long kilograms) {",
  "        long total = 0;",
  "        for (String country : countries) {",
  "            long cents = kilograms * findRate(country);",
  "            total += cents;",
  "        }",
  "        return total;",
  "    }",
  "",
  "    private long findRate(String country) {",
  "        return jdbcTemplate.queryForObject(\"select cents from rates where country = ?\", Long.class, country);",
  "    }",
  "}",
];

test("should ask about the query that a loop runs when the loop multiplies a value by the answer of the method that runs it", () => {
  // when
  const review = planTheReviewOfAChange(THE_SHOP_BEFORE, { [`${JAVA_FOLDER}/ShippingCosts.java`]: SHIPPING_COSTS_THAT_MULTIPLY_BY_A_RATE });

  // then
  const [judgeCall] = review.listJudgeCalls("judge-performance-io-paths");
  assert.match(judgeCall.text, /^### U\d+ · end method `ShippingCosts#findRate`$/m);
  assert.match(judgeCall.text, /· loop `for` · first hop: line 10 `findRate`/);
});

const NAMES_OF_THE_TYPES_THAT_REFRESH = ["Parcel", "Label", "Route", "Pallet", "Carrier", "Depot"];

const createTypeThatRefreshes = name => [
  "package com.example.shop.shipping",
  "",
  `class ${name} {`,
  "",
  "    private val jdbcTemplate = JdbcTemplate()",
  "",
  "    fun refresh() {",
  `        jdbcTemplate.update("update ${name.toLowerCase()} set seen = true")`,
  "    }",
  "}",
];

const DISPATCH_THAT_REFRESHES_EACH_PARCEL = [
  "package com.example.shop.shipping",
  "",
  "class Dispatch {",
  "",
  "    fun refreshAll(parcels: List<Parcel>) {",
  "        parcels.forEach { parcel -> parcel.refresh() }",
  "    }",
  "}",
];

test("should show the chain from a Kotlin lambda to the method of the list element when 6 types declare a method of that name", () => {
  // given
  const typesThatRefresh = Object.fromEntries(NAMES_OF_THE_TYPES_THAT_REFRESH.map(name => [`${KOTLIN_FOLDER}/${name}.kt`, createTypeThatRefreshes(name)]));

  // when
  const review = planTheReviewOfAChange(THE_SHOP_BEFORE, { ...typesThatRefresh, [`${KOTLIN_FOLDER}/Dispatch.kt`]: DISPATCH_THAT_REFRESHES_EACH_PARCEL });

  // then
  const [judgeCall, ...otherCalls] = review.listJudgeCalls("judge-design-over-extraction");
  assert.deepEqual(otherCalls, []);
  assert.deepEqual(judgeCall.text.match(/^Method: `[^`]+`/gm), ["Method: `Dispatch#refreshAll`", "Method: `Parcel#refresh`"]);
});

const NATIVE_FOLDER = "shop/native/src";

const PARCEL_THAT_WEIGHS_ITSELF = [
  "class Parcel {",
  "public:",
  "    int weigh() {",
  "        return scale.read();",
  "    }",
  "};",
];

const STORE_WITH_A_TYPE_PARAMETER_NAMED_AS_THE_CLASS = [
  "#include <vector>",
  "",
  "class ParcelStore {",
  "public:",
  "    template <typename Parcel>",
  "    Parcel pickFirst(std::vector<Parcel> parcels) {",
  "        Parcel first = parcels.front();",
  "        first.weigh();",
  "        return first;",
  "    }",
  "};",
];

test("should show no chain to the method of a C++ class when the call is on a type parameter that has the name of the class", () => {
  // when
  const review = planTheReviewOfAChange(THE_SHOP_BEFORE, {
    [`${NATIVE_FOLDER}/parcel.cpp`]: PARCEL_THAT_WEIGHS_ITSELF,
    [`${NATIVE_FOLDER}/parcel_store.cpp`]: STORE_WITH_A_TYPE_PARAMETER_NAMED_AS_THE_CLASS,
  });

  // then
  assert.deepEqual(review.listJudgeCalls("judge-design-over-extraction").map(({ shownName }) => shownName), []);
});
