import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { scratchChange, WalkedExtract, removeScratchRepositories } = await import("./scratch-change.mjs");
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { AbstractionTreeWalk } = await import(path.join(scripts, "review/prepare/selection/AbstractionTreeWalk.mjs"));
const { listTracks } = await import(path.join(scripts, "review/prepare/selection/TrackSelection.mjs"));
const fs = (await import("node:fs")).default;
const os = (await import("node:os")).default;
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));


test.after(removeScratchRepositories);

const walkedChangeOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const walked = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  walked.run();
  return walked;
};

const moduleAt = (walked, folder) => walked.tree.listEveryAbstraction().find(abstraction => abstraction.scale === "MODULE" && abstraction.path === folder);

const MAIN = "shop/src/main/java/com/example/shop";
const ORDER = `${MAIN}/order`;
const BILLING = `${MAIN}/billing`;

const java = (pkg, lines) => [`package com.example.shop.${pkg};`, "", ...lines];

const THE_SHOP = {
  [`${MAIN}/ShopApplication.java`]: java("", ["@org.springframework.boot.autoconfigure.SpringBootApplication", "public class ShopApplication {", "}"]).map(line => line.replace("com.example.shop.;", "com.example.shop;")),
  [`${ORDER}/app/api/OrderPlacing.java`]: java("order.app.api", ["import com.example.shop.order.app.domain.model.Order;", "", "public interface OrderPlacing {", "    Order place(String customerId);", "}"]),
  [`${ORDER}/app/domain/model/Order.java`]: java("order.app.domain.model", ["public record Order(String customerId) {", "}"]),
  [`${ORDER}/app/domain/OrderPlacingService.java`]: java("order.app.domain", [
    "import com.example.shop.order.app.api.OrderPlacing;",
    "import com.example.shop.order.app.domain.model.Order;",
    "import com.example.shop.order.app.spi.OrderStore;",
    "",
    "public class OrderPlacingService implements OrderPlacing {",
    "    private final OrderStore store;",
    "    public OrderPlacingService(OrderStore store) { this.store = store; }",
    "    public Order place(String customerId) { Order order = new Order(customerId); store.save(order); return order; }",
    "}",
  ]),
  [`${ORDER}/app/spi/OrderStore.java`]: java("order.app.spi", ["import com.example.shop.order.app.domain.model.Order;", "", "public interface OrderStore {", "    void save(Order order);", "}"]),
  [`${ORDER}/in/rest/OrderController.java`]: java("order.in.rest", ["import com.example.shop.order.app.api.OrderPlacing;", "", "public class OrderController {", "    private final OrderPlacing placing;", "    public OrderController(OrderPlacing placing) { this.placing = placing; }", "    public String place(String customerId) { return placing.place(customerId).customerId(); }", "}"]),
  [`${ORDER}/out/db/OrderStoreUsingJpa.java`]: java("order.out.db", ["import com.example.shop.order.app.spi.OrderStore;", "import com.example.shop.order.app.domain.model.Order;", "", "public class OrderStoreUsingJpa implements OrderStore {", "    public void save(Order order) { }", "}"]),
  [`${BILLING}/in/modules/InvoiceRequests.java`]: java("billing.in.modules", ["public class InvoiceRequests {", "}"]),
  [`${BILLING}/app/InvoiceService.java`]: java("billing.app", ["public class InvoiceService {", "}"]),
  [`${BILLING}/out/OrderLookup.java`]: java("billing.out", ["import com.example.shop.billing.app.InvoiceService;", "", "public class OrderLookup {", "    private InvoiceService service;", "}"]),
};

const WITH_SPRING_MODULITH = {
  "shop/pom.xml": ["<project>", "  <dependencies>", "    <dependency><groupId>org.springframework.modulith</groupId><artifactId>spring-modulith-starter-core</artifactId></dependency>", "  </dependencies>", "</project>"],
};

