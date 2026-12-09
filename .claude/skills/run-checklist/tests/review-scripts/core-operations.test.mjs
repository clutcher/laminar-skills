import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { CoreFolders } = await import(path.join(scripts, "review/prepare/abstractions/walks/core/CoreFolders.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));
const { buildScreenBatches } = await import(path.join(scripts, "review/prepare/agents/ScreenBatch.mjs"));
const { readLanguageFamily } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

test.after(() => removeScratchRepositories());

const extractedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree, repository };
};

const coresOf = (step, filePath) => new CoreFolders(step.ioReach.findCallGraph(readLanguageFamily(filePath)), given => step.findCoreSearchStart(given))
  .findCores(filePath).map(core => core.folders);

const NURSERY = "nursery/src/main/java/com/example/nursery";

const javaFile = (packageName, imports, lines) => [`package com.example.nursery.${packageName};`, "", ...imports.map(imported => `import ${imported};`), "", ...lines];

const HEXAGONAL = {
  "nursery/pom.xml": ["<project><artifactId>nursery</artifactId></project>"],
  [`${NURSERY}/app/api/SeedlingPricing.java`]: javaFile("app.api", ["com.example.nursery.app.domain.PriceQuote", "com.example.nursery.app.domain.Seedling"], [
    "public interface SeedlingPricing {",
    "",
    "    PriceQuote quoteFor(Seedling seedling);",
    "}",
  ]),
  [`${NURSERY}/app/domain/Seedling.java`]: javaFile("app.domain", [], ["public record Seedling(String variety, int trays) {", "}"]),
  [`${NURSERY}/app/domain/PriceQuote.java`]: javaFile("app.domain", [], ["public record PriceQuote(String variety, long cents) {", "}"]),
  [`${NURSERY}/app/domain/SeedlingPricingService.java`]: javaFile("app.domain", ["com.example.nursery.app.api.SeedlingPricing", "com.example.nursery.app.spi.TrayRates"], [
    "public class SeedlingPricingService implements SeedlingPricing {",
    "",
    "    private final TrayRates trayRates;",
    "",
    "    public SeedlingPricingService(TrayRates trayRates) {",
    "        this.trayRates = trayRates;",
    "    }",
    "",
    "    public PriceQuote quoteFor(Seedling seedling) {",
    "        return new PriceQuote(seedling.variety(), trayRates.centsPerTray(seedling) * seedling.trays());",
    "    }",
    "}",
  ]),
  [`${NURSERY}/app/domain/services/pricing/rules/SeasonRule.java`]: javaFile("app.domain.services.pricing.rules", ["com.example.nursery.app.domain.Seedling"], [
    "public class SeasonRule {",
    "",
    "    public boolean inSeason(Seedling seedling) {",
    "        return seedling.trays() > 0;",
    "    }",
    "}",
  ]),
  [`${NURSERY}/app/spi/TrayRates.java`]: javaFile("app.spi", ["com.example.nursery.app.domain.Seedling"], [
    "public interface TrayRates {",
    "",
    "    long centsPerTray(Seedling seedling);",
    "}",
  ]),
  [`${NURSERY}/in/PricingController.java`]: javaFile("in", [
    "com.example.nursery.app.api.SeedlingPricing", "com.example.nursery.app.domain.PriceQuote", "com.example.nursery.app.domain.Seedling",
    "org.springframework.web.bind.annotation.RestController",
  ], [
    "@RestController",
    "public class PricingController {",
    "",
    "    private final SeedlingPricing seedlingPricing;",
    "",
    "    public PricingController(SeedlingPricing seedlingPricing) {",
    "        this.seedlingPricing = seedlingPricing;",
    "    }",
    "",
    "    public PriceQuote quote(String variety, int trays) {",
    "        return seedlingPricing.quoteFor(new Seedling(variety, trays));",
    "    }",
    "}",
  ]),
  [`${NURSERY}/out/TrayRatesClient.java`]: javaFile("out", ["com.example.nursery.app.domain.Seedling", "com.example.nursery.app.spi.TrayRates", "java.net.http.HttpClient"], [
    "public class TrayRatesClient implements TrayRates {",
    "",
    "    private final HttpClient client = HttpClient.newHttpClient();",
    "",
    "    public long centsPerTray(Seedling seedling) {",
    "        return client.hashCode();",
    "    }",
    "}",
  ]),
  [`${NURSERY}/config/NurseryConfiguration.java`]: javaFile("config", ["com.example.nursery.app.domain.SeedlingPricingService", "com.example.nursery.out.TrayRatesClient"], [
    "public class NurseryConfiguration {",
    "",
    "    public SeedlingPricingService seedlingPricing() {",
    "        return new SeedlingPricingService(new TrayRatesClient());",
    "    }",
    "}",
  ]),
};

