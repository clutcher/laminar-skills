import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatBoundaryPathText } = await import(path.join(scripts, "review/prepare/relations/BoundaryPathText.mjs"));

test.after(removeScratchRepositories);

const THE_BASE = { "shop/README.md": ["# Shop"] };
const API_JAVA = "shop/src/main/java/com/example/shop/order/app/api/ApiForOrderPlacement.java";
const SERVICE_JAVA = "shop/src/main/java/com/example/shop/order/app/domain/services/OrderPlacementService.java";
const CONTROLLER_JAVA = "shop/src/main/java/com/example/shop/order/in/rest/OrderController.java";
const HANDLER_PY = "shop/api/order_handlers.py";
const STEPS_PY = "shop/core/order_steps.py";
const SERVICE_PY = "shop/core/order_service.py";

const orderPlacementApi = [
  "package com.example.shop.order.app.api;",
  "",
  "public interface ApiForOrderPlacement {",
  "    String placeOrder(String customerId, String currency);",
  "}",
];

const orderPlacementService = [
  "package com.example.shop.order.app.domain.services;",
  "",
  "import com.example.shop.order.app.api.ApiForOrderPlacement;",
  "",
  "public class OrderPlacementService implements ApiForOrderPlacement {",
  "",
  "    @Override",
  "    public String placeOrder(String customerId, String currency) {",
  "        if (!currency.equals(\"EUR\")) {",
  "            throw new IllegalArgumentException(\"unsupported currency \" + currency);",
  "        }",
  "        return customerId + \":\" + currency;",
  "    }",
  "}",
];

const orderController = [
  "package com.example.shop.order.in.rest;",
  "",
  "import com.example.shop.order.app.api.ApiForOrderPlacement;",
  "import org.springframework.web.bind.annotation.PostMapping;",
  "import org.springframework.web.bind.annotation.RequestParam;",
  "import org.springframework.web.bind.annotation.RestController;",
  "",
  "@RestController",
  "public class OrderController {",
  "",
  "    private final ApiForOrderPlacement apiForOrderPlacement;",
  "",
  "    public OrderController(ApiForOrderPlacement apiForOrderPlacement) {",
  "        this.apiForOrderPlacement = apiForOrderPlacement;",
  "    }",
  "",
  "    @PostMapping(\"/orders\")",
  "    public String placeOrder(",
  "            @RequestParam(\"customerId\") String customerId,",
  "            @RequestParam(\"currency\") String currency",
  "    ) {",
  "        return apiForOrderPlacement.placeOrder(customerId, currency);",
  "    }",
  "}",
];

const orderHandlers = [
  "from shop.core.order_steps import place_checked_order",
  "",
  "",
  "def post_order(request):",
  "    currency = request.args[\"currency\"]",
  "    return place_checked_order(request.user, currency)",
];

const orderSteps = [
  "from shop.core.order_service import place_order",
  "",
  "",
  "def place_checked_order(customer, currency):",
  "    return place_order(customer, currency)",
];

const orderService = [
  "SUPPORTED_CURRENCIES = {\"EUR\", \"USD\"}",
  "",
  "",
  "def place_order(customer, currency):",
  "    if currency not in SUPPORTED_CURRENCIES:",
  "        raise ValueError(currency)",
  "    return {\"customer\": customer, \"currency\": currency}",
];

const orderRepository = [
  "package com.example.shop.order.out;",
  "",
  "import org.springframework.jdbc.core.simple.JdbcClient;",
  "",
  "public class OrderRecords {",
  "",
  "    private final JdbcClient jdbcClient;",
  "",
  "    public OrderRecords(JdbcClient jdbcClient) {",
  "        this.jdbcClient = jdbcClient;",
  "    }",
  "",
  "    public int countFor(String customerId) {",
  "        return jdbcClient.sql(\"select count(*) from orders where customer = '\" + customerId + \"'\").query(Integer.class).single();",
  "    }",
  "}",
];

