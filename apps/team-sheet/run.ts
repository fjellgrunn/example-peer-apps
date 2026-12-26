import { pathToFileURL } from "node:url";
import { deepStrictEqual } from "node:assert";
import {
  changes,
  compare,
  corrected,
  first,
  proposal,
  type Sheet,
} from "./lineup.ts";

// Optional, read-only smoke test against the unmodified, local Harbor fixture.
// Reject a different scope, additional private fields or a different key type.
export function fixture(sheet: Sheet) {
  return {
    view: "eligible-roster/1",
    tenant: "north",
    team: "harbor",
    season: "2026",
    revision: sheet.revision,
    count: sheet.players.length,
    players: sheet.players.map(({ registration, id, name }) => ({
      registration: {
        kt: "registration",
        pk: registration,
        loc: [
          { kt: "season", lk: "2026" },
          { kt: "team", lk: "harbor" },
          { kt: "tenant", lk: "north" },
        ],
      },
      player: { kt: "player", pk: id },
      name,
    })),
  };
}

export function knownSheet(raw: unknown) {
  for (const sheet of [first, corrected]) {
    try {
      deepStrictEqual(raw, fixture(sheet));
      return sheet;
    } catch {
      /* Never display the unexpected payload. */
    }
  }
  throw new Error("Expected a fresh Harbor FC fixture at revision 1 or 2.");
}

async function local() {
  const path = "/api/tenants/north/teams/harbor/seasons/2026/roster";
  const reply = await fetch("http://127.0.0.1:4317" + path, {
    headers: { "X-Fjell-Demo": "roster" },
    redirect: "error",
    signal: AbortSignal.timeout(5000),
  });
  if (!reply.ok)
    throw new Error("Local roster unavailable. Stop and check the fixture.");
  return knownSheet(await reply.json());
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && args[0] !== "--local")) {
    console.error("Use npm run lineup or npm run lineup -- --local");
    process.exit(2);
  }
  const current = args.length ? await local() : corrected;
  const saved = proposal(first);
  console.log(
    JSON.stringify(
      {
        revision: current.revision,
        count: current.players.length,
        changes: changes(first, current),
        saved: compare(current, saved),
        relabeled: compare(current, {
          ...saved,
          expectedRevision: current.revision,
        }),
        reviewed: compare(current, proposal(current)),
      },
      null,
      2,
    ),
  );
}
