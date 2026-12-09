import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readPackageScope } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));

const QUALIFIED_CALL = Object.freeze({ callee: "Println", receiver: "Writer", qualifier: "billing" });

const UNQUALIFIED_CALL = Object.freeze({ callee: "Println", receiver: "invoice", qualifier: "" });

test("should read a qualified receiver of a Go call as a member of a package", () => {
  // given
  const finder = readPackageScope("golang");

  // when
  const isAMember = finder.isReceiverAPackageMember(QUALIFIED_CALL);

  // then
  assert.equal(isAMember, true);
});

test("should not read a Go receiver without a qualifier as a member of a package", () => {
  // given
  const finder = readPackageScope("golang");

  // when
  const isAMember = finder.isReceiverAPackageMember(UNQUALIFIED_CALL);

  // then
  assert.equal(isAMember, false);
});

test("should not read a qualified receiver of a Java call as a member of a package", () => {
  // given
  const finder = readPackageScope("java");

  // when
  const isAMember = finder.isReceiverAPackageMember(QUALIFIED_CALL);

  // then
  assert.equal(isAMember, false);
});
