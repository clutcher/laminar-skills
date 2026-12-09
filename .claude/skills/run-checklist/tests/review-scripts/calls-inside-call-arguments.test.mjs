import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findCallsInsideCallArguments } = await import(path.join(scripts, "code/extract/abstractions/method/generic/measures/CallArgumentCalls.mjs"));
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const numbered = lines => lines.map((text, offset) => ({ line: offset + 1, text }));

const readCallsOf = (source, diffDriver) => findCallsInsideCallArguments(numbered(source), { diffDriver })
  .map(found => [found.line, found.outer, found.inner]);

const SHIPPING_QUOTE_IN_JAVA = [
  "    public ShippingQuote quote(QuoteRequest request) {",
  "        ShippingQuote ratedQuote =",
  "            addLinesForUnratedParcels(request, carrierRateService.rate(request));",
  "        return deliveryEstimates.addEstimates(ratedQuote);",
  "    }",
];

const SHIPPING_QUOTE_IN_TYPESCRIPT = [
  "  async quote(request: QuoteRequest): Promise<ShippingQuote> {",
  "    const ratedQuote = addLinesForUnratedParcels(request, await this.carrierRates.rate(request.parcels));",
  "    return this.deliveryEstimates.addEstimates(ratedQuote);",
  "  }",
];

const SHIPPING_QUOTE_IN_PYTHON = [
  "    def quote(self, request):",
  "        rated_quote = add_lines_for_unrated_parcels(",
  "            request,",
  "            self.carrier_rates.rate(request.parcels))",
  "        return self.delivery_estimates.add_estimates(rated_quote)",
];

const VALUES_PASSED_AS_ARGUMENTS_IN_JAVA = [
  "    public Invoice createInvoice(Order order) {",
  "        Money total = Money.of(order.getTotal(), Currency.EUR);",
  "        List<InvoiceLine> lines = new ArrayList<>(order.lines());",
  "        Invoice invoice = new Invoice(order.getId(), List.of(new InvoiceLine(\"fee, waived(1)\", BigDecimal.valueOf(0))));",
  "        return invoice.withTotal(total.toString(), String.valueOf(lines.size()));",
  "    }",
];

const FUNCTION_PASSED_AS_AN_ARGUMENT_IN_JAVA = [
  "    public List<Ticket> issueTickets(List<Booking> bookings) {",
  "        return bookings.stream()",
  "            .map(booking -> ticketPrinter.print(booking, seatPlan.findSeat(booking)))",
  "            .toList();",
  "    }",
];

const CONSTRUCTORS_IN_PYTHON = [
  "    def create_receipt(self, payment):",
  "        return Receipt(payment.reference, str(payment.amount), Money.of(payment.amount))",
];

const NAMED_HELPERS_AS_ARGUMENTS_IN_JAVA = [
  "    public void sendOrderConfirmation(Order order) {",
  "        emailService.send(",
  "            getRecipientEmail(order),",
  "            this.formatAddress(order.getShippingAddress()),",
  "            calculateTotal(order));",
  "    }",
];

const OUTSIDE_CALL_IN_CSHARP = [
  "    public Receipt CreateReceipt(Payment payment) {",
  "        return StoreReceipt(_receiptFormatter.Format(payment));",
  "    }",
];

const QUERY_IN_A_TEXT_BLOCK_IN_JAVA = [
  "    public List<Lease> findActiveLeases(LocalDate day) {",
  "        return jdbcClient.sql(\"\"\"",
  "                SELECT * FROM lease WHERE (starts_on <= :day)",
  "                \"\"\")",
  "            .param(\"day\", day)",
  "            .query(Lease.class)",
  "            .list();",
  "    }",
];

test("should list the outside call handed straight to the step that completes its answer in Java", () => {
  // given
  const source = SHIPPING_QUOTE_IN_JAVA;

  // when
  const found = readCallsOf(source, "java");

  // then
  assert.deepEqual(found, [[3, "addLinesForUnratedParcels", "carrierRateService.rate"]]);
});

test("should list the awaited outside call handed straight to the step that completes its answer in TypeScript", () => {
  // given
  const source = SHIPPING_QUOTE_IN_TYPESCRIPT;

  // when
  const found = readCallsOf(source, "javascript");

  // then
  assert.deepEqual(found, [[2, "addLinesForUnratedParcels", "this.carrierRates.rate"]]);
});

