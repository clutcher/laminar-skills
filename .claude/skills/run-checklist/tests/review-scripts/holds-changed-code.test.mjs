import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { holdsChangedCode } = await import(path.join(scripts, "code/extract/ExtractStep.mjs"));

test("should count a changed part as code when it adds a line that computes the invoice total", () => {
  // given
  const changedSpan = { lines: ["    const invoiceTotal = lineItems.reduce((sum, item) => sum + item.price, 0);"], removedCode: false };

  // when
  const holds = holdsChangedCode(changedSpan);

  // then
  assert.equal(holds, true);
});

test("should count a changed part as code when it only removes the call that sends the receipt", () => {
  // given
  const changedSpan = { lines: ["", "  }"], removedCode: true };

  // when
  const holds = holdsChangedCode(changedSpan);

  // then
  assert.equal(holds, true);
});

test("should not count a changed part as code when it only adds a comment and a closing brace", () => {
  // given
  const changedSpan = { lines: ["    // the receipt is sent by the mailer", "  }"], removedCode: false };

  // when
  const holds = holdsChangedCode(changedSpan);

  // then
  assert.equal(holds, false);
});