test("should mark an import of another module's domain type as hidden when Spring Modulith makes each root folder a module", () => {
  // given
  const change = {
    [`${BILLING}/out/OrderLookup.java`]: java("billing.out", ["import com.example.shop.billing.app.InvoiceService;", "import com.example.shop.order.app.domain.model.Order;", "", "public class OrderLookup {", "    private InvoiceService service;", "    public Order findOrder(String id) { return new Order(id); }", "}"]),
  };

  // when
  const walked = walkedChangeOf({ ...THE_SHOP, ...WITH_SPRING_MODULITH }, change);
  const crossings = moduleAt(walked, `${BILLING}/out`).module.crossings;

  // then
  assert.deepEqual(crossings, [
    `${BILLING}/out/OrderLookup.java:4: import com.example.shop.order.app.domain.model.Order;`,
    `  reaches ${ORDER}/app/domain/model/Order.java · hidden in ${ORDER}`,
  ]);
});

test("should list no crossing where no module construct draws a boundary, whatever the folders are named", () => {
  // given
  const change = {
    [`${BILLING}/out/OrderLookup.java`]: java("billing.out", ["import com.example.shop.billing.app.InvoiceService;", "import com.example.shop.order.app.domain.model.Order;", "", "public class OrderLookup {", "    private InvoiceService service;", "    public Order findOrder(String id) { return new Order(id); }", "}"]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const facts = moduleAt(walked, `${BILLING}/out`).module;

  // then
  assert.equal(facts.crossings, undefined);
  assert.equal(facts.root, "");
});

test("should settle a domain type that a declaration opens to other modules, with the declaration and its users, where the imports confirm the shape", () => {
  // given
  const change = {
    [`${ORDER}/app/domain/model/package-info.java`]: ["@org.springframework.modulith.NamedInterface(\"order-model\")", "package com.example.shop.order.app.domain.model;"],
    [`${BILLING}/out/OrderLookup.java`]: java("billing.out", ["import com.example.shop.order.app.domain.model.Order;", "", "public class OrderLookup {", "    public Order findOrder(String id) { return new Order(id); }", "}"]),
  };

  // when
  const walked = walkedChangeOf({ ...THE_SHOP, ...WITH_SPRING_MODULITH }, change);
  const facts = moduleAt(walked, `${ORDER}/app/domain/model`).module;

  // then
  assert.equal(facts.exposedDomain, undefined);
  assert.deepEqual(facts.settledExposures, [{
    type: { name: "Order", path: `${ORDER}/app/domain/model/Order.java`, line: 3, text: "public record Order(String customerId) {" },
    opening: { path: `${ORDER}/app/domain/model/package-info.java`, line: 1, text: "@org.springframework.modulith.NamedInterface(\"order-model\")" },
    module: ORDER,
    users: [`${BILLING}/out/OrderLookup.java`],
  }]);
});

test("should list no domain type when only the module's own adapters use it", () => {
  // given
  const change = { [`${ORDER}/app/domain/model/Order.java`]: java("order.app.domain.model", ["public record Order(String customerId, String note) {", "}"]) };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const facts = moduleAt(walked, `${ORDER}/app/domain/model`).module;

  // then
  assert.equal(facts.exposedDomain, undefined);
  assert.equal(facts.crossings, undefined);
  assert.deepEqual(facts.shape.slice(0, 2), ["this folder: hidden behind the boundary",`${ORDER}/ · the shape root · api and spi, in and out`]);
});

test("should settle an import of an out adapter from the app with the line that imports it, where the imports confirm the shape", () => {
  // given
  const change = {
    [`${ORDER}/app/domain/OrderPlacingService.java`]: java("order.app.domain", [
      "import com.example.shop.order.app.api.OrderPlacing;",
      "import com.example.shop.order.app.domain.model.Order;",
      "import com.example.shop.order.out.db.OrderStoreUsingJpa;",
      "",
      "public class OrderPlacingService implements OrderPlacing {",
      "    private final OrderStoreUsingJpa store = new OrderStoreUsingJpa();",
      "    public Order place(String customerId) { Order order = new Order(customerId); store.save(order); return order; }",
      "}",
    ]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const facts = moduleAt(walked, `${ORDER}/app/domain`).module;

  // then
  assert.equal(facts.appImportsInOut, undefined);
  assert.deepEqual(facts.settledAppImports, [{
    importLine: { path: `${ORDER}/app/domain/OrderPlacingService.java`, line: 5, text: "import com.example.shop.order.out.db.OrderStoreUsingJpa;" },
    inOutFile: `${ORDER}/out/db/OrderStoreUsingJpa.java`,
    inOutImport: "from the out folder",
  }]);
});

test("should settle a needed port with an implementation inside the app", () => {
  // given
  const change = {
    [`${ORDER}/app/spi/StockCheck.java`]: java("order.app.spi", ["public interface StockCheck {", "    boolean inStock(String sku);", "}"]),
    [`${ORDER}/app/domain/StockCheckInMemory.java`]: java("order.app.domain", ["import com.example.shop.order.app.spi.StockCheck;", "", "public class StockCheckInMemory implements StockCheck {", "    public boolean inStock(String sku) { return true; }", "}"]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const facts = moduleAt(walked, `${ORDER}/app/spi`).module;

  // then
  assert.equal(facts.spiImplementedInsideApp, undefined);
  assert.deepEqual(facts.settledSpiImplementedInsideApp, [{
    apiSpiType: { path: `${ORDER}/app/spi/StockCheck.java`, line: 3, text: "public interface StockCheck {" },
    apiSpiTypeName: "StockCheck",
    implementations: [{ path: `${ORDER}/app/domain/StockCheckInMemory.java`, line: 5, text: "public class StockCheckInMemory implements StockCheck {", name: "StockCheckInMemory" }],
  }]);
});

test("should list no needed port whose implementation sits in an out adapter", () => {
  // given
  const change = { [`${ORDER}/app/spi/OrderStore.java`]: java("order.app.spi", ["import com.example.shop.order.app.domain.model.Order;", "", "public interface OrderStore {", "    void save(Order order);", "    void remove(Order order);", "}"]) };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const facts = moduleAt(walked, `${ORDER}/app/spi`).module;

  // then
  assert.equal(facts.spiImplementedInsideApp, undefined);
});

test("should hand the design judge a changed adapter method that holds a decision line, with the side of its adapter", () => {
  // given
  const change = {
    [`${ORDER}/in/rest/OrderController.java`]: java("order.in.rest", [
      "import com.example.shop.order.app.api.OrderPlacing;",
      "",
      "public class OrderController {",
      "    private final OrderPlacing placing;",
      "    public OrderController(OrderPlacing placing) { this.placing = placing; }",
      "    public String place(String customerId, int total) {",
      "        if (total > 500) return \"needs approval\";",
      "        return placing.place(customerId).customerId();",
      "    }",
      "}",
    ]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const shownInOutOperations = walked.relations.inOutOperations.map(inOutOperation => [inOutOperation.displayName, inOutOperation.side, inOutOperation.decisionLines]);

  // then
  assert.deepEqual(shownInOutOperations, [["OrderController#place", "in", [9]]]);
});

test("should hand the design judge no adapter method that only maps its input", () => {
  // given
  const change = {
    [`${ORDER}/in/rest/OrderController.java`]: java("order.in.rest", [
      "import com.example.shop.order.app.api.OrderPlacing;",
      "",
      "public class OrderController {",
      "    private final OrderPlacing placing;",
      "    public OrderController(OrderPlacing placing) { this.placing = placing; }",
      "    public String place(String customerId) {",
      "        return placing.place(customerId.trim()).customerId();",
      "    }",
      "}",
    ]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);

  // then
  assert.deepEqual(walked.relations.inOutOperations, []);
});


const aModuleWhoseFilesChanged = module => ({ id: "A1", scale: "MODULE", path: "greenhouse/src/greenhouse/app/domain", changeKind: "INTERNALS_CHANGED", module, children: [] });

test("should judge a folder whose files only changed when it holds a boundary fact, and only for simplicity", () => {
  // given
  const importing = aModuleWhoseFilesChanged({ appImportsInOut: ["greenhouse/src/greenhouse/app/domain/watering_service.py:4: from greenhouse.out.sensors.soil_probe_client import SoilProbeClient", "  imports greenhouse/src/greenhouse/out/sensors/soil_probe_client.py from the out folder"] });
  const publishedOnly = aModuleWhoseFilesChanged({ crossings: ["billing/out/Lookup.java:3: import shop.order.in.modules.OrderLookup;", "  reaches shop/order/in/modules/OrderLookup.java · published by shop/order/in/modules/package-info.java:1"] });

  // when
  const selected = new AbstractionTreeWalk([importing, publishedOnly]).collectSelectedAbstractions();

  // then
  assert.deepEqual(selected, [importing]);
  assert.deepEqual(listTracks(importing), ["SIMPLICITY"]);
});

const RENTAL = "bikes/src/rental";

const A_BARREL_MODULE = {
  [`${RENTAL}/index.ts`]: ["export type { RentBike } from \"./app/api/rent-bike\";"],
  [`${RENTAL}/app/api/rent-bike.ts`]: ["export interface RentBike {", "  rent(bikeId: string): Promise<string>;", "}"],
  [`${RENTAL}/app/domain/model/rental-receipt.ts`]: ["export class RentalReceipt {", "  constructor(readonly rentalId: string) {}", "}"],
  [`${RENTAL}/app/domain/rental-service.ts`]: ["import { RentBike } from \"../api/rent-bike\";", "import { BikeStore } from \"../spi/bike-store\";", "", "export class RentalService implements RentBike {", "  constructor(private readonly store: BikeStore) {}", "  async rent(bikeId: string): Promise<string> { return this.store.save(bikeId); }", "}"],
  [`${RENTAL}/app/spi/bike-store.ts`]: ["export interface BikeStore {", "  save(bikeId: string): Promise<string>;", "}"],
  [`${RENTAL}/in/http/rental-routes.ts`]: ["import { RentBike } from \"../../app/api/rent-bike\";", "", "export const rentalRoutes = (rentBike: RentBike) => rentBike;"],
  [`${RENTAL}/out/db/bike-store-using-sql.ts`]: ["import { BikeStore } from \"../../app/spi/bike-store\";", "", "export class BikeStoreUsingSql implements BikeStore {", "  async save(bikeId: string): Promise<string> { return bikeId; }", "}"],
};

const opened = (walked, folder) => {
  const abstraction = moduleAt(walked, folder);
  return abstraction ? { changeKind: abstraction.changeKind, onlyAnOpening: Boolean(abstraction.module.holdsOnlyAnOpening), exposed: (abstraction.module.exposedDomain || abstraction.module.settledExposures || []).length > 0 } : null;
};

test("should judge the folder an edited barrel newly opens, although no file of that folder changed", () => {
  // given
  const change = { [`${RENTAL}/index.ts`]: ["export type { RentBike } from \"./app/api/rent-bike\";", "export { RentalReceipt } from \"./app/domain/model/rental-receipt\";"] };

  // when
  const walked = walkedChangeOf(A_BARREL_MODULE, change);

  // then
  assert.deepEqual(opened(walked, `${RENTAL}/app/domain/model`), { changeKind: "BOUNDARY_CHANGED", onlyAnOpening: true, exposed: true });
});

test("should judge the folder an edited package init file newly imports", () => {
  // given
  const base = {
    "kennel/src/kennel/__init__.py": [""],
    "kennel/src/kennel/stays/__init__.py": [""],
    "kennel/src/kennel/stays/stay.py": ["class Stay:", "    pass"],
  };
  const change = { "kennel/src/kennel/__init__.py": ["from .stays.stay import Stay"] };

  // when
  const walked = walkedChangeOf(base, change);

  // then
  assert.equal(moduleAt(walked, "kennel/src/kennel/stays").changeKind, "BOUNDARY_CHANGED");
});

test("should judge the folder whose package-info gains a named interface as a moved boundary", () => {
  // given
  const base = { ...THE_SHOP, ...WITH_SPRING_MODULITH, [`${ORDER}/app/domain/model/package-info.java`]: ["package com.example.shop.order.app.domain.model;"] };
  const change = { [`${ORDER}/app/domain/model/package-info.java`]: ["@org.springframework.modulith.NamedInterface(\"order-model\")", "package com.example.shop.order.app.domain.model;"] };

  // when
  const walked = walkedChangeOf(base, change);

  // then
  assert.equal(moduleAt(walked, `${ORDER}/app/domain/model`).changeKind, "BOUNDARY_CHANGED");
});


const reviewedWithNoJudgeFinding = walked => {
  const runFolder = createTemporaryFolder("laminar-script-finding-");
  const written = walked.writeTo(runFolder);
  new PrepareStep(written, { ruleCache: new IoRuleCache(path.join(runFolder, "rules")) }).run().writeTo(runFolder);
  fs.writeFileSync(path.join(runFolder, "returns", "possible-findings.json"), JSON.stringify({ findings: [], covered: [], notRun: [] }));
  fs.writeFileSync(path.join(runFolder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "", verdicts: [] }));
  new MergeStep(runFolder, path.join(runFolder, "returns", "possible-findings.json"), { ruleCache: new IoRuleCache(path.join(runFolder, "rules")) }).run().writeTo();
  new RenderStep(runFolder, path.join(runFolder, "returns", "verdicts.json")).run().writeTo();
  const read = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  return { review: read("review.md"), draft: read("draft.md"), sarif: JSON.parse(read("review.sarif")) };
};

test("should report a domain type a declaration opens to other modules with no judge and no verifier", () => {
  // given
  const change = {
    [`${ORDER}/app/domain/model/package-info.java`]: ["@org.springframework.modulith.NamedInterface(\"order-model\")", "package com.example.shop.order.app.domain.model;"],
    [`${BILLING}/out/OrderLookup.java`]: java("billing.out", ["import com.example.shop.order.app.domain.model.Order;", "", "public class OrderLookup {", "    public Order findOrder(String id) { return new Order(id); }", "}"]),
  };

  // when
  const reported = reviewedWithNoJudgeFinding(walkedChangeOf({ ...THE_SHOP, ...WITH_SPRING_MODULITH }, change));

  // then
  assert.match(reported.review, /`Order` is hidden behind the boundary of `order`, yet a declaration opens it to other modules/);
  assert.doesNotMatch(reported.draft, /`Order` is hidden behind the boundary/);
  assert.deepEqual(reported.sarif.runs[0].results.map(result => result.ruleId), ["S2", "CD4"]);
});

test("should settle a needed port implemented inside the app even where an out adapter implements it too", () => {
  // given
  const change = {
    [`${ORDER}/app/domain/OrderStoreInMemory.java`]: java("order.app.domain", ["import com.example.shop.order.app.spi.OrderStore;", "import com.example.shop.order.app.domain.model.Order;", "", "public class OrderStoreInMemory implements OrderStore {", "    public void save(Order order) { }", "}"]),
  };

  // when
  const walked = walkedChangeOf(THE_SHOP, change);
  const settledSpiTypes = moduleAt(walked, `${ORDER}/app/domain`).module.settledSpiImplementedInsideApp;

  // then
  assert.deepEqual(settledSpiTypes.map(spiType => [spiType.apiSpiTypeName, spiType.implementations.map(implementation => implementation.name)]), [["OrderStore", ["OrderStoreInMemory"]]]);
});

test("should report an import of an out adapter from the app with no judge and no verifier", () => {
  // given
  const change = {
    [`${ORDER}/app/domain/OrderPlacingService.java`]: java("order.app.domain", [
      "import com.example.shop.order.app.api.OrderPlacing;",
      "import com.example.shop.order.app.domain.model.Order;",
      "import com.example.shop.order.out.db.OrderStoreUsingJpa;",
      "",
      "public class OrderPlacingService implements OrderPlacing {",
      "    private final OrderStoreUsingJpa store = new OrderStoreUsingJpa();",
      "    public Order place(String customerId) { Order order = new Order(customerId); store.save(order); return order; }",
      "}",
    ]),
  };

  // when
  const reported = reviewedWithNoJudgeFinding(walkedChangeOf(THE_SHOP, change));

  // then
  assert.match(reported.review, /`OrderPlacingService.java` of the app imports `OrderStoreUsingJpa.java` from the out folder of its own module/);
  assert.deepEqual(reported.sarif.runs[0].results.map(result => result.ruleId), ["S2"]);
});
