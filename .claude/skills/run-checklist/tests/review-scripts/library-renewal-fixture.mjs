const MAIN = "library/src/main/java/com/example/library";

export const LOAN_TERMS = `${MAIN}/loans/app/domain/LoanTerms.java`;
export const CATALOG_LOAN_RESPONSE = `${MAIN}/loans/out/catalog/CatalogLoanResponse.java`;
export const CATALOG_LOAN_MAPPER = `${MAIN}/loans/out/catalog/CatalogLoanMapper.java`;
export const LOAN_STATISTICS = `${MAIN}/loans/app/LoanStatistics.java`;
export const REMINDER_PLANNER = `${MAIN}/reminders/app/ReminderPlanner.java`;
export const REMINDER_LOAN = `${MAIN}/reminders/app/domain/ReminderLoan.java`;
export const CATALOG_REMINDER_MAPPER = `${MAIN}/reminders/out/catalog/CatalogReminderMapper.java`;

const loanTerms = [
  "package com.example.library.loans.app.domain;",
  "",
  "public record LoanTerms(",
  "    String loanId,",
  "    boolean renewalAllowed,",
  "    int requestedDays,",
  "    int grantedDays",
  ") {",
  "",
  "    public int lendingDays() {",
  "        return renewalAllowed ? requestedDays : grantedDays;",
  "    }",
  "}",
];

const catalogLoanResponse = [
  "package com.example.library.loans.out.catalog;",
  "",
  "public record CatalogLoanResponse(String loanId, String renewalCode, int requestedDays, int grantedDays) {",
  "}",
];

const catalogLoanMapper = [
  "package com.example.library.loans.out.catalog;",
  "",
  "import com.example.library.loans.app.domain.LoanTerms;",
  "",
  "public final class CatalogLoanMapper {",
  "",
  "    public LoanTerms toLoanTerms(CatalogLoanResponse response) {",
  "        boolean renewalAllowed = response.renewalCode() != null && !response.renewalCode().isBlank();",
  "        return new LoanTerms(response.loanId(), renewalAllowed, response.requestedDays(), response.grantedDays());",
  "    }",
  "}",
];

const loanStatistics = [
  "package com.example.library.loans.app;",
  "",
  "import com.example.library.loans.app.domain.LoanTerms;",
  "",
  "public class LoanStatistics {",
  "",
  "    public boolean wasShortened(LoanTerms terms) {",
  "        return terms.grantedDays() < terms.requestedDays();",
  "    }",
  "}",
];

const reminderLoan = [
  "package com.example.library.reminders.app.domain;",
  "",
  "public record ReminderLoan(String loanId, boolean renewable) {",
  "}",
];

const reminderPlannerRestatingTheRule = [
  "package com.example.library.reminders.app;",
  "",
  "import com.example.library.loans.app.domain.LoanTerms;",
  "import java.time.LocalDate;",
  "",
  "public class ReminderPlanner {",
  "",
  "    public LocalDate reminderDateFor(LoanTerms terms, LocalDate borrowedOn) {",
  "        int lendingDays = terms.renewalAllowed()",
  "            ? terms.requestedDays()",
  "            : terms.grantedDays();",
  "        return borrowedOn.plusDays(lendingDays - 2);",
  "    }",
  "}",
];

const reminderPlannerAskingTheTerms = [
  "package com.example.library.reminders.app;",
  "",
  "import com.example.library.loans.app.domain.LoanTerms;",
  "import java.time.LocalDate;",
  "",
  "public class ReminderPlanner {",
  "",
  "    public LocalDate reminderDateFor(LoanTerms terms, LocalDate borrowedOn) {",
  "        return borrowedOn.plusDays(terms.lendingDays() - 2);",
  "    }",
  "}",
];

const catalogReminderMapperDecodingTheCode = [
  "package com.example.library.reminders.out.catalog;",
  "",
  "import com.example.library.loans.out.catalog.CatalogLoanResponse;",
  "import com.example.library.reminders.app.domain.ReminderLoan;",
  "",
  "public final class CatalogReminderMapper {",
  "",
  "    public ReminderLoan toReminderLoan(CatalogLoanResponse response) {",
  "        boolean renewable = \"Y\".equals(response.renewalCode());",
  "        return new ReminderLoan(response.loanId(), renewable);",
  "    }",
  "}",
];

const catalogReminderMapperPassingTheTerms = [
  "package com.example.library.reminders.out.catalog;",
  "",
  "import com.example.library.loans.app.domain.LoanTerms;",
  "import com.example.library.reminders.app.domain.ReminderLoan;",
  "",
  "public final class CatalogReminderMapper {",
  "",
  "    public ReminderLoan toReminderLoan(LoanTerms terms) {",
  "        return new ReminderLoan(terms.loanId(), terms.renewalAllowed());",
  "    }",
  "}",
];

export const THE_LOANS_MODULE = {
  "library/pom.xml": ["<project><artifactId>library</artifactId></project>"],
  [LOAN_TERMS]: loanTerms,
  [CATALOG_LOAN_RESPONSE]: catalogLoanResponse,
  [CATALOG_LOAN_MAPPER]: catalogLoanMapper,
  [LOAN_STATISTICS]: loanStatistics,
};

export const REMINDERS_THAT_RESTATE_THE_RULES = {
  [REMINDER_LOAN]: reminderLoan,
  [REMINDER_PLANNER]: reminderPlannerRestatingTheRule,
  [CATALOG_REMINDER_MAPPER]: catalogReminderMapperDecodingTheCode,
};

export const REMINDERS_THAT_ASK_THE_TERMS = {
  [REMINDER_LOAN]: reminderLoan,
  [REMINDER_PLANNER]: reminderPlannerAskingTheTerms,
  [CATALOG_REMINDER_MAPPER]: catalogReminderMapperPassingTheTerms,
};
