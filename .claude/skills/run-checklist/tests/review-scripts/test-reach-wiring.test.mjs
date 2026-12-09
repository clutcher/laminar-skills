import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const MAIN = "library-desk/src/main/java/org/citylibrary/loans";
const TESTS = "library-desk/src/test/java/org/citylibrary/loans";
const INTEGRATION_TEST = `${TESTS}/web/LoanControllerIntegrationTest.java`;
const WIRED_CONTROLLER = "LoanController (wired to LoanLoaderConfiguration by LoanRequest and LoanAnswer)";

const java = (packageName, imports, lines) => [`package org.citylibrary.loans.${packageName};`, "", ...imports, "", ...lines];

const serviceOf = (name, method, rule) => java("app", [], [
  `public class ${name} {`,
  "",
  `    public LoanAnswer ${method}(LoanRequest request) {`,
  ...rule,
  "        return new LoanAnswer(request.memberId(), true);",
  "    }",
  "}",
]);

const THE_OVERDUE_RULE = [
  "        if (request.overdueBooks() > 0) {",
  "            return new LoanAnswer(request.memberId(), false);",
  "        }",
];

const configurationOf = registrationHead => java("config", [
  "import org.citylibrary.loans.app.LoanAnswer;",
  "import org.citylibrary.loans.app.LoanBatcher;",
  "import org.citylibrary.loans.app.LoanRequest;",
  "import org.citylibrary.loans.app.LoanService;",
  "import org.dataloader.BatchLoader;",
  "import org.springframework.context.annotation.Bean;",
  "import org.springframework.context.annotation.Configuration;",
], [
  "@Configuration",
  "public class LoanLoaderConfiguration {",
  "",
  "    @Bean",
  registrationHead,
  "        return new LoanBatcher(loanService);",
  "    }",
  "}",
]);

const REGISTRATION_BY_THE_REQUEST_AND_THE_ANSWER = "    public BatchLoader<LoanRequest, LoanAnswer> loanBatcher(LoanService loanService) {";
const REGISTRATION_BY_THE_REQUEST_ALONE = "    public BatchLoader<LoanRequest, String> loanBatcher(LoanService loanService) {";

const controllerOf = (name, route, method, call, serviceImports) => java("web", [
  "import org.citylibrary.loans.app.LoanAnswer;",
  "import org.citylibrary.loans.app.LoanRequest;",
  ...serviceImports,
  "import org.dataloader.BatchLoader;",
  "import org.springframework.web.bind.annotation.PostMapping;",
  "import org.springframework.web.bind.annotation.RequestBody;",
  "import org.springframework.web.bind.annotation.RestController;",
], [
  "@RestController",
  `public class ${name} {`,
  "",
  `    @PostMapping("${route}")`,
  `    public LoanAnswer ${method}(@RequestBody LoanRequest request, BatchLoader<LoanRequest, LoanAnswer> loanLoader) {`,
  `        return ${call};`,
  "    }",
  "}",
]);

