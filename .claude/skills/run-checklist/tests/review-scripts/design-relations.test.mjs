import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));

const patchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of patchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const RENTAL = "rental/src/main/java/com/example/rental";

const javaFile = (folder, lines) => [`package com.example.rental.${folder};`, "", ...lines];

const relationsOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree, relations: step.relations };
};

const patchRelationsOf = (base, change) => {
  const { diff } = scratchChange(base, change);
  const folder = createTemporaryFolder("laminar-design-patch-");
  patchFolders.push(folder);
  fs.writeFileSync(path.join(folder, "change.diff"), diff);
  const step = new WalkedExtract(ChangeReader.createFromPatch(path.join(folder, "change.diff"), null, []));
  step.run();
  return step.relations;
};

const displayNamesOf = methods => methods.map(method => method.displayName).sort();

const RENTAL_SESSION = javaFile("desk", [
  "public class RentalSession {",
  "",
  "    private final java.util.Map<String, Object> values;",
  "",
  "    public RentalSession(java.util.Map<String, Object> values) {",
  "        this.values = values;",
  "    }",
  "",
  "    public Object value(String key) {",
  "        return values.get(key);",
  "    }",
  "}",
]);

const REQUESTS = {
  [`${RENTAL}/desk/HireRequest.java`]: javaFile("desk", ["public record HireRequest(String bikeCode, Integer hours) {", "}"]),
  [`${RENTAL}/desk/ExtensionRequest.java`]: javaFile("desk", ["public record ExtensionRequest(String hireCode, Integer extraHours) {", "}"]),
  [`${RENTAL}/desk/RentalSession.java`]: RENTAL_SESSION,
  [`${RENTAL}/desk/ReturnDesk.java`]: javaFile("desk", [
    "public class ReturnDesk {",
    "",
    "    public String bayOf(RentalSession session) {",
    "        return String.valueOf(session.value(\"returnBay\"));",
    "    }",
    "}",
  ]),
};

const HIRE_WINDOW = javaFile("desk", [
  "import java.util.Optional;",
  "",
  "public record HireWindow(int hours) {",
  "",
  "    public static HireWindow resolve(RentalSession session, HireRequest request) {",
  "        return fromSession(session)",
  "                .or(() -> fromHire(request))",
  "                .orElseGet(HireWindow::standard);",
  "    }",
  "",
  "    public static HireWindow resolve(RentalSession session, ExtensionRequest request) {",
  "        return fromSession(session)",
  "                .or(() -> fromExtension(request))",
  "                .orElseGet(HireWindow::standard);",
  "    }",
  "",
  "    static Optional<HireWindow> fromSession(RentalSession session) {",
  "        return Optional.ofNullable(session.value(\"hireHours\")).map(HireWindow::toWindow);",
  "    }",
  "",
  "    static Optional<HireWindow> fromHire(HireRequest request) {",
  "        return Optional.ofNullable(request.hours()).map(HireWindow::new);",
  "    }",
  "",
  "    static Optional<HireWindow> fromExtension(ExtensionRequest request) {",
  "        return Optional.ofNullable(request.extraHours()).map(HireWindow::new);",
  "    }",
  "",
  "    public static HireWindow standard() {",
  "        return new HireWindow(4);",
  "    }",
  "",
  "    private static HireWindow toWindow(Object stored) {",
  "        return new HireWindow(Integer.parseInt(stored.toString()));",
  "    }",
  "}",
]);

test("should group both resolve methods with every fragment when 2 rule methods share a session lookup", () => {
  // given
  const change = { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW };

  // when
  const { relations } = relationsOf(REQUESTS, change);

  // then
  assert.equal(relations.chainGroups.length, 1);
  assert.deepEqual(displayNamesOf(relations.chainGroups[0].methods), [
    "HireWindow#fromExtension", "HireWindow#fromHire", "HireWindow#fromSession",
    "HireWindow#resolve", "HireWindow#resolve", "HireWindow#standard", "HireWindow#toWindow",
  ]);
  assert.deepEqual(relations.chainGroups[0].methods.find(method => method.displayName === "HireWindow#fromSession").calledAt.map(place => place.line), [8, 14]);
});

