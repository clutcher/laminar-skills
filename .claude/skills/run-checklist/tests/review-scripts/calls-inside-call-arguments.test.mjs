import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { findCallsInsideCallArguments } = await import(path.join(scripts, "code/extract/abstractions/method/generic/measures/CallArgumentCalls.mjs"));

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

const theReview = planTheReviewOfAChange({ "parcels/README.md": ["# parcels"] }, { [`${MAIN}/ShippingQuoteService.java`]: SHIPPING_QUOTE_SERVICE });

test.after(removeScratchRepositories);

test("should write each call inside a call argument for the method judge", () => {
  // given
  const displayName = "ShippingQuoteService#quote";

  // when
  const forTheMethodJudge = theReview.findJudgeCall("judge-simplicity-method", displayName).text;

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
  const forThePreventionJudge = theReview.findJudgeCall("judge-correctness-prevention", displayName).text;

  // then
  assert.ok(!/^Calls inside call arguments/m.test(forThePreventionJudge));
});
