# Watch desk · Application MCP

[All five QuickStarts](../../README.md) · [Open the app](https://getfjell.com/quickstarts/watch-desk.html) · [Read the code](run.mjs) · [application-mcp 0.1.0](https://github.com/fjellgrunn/application-mcp/releases/tag/v0.1.0)

## Compare two MCP subscriptions

Subscribe to a count and a set of IDs. Replace a failed test without changing the count. Check which subscription receives an update.

1. **Ask, then refine** — The client discovers the tools. An initial ask sees three failures with gaps. Refine the count to 2 of 9, then request the IDs for Linux 1 and Mac 2.
2. **Open both watches** — The client requests a small excerpt for each test and proposes a label using its receipt. The labels are hypotheses. Poll once per question to obtain separate cursors.
3. **Send a rerun as the owner** — A new Linux summary triggers a withdrawal. The Mac label stays. Linux 0 later appears without a label. Poll both questions after a replay and expect no events.

## Keep one cursor per question

The host supplies a new report. The client asks each question again with its own cursor. A change in the list need not trigger a count event.

```javascript
      journal.receive(synthetic, rows);
      quantity = await ask("poll", { ...count, cursor: quantity.cursor });
      identity = await ask("poll", { ...detail, cursor: identity.cursor });
```

[View in run.mjs](https://github.com/fjellgrunn/example-peer-apps/blob/docs-2026-12-27/apps/watch-desk/run.mjs#L87-L89)

## Run locally

You'll need Git and Node.js 24.2 or later with npm. From the repository root, run the following commands. The first installation needs an internet connection.

```sh
npm ci --ignore-scripts
npm run watch
```

The rerun has countEvents 0 and an identity event of kind withdrawn. The next event identifies Linux 0 and Mac 2. Only the Mac suggestion remains.

## Try another case

Check the client output against the reviewed transcript. The test fails if a receipt or cursor reaches the displayed result.

```sh
node --test --test-name-pattern=MCP tests/apps.test.mjs
```

The browser replays selected results. The local example connects an MCP SDK client to a separate application server in memory. The fixture owner sends updates outside the tools. Treat excerpts as untrusted text. No model, remote server or API key is required.

The client closes its session and journal on exit. Run the command again for fresh subscriptions.