const QUOTE_MERGING_CHANGE = {
  [`${NURSERY}/app/api/QuoteMerging.java`]: javaFile("app.api", ["com.example.nursery.app.domain.PriceQuote", "java.util.List"], [
    "public interface QuoteMerging {",
    "",
    "    long totalOf(List<PriceQuote> quotes);",
    "}",
  ]),
  [`${NURSERY}/app/domain/QuoteMergingService.java`]: javaFile("app.domain", ["com.example.nursery.app.api.QuoteMerging", "java.util.List", "java.util.Objects"], [
    "public class QuoteMergingService implements QuoteMerging {",
    "",
    "    public long totalOf(List<PriceQuote> quotes) {",
    "        return quotes.stream().filter(Objects::nonNull).mapToLong(PriceQuote::cents).sum();",
    "    }",
    "}",
  ]),
  [`${NURSERY}/in/BasketController.java`]: javaFile("in", [
    "com.example.nursery.app.api.QuoteMerging", "com.example.nursery.app.api.SeedlingPricing", "com.example.nursery.app.domain.PriceQuote",
    "com.example.nursery.app.domain.Seedling", "java.util.List",
  ], [
    "public class BasketController {",
    "",
    "    private final SeedlingPricing seedlingPricing;",
    "    private final QuoteMerging quoteMerging;",
    "",
    "    public BasketController(SeedlingPricing seedlingPricing, QuoteMerging quoteMerging) {",
    "        this.seedlingPricing = seedlingPricing;",
    "        this.quoteMerging = quoteMerging;",
    "    }",
    "",
    "    public long basketTotal(List<Seedling> seedlings) {",
    "        List<PriceQuote> quotes = seedlings.stream().map(seedlingPricing::quoteFor).toList();",
    "        return quoteMerging.totalOf(quotes);",
    "    }",
    "}",
  ]),
};

const BED_REPORT_CHANGE = {
  [`${NURSERY}/app/domain/BedSummary.java`]: javaFile("app.domain", [], ["public record BedSummary(String bed, int frostNights, int moisture) {", "}"]),
  [`${NURSERY}/app/domain/Forecast.java`]: javaFile("app.domain", [], ["public record Forecast(int frostNights) {", "}"]),
  [`${NURSERY}/app/domain/SoilReading.java`]: javaFile("app.domain", [], ["public record SoilReading(int moisture) {", "}"]),
  [`${NURSERY}/app/spi/WeatherFeed.java`]: javaFile("app.spi", ["com.example.nursery.app.domain.Forecast"], [
    "public interface WeatherFeed {",
    "",
    "    Forecast forecastFor(String bed);",
    "}",
  ]),
  [`${NURSERY}/app/spi/SoilProbe.java`]: javaFile("app.spi", ["com.example.nursery.app.domain.SoilReading"], [
    "public interface SoilProbe {",
    "",
    "    SoilReading readingFor(String bed);",
    "}",
  ]),
  [`${NURSERY}/app/api/BedReport.java`]: javaFile("app.api", ["com.example.nursery.app.domain.BedSummary"], [
    "public interface BedReport {",
    "",
    "    BedSummary summaryOf(String bed);",
    "}",
  ]),
  [`${NURSERY}/app/domain/BedReportService.java`]: javaFile("app.domain", [
    "com.example.nursery.app.api.BedReport", "com.example.nursery.app.spi.SoilProbe", "com.example.nursery.app.spi.WeatherFeed",
  ], [
    "public class BedReportService implements BedReport {",
    "",
    "    private final WeatherFeed weatherFeed;",
    "    private final SoilProbe soilProbe;",
    "",
    "    public BedReportService(WeatherFeed weatherFeed, SoilProbe soilProbe) {",
    "        this.weatherFeed = weatherFeed;",
    "        this.soilProbe = soilProbe;",
    "    }",
    "",
    "    public BedSummary summaryOf(String bed) {",
    "        Forecast forecast = weatherFeed.forecastFor(bed);",
    "        SoilReading reading = soilProbe.readingFor(bed);",
    "        return new BedSummary(bed, forecast.frostNights(), reading.moisture());",
    "    }",
    "}",
  ]),
  [`${NURSERY}/in/BedController.java`]: javaFile("in", ["com.example.nursery.app.api.BedReport", "com.example.nursery.app.domain.BedSummary"], [
    "public class BedController {",
    "",
    "    private final BedReport bedReport;",
    "",
    "    public BedController(BedReport bedReport) {",
    "        this.bedReport = bedReport;",
    "    }",
    "",
    "    public BedSummary summary(String bed) {",
    "        return bedReport.summaryOf(bed);",
    "    }",
    "}",
  ]),
};