test("should stop at a method that code outside the chain also calls, and count those callers", () => {
  // given
  const change = { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW };

  // when
  const { relations } = relationsOf(REQUESTS, change);

  // then
  const stops = relations.chainGroups[0].stops;
  assert.deepEqual(displayNamesOf(stops), ["RentalSession#value"]);
  assert.equal(stops[0].callersOutside, 1);
  assert.deepEqual(stops[0].lines.map(line => line.line), [11]);
  assert.ok(relations.chainGroups[0].methods.every(method => method.path.startsWith(RENTAL)));
});

const lateFeeOf = feeLine => javaFile("desk", [
  "public class LateFee {",
  "",
  "    public int feeFor(int minutes) {",
  `        ${feeLine}`,
  "    }",
  "",
  "    private int stepOne(int minutes) {",
  "        return stepTwo(minutes);",
  "    }",
  "",
  "    private int stepTwo(int minutes) {",
  "        return stepThree(minutes);",
  "    }",
  "",
  "    private int stepThree(int minutes) {",
  "        return stepFour(minutes);",
  "    }",
  "",
  "    private int stepFour(int minutes) {",
  "        return minutes * 3;",
  "    }",
  "}",
]);

test("should walk 3 steps down from a changed method and no further", () => {
  // given
  const base = { ...REQUESTS, [`${RENTAL}/desk/LateFee.java`]: lateFeeOf("return minutes * 2;") };
  const change = { [`${RENTAL}/desk/LateFee.java`]: lateFeeOf("return stepOne(minutes);") };

  // when
  const { relations } = relationsOf(base, change);

  // then
  assert.equal(relations.chainGroups.length, 1);
  assert.deepEqual(displayNamesOf(relations.chainGroups[0].methods), ["LateFee#feeFor", "LateFee#stepOne", "LateFee#stepThree", "LateFee#stepTwo"]);
  assert.deepEqual(relations.chainGroups[0].stops, []);
});

test("should judge no chain when every method it calls also has a caller outside the chain", () => {
  // given
  const base = {
    ...REQUESTS,
    [`${RENTAL}/desk/Tariff.java`]: javaFile("desk", [
      "public class Tariff {",
      "",
      "    public static int hourlyRate(String bikeCode) {",
      "        return bikeCode.startsWith(\"E\") ? 6 : 3;",
      "    }",
      "}",
    ]),
    [`${RENTAL}/desk/PriceBoard.java`]: javaFile("desk", [
      "public class PriceBoard {",
      "",
      "    public String rateLine(String bikeCode) {",
      "        return bikeCode + \" \" + Tariff.hourlyRate(bikeCode);",
      "    }",
      "}",
    ]),
  };
  const change = {
    [`${RENTAL}/desk/HireQuote.java`]: javaFile("desk", [
      "public class HireQuote {",
      "",
      "    public int priceOf(HireRequest request) {",
      "        return Tariff.hourlyRate(request.bikeCode()) * request.hours();",
      "    }",
      "}",
    ]),
  };

  // when
  const { relations } = relationsOf(base, change);

  // then
  assert.deepEqual(relations.chainGroups, []);
});

test("should keep 2 chains apart when they share no method, even in 1 class", () => {
  // given
  const change = {
    [`${RENTAL}/desk/HelmetDesk.java`]: javaFile("desk", [
      "public class HelmetDesk {",
      "",
      "    public String sizeFor(int headCentimetres) {",
      "        return sizeLetter(headCentimetres);",
      "    }",
      "",
      "    public int depositFor(String helmetCode) {",
      "        return depositCents(helmetCode);",
      "    }",
      "",
      "    private String sizeLetter(int headCentimetres) {",
      "        return headCentimetres > 58 ? \"L\" : \"M\";",
      "    }",
      "",
      "    private int depositCents(String helmetCode) {",
      "        return helmetCode.length() * 100;",
      "    }",
      "}",
    ]),
  };

  // when
  const { relations } = relationsOf(REQUESTS, change);

  // then
  assert.deepEqual(relations.chainGroups.map(group => displayNamesOf(group.methods)).sort(), [
    ["HelmetDesk#depositCents", "HelmetDesk#depositFor"],
    ["HelmetDesk#sizeFor", "HelmetDesk#sizeLetter"],
  ]);
});

