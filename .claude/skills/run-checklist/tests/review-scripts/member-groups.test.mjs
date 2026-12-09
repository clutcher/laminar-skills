import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { groupMembers, findSharedFields } = await import(path.join(scripts, "review/prepare/abstractions/walks/memberGroups/MemberGroups.mjs"));
const { buildMemberGroupsCodeUnderReview } = await import(path.join(scripts, "review/prepare/relations/DesignRelationCodeUnderReview.mjs"));
const { formatDesignRelationText } = await import(path.join(scripts, "review/prepare/relations/DesignRelationText.mjs"));

test.after(() => removeScratchRepositories());

const exposedMethod = (name, { reads = [], types = [], callees = [] } = {}) => ({ name, exposed: true, reads, writes: [], types, callees });

const privateMethod = (name, { reads = [], writes = [], types = [], callees = [] } = {}) => ({ name, exposed: false, reads, writes, types, callees });

const namesOfTheGroups = grouped => grouped.groups.map(group => ({ methods: group.methodPositions, fields: group.fields, types: group.types }));

const HARBOUR_METHODS = [
  exposedMethod("estimateBerthWindows", { types: ["BerthWindow", "VesselCall"], callees: ["withoutPilotBoats", "splitByTerminal", "chunk", "startRequests"] }),
  privateMethod("withoutPilotBoats", { types: ["VesselCall"] }),
  privateMethod("splitByTerminal", { types: ["TerminalKey", "VesselCall"] }),
  privateMethod("chunk", { reads: ["maxCallsPerRequest"], types: ["TerminalKey", "VesselCall"] }),
  privateMethod("startRequests", { reads: ["executor"], types: ["BerthWindow", "VesselCall"], callees: ["estimateBatch"] }),
  privateMethod("estimateBatch", { reads: ["terminalPlanner"], types: ["BerthWindow", "SlotAnswer", "TerminalPlanner", "VesselCall"], callees: ["toSlotRequests", "findLateContainers"] }),
  privateMethod("toSlotRequests", { types: ["SlotRequest", "VesselCall"], callees: ["toSlotRequest"] }),
  privateMethod("toSlotRequest", { types: ["SlotRequest", "VesselCall"], callees: ["resolveContainerCount"] }),
  privateMethod("resolveContainerCount", { types: ["VesselCall"] }),
  privateMethod("findLateContainers", { types: ["SlotAnswer", "VesselCall"], callees: ["resolveContainerCount"] }),
];

test("should find the batching, the requests on threads and the planner requests as 3 member groups when the private methods of a berth window service share only their own fields", () => {
  // given
  const methods = HARBOUR_METHODS;

  // when
  const grouped = groupMembers({ className: "BerthWindowEstimationService", methods });

  // then
  assert.deepEqual(namesOfTheGroups(grouped), [
    { methods: [2, 3], fields: ["maxCallsPerRequest"], types: ["TerminalKey"] },
    { methods: [4], fields: ["executor"], types: [] },
    { methods: [5, 6, 7, 8, 9], fields: ["terminalPlanner"], types: ["SlotAnswer", "SlotRequest", "TerminalPlanner"] },
  ]);
});

test("should leave the pilot boat filter out of every member group when it uses no field and no type of its own", () => {
  // given
  const methods = HARBOUR_METHODS;

  // when
  const grouped = groupMembers({ className: "BerthWindowEstimationService", methods });

  // then
  assert.equal(grouped.groups.some(group => group.methodPositions.includes(1)), false);
});

test("should list the authority client and the notice mapper as shared and form no member group when every method of an arrival notice service uses both", () => {
  // given
  const methods = [
    exposedMethod("fileNotice", { reads: ["authorityClient", "noticeMapper"] }),
    exposedMethod("amendNotice", { reads: ["authorityClient", "noticeMapper"] }),
    privateMethod("withdrawByReference", { reads: ["authorityClient", "noticeMapper"], types: ["AuthorityNotice"] }),
  ];

  // when
  const grouped = groupMembers({ className: "ArrivalNoticeService", methods });

  // then
  assert.deepEqual({ sharedFields: grouped.sharedFields, groups: grouped.groups.length }, { sharedFields: ["authorityClient", "noticeMapper"], groups: 0 });
});