const A_SMALL_EDIT = {
  [`${NURSERY}/app/domain/SeedlingPricingService.java`]: HEXAGONAL[`${NURSERY}/app/domain/SeedlingPricingService.java`].map(line => line.replace("* seedling.trays()", "* Math.max(seedling.trays(), 1)")),
};

test("should find the whole app folder as the core when its api, domain and spi folders import each other and in, out and config import it", () => {
  // given
  const { step } = extractedOf(HEXAGONAL, A_SMALL_EDIT);

  // when
  const cores = coresOf(step, `${NURSERY}/app/domain/SeedlingPricingService.java`);

  // then
  assert.deepEqual(cores, [[`${NURSERY}/app`]]);
  assert.deepEqual(coresOf(step, `${NURSERY}/in/PricingController.java`), []);
});

test("should place a file deep under the domain folder in the core that holds the domain", () => {
  // given
  const { step } = extractedOf(HEXAGONAL, A_SMALL_EDIT);

  // when
  const cores = coresOf(step, `${NURSERY}/app/domain/services/pricing/rules/SeasonRule.java`);

  // then
  assert.deepEqual(cores, [[`${NURSERY}/app`]]);
});

test("should list a new port that takes a list of what another port of the core returns, with its implementation and the other port as its neighbour", () => {
  // given
  const change = QUOTE_MERGING_CHANGE;

  // when
  const { step } = extractedOf(HEXAGONAL, change);

  // then
  const [relation] = step.relations.coreOperations;
  assert.equal(step.relations.coreOperations.length, 1);
  assert.equal(relation.displayName, "QuoteMerging");
  assert.equal(relation.implementation.name, "QuoteMergingService");
  assert.deepEqual(relation.core.folders, [`${NURSERY}/app`]);
  assert.deepEqual(relation.ownOutput, [{ operation: "QuoteMerging#totalOf", parameterType: "List<PriceQuote>", resultOf: "SeedlingPricing#quoteFor" }]);
  assert.deepEqual(relation.neighbours.map(neighbour => neighbour.name), ["SeedlingPricing"]);
});

test("should find no own output taken back when a core service combines what 2 outbound ports return", () => {
  // given
  const change = BED_REPORT_CHANGE;

  // when
  const { step } = extractedOf(HEXAGONAL, change);

  // then
  const relation = step.relations.coreOperations.find(coreOperation => coreOperation.displayName === "BedReport");
  assert.equal(relation.implementation.name, "BedReportService");
  assert.deepEqual(relation.ownOutput, []);
});

test("should write the core, the operation, the own output taken back and the neighbours under their labels", () => {
  // given
  const { step, tree } = extractedOf(HEXAGONAL, QUOTE_MERGING_CHANGE);
  const prepared = new PrepareStep(extractedFieldsOf(step, tree)).run();

  // when
  const codeUnderReview = prepared.codeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.relation === "core operation");
  const text = formatDesignRelationText(codeUnderReview, { repositoryRoot: "/repo" });

  // then
  assert.match(text, /^### U\d+ · core operation `QuoteMerging`\nRepository root: \/repo\nPath: nursery\/src\/main\/java\/com\/example\/nursery\/app\/api\/QuoteMerging.java\n/);
  assert.ok(text.includes(`Core: ${NURSERY}/app · imported by config, in, out · imports none of them · no calls outside the process`));
  assert.ok(text.includes("Operation: `QuoteMerging` · nursery/src/main/java/com/example/nursery/app/api/QuoteMerging.java:6-9 · created · implemented by `QuoteMergingService`"));
  assert.ok(text.includes("Own output taken back: `QuoteMerging#totalOf` takes `List<PriceQuote>`, the result of `SeedlingPricing#quoteFor`"));
  assert.ok(text.includes("Neighbors: 1 of 1\n\nNeighbor: `SeedlingPricing`"));
  assert.deepEqual(codeUnderReview.checks, [{ id: "D3", name: "Leaked Details", fields: [] }]);
});

