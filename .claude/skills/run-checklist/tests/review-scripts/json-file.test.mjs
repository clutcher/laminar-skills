import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { writeJsonFile } = await import(path.join(scripts, "files/jsonFile.mjs"));

const folders = [];

test.after(() => {
  for (const folder of folders) fs.rmSync(folder, { recursive: true, force: true });
});

const writtenText = value => {
  const folder = createTemporaryFolder("laminar-json-file-");
  folders.push(folder);
  const file = path.join(folder, "tree.json");
  writeJsonFile(file, value);
  return fs.readFileSync(file, "utf8");
};

const sailingRun = {
  mode: "PATCH",
  target: "",
  counts: { files: 2, byScale: { CLASS: 1, VARIABLE: 0 } },
  notParsed: [],
  excluded: {},
  abstractions: [{
    id: "A1",
    name: "Sailing",
    enclosingTypeName: null,
    lines: { from: 3, to: 12 },
    measures: { stepCount: 0, ratio: 0.25, unknown: Number.NaN },
    skipped: undefined,
    describe: () => "left out",
    slice: { sections: [{ section: "ownLines", lines: ["3: public class Sailing {", "4:     String berth = \"North \\\"quay\\\"\";", "5: \t// tab and ümlaut"] }] },
    children: [[], {}, [undefined, null, false, "ferry"]],
    departsAt: new Date(Date.UTC(2026, 8, 25, 7, 30)),
  }],
};

test("should write a run file byte for byte as the one-space form of the standard serializer", () => {
  // given
  const expected = JSON.stringify(sailingRun, null, 1);

  // when
  const written = writtenText(sailingRun);

  // then
  assert.equal(written, expected);
});