test("should keep a field out of every member group when an exposed method of the class reads it", () => {
  // given
  const methods = [
    exposedMethod("assign", { reads: ["assignedPilots"] }),
    privateMethod("firstFreePilot", { reads: ["assignedPilots", "pilots"] }),
    privateMethod("logRelease", { reads: ["releaseLog"] }),
  ];

  // when
  const grouped = groupMembers({ className: "PilotRoster", methods });

  // then
  assert.deepEqual(grouped.groups.map(group => group.fields), [["pilots"], ["releaseLog"]]);
});

test("should form no member group from 1 private method that uses only types of its own", () => {
  // given
  const methods = [
    exposedMethod("plan", { types: ["Harvest"], callees: ["toCrateLabel"] }),
    privateMethod("toCrateLabel", { types: ["CrateLabel"] }),
  ];

  // when
  const grouped = groupMembers({ className: "HarvestPlanner", methods });

  // then
  assert.equal(grouped.groups.length, 0);
});

test("should form no member group from 1 private method that reads only a constant of its own", () => {
  // given
  const methods = [
    exposedMethod("priceTicket", { callees: ["isPeakSailing"] }),
    privateMethod("isPeakSailing", { reads: ["PEAK_SAILING_FLAG"] }),
    privateMethod("fareOf", { reads: ["fareTable"] }),
  ];

  // when
  const grouped = groupMembers({ className: "FareCalculator", methods, constantFields: ["PEAK_SAILING_FLAG"] });

  // then
  assert.deepEqual(grouped.groups.map(group => group.fields), [["fareTable"]]);
});

test("should not join a helper to a member group when 2 member groups call it", () => {
  // given
  const methods = [
    exposedMethod("dispatch", { callees: ["dispatchByVan", "dispatchByRail"] }),
    privateMethod("dispatchByVan", { reads: ["vanClient"], callees: ["formatPostcode"] }),
    privateMethod("dispatchByRail", { reads: ["railClient"], callees: ["formatPostcode"] }),
    privateMethod("formatPostcode"),
  ];

  // when
  const grouped = groupMembers({ className: "ParcelDispatchService", methods });

  // then
  assert.deepEqual(grouped.groups.map(group => group.methodPositions), [[1], [2]]);
});

test("should find no shared field when only 1 method of the class uses a field", () => {
  // given
  const methods = [exposedMethod("depthAt", { reads: ["readings"] }), privateMethod("interpolate")];

  // when
  const shared = findSharedFields(methods);

  // then
  assert.deepEqual(shared, []);
});

const HARBOUR = "harbour/src/main/java/com/example/harbour/berth";

const javaFile = lines => ["package com.example.harbour.berth;", "", ...lines];

const HARBOUR_TYPES = {
  [`${HARBOUR}/VesselCall.java`]: javaFile(["public record VesselCall(String callId, String terminalCode, boolean isPilotBoat, int bookedContainers) {", "}"]),
  [`${HARBOUR}/BerthWindow.java`]: javaFile(["public record BerthWindow(String callId, int lateContainers) {", "}"]),
  [`${HARBOUR}/TerminalKey.java`]: javaFile(["public record TerminalKey(String terminalCode) {", "}"]),
  [`${HARBOUR}/SlotRequest.java`]: javaFile(["public record SlotRequest(int lineNumber, int containers) {", "}"]),
  [`${HARBOUR}/SlotAnswer.java`]: javaFile(["public record SlotAnswer(int lineNumber, int firstCraneCapacity) {", "}"]),
  [`${HARBOUR}/TerminalPlanner.java`]: javaFile(["import java.util.List;", "", "public interface TerminalPlanner {", "", "    List<SlotAnswer> planSlots(List<SlotRequest> requests);", "}"]),
  "harbour/pom.xml": ["<project>", "    <artifactId>harbour</artifactId>", "</project>"],
};

