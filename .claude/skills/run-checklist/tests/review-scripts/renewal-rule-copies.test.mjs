import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";
import { CATALOG_LOAN_MAPPER, CATALOG_REMINDER_MAPPER, LOAN_STATISTICS, LOAN_TERMS, REMINDER_PLANNER, REMINDERS_THAT_ASK_THE_TERMS, REMINDERS_THAT_RESTATE_THE_RULES, THE_LOANS_MODULE } from "./library-renewal-fixture.mjs";

const { collectReadsInDecisions, derivesTheValue } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs"));
const { joinStatementTexts } = await import(path.join(scripts, "code/index.mjs"));

const { formatPlaceList } = await import(path.join(scripts, "review/judges/messages/PlaceList.mjs"));

test.after(removeScratchRepositories);

const findDecisionPlaces = abstraction => abstraction.sameDecisionAt ?? [];

const methodNamed = (tree, filePath, name) => tree.listEveryAbstraction().find(abstraction => abstraction.path === filePath && abstraction.name === name);

const placesFoundBy = (abstraction, kinds) => findDecisionPlaces(abstraction)
  .filter(occurrence => kinds.includes(occurrence.kind))
  .flatMap(occurrence => occurrence.places.map(place => `${path.posix.basename(place.path)}:${place.line}`));

const READ_KINDS = ["READ_IDENTIFIER", "SHARED_READS"];

test("should find the record method that states the lending rule when a planner restates it over 3 lines", () => {
  // given
  const tree = extractedChange(THE_LOANS_MODULE, REMINDERS_THAT_RESTATE_THE_RULES);

  // when
  const places = placesFoundBy(methodNamed(tree, REMINDER_PLANNER, "reminderDateFor"), READ_KINDS);

  // then
  assert.ok(places.includes(`${path.posix.basename(LOAN_TERMS)}:11`));
});

test("should find the record method by the 3 values its rule reads together with the restated rule", () => {
  // given
  const tree = extractedChange(THE_LOANS_MODULE, REMINDERS_THAT_RESTATE_THE_RULES);

  // when
  const sharedReads = findDecisionPlaces(methodNamed(tree, REMINDER_PLANNER, "reminderDateFor")).filter(occurrence => occurrence.kind === "SHARED_READS");

  // then
  assert.deepEqual(sharedReads.map(occurrence => occurrence.key), ["renewalAllowed, requestedDays, grantedDays"]);
  assert.deepEqual(sharedReads[0].places.map(place => `${path.posix.basename(place.path)}:${place.line}`), [`${path.posix.basename(LOAN_STATISTICS)}:8`, `${path.posix.basename(LOAN_TERMS)}:11`]);
});

test("should find the other decoding of the renewal code when a mapper decodes it by comparing it with a letter", () => {
  // given
  const tree = extractedChange(THE_LOANS_MODULE, REMINDERS_THAT_RESTATE_THE_RULES);

  // when
  const places = placesFoundBy(methodNamed(tree, CATALOG_REMINDER_MAPPER, "toReminderLoan"), READ_KINDS);

  // then
  assert.deepEqual(places, [`${path.posix.basename(CATALOG_LOAN_MAPPER)}:8`]);
});

test("should find no place by the values read when the planner asks the terms and the mapper passes the decoded flag through", () => {
  // given
  const tree = extractedChange(THE_LOANS_MODULE, REMINDERS_THAT_ASK_THE_TERMS);

  // when
  const plannerPlaces = placesFoundBy(methodNamed(tree, REMINDER_PLANNER, "reminderDateFor"), READ_KINDS);
  const mapperPlaces = placesFoundBy(methodNamed(tree, CATALOG_REMINDER_MAPPER, "toReminderLoan"), READ_KINDS);

  // then
  assert.deepEqual(plannerPlaces, []);
  assert.deepEqual(mapperPlaces, []);
});

test("should list no comparison of two loans field by field as a place that reads the same values together", () => {
  // given
  const comparison = {
    [`${path.posix.dirname(LOAN_STATISTICS)}/LoanTermsComparison.java`]: [
      "package com.example.library.loans.app;",
      "",
      "import com.example.library.loans.app.domain.LoanTerms;",
      "",
      "public class LoanTermsComparison {",
      "",
      "    public boolean sameLength(LoanTerms left, LoanTerms right) {",
      "        return left.requestedDays() == right.requestedDays() && left.grantedDays() == right.grantedDays();",
      "    }",
      "}",
    ],
  };

  // when
  const tree = extractedChange({ ...THE_LOANS_MODULE, ...comparison }, REMINDERS_THAT_RESTATE_THE_RULES);
  const places = placesFoundBy(methodNamed(tree, REMINDER_PLANNER, "reminderDateFor"), ["SHARED_READS"]);

  // then
  assert.ok(!places.includes("LoanTermsComparison.java:8"));
});