const countingController = [
  "package com.example.shop.order.in.rest;",
  "",
  "import com.example.shop.order.out.OrderRecords;",
  "import org.springframework.web.bind.annotation.GetMapping;",
  "import org.springframework.web.bind.annotation.RequestParam;",
  "import org.springframework.web.bind.annotation.RestController;",
  "",
  "@RestController",
  "public class OrderCountController {",
  "",
  "    private final OrderRecords orderRecords;",
  "",
  "    public OrderCountController(OrderRecords orderRecords) {",
  "        this.orderRecords = orderRecords;",
  "    }",
  "",
  "    @GetMapping(\"/orders/count\")",
  "    public int countOrders(@RequestParam(\"customerId\") String customerId) {",
  "        return orderRecords.countFor(customerId);",
  "    }",
  "}",
];

const COUNT_CONTROLLER_JAVA = "shop/src/main/java/com/example/shop/order/in/rest/OrderCountController.java";
const RECORDS_JAVA = "shop/src/main/java/com/example/shop/order/out/OrderRecords.java";

const pathsOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { tree, step, paths: step.boundaryPaths };
};

const pathOf = (paths, displayName) => paths.find(found => found.displayName === displayName);

const placedLinesOf = lines => lines.map(line => `${line.line}: ${line.text}`);

const theJavaShop = { [API_JAVA]: orderPlacementApi, [SERVICE_JAVA]: orderPlacementService, [CONTROLLER_JAVA]: orderController };

test("should read the order service with the REST handler that passes the currency to it when the service checks the currency", () => {
  // given
  const { paths } = pathsOf(THE_BASE, theJavaShop);

  // when
  const found = pathOf(paths, "OrderPlacementService#placeOrder");

  // then
  assert.equal(found.kind, "inner");
  assert.equal(found.entryMethods.length, 1);
  assert.equal(found.entryMethods[0].displayName, "OrderController#placeOrder");
  assert.equal(found.entryMethods[0].shown, "lines to the call");
  assert.deepEqual(placedLinesOf(found.entryMethods[0].lines), [
    "18: public String placeOrder(",
    "19: @RequestParam(\"customerId\") String customerId,",
    "20: @RequestParam(\"currency\") String currency",
    "21: ) {",
    "22: return apiForOrderPlacement.placeOrder(customerId, currency);",
  ]);
  assert.deepEqual(found.entryMethods[0].calls, []);
  assert.ok(placedLinesOf(found.lines).includes("9: if (!currency.equals(\"EUR\")) {"));
});

test("should list every call between the handler and the order service when the currency passes through an order step", () => {
  // given
  const { paths } = pathsOf(THE_BASE, { [HANDLER_PY]: orderHandlers, [STEPS_PY]: orderSteps, [SERVICE_PY]: orderService });

  // when
  const found = pathOf(paths, "order_service#place_order");

  // then
  assert.equal(found.entryMethods[0].displayName, "post_order");
  assert.deepEqual(placedLinesOf(found.entryMethods[0].lines), [
    "4: def post_order(request):",
    "5: currency = request.args[\"currency\"]",
    "6: return place_checked_order(request.user, currency)",
  ]);
  assert.deepEqual(found.entryMethods[0].calls.map(call => `${call.displayName} ${call.path}:${call.line}`), [`place_checked_order ${STEPS_PY}:5`]);
});

test("should read no inner path for the REST handler itself, because it is the entry boundary", () => {
  // given
  const { paths } = pathsOf(THE_BASE, theJavaShop);

  // when
  const found = paths.filter(boundaryPath => boundaryPath.path === CONTROLLER_JAVA);

  // then
  assert.deepEqual(found, []);
});

test("should read a changed handler with the query it reaches when the handler is the only change on the path", () => {
  // given
  const base = { ...THE_BASE, [RECORDS_JAVA]: orderRepository };

  // when
  const { paths } = pathsOf(base, { [COUNT_CONTROLLER_JAVA]: countingController });
  const found = pathOf(paths, "OrderCountController#countOrders");

  // then
  assert.equal(found.kind, "entry");
  assert.deepEqual(found.passedTo.map(passed => `${passed.displayName} called at line ${passed.calledAt}`), ["OrderRecords#countFor called at line 19"]);
  assert.equal(found.sinks.length, 1);
  assert.equal(`${found.sinks[0].path}:${found.sinks[0].line}`, `${RECORDS_JAVA}:14`);
});