const BERTH_WINDOW_SERVICE = javaFile([
  "import java.util.ArrayList;",
  "import java.util.List;",
  "import java.util.Map;",
  "import java.util.concurrent.CompletableFuture;",
  "import java.util.concurrent.Executor;",
  "",
  "public class BerthWindowEstimationService {",
  "",
  "    private final TerminalPlanner terminalPlanner;",
  "    private final Executor executor;",
  "    private final int maxCallsPerRequest;",
  "",
  "    public BerthWindowEstimationService(TerminalPlanner terminalPlanner, Executor executor, int maxCallsPerRequest) {",
  "        this.terminalPlanner = terminalPlanner;",
  "        this.executor = executor;",
  "        this.maxCallsPerRequest = maxCallsPerRequest;",
  "    }",
  "",
  "    public List<BerthWindow> estimateBerthWindows(List<VesselCall> calls) {",
  "        List<CompletableFuture<List<BerthWindow>>> requests = startRequests(chunk(splitByTerminal(withoutPilotBoats(calls))));",
  "        List<BerthWindow> windows = new ArrayList<>();",
  "        for (CompletableFuture<List<BerthWindow>> request : requests) {",
  "            windows.addAll(request.join());",
  "        }",
  "        return windows;",
  "    }",
  "",
  "    private List<VesselCall> withoutPilotBoats(List<VesselCall> calls) {",
  "        return calls.stream().filter(call -> !call.isPilotBoat()).toList();",
  "    }",
  "",
  "    private Map<TerminalKey, List<VesselCall>> splitByTerminal(List<VesselCall> calls) {",
  "        Map<TerminalKey, List<VesselCall>> callsByTerminal = new java.util.LinkedHashMap<>();",
  "        for (VesselCall call : calls) {",
  "            callsByTerminal.computeIfAbsent(new TerminalKey(call.terminalCode()), ignored -> new ArrayList<>()).add(call);",
  "        }",
  "        return callsByTerminal;",
  "    }",
  "",
  "    private List<List<VesselCall>> chunk(Map<TerminalKey, List<VesselCall>> callsByTerminal) {",
  "        List<List<VesselCall>> batches = new ArrayList<>();",
  "        for (List<VesselCall> terminalCalls : callsByTerminal.values()) {",
  "            for (int start = 0; start < terminalCalls.size(); start += maxCallsPerRequest) {",
  "                batches.add(terminalCalls.subList(start, Math.min(start + maxCallsPerRequest, terminalCalls.size())));",
  "            }",
  "        }",
  "        return batches;",
  "    }",
  "",
  "    private List<CompletableFuture<List<BerthWindow>>> startRequests(List<List<VesselCall>> batches) {",
  "        List<CompletableFuture<List<BerthWindow>>> requests = new ArrayList<>();",
  "        for (List<VesselCall> batch : batches) {",
  "            requests.add(CompletableFuture.supplyAsync(() -> estimateBatch(batch), executor));",
  "        }",
  "        return requests;",
  "    }",
  "",
  "    private List<BerthWindow> estimateBatch(List<VesselCall> batch) {",
  "        List<BerthWindow> windows = new ArrayList<>();",
  "        for (SlotAnswer answer : terminalPlanner.planSlots(toSlotRequests(batch))) {",
  "            VesselCall call = batch.get(answer.lineNumber() - 1);",
  "            windows.add(new BerthWindow(call.callId(), findLateContainers(call, answer)));",
  "        }",
  "        return windows;",
  "    }",
  "",
  "    private List<SlotRequest> toSlotRequests(List<VesselCall> batch) {",
  "        List<SlotRequest> requests = new ArrayList<>();",
  "        for (int index = 0; index < batch.size(); index++) {",
  "            requests.add(new SlotRequest(index + 1, batch.get(index).bookedContainers()));",
  "        }",
  "        return requests;",
  "    }",
  "",
  "    private int findLateContainers(VesselCall call, SlotAnswer answer) {",
  "        return Math.max(0, call.bookedContainers() - answer.firstCraneCapacity());",
  "    }",
  "}",
]);