test("should join a condition and its 2 branches written over 3 lines into 1 statement", () => {
  // given
  const lines = [
    "        int lendingDays = terms.renewalAllowed()",
    "            ? terms.requestedDays()",
    "            : terms.grantedDays();",
    "        return borrowedOn.plusDays(lendingDays - 2);",
  ];

  // when
  const statements = joinStatementTexts(lines);

  // then
  assert.deepEqual(statements, [
    "int lendingDays = terms.renewalAllowed() ? terms.requestedDays() : terms.grantedDays();",
    "return borrowedOn.plusDays(lendingDays - 2);",
  ]);
});

test("should read a value through a call with no argument and leave out a call that takes one and the value a line assigns", () => {
  // given
  const lines = ["        boolean overdue = loan.returnedOn() == null && loan.daysLate(today) > graceDays;"];

  // when
  const read = collectReadsInDecisions(lines, "isOverdue", word => word === "graceDays").map(({ identifier }) => identifier);

  // then
  assert.ok(read.includes("returnedOn"));
  assert.ok(read.includes("graceDays"));
  assert.ok(!read.includes("daysLate"));
  assert.ok(!read.includes("overdue"));
});

test("should take a line that turns the renewal code into a flag named for the rule as a place that derives the same value", () => {
  // given
  const line = "            .renewalAllowed(StringUtils.isNotBlank(response.renewalCode()))";

  // when
  const derived = derivesTheValue(line, "renewalCode", "isRenewalAllowed");

  // then
  assert.equal(derived, true);
});

test("should take no line that passes the renewal code on as it is or under a name that says nothing more", () => {
  // given
  const passedOn = "            .renewalCode(response.renewalCode())";
  const wrappedUnderItsOwnName = "            .renewalCode(RenewalCode.of(response.renewalCode()))";

  // when
  const derivedFromThePassedOn = derivesTheValue(passedOn, "renewalCode", "isRenewalCodeAllowed");
  const derivedFromTheWrapped = derivesTheValue(wrappedUnderItsOwnName, "renewalCode", "isRenewalCodeAllowed");

  // then
  assert.equal(derivedFromThePassedOn, false);
  assert.equal(derivedFromTheWrapped, false);
});

test("should print the places found by the values read together and by the derived value under their own heads", () => {
  // given
  const place = { path: LOAN_TERMS, line: 11, text: "return renewalAllowed ? requestedDays : grantedDays;" };
  const createItems = items => ({
    listByRole: role => items.filter(item => item.role === role),
    findByRole: role => items.find(item => item.role === role),
  });
  const createFoundPlace = ({ path: source, line, text }) => ({ role: "foundPlace", place: { source, fromLine: line }, text, items: createItems([]) });
  const createSameWords = (kind, name, places) => ({ role: "sameWords", kind, name, items: createItems(places.map(createFoundPlace)) });
  const sameWordsOfTheRule = [
    createSameWords("SHARED_READS", "renewalAllowed, requestedDays, grantedDays", [place]),
    createSameWords("DERIVED_VALUE", "renewalCode", [{ ...place, path: CATALOG_LOAN_MAPPER, line: 8 }]),
  ];
  const judged = { path: REMINDER_PLANNER, isAClass: false, listItems: (declaration, role) => (role === "sameWords" ? sameWordsOfTheRule : []), findEnrichment: () => undefined };

  // when
  const filesBeside = [];
  const { placeList } = formatPlaceList(judged, { runFacts: {}, writeFileBeside: written => filesBeside.push(written) });
  const text = [placeList, ...filesBeside].join("\n");

  // then
  assert.match(text, /^Shared reads `renewalAllowed, requestedDays, grantedDays`/m);
  assert.match(text, /^Derived from `renewalCode`/m);
});

const LOAN_BADGE = "library-console/src/app/loans/loan-badge.component.ts";
const LOAN_RETURN = "library/src/main/java/com/example/library/loans/app/domain/LoanReturn.java";

const loanBadge = [
  "export class LoanBadgeComponent {",
  "  labelFor(loan: LoanSummary): string {",
  "    return loan.renewalAllowed ? `${loan.requestedDays} days` : `${loan.grantedDays} days`;",
  "  }",
  "}",
];

const loanReturn = [
  "package com.example.library.loans.app.domain;",
  "",
  "import java.time.LocalDate;",
  "",
  "public class LoanReturn {",
  "",
  "    private final LocalDate borrowedOn;",
  "",
  "    public LoanReturn(LocalDate borrowedOn) {",
  "        this.borrowedOn = borrowedOn;",
  "    }",
  "",
  "    public boolean isOpen() {",
  "        return borrowedOn != null;",
  "    }",
  "}",
];

