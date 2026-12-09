import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readBoundaryRank } = await import(path.join(scripts, "code/extract/tree/BoundaryRank.mjs"));
const { isEntryBoundaryRank } = await import(path.join(scripts, "code/graph/abstractions/Role.mjs"));
const { graphOfFiles } = await import("./scratch-change.mjs");

const rankAs = (given, visibility) => {
  const graph = graphOfFiles({ [given]: ["class Placeholder {", "}"] });
  return readBoundaryRank(graph.findRolesOfTheFile(given), graph.findFolderRoles(given), visibility);
};

const rankOf = given => rankAs(given, "EXPOSED");

test("should rank an outbound adapter as an exit boundary when its leaf folder names the transport", () => {
  // given
  const outboundRest = "price/src/main/java/com/example/price/erp/out/rest/ErpPriceFetcher.java";
  const outboundWeb = "price/src/main/java/com/example/price/erp/adapters/out/web/ErpPriceFetcher.java";
  const outboundApi = "price/src/main/java/com/example/price/erp/infrastructure/out/api/ErpPriceFetcher.java";

  // when
  const ranks = [outboundRest, outboundWeb, outboundApi].map(rankOf);

  // then
  assert.deepEqual(ranks, ["OUT_CODE", "OUT_CODE", "OUT_CODE"]);
  assert.ok(!ranks.some(isEntryBoundaryRank));
});

test("should rank a folder that names the outbound side as an exit boundary when no direction word stands above it", () => {
  // given
  const client = "price/src/main/java/com/example/price/erp/client/rest/ErpPriceFetcher.java";
  const clients = "price/src/main/java/com/example/price/erp/clients/web/ErpPriceFetcher.java";
  const adapter = "price/src/main/java/com/example/price/erp/adapter/graphql/ErpPriceFetcher.java";

  // when
  const ranks = [client, clients, adapter].map(rankOf);

  // then
  assert.deepEqual(ranks, ["OUT_CODE", "OUT_CODE", "OUT_CODE"]);
});

test("should rank a deployable named for an entry gateway by what its own folders say", () => {
  // given
  const controller = "gateway/src/main/java/com/example/gateway/routing/web/RouteController.java";
  const fetcher = "gateway/src/main/java/com/example/gateway/routing/out/rest/RouteFetcher.java";

  // when
  const ranks = [controller, fetcher].map(rankOf);

  // then
  assert.deepEqual(ranks, ["IN_CODE", "OUT_CODE"]);
  assert.ok(isEntryBoundaryRank(ranks[0]));
});

test("should rank an inbound controller as an entry boundary when its folder names the inbound side", () => {
  // given
  const web = "shipping/src/main/java/com/example/shipping/orders/web/OrderController.java";
  const inboundRest = "shipping/src/main/java/com/example/shipping/orders/adapter/in/rest/OrderResource.java";
  const inbound = "shipping/src/main/java/com/example/shipping/orders/inbound/graphql/OrderQueries.java";

  // when
  const ranks = [web, inboundRest, inbound].map(rankOf);

  // then
  assert.deepEqual(ranks, ["IN_CODE", "IN_CODE", "IN_CODE"]);
  assert.ok(ranks.every(isEntryBoundaryRank));
});

test("should rank a path that holds both direction words by the word nearer to the file", () => {
  // given
  const outUnderIn = "shipping/src/main/java/com/example/shipping/orders/in/rest/out/http/PaymentFetcher.java";
  const inUnderOut = "shipping/src/main/java/com/example/shipping/orders/out/rest/in/callback/PaymentCallback.java";

  // when
  const ranks = [outUnderIn, inUnderOut].map(rankOf);

  // then
  assert.deepEqual(ranks, ["OUT_CODE", "IN_CODE"]);
});

test("should rank a path the retired module rule once answered the way it ranks any other path of that shape", () => {
  // given
  const atTheSourceRoot = "shipping/src/OrderDispatch.java";
  const oneFolderBelowTheSourceRoot = "shipping/src/orders/OrderDispatch.java";
  const deepInsideAPackage = "shipping/src/main/java/com/example/shipping/orders/OrderDispatch.java";
  const paths = [atTheSourceRoot, oneFolderBelowTheSourceRoot, deepInsideAPackage];

  // when
  const exposed = paths.map(given => rankAs(given, "EXPOSED"));
  const hidden = paths.map(given => rankAs(given, "PRIVATE"));

  // then
  assert.deepEqual(exposed, ["MODULE_BOUNDARY", "MODULE_BOUNDARY", "MODULE_BOUNDARY"]);
  assert.deepEqual(hidden, ["UNKNOWN", "UNKNOWN", "UNKNOWN"]);
});

const { Role, ROLE_KINDS, IN_OUT_SIDES, API_SPI_SIDES } = await import(path.join(scripts, "code/graph/abstractions/Role.mjs"));

const folderRole = (kind, facts = {}) => new Role({ kind, of: null, facts, evidence: { kind: "CONVENTION", foundBy: "test", detail: "a shape" } });

test("should rank a folder by the side of its adapter when a shape names the side", () => {
  // given
  const inCodeRole = [folderRole(ROLE_KINDS.IN_OUT_CODE, { side: IN_OUT_SIDES.IN })];
  const outCodeRole = [folderRole(ROLE_KINDS.IN_OUT_CODE, { side: IN_OUT_SIDES.OUT })];
  const inOutRoleWithNoSide = [folderRole(ROLE_KINDS.IN_OUT_CODE)];

  // when
  const ranks = [inCodeRole, outCodeRole, inOutRoleWithNoSide].map(folderRoles => readBoundaryRank([], folderRoles, "EXPOSED"));

  // then
  assert.deepEqual(ranks, ["IN_CODE", "OUT_CODE", "OUT_CODE"]);
});

test("should rank a port of either side as a module boundary and never as an entry", () => {
  // given
  const apiRole = [folderRole(ROLE_KINDS.API_SPI, { side: API_SPI_SIDES.OFFERED })];
  const spiRole = [folderRole(ROLE_KINDS.API_SPI, { side: API_SPI_SIDES.NEEDED })];

  // when
  const ranks = [apiRole, spiRole].map(folderRoles => readBoundaryRank([], folderRoles, "EXPOSED"));

  // then
  assert.deepEqual(ranks, ["MODULE_BOUNDARY", "MODULE_BOUNDARY"]);
  assert.ok(!ranks.some(isEntryBoundaryRank));
});

test("should rank a file of the application core or of an opened folder by its visibility", () => {
  // given
  const applicationCore = [folderRole(ROLE_KINDS.APPLICATION_CORE)];
  const opening = [folderRole(ROLE_KINDS.OPENING)];

  // when
  const ranks = [applicationCore, opening].map(folderRoles => readBoundaryRank([], folderRoles, "PRIVATE"));

  // then
  assert.deepEqual(ranks, ["UNKNOWN", "UNKNOWN"]);
});