const memberGroupsOf = (base, change) => {
  const { repository } = scratchChange({ "README.md": ["harbour"], ...base }, change);
  const extract = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  extract.run();
  return extract.relations.memberGroups;
};

const describeGroups = relation => relation.memberGroups.map(group => `${group.methods.join(", ")} | ${group.fields.join(", ")}`);

test("should select a new berth window service whose private methods hold the batching, the requests on threads and the planner requests in 3 member groups", () => {
  // given
  const change = { [`${HARBOUR}/BerthWindowEstimationService.java`]: BERTH_WINDOW_SERVICE };

  // when
  const [relation] = memberGroupsOf(HARBOUR_TYPES, change);

  // then
  assert.deepEqual({ selectionReason: relation.selectionReason, groups: describeGroups(relation) }, {
    selectionReason: "created",
    groups: [
      "splitByTerminal, chunk | maxCallsPerRequest",
      "startRequests | executor",
      "estimateBatch, toSlotRequests, findLateContainers | terminalPlanner",
    ],
  });
});

test("should read the field each method of the berth window service reads, by its bare name or through this", () => {
  // given
  const change = { [`${HARBOUR}/BerthWindowEstimationService.java`]: BERTH_WINDOW_SERVICE };

  // when
  const [relation] = memberGroupsOf(HARBOUR_TYPES, change);

  // then
  assert.deepEqual(Object.fromEntries(relation.methods.map(method => [method.name, method.reads])), {
    estimateBerthWindows: [],
    withoutPilotBoats: [],
    splitByTerminal: [],
    chunk: ["maxCallsPerRequest"],
    startRequests: ["executor"],
    estimateBatch: ["terminalPlanner"],
    toSlotRequests: [],
    findLateContainers: [],
  });
});

test("should not select a berth window service the change touched only in its exposed method", () => {
  // given
  const base = { ...HARBOUR_TYPES, [`${HARBOUR}/BerthWindowEstimationService.java`]: BERTH_WINDOW_SERVICE };
  const changedAt = BERTH_WINDOW_SERVICE.indexOf("        List<BerthWindow> windows = new ArrayList<>();");
  const changed = BERTH_WINDOW_SERVICE.map((line, index) => (index === changedAt ? "        List<BerthWindow> windows = new ArrayList<>(requests.size());" : line));

  // when
  const relations = memberGroupsOf(base, { [`${HARBOUR}/BerthWindowEstimationService.java`]: changed });

  // then
  assert.deepEqual({ changedLine: changedAt + 1, relations: relations.length }, { changedLine: 23, relations: 0 });
});

test("should select a berth window service the change touched inside a member group, as a member group changed", () => {
  // given
  const base = { ...HARBOUR_TYPES, [`${HARBOUR}/BerthWindowEstimationService.java`]: BERTH_WINDOW_SERVICE };
  const changed = BERTH_WINDOW_SERVICE.map(line => line.replace("Math.max(0, call.bookedContainers()", "Math.max(0, 1 + call.bookedContainers()"));

  // when
  const [relation] = memberGroupsOf(base, { [`${HARBOUR}/BerthWindowEstimationService.java`]: changed });

  // then
  assert.equal(relation.selectionReason, "member group changed");
});