test("should ask the screen about a core operation whose own output is not taken back, and mark its entry as a core operation", () => {
  // given
  const { step, tree } = extractedOf(HEXAGONAL, BED_REPORT_CHANGE);
  const prepared = new PrepareStep(extractedFieldsOf(step, tree)).run();

  // when
  const codeUnderReview = prepared.codeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.relation === "core operation" && listedCodeUnderReview.displayName === "BedReport");
  const screenAbstractions = buildScreenBatches([codeUnderReview]).flatMap(batch => batch.abstractions);

  // then
  assert.deepEqual(codeUnderReview.checks, [{ id: "D3", name: "Leaked Details", fields: ["namesMechanism"] }]);
  assert.equal(screenAbstractions.length, 1);
  assert.equal(screenAbstractions[0].coreOperation, true);
  assert.deepEqual(screenAbstractions[0].slice.map(section => section.section), ["interface", "implementation"]);
  assert.ok(formatDesignRelationText(codeUnderReview, { repositoryRoot: "/repo" }).includes("Own output taken back: none"));
});

function extractedFieldsOf(step, tree) {
  return { mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations };
}

const GARDEN = "garden/src";

const PORTS_AND_ADAPTERS = {
  "garden/package.json": ["{ \"name\": \"garden\" }"],
  [`${GARDEN}/domain/plant.ts`]: ["import { Watering } from \"../ports/watering\";", "", "export class Plant {", "  constructor(readonly name: string, private readonly watering: Watering) {}", "", "  thirst(): number {", "    return this.watering.litresFor(this.name);", "  }", "}"],
  [`${GARDEN}/ports/watering.ts`]: ["import { Plant } from \"../domain/plant\";", "", "export interface Watering {", "  litresFor(name: string): number;", "  plan(plant: Plant): string;", "}"],
  [`${GARDEN}/adapters/wateringStore.ts`]: ["import { Pool } from \"pg\";", "import { Watering } from \"../ports/watering\";", "import { Plant } from \"../domain/plant\";", "",
    "export class WateringStore implements Watering {", "  constructor(private readonly pool: Pool) {}", "", "  litresFor(name: string): number {", "    return name.length;", "  }", "",
    "  plan(plant: Plant): string {", "    return plant.name;", "  }", "}"],
};

test("should join the domain and the ports folders into 1 core when they import each other and the adapters import them", () => {
  // given
  const change = { [`${GARDEN}/domain/plant.ts`]: PORTS_AND_ADAPTERS[`${GARDEN}/domain/plant.ts`].map(line => line.replace("litresFor(this.name)", "litresFor(this.name.trim())")) };

  // when
  const { step } = extractedOf(PORTS_AND_ADAPTERS, change);

  // then
  assert.deepEqual(coresOf(step, `${GARDEN}/domain/plant.ts`), [[`${GARDEN}/domain`, `${GARDEN}/ports`]]);
  assert.deepEqual(coresOf(step, `${GARDEN}/adapters/wateringStore.ts`), []);
});

const ORCHARD = "orchard/src/orchard";

const pythonPackage = folder => ({ [`${folder}/__init__.py`]: [""] });

const RINGS = {
  "orchard/pyproject.toml": ["[project]", "name = \"orchard\""],
  ...pythonPackage(ORCHARD),
  ...pythonPackage(`${ORCHARD}/app`),
  ...pythonPackage(`${ORCHARD}/app/entities`),
  ...pythonPackage(`${ORCHARD}/app/usecases`),
  ...pythonPackage(`${ORCHARD}/interface`),
  ...pythonPackage(`${ORCHARD}/frameworks`),
  [`${ORCHARD}/app/entities/tree.py`]: ["from dataclasses import dataclass", "", "", "@dataclass", "class Tree:", "    variety: str", "    rows: int", "", "    def yield_estimate(self) -> int:", "        return self.rows * 40"],
  [`${ORCHARD}/app/usecases/plan_harvest.py`]: ["from orchard.app.entities.tree import Tree", "", "", "class PlanHarvest:", "    def crates_for(self, tree: Tree) -> int:", "        return tree.yield_estimate() // 20"],
  [`${ORCHARD}/interface/harvest_view.py`]: ["from orchard.app.usecases.plan_harvest import PlanHarvest", "from orchard.app.entities.tree import Tree", "", "", "class HarvestView:",
    "    def crates(self, variety: str, rows: int) -> int:", "        return PlanHarvest().crates_for(Tree(variety, rows))"],
  [`${ORCHARD}/frameworks/storage.py`]: ["import sqlite3", "from orchard.interface.harvest_view import HarvestView", "", "", "class Storage:", "    def open_rows(self) -> int:",
    "        return len(sqlite3.connect(\"orchard.db\").execute(\"select 1\").fetchall()) + HarvestView().crates(\"gala\", 1)"],
};

