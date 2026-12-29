import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { convertChange } from "./codeRunFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const { createCallsOfTheStage, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const { readSourceTextByPathMap } = await import(path.join(ASK_SCRIPTS_FOLDER, "../run-files/sources/SourceTexts.mjs"));

const NO_NARROWINGS = [];

const FIRST_STAGE = 1;

const WALK = ["package com.kennel;", "", "public class Walk {", "}"];

const KENNEL = [
  "package com.kennel;",
  "",
  "public class Kennel {",
  "",
  "    public String name;",
  "    public String street;",
  "    public String city;",
  "",
  "    public void open() {",
  "        unlock();",
  "    }",
  "",
  "    public void close() {",
  "        lock();",
  "    }",
  "}",
];

const { abstractionsFile, runFolder } = convertChange({ "src/com/kennel/Walk.java": WALK }, { "src/com/kennel/Kennel.java": KENNEL });

const DETAILS_AMONG_PARTS = (await readShippedChecks()).find(({ id }) => id === "UP/detailsAmongParts");

after(removeScratchRepositories);

test("should ask about the public methods and the public fields of a class apart when the class comes from code", () => {
  // given
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [DETAILS_AMONG_PARTS], NO_NARROWINGS, undefined, readSourceTextByPathMap(runFolder, abstractionsFile));
  const kennelPairs = pairs.filter(({ fields }) => fields.name === "Kennel" && fields.scale === "class");

  // when
  const calls = createCallsOfTheStage(kennelPairs, () => undefined, FIRST_STAGE);

  // then
  const [methodsCall, fieldsCall] = calls.filter(({ label }) => label.startsWith("UP1 "));
  assert.equal(calls.length, 12);
  assert.match(methodsCall.message, /^Name: Kennel\nEnclosing abstraction: .+\nInner abstractions:\n1\. .*open.*\n2\. .*close.*\n$/);
  assert.match(fieldsCall.message, /^Name: Kennel\nEnclosing abstraction: .+\nInner abstractions:\n1\. .*name.*\n2\. .*street.*\n3\. .*city.*\n$/);
});