const ORCHARD_TYPES = {
  "orchard/pyproject.toml": ["[project]", "name = \"orchard\""],
  "orchard/packhouse/slots.py": [
    "class Picking:",
    "    pass",
    "",
    "",
    "class HarvestSlot:",
    "    pass",
    "",
    "",
    "class OrchardKey:",
    "    pass",
    "",
    "",
    "class PackhouseLine:",
    "    pass",
    "",
    "",
    "class PackhouseClient:",
    "    def plan_lines(self, lines):",
    "        raise NotImplementedError",
  ],
};

const HARVEST_SLOT_PLANNER = [
  "from orchard.packhouse.slots import HarvestSlot, OrchardKey, PackhouseClient, PackhouseLine, Picking",
  "",
  "",
  "class HarvestSlotPlanner:",
  "    def __init__(self, pool, packhouse_client: PackhouseClient, pickings_per_request: int):",
  "        self._pool = pool",
  "        self._packhouse_client = packhouse_client",
  "        self._pickings_per_request = pickings_per_request",
  "",
  "    def plan_slots(self, pickings: list[Picking]) -> list[HarvestSlot]:",
  "        futures = self._submit_all(self._chunk(self._split_by_orchard(pickings)))",
  "        return [slot for future in futures for slot in future.result()]",
  "",
  "    def _split_by_orchard(self, pickings: list[Picking]) -> dict[OrchardKey, list[Picking]]:",
  "        pickings_by_orchard = {}",
  "        for picking in pickings:",
  "            pickings_by_orchard.setdefault(OrchardKey(), []).append(picking)",
  "        return pickings_by_orchard",
  "",
  "    def _chunk(self, pickings_by_orchard: dict[OrchardKey, list[Picking]]) -> list[list[Picking]]:",
  "        size = self._pickings_per_request",
  "        return [group[start:start + size] for group in pickings_by_orchard.values() for start in range(0, len(group), size)]",
  "",
  "    def _submit_all(self, chunks: list[list[Picking]]) -> list:",
  "        return [self._pool.submit(self._plan_chunk, chunk) for chunk in chunks]",
  "",
  "    def _plan_chunk(self, chunk: list[Picking]) -> list[HarvestSlot]:",
  "        return self._packhouse_client.plan_lines(self._to_packhouse_lines(chunk))",
  "",
  "    def _to_packhouse_lines(self, chunk: list[Picking]) -> list[PackhouseLine]:",
  "        return [PackhouseLine() for picking in chunk]",
];

test("should find the same 3 member groups in a harvest slot planner whose private methods read their fields through self", () => {
  // given
  const change = { "orchard/packhouse/harvest_slot_planner.py": HARVEST_SLOT_PLANNER };

  // when
  const [relation] = memberGroupsOf(ORCHARD_TYPES, change);

  // then
  assert.deepEqual(describeGroups(relation), [
    "_split_by_orchard, _chunk | _pickings_per_request",
    "_submit_all | _pool",
    "_plan_chunk, _to_packhouse_lines | _packhouse_client",
  ]);
});

test("should read the fields a Go method reads through its receiver", () => {
  // given
  const change = {
    "harbour/go.mod": ["module example.com/harbour"],
    "harbour/berth/estimator.go": [
      "package berth",
      "",
      "type Estimator struct {",
      "\tpool    WorkerPool",
      "\tplanner TerminalPlanner",
      "\tlimit   int",
      "}",
      "",
      "type WorkerPool interface {",
      "\tGo(work func())",
      "}",
      "",
      "type TerminalPlanner interface {",
      "\tPlan(calls []string) []string",
      "}",
      "",
      "func (s *Estimator) Estimate(calls []string) []string {",
      "\treturn s.start(s.chunk(calls))",
      "}",
      "",
      "func (s *Estimator) chunk(calls []string) [][]string {",
      "\treturn [][]string{calls[:s.limit]}",
      "}",
      "",
      "func (s *Estimator) start(batches [][]string) []string {",
      "\ts.pool.Go(func() { s.ask(batches[0]) })",
      "\treturn nil",
      "}",
      "",
      "func (s *Estimator) ask(batch []string) []string {",
      "\treturn s.planner.Plan(batch)",
      "}",
    ],
  };

  // when
  const relation = memberGroupsOf({}, change).find(found => found.name === "Estimator");

  // then
  assert.deepEqual(Object.fromEntries(relation.methods.map(method => [method.name, method.reads])), {
    Estimate: [],
    chunk: ["limit"],
    start: ["pool"],
    ask: ["planner"],
  });
});

