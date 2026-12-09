import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const MAILER_FILE = "billing/src/main/java/com/fable/billing/InvoiceMailer.java";

const MAILER_LINES = [
  "public class InvoiceMailer {",
  "  private static final String BODY = \"\"\"",
  "      public void sendReminder(Invoice invoice) {",
  "      \"\"\";",
  "",
  "  public void sendInvoice(Invoice invoice) {",
  "    mailer.deliver(",
  "        invoice.customerEmail(),",
  "        BODY);",
  "  }",
  "}",
];

const mailerSource = () => SourceText.createForFile(MAILER_FILE, MAILER_LINES, findDriver(MAILER_FILE));

const cannotHoldAHeadAt = (source, line) => source.cannotHoldADeclarationHeadAt(MAILER_LINES, line - 1, line);

test("should rule out a line inside a text block even where it reads like a method head", () => {
  // given
  const source = mailerSource();

  // when
  const insideTheText = cannotHoldAHeadAt(source, 3);

  // then
  assert.equal(insideTheText, true);
});

test("should rule out the first line of a call that spans several lines", () => {
  // given
  const source = mailerSource();

  // when
  const startOfTheCall = cannotHoldAHeadAt(source, 7);

  // then
  assert.equal(startOfTheCall, true);
});

test("should keep a real method head of the mailer as a possible declaration head", () => {
  // given
  const source = mailerSource();

  // when
  const methodHead = cannotHoldAHeadAt(source, 6);
  const classHead = cannotHoldAHeadAt(source, 1);

  // then
  assert.equal(methodHead, false);
  assert.equal(classHead, false);
});