const libraryDeskOf = registrationHead => ({
  "library-desk/build.gradle": ["plugins { id 'java' }", "dependencies { implementation 'org.springframework.boot:spring-boot-starter-web' }"],
  [`${MAIN}/app/LoanRequest.java`]: java("app", [], ["public record LoanRequest(String memberId, String isbn, int overdueBooks) {", "}"]),
  [`${MAIN}/app/LoanAnswer.java`]: java("app", [], ["public record LoanAnswer(String memberId, boolean granted) {", "}"]),
  [`${MAIN}/app/LoanService.java`]: serviceOf("LoanService", "answer", []),
  [`${MAIN}/app/RenewalService.java`]: serviceOf("RenewalService", "renew", []),
  [`${MAIN}/app/LoanBatcher.java`]: java("app", ["import java.util.List;", "import org.dataloader.BatchLoader;"], [
    "public class LoanBatcher implements BatchLoader<LoanRequest, LoanAnswer> {",
    "",
    "    private final LoanService loanService;",
    "",
    "    public LoanBatcher(LoanService loanService) {",
    "        this.loanService = loanService;",
    "    }",
    "",
    "    public List<LoanAnswer> load(List<LoanRequest> requests) {",
    "        return requests.stream().map(loanService::answer).toList();",
    "    }",
    "}",
  ]),
  [`${MAIN}/config/LoanLoaderConfiguration.java`]: configurationOf(registrationHead),
  [`${MAIN}/web/LoanController.java`]: controllerOf("LoanController", "/loans", "borrow", "loanLoader.load(request)", []),
  [`${MAIN}/web/RenewalController.java`]: controllerOf("RenewalController", "/renewals", "renew", "new RenewalService().renew(request)", ["import org.citylibrary.loans.app.RenewalService;"]),
  [INTEGRATION_TEST]: java("web", ["import org.junit.jupiter.api.Test;"], [
    "class LoanControllerIntegrationTest {",
    "",
    "    @Test",
    "    void shouldRefuseALoanWhenTheMemberHasAnOverdueBook() {",
    "        mockMvc.perform(post(\"/loans\").content(MEMBER_WITH_AN_OVERDUE_BOOK))",
    "            .andExpect(jsonPath(\"$.granted\").value(false));",
    "    }",
    "}",
  ]),
});

const THE_RULE_CHANGE = {
  [`${MAIN}/app/LoanService.java`]: serviceOf("LoanService", "answer", THE_OVERDUE_RULE),
  [`${MAIN}/app/RenewalService.java`]: serviceOf("RenewalService", "renew", THE_OVERDUE_RULE),
};

const testReachOfTheClass = (base, className) => {
  const { repository } = scratchChange(base, THE_RULE_CHANGE);
  const tree = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
  return tree.listEveryAbstraction().find(abstraction => abstraction.name === className && abstraction.scale === "CLASS").reachingTests;
};

const linkedTest = (reach, testPath) => reach.ranked.find(reachingTest => reachingTest.path === testPath) || null;

test.after(removeScratchRepositories);

test("should reach the loan service from the integration test of the loan controller when a configuration wires the controller by the request and the answer types", () => {
  // given
  const libraryDesk = libraryDeskOf(REGISTRATION_BY_THE_REQUEST_AND_THE_ANSWER);

  // when
  const reach = testReachOfTheClass(libraryDesk, "LoanService");

  // then
  const loanController = reach.topClasses.find(topClass => topClass.name === "LoanController");
  assert.deepEqual([loanController.methods, loanController.chain], [[{ name: "borrow", line: 14 }], [WIRED_CONTROLLER, "LoanLoaderConfiguration", "LoanService"]]);
  assert.equal(reach.topClasses.some(topClass => topClass.name === "LoanLoaderConfiguration"), false);
  assert.deepEqual(linkedTest(reach, INTEGRATION_TEST).chain, ["LoanControllerIntegrationTest", WIRED_CONTROLLER, "LoanLoaderConfiguration", "LoanService"]);
});

test("should stop at the configuration when its registration shares only the request type with the loan controller", () => {
  // given
  const libraryDesk = libraryDeskOf(REGISTRATION_BY_THE_REQUEST_ALONE);

  // when
  const reach = testReachOfTheClass(libraryDesk, "LoanService");

  // then
  assert.deepEqual(reach.topClasses.map(topClass => [topClass.name, topClass.chain]), [["LoanLoaderConfiguration", ["LoanLoaderConfiguration", "LoanService"]]]);
  assert.equal(linkedTest(reach, INTEGRATION_TEST), null);
});

test("should keep the renewal controller as the only top above the renewal service, because it is an entry boundary itself", () => {
  // given
  const libraryDesk = libraryDeskOf(REGISTRATION_BY_THE_REQUEST_AND_THE_ANSWER);

  // when
  const reach = testReachOfTheClass(libraryDesk, "RenewalService");

  // then
  assert.deepEqual(reach.topClasses.map(topClass => [topClass.name, topClass.chain]), [["RenewalController", ["RenewalController", "RenewalService"]]]);
  assert.equal(linkedTest(reach, INTEGRATION_TEST), null);
});