const LIBRARY = "library/src/main/java/com/example/library";

const libraryFile = (folder, lines) => [`package com.example.library.${folder};`, "", ...lines];

const loanPeriodOf = extraLines => libraryFile("loans", [
  "import java.util.Optional;",
  "",
  "public record LoanPeriod(int days) {",
  "",
  ...extraLines,
  "    static Optional<LoanPeriod> from(MemberCard card) {",
  "        return Optional.ofNullable(card.loanDays()).map(LoanPeriod::new);",
  "    }",
  "",
  "    static Optional<LoanPeriod> from(BorrowRequest request) {",
  "        return Optional.ofNullable(request.days()).map(LoanPeriod::new);",
  "    }",
  "",
  "    static LoanPeriod standard() {",
  "        return new LoanPeriod(21);",
  "    }",
  "}",
]);

const RESOLVE_LINES = [
  "    public static LoanPeriod resolve(MemberCard card, BorrowRequest request) {",
  "        return from(card)",
  "                .or(() -> from(request))",
  "                .orElseGet(LoanPeriod::standard);",
  "    }",
  "",
];

const LIBRARY_BASE = {
  [`${LIBRARY}/loans/MemberCard.java`]: libraryFile("loans", ["public record MemberCard(String memberCode, Integer loanDays) {", "}"]),
  [`${LIBRARY}/loans/BorrowRequest.java`]: libraryFile("loans", ["public record BorrowRequest(String isbn, Integer days) {", "}"]),
  [`${LIBRARY}/loans/LoanPeriod.java`]: loanPeriodOf([]),
  [`${LIBRARY}/shelves/ShelfCode.java`]: libraryFile("shelves", [
    "public record ShelfCode(String aisle, int bay) {",
    "",
    "    public static ShelfCode from(String text) {",
    "        String[] parts = text.split(\"-\");",
    "        return new ShelfCode(parts[0], Integer.parseInt(parts[1]));",
    "    }",
    "}",
  ]),
  [`${LIBRARY}/shelves/Catalogue.java`]: libraryFile("shelves", [
    "public class Catalogue {",
    "",
    "    public ShelfCode shelfOf(String label) {",
    "        return ShelfCode.from(label);",
    "    }",
    "}",
  ]),
  [`${LIBRARY}/returns/ReturnSlip.java`]: libraryFile("returns", [
    "public record ReturnSlip(String isbn, String branch) {",
    "",
    "    static ReturnSlip from(String isbn, String branch) {",
    "        return new ReturnSlip(isbn, branch);",
    "    }",
    "",
    "    public static ReturnSlip atMainBranch(String isbn) {",
    "        return from(isbn, \"main\");",
    "    }",
    "}",
  ]),
  [`${LIBRARY}/fines/FineNotice.java`]: libraryFile("fines", [
    "public record FineNotice(String memberCode, int cents) {",
    "",
    "    public static FineNotice from(String memberCode, int overdueDays) {",
    "        return new FineNotice(memberCode, overdueDays * 25);",
    "    }",
    "}",
  ]),
  [`${LIBRARY}/fines/OverdueDesk.java`]: libraryFile("fines", [
    "import java.time.LocalDate;",
    "import java.time.temporal.TemporalAccessor;",
    "",
    "public class OverdueDesk {",
    "",
    "    public FineNotice noticeFor(String memberCode, int from) {",
    "        return FineNotice.from(memberCode, from);",
    "    }",
    "",
    "    public LocalDate dueDateOf(TemporalAccessor stamp) {",
    "        System.out.println(\"due date read from the scanner\");",
    "        return LocalDate.from(stamp);",
    "    }",
    "}",
  ]),
};

