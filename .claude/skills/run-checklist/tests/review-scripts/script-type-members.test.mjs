import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ChangeReader } from "../../../../../plugins/laminar/skills/review/scripts/code/inputs/change/ChangeReader.mjs";
import { NearTwinTypeSearch } from "../../../../../plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/decisions/NearTwinTypeSearch.mjs";
import { Scale } from "../../../../../plugins/laminar/skills/review/scripts/code/graph/abstractions/Scale.mjs";
import { graphOfFiles, removeScratchRepositories, scratchChange, WalkedExtract } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const GREENHOUSE_PLOT = "greenhouse-web/src/plots/greenhousePlot.ts";
const GREENHOUSE_PLOT_RECORD = "greenhouse-web/src/storage/greenhousePlotRecord.ts";
const PUBLIC_GREENHOUSE_PLOT = "greenhouse-web/src/api/publicGreenhousePlot.ts";

const greenhousePlot = [
  "export class GreenhousePlot {",
  "  constructor(",
  "    readonly cropName: string,",
  "    public bedNumber: number,",
  "    private sownOn: Date,",
  "    protected harvestOn: Date,",
  "    wateringPlan: WateringPlan,",
  "  ) {}",
  "",
  "  isReady(today: Date): boolean {",
  "    return today >= this.harvestOn;",
  "  }",
  "}",
];

const greenhousePlotRecord = [
  "export class GreenhousePlotRecord {",
  "  constructor(readonly id: string, readonly cropName: string, readonly bedNumber: number, private readonly sownOn: Date, public harvestOn?: Date) {}",
  "}",
];

const publicGreenhousePlot = [
  "export interface PublicGreenhousePlot {",
  "  cropName: string;",
  "  readonly bedNumber: number;",
  "  sownOn?: Date;",
  "  harvestOn: Date;",
  "  describe(): string;",
  "}",
];

const greenhousePlotSummary = [
  "export type GreenhousePlotSummary = { cropName: string; bedNumber: number; harvestOn: Date };",
];

const membersOfTheTypes = files => graphOfFiles(files).listAbstractionsAt(Scale.CLASS)
  .filter(type => type.members.length)
  .map(type => `${type.name}: ${type.members.map(member => member.name).join(", ")}`);

const PLACEHOLDER = "README.md";

const nearTwinsOfTheChange = createdFiles => {
  const { repository } = scratchChange({ [PLACEHOLDER]: ["greenhouse"] }, createdFiles);
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = extract.run();
  const nearTwinTypeSearch = new NearTwinTypeSearch(extract.codeGraphOf(), filePath => extract.repositoryText.readFileLines(filePath));
  const nearTwins = nearTwinTypeSearch.collectOccurrencesByAbstraction(tree.listEveryAbstraction());
  return [...nearTwins].map(([abstraction, twins]) => ({ lead: path.basename(abstraction.path), twins: twins.map(twin => `${twin.key} ${twin.shared}/${twin.members}`) }));
};

test("should list the parameter properties of a script constructor as the members of its class, and leave out a parameter with no modifier", () => {
  // given
  const files = { [GREENHOUSE_PLOT]: greenhousePlot, [GREENHOUSE_PLOT_RECORD]: greenhousePlotRecord };

  // when
  const members = membersOfTheTypes(files);

  // then
  assert.deepEqual(members, [
    "GreenhousePlot: cropName, bedNumber, sownOn, harvestOn",
    "GreenhousePlotRecord: id, cropName, bedNumber, sownOn, harvestOn",
  ]);
});

test("should list the properties of a script interface and of a type literal written on one line as their members", () => {
  // given
  const files = { [PUBLIC_GREENHOUSE_PLOT]: [...publicGreenhousePlot, "", ...greenhousePlotSummary] };

  // when
  const members = membersOfTheTypes(files);

  // then
  assert.deepEqual(members, [
    "PublicGreenhousePlot: cropName, bedNumber, sownOn, harvestOn",
    "GreenhousePlotSummary: cropName, bedNumber, harvestOn",
  ]);
});

test("should find the stored plot record and the public plot interface as near twins of the plot class whose members are constructor parameter properties", () => {
  // given
  const createdFiles = { [GREENHOUSE_PLOT]: greenhousePlot, [GREENHOUSE_PLOT_RECORD]: greenhousePlotRecord, [PUBLIC_GREENHOUSE_PLOT]: publicGreenhousePlot };

  // when
  const nearTwins = nearTwinsOfTheChange(createdFiles);

  // then
  assert.deepEqual(nearTwins, [
    { lead: "publicGreenhousePlot.ts", twins: ["GreenhousePlot 4/4"] },
    { lead: "greenhousePlotRecord.ts", twins: ["PublicGreenhousePlot 4/4", "GreenhousePlot 4/4"] },
  ]);
});