test("should schedule validate at the boundary only on the boundary path and not on the prevention judge of the order service", () => {
  // given
  const { step, tree } = pathsOf(THE_BASE, theJavaShop);
  const extracted = { ...step.writeTo(createTemporaryFolder("laminar-boundary-"), tree) };

  // when
  const prepared = new PrepareStep(extracted).run();
  const everyBoundaryCodeUnderReview = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-validate-at-the-boundary");
  const preventionChecks = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-prevention").flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id));

  // then
  assert.deepEqual(everyBoundaryCodeUnderReview.map(boundaryCodeUnderReview => [boundaryCodeUnderReview.displayName, boundaryCodeUnderReview.checks.map(check => check.id)]), [["OrderPlacementService#placeOrder", ["CP6"]]]);
  assert.ok(!preventionChecks.includes("CP6"));
  assert.ok(prepared.screenBatches.every(batch => batch.abstractions.every(abstraction => !abstraction.slice.some(section => section.section === "entryCallers"))));
});

test("should list each boundary path with its entry, its exit and whether it is judged in the prepared fields", () => {
  // given
  const { step, tree } = pathsOf(THE_BASE, theJavaShop);
  const extracted = { ...step.writeTo(createTemporaryFolder("laminar-boundary-"), tree) };

  // when
  const { boundaryPaths } = new PrepareStep(extracted).run().buildPreparedFields();

  // then
  assert.equal(boundaryPaths.paths, boundaryPaths.list.length);
  assert.deepEqual(boundaryPaths.list.find(listed => listed.displayName === "OrderPlacementService#placeOrder"), {
    displayName: "OrderPlacementService#placeOrder",
    kind: "inner",
    path: SERVICE_JAVA,
    entry: ["OrderController#placeOrder"],
    exit: [],
    judged: true,
  });
});

test("should write the entry, the call and the lines of the order service into the code under review of the boundary judge", () => {
  // given
  const { step, tree } = pathsOf(THE_BASE, theJavaShop);
  const extracted = step.writeTo(createTemporaryFolder("laminar-boundary-"), tree);
  const [boundaryCodeUnderReview] = new PrepareStep(extracted).run().codeUnderReview.filter(given => given.judgeType === "judge-correctness-validate-at-the-boundary");

  // when
  const text = formatBoundaryPathText(boundaryCodeUnderReview);

  // then
  assert.match(text, /^### U\d+ · boundary path `OrderPlacementService#placeOrder`\nMode: patch\nKind: inner · Entry methods: 1 · Sinks: 0\n/);
  assert.ok(text.includes(`Under review: \`OrderPlacementService#placeOrder\` · method · ${SERVICE_JAVA}:8-13 · created\n`));
  assert.ok(text.includes(`Entry: \`OrderController#placeOrder\` · ${CONTROLLER_JAVA}:18-23 · lines to the call\n`));
  assert.ok(text.includes("Calls below the entry: none\n"));
  assert.ok(text.includes("Sinks: none\n"));
});

test("should show every line of the inward call when the REST handler passes the currency over several lines", () => {
  // given
  const spreadController = orderController.map(line => line === "        return apiForOrderPlacement.placeOrder(customerId, currency);"
    ? ["        return apiForOrderPlacement.placeOrder(", "                customerId,", "                currency", "        );"] : [line]).flat();

  // when
  const { paths } = pathsOf(THE_BASE, { ...theJavaShop, [CONTROLLER_JAVA]: spreadController });
  const found = pathOf(paths, "OrderPlacementService#placeOrder");

  // then
  assert.deepEqual(placedLinesOf(found.entryMethods[0].lines).slice(-4), [
    "22: return apiForOrderPlacement.placeOrder(",
    "23: customerId,",
    "24: currency",
    "25: );",
  ]);
});
