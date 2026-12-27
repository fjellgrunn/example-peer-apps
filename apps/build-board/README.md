# Build 84 board · TypeScript

[All five QuickStarts](../../README.md) · [Open the app](https://getfjell.com/quickstarts/build-board.html) · [Read the code](board.ts) · [sync 0.2.0](https://github.com/fjellgrunn/sync/releases/tag/v0.2.0)

## Combine reports by revision

Set a minimum revision for each of three sources. Confirm a count, retrieve the IDs and discard a stale report after an update.

1. **Collect the counts** — Linux and Mac need revision 2. Windows needs revision 1. Start with two old reports and no Windows report, then collect all three summaries. The board confirms 2 of 9.
2. **Request the IDs** — The full lists identify Linux 1 and Mac 2. Windows supplies an empty list. A Linux rerun keeps the total at two but withdraws the old list. Replaying revision 2 cannot restore it.
3. **Resolve a disagreement** — Accept Linux 0, then send a different list at the same revision. Confirmation disappears. A new owner decision at revision 4 restores Linux 0 and Mac 2.

## Keep the latest claims

frontier keeps the distinct claims at each runner’s highest revision. Pass that small inbox to failedTests with the minimum revisions and the detail you need.

```typescript
export function deliver(inbox: Inbox, name: Delivery): Inbox {
  return frontier([...inbox, ...deliveries[name]]);
}
export function read(inbox: Inbox, detail = true) {
  const required = { linux: 2, mac: 2, win: 1 };
  return failedTests({ messages: inbox, required, detail });
}
```

[View in board.ts](https://github.com/fjellgrunn/example-peer-apps/blob/docs-2026-12-27/apps/build-board/board.ts#L38-L44)

## Run locally

You'll need Git and Node.js 24.2 or later with npm. From the repository root, run the following commands. The first installation needs an internet connection.

```sh
npm ci --ignore-scripts
npm run board
```

Look for confirmedCount 2 and total 9. The final lists are linux [0], mac [2] and win []. A missing list means the IDs are unknown.

## Try another case

Deliver just these four reports. The replay still leaves Linux detail missing. Only the last report restores the list.

```sh
npm run board -- detail rerun replay zero
```

The reducer takes a minimum revision for each runner. It returns a complete ID list or none. Only add counts from disjoint runners. Verify the owner and authorize the scope before calling the reducer.

Run the command again to start with the original two reports.