test("should find the rings one inside the next: the entities inside the app core, and the use cases in the app core only", () => {
  // given
  const change = { [`${ORCHARD}/app/entities/tree.py`]: RINGS[`${ORCHARD}/app/entities/tree.py`].map(line => line.replace("* 40", "* 42")) };

  // when
  const { step } = extractedOf(RINGS, change);

  // then
  assert.deepEqual(coresOf(step, `${ORCHARD}/app/entities/tree.py`), [[`${ORCHARD}/app/entities`], [`${ORCHARD}/app`]]);
  assert.deepEqual(coresOf(step, `${ORCHARD}/app/usecases/plan_harvest.py`), [[`${ORCHARD}/app`]]);
  assert.deepEqual(coresOf(step, `${ORCHARD}/frameworks/storage.py`), []);
});

const SHOP = "greenshop/src/main/java/com/example/greenshop";

const shopFile = (packageName, imports, lines) => [`package com.example.greenshop.${packageName};`, "", ...imports.map(imported => `import ${imported};`), "", ...lines];

const LAYERED = {
  "greenshop/pom.xml": ["<project><artifactId>greenshop</artifactId></project>"],
  [`${SHOP}/controller/PotController.java`]: shopFile("controller", ["com.example.greenshop.service.PotService"], [
    "public class PotController {", "    private final PotService potService = new PotService();", "", "    public long price(String pot) {", "        return potService.priceOf(pot);", "    }", "}"]),
  [`${SHOP}/service/PotService.java`]: shopFile("service", ["com.example.greenshop.repository.PotRepository", "com.example.greenshop.service.pricing.PotPricing"], [
    "public class PotService {", "    private final PotRepository potRepository = new PotRepository();", "", "    public long priceOf(String pot) {",
    "        return new PotPricing().withGlaze(potRepository.basePriceOf(pot));", "    }", "}"]),
  [`${SHOP}/service/pricing/PotPricing.java`]: shopFile("service.pricing", [], [
    "public class PotPricing {", "    public long withGlaze(long basePrice) {", "        return basePrice + 150;", "    }", "}"]),
  [`${SHOP}/service/checkout/PotCheckout.java`]: shopFile("service.checkout", ["com.example.greenshop.service.pricing.PotPricing"], [
    "public class PotCheckout {", "    public long total(long basePrice, int count) {", "        return new PotPricing().withGlaze(basePrice) * count;", "    }", "}"]),
  [`${SHOP}/repository/PotRepository.java`]: shopFile("repository", ["java.sql.Connection", "java.sql.DriverManager"], [
    "public class PotRepository {", "    public long basePriceOf(String pot) {", "        try (Connection connection = DriverManager.getConnection(\"jdbc:h2:mem:pots\")) {",
    "            return connection.hashCode();", "        } catch (Exception failure) {", "            return 0;", "        }", "    }", "}"]),
};

test("should find no core among the layers when the bottom layer reads a database", () => {
  // given
  const change = { [`${SHOP}/service/PotService.java`]: LAYERED[`${SHOP}/service/PotService.java`].map(line => line.replace("public long priceOf", "public final long priceOf")) };

  // when
  const { step } = extractedOf(LAYERED, change);

  // then
  assert.deepEqual(coresOf(step, `${SHOP}/repository/PotRepository.java`), []);
  assert.deepEqual(coresOf(step, `${SHOP}/service/PotService.java`), []);
});