test("should list the outside call on the line it sits on when the step that takes it spans lines in Python", () => {
  // given
  const source = SHIPPING_QUOTE_IN_PYTHON;

  // when
  const found = readCallsOf(source, "python");

  // then
  assert.deepEqual(found, [[4, "add_lines_for_unrated_parcels", "self.carrier_rates.rate"]]);
});

test("should list no call when the arguments are value reads, plain value constructors, literals and text", () => {
  // given
  const source = VALUES_PASSED_AS_ARGUMENTS_IN_JAVA;

  // when
  const found = readCallsOf(source, "java");

  // then
  assert.deepEqual(found, []);
});

test("should list the call inside the function a step takes and not the function itself", () => {
  // given
  const source = FUNCTION_PASSED_AS_AN_ARGUMENT_IN_JAVA;

  // when
  const found = readCallsOf(source, "java");

  // then
  assert.deepEqual(found, [[3, "ticketPrinter.print", "seatPlan.findSeat"]]);
});

test("should list no constructor and no call on a type passed as an argument in Python", () => {
  // given
  const source = CONSTRUCTORS_IN_PYTHON;

  // when
  const found = readCallsOf(source, "python");

  // then
  assert.deepEqual(found, []);
});

test("should list the outside call handed to a step in CSharp", () => {
  // given
  const source = OUTSIDE_CALL_IN_CSHARP;

  // when
  const found = readCallsOf(source, "csharp");

  // then
  assert.deepEqual(found, [[2, "StoreReceipt", "_receiptFormatter.Format"]]);
});

test("should list no call to a named helper of the same object passed as an argument", () => {
  // given
  const source = NAMED_HELPERS_AS_ARGUMENTS_IN_JAVA;

  // when
  const found = readCallsOf(source, "java");

  // then
  assert.deepEqual(found, []);
});

test("should read the steps after a query in a text block as steps of a chain and not as arguments", () => {
  // given
  const source = QUERY_IN_A_TEXT_BLOCK_IN_JAVA;

  // when
  const found = readCallsOf(source, "java");

  // then
  assert.deepEqual(found, []);
});

const MAIN = "parcels/src/main/java/com/example/parcels/quotes";

const SHIPPING_QUOTE_SERVICE = [
  "package com.example.parcels.quotes;",
  "",
  "public class ShippingQuoteService {",
  "",
  ...SHIPPING_QUOTE_IN_JAVA,
  "}",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = change => {
  const repository = createTemporaryFolder("laminar-call-arguments-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, { "parcels/README.md": ["# parcels"] });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const foldersToRemove = [];

test.after(() => {
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const reviewOfTheShippingQuote = () => {
  const repository = repositoryOf({ [`${MAIN}/ShippingQuoteService.java`]: SHIPPING_QUOTE_SERVICE });
  const runFolder = createTemporaryFolder("laminar-call-arguments-run-");
  foldersToRemove.push(repository, runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, prepared };
};

const theReview = reviewOfTheShippingQuote();

const writtenFor = (displayName, judgeType) => {
  const codeUnderReview = theReview.prepared.codeUnderReview.find(given => given.displayName === displayName && given.judgeType === judgeType);
  assert.ok(codeUnderReview, `no ${judgeType} call on ${displayName}`);
  return fs.readFileSync(path.join(theReview.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
};

test("should write each call inside a call argument for the method judge", () => {
  // given
  const displayName = "ShippingQuoteService#quote";

  // when
  const forTheMethodJudge = writtenFor(displayName, "judge-simplicity-method");

  // then
  assert.ok(forTheMethodJudge.includes([
    "Calls inside call arguments:",
    "- 7 · outer addLinesForUnratedParcels · inner carrierRateService.rate",
  ].join("\n")));
});

test("should write no call list for a judge other than the method judge", () => {
  // given
  const displayName = "ShippingQuoteService#quote";

  // when
  const forThePreventionJudge = writtenFor(displayName, "judge-correctness-prevention");

  // then
  assert.ok(!/^Calls inside call arguments/m.test(forThePreventionJudge));
});