const LOAN_CHANGE = { [`${LIBRARY}/loans/LoanPeriod.java`]: loanPeriodOf(RESOLVE_LINES) };

const loanGroupOf = relations => relations.chainGroups.find(group => group.methods.some(method => method.displayName === "LoanPeriod#resolve"));

test("should keep no outside caller for a from method called only by its own class while other classes call their own from", () => {
  // given
  const base = LIBRARY_BASE;

  // when
  const { relations } = relationsOf(base, LOAN_CHANGE);

  // then
  const group = loanGroupOf(relations);
  assert.deepEqual(displayNamesOf(group.methods), ["LoanPeriod#from", "LoanPeriod#from", "LoanPeriod#resolve", "LoanPeriod#standard"]);
  assert.ok(group.methods.filter(method => method.displayName === "LoanPeriod#from").every(method => method.callersOutside === 0));
  assert.deepEqual(group.stops, []);
});

test("should count a caller in another class that calls from through the declaring type's name", () => {
  // given
  const base = {
    ...LIBRARY_BASE,
    [`${LIBRARY}/loans/RenewalDesk.java`]: libraryFile("loans", [
      "public class RenewalDesk {",
      "",
      "    public int daysLeftFor(MemberCard card) {",
      "        return LoanPeriod.from(card).map(LoanPeriod::days).orElse(0);",
      "    }",
      "}",
    ]),
  };

  // when
  const { relations } = relationsOf(base, LOAN_CHANGE);

  // then
  const group = loanGroupOf(relations);
  assert.ok(group.stops.some(stop => stop.displayName === "LoanPeriod#from" && stop.callersOutside === 1));
});

test("should count a caller that calls from on a receiver whose type is unknown", () => {
  // given
  const base = {
    ...LIBRARY_BASE,
    [`${LIBRARY}/loans/HoldShelf.java`]: libraryFile("loans", [
      "public class HoldShelf {",
      "",
      "    public Object periodFor(MemberCard card) {",
      "        var periods = PeriodDirectory.lookup(card.memberCode());",
      "        return periods.from(card);",
      "    }",
      "}",
    ]),
  };

  // when
  const { relations } = relationsOf(base, LOAN_CHANGE);

  // then
  const group = loanGroupOf(relations);
  assert.ok(group.stops.some(stop => stop.displayName === "LoanPeriod#from" && stop.callersOutside === 1));
});

test("should build no relation when only a patch is given, because the callers outside the patch are unknown", () => {
  // given
  const change = { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW };

  // when
  const relations = patchRelationsOf(REQUESTS, change);

  // then
  assert.deepEqual(relations, { chainGroups: [], parameterRelations: [], coreOperations: [], inOutOperations: [], rebuiltValues: [], memberGroups: [], variantTypes: [], entryBoundaries: [] });
});

const TOUR_REQUEST_BEFORE = javaFile("tour", ["public record TourRequest(String cityCode, String tourDate) {", "}"]);

const TOUR_REQUEST_AFTER = javaFile("tour", ["public record TourRequest(String cityCode, String tourDate, int riders, String guideLanguage) {", "}"]);

const GROUP_BOOKING = javaFile("tour", ["public record GroupBookingRequest(String cityCode, String tourDate, int riders, String guideLanguage) {", "}"]);

const tourServiceOf = priceLine => javaFile("tour", [
  "public class TourService {",
  "",
  "    public java.util.List<String> routesOf(TourRequest request) {",
  "        return java.util.List.of(request.cityCode());",
  "    }",
  "",
  "    public boolean isOpen(TourRequest request) {",
  "        return !request.tourDate().isEmpty();",
  "    }",
  "",
  "    public int priceOf(TourRequest request) {",
  `        ${priceLine}`,
  "    }",
  "}",
]);

const TOUR_DESK = javaFile("tour", [
  "public class TourDesk {",
  "",
  "    private final TourService tours;",
  "",
  "    public TourDesk(TourService tours) {",
  "        this.tours = tours;",
  "    }",
  "",
  "    public java.util.List<String> routes(TourRequest request) {",
  "        return tours.routesOf(request);",
  "    }",
  "",
  "    public int price(TourRequest request) {",
  "        return tours.priceOf(request);",
  "    }",
  "}",
]);