test("should find a business package inside the service layer as a core at its own level", () => {
  // given
  const change = { [`${SHOP}/service/pricing/PotPricing.java`]: LAYERED[`${SHOP}/service/pricing/PotPricing.java`].map(line => line.replace("+ 150", "+ 175")) };

  // when
  const { step } = extractedOf(LAYERED, change);

  // then
  assert.deepEqual(coresOf(step, `${SHOP}/service/pricing/PotPricing.java`), [[`${SHOP}/service/pricing`]]);
  assert.deepEqual(coresOf(step, `${SHOP}/service/checkout/PotCheckout.java`), []);
});

const ALLOTMENT = "allotment/src";

const TWO_WAY = {
  "allotment/package.json": ["{ \"name\": \"allotment\" }"],
  [`${ALLOTMENT}/plots/plot.ts`]: ["import { Seed } from \"../seeds/seed\";", "", "export class Plot {", "  sow(seed: Seed): string {", "    return seed.kind;", "  }", "}"],
  [`${ALLOTMENT}/seeds/seed.ts`]: ["import { Plot } from \"../plots/plot\";", "", "export class Seed {", "  constructor(readonly kind: string) {}", "", "  into(plot: Plot): string {", "    return plot.sow(this);", "  }", "}"],
  [`${ALLOTMENT}/harvest/basket.ts`]: ["import { Plot } from \"../plots/plot\";", "", "export class Basket {", "  fill(plot: Plot): Plot {", "    return plot;", "  }", "}"],
  [`${ALLOTMENT}/plots/rota.ts`]: ["import { Basket } from \"../harvest/basket\";", "", "export class Rota {", "  next(basket: Basket): Basket {", "    return basket;", "  }", "}"],
};

test("should find no core in a custom layout where every folder imports another both ways", () => {
  // given
  const change = { [`${ALLOTMENT}/plots/plot.ts`]: TWO_WAY[`${ALLOTMENT}/plots/plot.ts`].map(line => line.replace("return seed.kind;", "return seed.kind.trim();")) };

  // when
  const { step } = extractedOf(TWO_WAY, change);

  // then
  assert.deepEqual(coresOf(step, `${ALLOTMENT}/plots/plot.ts`), []);
  assert.deepEqual(coresOf(step, `${ALLOTMENT}/harvest/basket.ts`), []);
});

const withADomainFile = (name, imports, lines) => ({
  ...HEXAGONAL,
  [`${NURSERY}/app/domain/${name}.java`]: javaFile("app.domain", imports, lines),
});

test("should keep a core that calls a pure utility library from outside the repository as code", () => {
  // given
  const base = withADomainFile("VarietyLabel", ["org.leafkit.text.Casing"], [
    "public class VarietyLabel {",
    "",
    "    public String labelOf(Seedling seedling) {",
    "        return Casing.title(seedling.variety());",
    "    }",
    "}",
  ]);

  // when
  const { step } = extractedOf(base, A_SMALL_EDIT);

  // then
  assert.deepEqual(coresOf(step, `${NURSERY}/app/domain/SeedlingPricingService.java`), [[`${NURSERY}/app`]]);
});

test("should find no core where a folder of the group calls an HTTP client library", () => {
  // given
  const base = withADomainFile("VarietyCatalog", ["okhttp3.OkHttpClient", "okhttp3.Request"], [
    "public class VarietyCatalog {",
    "",
    "    private final OkHttpClient client = new OkHttpClient();",
    "",
    "    public Request lookupOf(Seedling seedling) {",
    "        return new Request.Builder().url(\"https://catalog.example/\" + seedling.variety()).build();",
    "    }",
    "}",
  ]);

  // when
  const { step } = extractedOf(base, A_SMALL_EDIT);

  // then
  assert.deepEqual(coresOf(step, `${NURSERY}/app/domain/SeedlingPricingService.java`), []);
});

const WITH_NESTED_PAIRS = {
  ...HEXAGONAL,
  [`${NURSERY}/in/web/labels/TrayLabel.java`]: javaFile("in.web.labels", [], ["public record TrayLabel(String text) {", "}"]),
  [`${NURSERY}/in/web/views/TrayView.java`]: javaFile("in.web.views", ["com.example.nursery.in.web.labels.TrayLabel"], [
    "public class TrayView {",
    "",
    "    public TrayLabel labelOf(String variety) {",
    "        return new TrayLabel(variety.toUpperCase());",
    "    }",
    "}",
  ]),
  [`${NURSERY}/app/domain/model/Tray.java`]: javaFile("app.domain.model", [], ["public record Tray(int cells) {", "}"]),
  [`${NURSERY}/app/domain/services/TrayCount.java`]: javaFile("app.domain.services", ["com.example.nursery.app.domain.model.Tray"], [
    "public class TrayCount {",
    "",
    "    public int cellsOf(Tray tray) {",
    "        return tray.cells();",
    "    }",
    "}",
  ]),
};