test("should not select an arrival notice service whose every method uses the authority client and the notice mapper", () => {
  // given
  const arrival = "harbour/src/main/java/com/example/harbour/arrival";
  const change = {
    "harbour/pom.xml": ["<project>", "    <artifactId>harbour</artifactId>", "</project>"],
    [`${arrival}/ArrivalNoticeService.java`]: [
      "package com.example.harbour.arrival;",
      "",
      "public class ArrivalNoticeService {",
      "",
      "    private final HarbourAuthorityClient harbourAuthorityClient;",
      "    private final ArrivalNoticeMapper arrivalNoticeMapper;",
      "",
      "    public ArrivalNoticeService(HarbourAuthorityClient harbourAuthorityClient, ArrivalNoticeMapper arrivalNoticeMapper) {",
      "        this.harbourAuthorityClient = harbourAuthorityClient;",
      "        this.arrivalNoticeMapper = arrivalNoticeMapper;",
      "    }",
      "",
      "    public NoticeStatus fileNotice(ArrivalNotice notice) {",
      "        return arrivalNoticeMapper.toNoticeStatus(harbourAuthorityClient.file(arrivalNoticeMapper.toAuthorityNotice(notice)));",
      "    }",
      "",
      "    public NoticeStatus withdrawNotice(ArrivalNotice notice) {",
      "        return withdrawByReference(notice.noticeCode());",
      "    }",
      "",
      "    private NoticeStatus withdrawByReference(String reference) {",
      "        return arrivalNoticeMapper.toNoticeStatus(harbourAuthorityClient.withdraw(reference));",
      "    }",
      "}",
    ],
  };

  // when
  const relations = memberGroupsOf({}, change);

  // then
  assert.equal(relations.length, 0);
});

test("should write the member groups of a selected class as data under short labels, with the fields, every method and the lines that call into each group", () => {
  // given
  const change = { [`${HARBOUR}/BerthWindowEstimationService.java`]: BERTH_WINDOW_SERVICE };
  const relations = memberGroupsOf(HARBOUR_TYPES, change);
  const [codeUnderReview] = buildMemberGroupsCodeUnderReview({ memberGroups: relations, abstractions: [] });

  // when
  const text = formatDesignRelationText(codeUnderReview, { repositoryRoot: "/repository" });

  // then
  const lines = text.split("\n");
  assert.deepEqual({
    head: lines[0],
    field: lines.find(line => line.startsWith("Field: `executor`")),
    shared: lines.find(line => line.startsWith("Shared by every method:")),
    group: lines.find(line => line.startsWith("Member group 2:")),
    method: lines.find(line => line.startsWith("Method: `BerthWindowEstimationService#chunk`")),
  }, {
    head: "### U1 · member groups `BerthWindowEstimationService`",
    field: "Field: `executor` · line 12 · type `Executor`",
    shared: "Shared by every method: none",
    group: "Member group 2: methods `startRequests` · fields: `executor` · types: none · calls into: `estimateBerthWindows` calls `startRequests` at 22",
    method: "Method: `BerthWindowEstimationService#chunk` · 42-50 · private · reads: `maxCallsPerRequest` · writes: none · takes: `Map<TerminalKey, List<VesselCall>>` · returns: `List<List<VesselCall>>` · calls types: none · calls: none · called by: `estimateBerthWindows` · member group 1",
  });
});