const plannerCheckingItsParameter = [
  "package com.example.library.reminders.app;",
  "",
  "import java.time.LocalDate;",
  "",
  "public class ReminderPlanner {",
  "",
  "    public LocalDate firstReminderOn(LocalDate borrowedOn) {",
  "        if (borrowedOn == null) {",
  "            return LocalDate.now();",
  "        }",
  "        return borrowedOn.plusDays(7);",
  "    }",
  "}",
];

test("should list no place of another language for a value the planner reads through a call with no argument", () => {
  // given
  const base = { ...THE_LOANS_MODULE, [LOAN_BADGE]: loanBadge };

  // when
  const tree = extractedChange(base, REMINDERS_THAT_RESTATE_THE_RULES);
  const places = placesFoundBy(methodNamed(tree, REMINDER_PLANNER, "reminderDateFor"), READ_KINDS);

  // then
  assert.ok(places.includes(`${path.posix.basename(LOAN_TERMS)}:11`));
  assert.ok(!places.some(place => place.startsWith(path.posix.basename(LOAN_BADGE))));
});

test("should list no field of another type that shares its name with a parameter the planner checks", () => {
  // given
  const base = { ...THE_LOANS_MODULE, [LOAN_RETURN]: loanReturn };

  // when
  const tree = extractedChange(base, { [REMINDER_PLANNER]: plannerCheckingItsParameter });
  const places = placesFoundBy(methodNamed(tree, REMINDER_PLANNER, "firstReminderOn"), READ_KINDS);

  // then
  assert.deepEqual(places, []);
});

test("should list the console line of another language and no stylesheet when a shelf rule reads a field after a dot", () => {
  // given
  const shelfRules = "library/src/main/java/com/example/library/shelves/app/ShelfRules.java";
  const shelfCard = "library-console/src/app/shelves/shelf-card.component.ts";
  const shelfStyles = "library-console/src/styles/shelves.css";
  const base = {
    "library/pom.xml": ["<project><artifactId>library</artifactId></project>"],
    [shelfCard]: ["export class ShelfCardComponent {", "  isHigh(shelf: ShelfSummary): boolean {", "    return shelf.position > 3;", "  }", "}"],
    [shelfStyles]: [".shelf-list > .position-high {", "  color: grey;", "}"],
  };
  const change = {
    [shelfRules]: [
      "package com.example.library.shelves.app;",
      "",
      "public class ShelfRules {",
      "",
      "    public boolean needsALadder(Shelf shelf) {",
      "        return shelf.position > 3;",
      "    }",
      "}",
    ],
  };

  // when
  const tree = extractedChange(base, change);
  const places = placesFoundBy(methodNamed(tree, shelfRules, "needsALadder"), READ_KINDS);

  // then
  assert.ok(places.includes("shelf-card.component.ts:3"));
  assert.ok(!places.some(place => place.startsWith("shelves.css")));
});

test("should list the line that turns the renewal code into the flag when a new check decodes the code it takes as a parameter", () => {
  // given
  const renewalMapper = "library/src/main/java/com/example/library/loans/out/catalog/CatalogRenewalMapper.java";
  const renewalCodes = "library/src/main/java/com/example/library/reminders/out/catalog/RenewalCodes.java";
  const base = {
    ...THE_LOANS_MODULE,
    [renewalMapper]: [
      "package com.example.library.loans.out.catalog;",
      "",
      "public final class CatalogRenewalMapper {",
      "",
      "    public RenewalTerms toRenewalTerms(CatalogLoanResponse response) {",
      "        RenewalTerms terms = new RenewalTerms();",
      "        terms.renewalAllowed = Strings.isNotBlank(response.renewalCode());",
      "        return terms;",
      "    }",
      "}",
    ],
  };
  const change = {
    [renewalCodes]: [
      "package com.example.library.reminders.out.catalog;",
      "",
      "public final class RenewalCodes {",
      "",
      "    public static boolean isRenewalAllowed(String renewalCode) {",
      "        return \"Y\".equals(renewalCode);",
      "    }",
      "}",
    ],
  };

  // when
  const tree = extractedChange(base, change);
  const places = placesFoundBy(methodNamed(tree, renewalCodes, "isRenewalAllowed"), ["DERIVED_VALUE"]);

  // then
  assert.deepEqual(places, ["CatalogRenewalMapper.java:7"]);
});

test("should read no value from the package words of a qualified type name and still read the constant after it", () => {
  // given
  const lines = ["        if (com.example.library.loans.LoanTerms.MAX_DAYS > terms.grantedDays()) {"];

  // when
  const read = collectReadsInDecisions(lines, "isTooLong").map(({ identifier }) => identifier);

  // then
  assert.deepEqual(read, ["MAX_DAYS", "grantedDays"]);
});