const plannerOf = lines => javaFile("tour", ["public class TourPlanner {", "", ...lines, "}"]);

const TOUR_BASE = {
  [`${RENTAL}/tour/TourRequest.java`]: TOUR_REQUEST_BEFORE,
  [`${RENTAL}/tour/GroupBookingRequest.java`]: GROUP_BOOKING,
  [`${RENTAL}/tour/TourService.java`]: tourServiceOf("return request.cityCode().length() * 10;"),
  [`${RENTAL}/tour/TourDesk.java`]: TOUR_DESK,
  [`${RENTAL}/tour/TourPlanner.java`]: plannerOf([
    "    public int plan(String cityCode, String tourDate) {",
    "        return new TourService().priceOf(new TourRequest(cityCode, tourDate));",
    "    }",
  ]),
};

const TOUR_CHANGE = {
  [`${RENTAL}/tour/TourRequest.java`]: TOUR_REQUEST_AFTER,
  [`${RENTAL}/tour/TourService.java`]: tourServiceOf("return request.cityCode().length() * 10 * request.riders() + request.guideLanguage().length();"),
  [`${RENTAL}/tour/TourPlanner.java`]: plannerOf([
    "    public int plan(String cityCode, String tourDate, int riders, String guideLanguage) {",
    "        TourRequest tour = new TourRequest(cityCode, tourDate, riders, guideLanguage);",
    "        GroupBookingRequest group = new GroupBookingRequest(cityCode, tourDate, riders, guideLanguage);",
    "        return new TourService().priceOf(tour) + group.riders();",
    "    }",
  ]),
};

const readsByOperation = relation => Object.fromEntries(relation.operations.map(operation => [operation.displayName, operation.reads]));

test("should list every operation that takes the widened type with the members each one reads", () => {
  // given
  const base = TOUR_BASE;

  // when
  const { relations } = relationsOf(base, TOUR_CHANGE);

  // then
  const relation = relations.parameterRelations.find(parameterRelation => parameterRelation.name === "TourRequest");
  assert.deepEqual(relation.members, ["cityCode", "tourDate", "riders", "guideLanguage"]);
  assert.deepEqual(relation.added, ["riders", "guideLanguage"]);
  assert.deepEqual(readsByOperation(relation), {
    "TourDesk#routes": ["cityCode"],
    "TourDesk#price": ["cityCode", "riders", "guideLanguage"],
    "TourService#routesOf": ["cityCode"],
    "TourService#isOpen": ["tourDate"],
    "TourService#priceOf": ["cityCode", "riders", "guideLanguage"],
  });
});

test("should follow the whole value into the operation it is passed on to", () => {
  // given
  const base = TOUR_BASE;

  // when
  const { relations } = relationsOf(base, TOUR_CHANGE);

  // then
  const routes = relations.parameterRelations.find(parameterRelation => parameterRelation.name === "TourRequest").operations.find(operation => operation.displayName === "TourDesk#routes");
  assert.deepEqual(routes.passedOn, [{ line: 12, to: "TourService#routesOf" }]);
  assert.equal(routes.readsKnown, true);
});

test("should name the type with the same members and the method that fills both", () => {
  // given
  const base = TOUR_BASE;

  // when
  const { relations } = relationsOf(base, TOUR_CHANGE);

  // then
  const relation = relations.parameterRelations.find(parameterRelation => parameterRelation.name === "TourRequest");
  assert.deepEqual(relation.twins.map(twin => twin.name), ["GroupBookingRequest"]);
  assert.deepEqual(relation.filledTogether.map(place => [place.displayName, place.names.map(named => named.name).sort()]), [
    ["TourPlanner#plan", ["GroupBookingRequest", "TourRequest"]],
  ]);
});

