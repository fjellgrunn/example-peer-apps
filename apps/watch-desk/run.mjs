// A real SDK client and server. Only the fixture owner can change the journal.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import {
  application,
  Journal,
  Session,
  Reference,
  synthetic,
  initial,
  target,
  view,
} from "@fjell/application-mcp";

export async function watch() {
  const journal = new Journal();
  journal.receive(synthetic, initial);
  const server = application(
    new Session(journal, new Reference(), () => synthetic),
  );
  const client = new Client({ name: "watch-desk", version: "0.1.0" });
  const [left, right] = InMemoryTransport.createLinkedPair();

  async function ask(name, args) {
    const result = await client.callTool({ name, arguments: args });
    if (result.isError || !result.structuredContent)
      throw new Error(name + " failed");
    return result.structuredContent;
  }
  // Only publish the selected synthetic fields. Omit receipts, raw text,
  // identifiers for private subscriptions, cursors and approval metadata.
  function changed(event) {
    return {
      kind: event.kind,
      ids: event.reading.ids,
      labels: event.reading.suggestions.map(({ shard, label }) => [
        shard,
        label,
      ]),
    };
  }
  try {
    await Promise.all([server.connect(left), client.connect(right)]);
    const names = (await client.listTools()).tools.map((tool) => tool.name);
    for (const key of ["ask", "refine", "excerpt", "propose", "poll"]) {
      if (!names.includes(key)) throw new Error("Missing tool " + key);
    }
    const count = { required: target, detail: false };
    const detail = { ...count, detail: true };
    const first = await ask("ask", count);
    const confirmed = await ask("refine", count);
    const complete = await ask("refine", detail);
    const observations = {
      start: {
        observed: first.observedCount,
        confirmed: first.confirmedCount,
        gaps: first.gaps,
      },
      count: { confirmed: confirmed.confirmedCount, total: confirmed.total },
      detail: { ids: complete.ids },
    };
    const labels = [];
    for (const [shard, id, label] of [
      ["linux", 1, "readiness-timeout"],
      ["mac", 2, "unexpected-order"],
    ]) {
      const { receipt } = await ask("excerpt", { shard, id, rev: 2 });
      const suggestion = await ask("propose", { receipt, label });
      labels.push([shard, suggestion.label]);
    }
    observations.watch = { labels };
    let quantity = await ask("poll", count);
    let identity = await ask("poll", detail);
    const rerun = {
      view,
      build: 84,
      shard: "linux",
      rev: 3,
      total: 3,
      failed: 1,
    };
    for (const [key, rows] of [
      ["rerun", [rerun]],
      ["detail3", [{ ...rerun, ids: [0] }]],
      ["replay", new Reference().pull(synthetic.scope, target, true)],
    ]) {
      journal.receive(synthetic, rows);
      quantity = await ask("poll", { ...count, cursor: quantity.cursor });
      identity = await ask("poll", { ...detail, cursor: identity.cursor });
      observations[key] = {
        countEvents: quantity.events.length,
        identityEvents: identity.events.map(changed),
      };
    }
    return observations;
  } finally {
    await client.close();
    await server.close();
    journal.close();
  }
}

if (import.meta.main) console.log(JSON.stringify(await watch(), null, 2));
