import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { deliver, initial, path, read } from "../apps/build-board/board.ts";
import {
  changes,
  compare,
  corrected,
  first,
  proposal,
} from "../apps/team-sheet/lineup.ts";
import { fixture, knownSheet } from "../apps/team-sheet/run.ts";
import { watch } from "../apps/watch-desk/run.mjs";

test("three observed failures are not a confirmed count", () => {
  const start = read(initial());
  assert.equal(start.observedCount, 3);
  assert.equal(start.confirmedCount, null);
  assert.deepEqual(start.gaps, {
    linux: "outdated",
    mac: "outdated",
    win: "missing",
  });
  const summary = deliver(initial(), "counts");
  assert.equal(read(summary).confirmedCount, 2);
  assert.equal(read(summary).total, 9);
  assert.equal(read(summary).ids, null);
  assert.deepEqual(read(summary, false).gaps, {});
});

test("duplicate and reordered reports cannot bring back an earlier ID", () => {
  const detail = deliver(initial(), "detail");
  assert.deepEqual(read(detail).ids, { linux: [1], mac: [2], win: [] });
  assert.equal(read(detail, false).ids, null);
  const next = deliver(detail, "rerun");
  assert.deepEqual(read(next).gaps, { linux: "insufficient" });
  assert.equal(read(next).ids, null);
  assert.deepEqual(deliver(next, "replay"), next);
  const zero = deliver(next, "zero");
  assert.deepEqual(read(zero).ids, { linux: [0], mac: [2], win: [] });
  assert.deepEqual(deliver(zero, "zero"), zero);
  assert.deepEqual(
    ["zero", "detail", "rerun"].reduce(deliver, initial()),
    zero,
  );
});

test("two conflicting Linux claims require a later owner decision", () => {
  const disputed = ["detail", "zero", "dispute"].reduce(deliver, initial());
  assert.equal(read(disputed).confirmedCount, null);
  assert.equal(read(disputed).gaps.linux, "disputed");
  assert.deepEqual(deliver(disputed, "zero"), disputed);
  for (const order of [path, [...path].reverse()]) {
    const resolved = order.reduce(deliver, initial());
    assert.equal(read(resolved).revisions.linux, 4);
    assert.deepEqual(read(resolved).ids, { linux: [0], mac: [2], win: [] });
  }
});

test("MCP watches differ and the selected transcript contains no capabilities", async () => {
  const results = await watch();
  assert.deepEqual(
    results,
    JSON.parse(readFileSync("tests/expected/watch.json", "utf8")),
  );
  assert.deepEqual(results.rerun.identityEvents, [
    {
      kind: "withdrawn",
      ids: [["mac", 2]],
      labels: [["mac", "unexpected-order"]],
    },
  ]);
  assert.equal(results.rerun.countEvents, 0);
  assert.equal(results.detail3.identityEvents[0].ids[0][1], 0);
  assert.deepEqual(results.replay, { countEvents: 0, identityEvents: [] });
  assert.doesNotMatch(
    JSON.stringify(results),
    /receipt|cursor|evidence|excerpt|token/i,
  );
});

test("an updated revision alone cannot repair a stale lineup", () => {
  assert.deepEqual(changes(first, corrected), {
    out: ["Mina Dahl"],
    in: ["Liv Soto"],
    retained: ["Theo Voss"],
  });
  const stale = proposal(first);
  assert.equal(compare(corrected, stale), "conflict");
  assert.equal(
    compare(corrected, { ...stale, expectedRevision: 2 }),
    "conflict",
  );
  assert.equal(compare(corrected, proposal(corrected)), "match");
  assert.equal(
    compare(first, { expectedRevision: 1, players: [0, "2"] }),
    "conflict",
  );
  assert.equal(
    compare(first, { expectedRevision: 1, players: ["2", "0"] }),
    "conflict",
  );
  assert.equal(
    compare(first, { expectedRevision: 1, players: ["0"] }),
    "conflict",
  );
  assert.deepEqual(changes(first, first).retained, ["Mina Dahl", "Theo Voss"]);
});

test("local reader requires known scope, types, parent order and public fields only", () => {
  for (const sheet of [first, corrected])
    assert.deepEqual(knownSheet(fixture(sheet)), sheet);
  for (const change of [
    (f) => (f.tenant = "south"),
    (f) => (f.players[0].player.pk = 0),
    (f) => (f.players[0].registration.pk = "0"),
    (f) => f.players[0].registration.loc.reverse(),
    (f) => (f.private = "test-only"),
    (f) => (f.revision = 3),
  ]) {
    const row = fixture(first);
    change(row);
    assert.throws(
      () => knownSheet(row),
      /^Error: Expected a fresh Harbor FC fixture/,
    );
  }
});

test("the two standalone commands handle invalid arguments without network access", () => {
  for (const name of ["build-board", "team-sheet"]) {
    const run = (...args) =>
      spawnSync(process.execPath, ["apps/" + name + "/run.ts", ...args], {
        encoding: "utf8",
      });
    assert.equal(run("unknown").status, 2);
    const ok = run();
    assert.equal(ok.status, 0);
    assert.match(
      ok.stdout,
      name === "build-board"
        ? /resolve.*"linux":\[0\]/
        : /"relabeled": "conflict"/,
    );
  }
});