test("should build no parameter relation when every operation that takes the type reads the members the change added", () => {
  // given
  const base = {
    [`${RENTAL}/tour/TourRequest.java`]: TOUR_REQUEST_BEFORE,
    [`${RENTAL}/tour/TourService.java`]: javaFile("tour", [
      "public class TourService {",
      "",
      "    public int priceOf(TourRequest request) {",
      "        return request.cityCode().length();",
      "    }",
      "}",
    ]),
  };
  const change = {
    [`${RENTAL}/tour/TourRequest.java`]: TOUR_REQUEST_AFTER,
    [`${RENTAL}/tour/TourService.java`]: javaFile("tour", [
      "public class TourService {",
      "",
      "    public int priceOf(TourRequest request) {",
      "        return request.cityCode().length() * request.riders() + request.guideLanguage().length();",
      "    }",
      "}",
    ]),
  };

  // when
  const { relations } = relationsOf(base, change);

  // then
  assert.deepEqual(relations.parameterRelations, []);
});

test("should hand a chain group to the over-extraction judge with D1 and a parameter relation to the scoped parameters judge with D2", () => {
  // given
  const { step, tree } = relationsOf({ ...REQUESTS, ...TOUR_BASE }, { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW, ...TOUR_CHANGE });
  const extracted = { mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations };

  // when
  const prepared = new PrepareStep(extracted).run();

  // then
  const everyDesignCodeUnderReview = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "DESIGN");
  assert.deepEqual(everyDesignCodeUnderReview.map(designCodeUnderReview => [designCodeUnderReview.relation, designCodeUnderReview.displayName, designCodeUnderReview.judgeType, designCodeUnderReview.checks.map(check => check.id)]), [
    ["chain group", "HireWindow#resolve", "judge-design-over-extraction", ["D1"]],
    ["parameter type", "TourRequest", "judge-design-scoped-parameters", ["D2"]],
  ]);
});

test("should schedule only the parameter relation when the review keeps only the scoped parameters judge", () => {
  // given
  const { step, tree } = relationsOf({ ...REQUESTS, ...TOUR_BASE }, { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW, ...TOUR_CHANGE });
  const extracted = { mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations };

  // when
  const prepared = new PrepareStep(extracted, { filter: new ReviewFilter({ judges: ["design-scoped-parameters"] }) }).run();

  // then
  const everyDesignCodeUnderReview = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "DESIGN");
  assert.deepEqual(everyDesignCodeUnderReview.map(designCodeUnderReview => [designCodeUnderReview.relation, designCodeUnderReview.displayName, designCodeUnderReview.judgeType]), [
    ["parameter type", "TourRequest", "judge-design-scoped-parameters"],
  ]);
});

test("should keep every design judge of a relation when the review names the retired design-abstraction judge", () => {
  // given
  const retiredNames = ["design-abstraction", "judge-design-abstraction", "laminar-review-judge-design-abstraction"];

  // when
  const kept = retiredNames.map(name => new ReviewFilter({ judges: [name] }).judges);

  // then
  for (const judges of kept) assert.deepEqual(judges, ["judge-design-over-extraction", "judge-design-scoped-parameters", "judge-design-leaked-details", "judge-design-missing-boundary", "judge-design-type-per-variant"]);
});

test("should schedule the chain group and the parameter relation when the review names the retired design-abstraction judge", () => {
  // given
  const { step, tree } = relationsOf({ ...REQUESTS, ...TOUR_BASE }, { [`${RENTAL}/desk/HireWindow.java`]: HIRE_WINDOW, ...TOUR_CHANGE });
  const extracted = { mode: "REPOSITORY", target: "/repo", abstractions: tree.convertToJson(), ...step.relations };

  // when
  const prepared = new PrepareStep(extracted, { filter: new ReviewFilter({ judges: ["simplicity-method", "design-abstraction"] }) }).run();

  // then
  const everyDesignCodeUnderReview = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "DESIGN");
  assert.deepEqual(everyDesignCodeUnderReview.map(designCodeUnderReview => designCodeUnderReview.judgeType), ["judge-design-over-extraction", "judge-design-scoped-parameters"]);
});