test("should find no core inside an adapter folder where one sub-folder imports the other", () => {
  // given
  const { step } = extractedOf(WITH_NESTED_PAIRS, A_SMALL_EDIT);

  // when
  const cores = coresOf(step, `${NURSERY}/in/web/labels/TrayLabel.java`);

  // then
  assert.deepEqual(cores, []);
});

test("should find no nested core inside the domain of a core whose folders import each other", () => {
  // given
  const { step } = extractedOf(WITH_NESTED_PAIRS, A_SMALL_EDIT);

  // when
  const cores = coresOf(step, `${NURSERY}/app/domain/model/Tray.java`);

  // then
  assert.deepEqual(cores, [[`${NURSERY}/app`]]);
});

test("should leave out of the neighbours a core class that only the core calls, even where an adapter calls a method of the same name on its own type", () => {
  // given
  const base = {
    ...HEXAGONAL,
    [`${NURSERY}/in/SeasonBanner.java`]: javaFile("in", [], [
      "public class SeasonBanner {",
      "",
      "    public boolean inSeason(String variety) {",
      "        return !variety.isEmpty();",
      "    }",
      "",
      "    public String banner(SeasonBanner banner, String variety) {",
      "        return banner.inSeason(variety) ? variety : \"\";",
      "    }",
      "}",
    ]),
  };

  // when
  const { step } = extractedOf(base, QUOTE_MERGING_CHANGE);

  // then
  const [relation] = step.relations.coreOperations;
  assert.deepEqual(relation.neighbours.map(neighbour => neighbour.name), ["SeedlingPricing"]);
  assert.equal(relation.neighbourCount, 1);
});

test("should not count a result of the operation's own type as its own output taken back", () => {
  // given
  const change = {
    [`${NURSERY}/app/domain/PriceQuote.java`]: javaFile("app.domain", ["java.util.List"], [
      "public record PriceQuote(String variety, long cents) {",
      "",
      "    public static PriceQuote of(String variety, long cents) {",
      "        return new PriceQuote(variety, cents);",
      "    }",
      "",
      "    public static PriceQuote merged(List<PriceQuote> quotes) {",
      "        return new PriceQuote(\"basket\", quotes.stream().mapToLong(PriceQuote::cents).sum());",
      "    }",
      "}",
    ]),
    [`${NURSERY}/in/QuoteBoard.java`]: javaFile("in", ["com.example.nursery.app.domain.PriceQuote", "java.util.List"], [
      "public class QuoteBoard {",
      "",
      "    public PriceQuote boardOf(String variety) {",
      "        return PriceQuote.merged(List.of(PriceQuote.of(variety, 100)));",
      "    }",
      "}",
    ]),
  };

  // when
  const { step } = extractedOf(HEXAGONAL, change);

  // then
  const relation = step.relations.coreOperations.find(coreOperation => coreOperation.displayName === "PriceQuote");
  assert.ok(relation);
  assert.deepEqual(relation.ownOutput, []);
});

test("should show only the neighbours that share a type name with the operation, and still count every neighbour", () => {
  // given
  const base = {
    ...HEXAGONAL,
    [`${NURSERY}/app/domain/GrowthStage.java`]: javaFile("app.domain", [], ["public enum GrowthStage {", "    SEED, SPROUT;", "", "    public boolean isSown() {", "        return this != SEED;", "    }", "}"]),
    [`${NURSERY}/in/StageView.java`]: javaFile("in", ["com.example.nursery.app.domain.GrowthStage"], [
      "public class StageView {",
      "",
      "    public boolean sown(GrowthStage stage) {",
      "        return stage.isSown();",
      "    }",
      "}",
    ]),
  };

  // when
  const { step } = extractedOf(base, QUOTE_MERGING_CHANGE);

  // then
  const [relation] = step.relations.coreOperations;
  assert.deepEqual(relation.neighbours.map(neighbour => neighbour.name), ["SeedlingPricing"]);
  assert.equal(relation.neighbourCount, 2);
});
