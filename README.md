# Fjell Sync and Application MCP examples

Five QuickStarts cover minimum and exact revisions, SQLite persistence, paginated reads, MCP subscriptions and validation after reconnecting. Each application includes local commands, a source excerpt and an expected result.

**[Open the gallery](https://getfjell.com/quickstarts/index.html)** · [Download the offline edition](https://github.com/fjellgrunn/example-peer-apps/releases/download/docs-2026-12-27/fjell-peer-quickstarts-docs-2026-12-27.zip) · [Source](https://github.com/fjellgrunn/example-peer-apps/tree/docs-2026-12-27) · [Original 0.1.0 files](https://github.com/fjellgrunn/example-peer-apps/releases/tag/v0.1.0)

Unzip the offline edition and open `index.html`. All five exercises use synthetic data.
The TypeScript board, Rust reader and roster comparison run locally in the browser.
The SQLite and MCP screens replay checked command output. The browser never needs a database, API key or model.

| QuickStart | Operation | How the browser works |
| --- | --- | --- |
| [Build 84 board](apps/build-board/README.md) · 3 min | Replay an old result after a rerun. | Released TypeScript Sync reducer |
| [Offline reader](apps/offline-reader/README.md) · 4 min | Reopen a database after a write receipt. | Recorded Python Sync session |
| [Revision inspector](apps/history/README.md) · 4 min | Request an older revision and vary page size. | Rust Sync in WebAssembly with a checked replay fallback |
| [Watch desk](apps/watch-desk/README.md) · 5 min | Compare a count watch to a list of IDs and suggestions. | Recorded Application MCP client session |
| [Harbor team sheet](apps/team-sheet/README.md) · 3 min | Check cached IDs against the latest server revision. | Local comparison with an optional read-only client for the Rust + React lab |

## Run your first sample

Use Git and Node.js 24.2 or later. From a fresh directory, run the following commands.

```sh
git clone --depth 1 --branch docs-2026-12-27 https://github.com/fjellgrunn/example-peer-apps.git
cd example-peer-apps
npm ci --ignore-scripts
npm run board -- detail rerun replay zero
```

The initial count is unconfirmed. After `detail`, Linux 1 and Mac 2 appear.
After `rerun` and `replay` the count stays at 2 of 9 but the complete list is missing.
Only `zero` reveals Linux 0 and Mac 2. Try `npm run watch` to see which subscription changes.

Each guide above includes commands, a tested source excerpt and expected output.
The Python and Rust samples work independently of Node.js.
The examples consume [GitHub source releases](agent/api.md) using pinned commits, a verified wheel and local fixtures.

<a id="choose-the-right-question"></a>

## Revision and authorization rules

- **At least a revision.** The TypeScript board accepts a later report. It publishes the complete list only when all three runners supplied compatible detail.
- **An exact revision.** The Python and Rust readers keep the latest report for each owner. An older requested revision can be unavailable. Their exact answers can still include supported IDs from other owners.
- **Subscriptions.** The application server separates exact questions from watches that follow new reports. Its proposals are unreviewed hypotheses. A stale suggestion cannot become evidence for a different test.
- **Write validation.** The roster server checks the ordered identities and current grant when an edit arrives. A matching local comparison cannot authorize the write.

The Build 84 view assumes three disjoint owners with three tests each. Do not add overlapping counts.
Use the synthetic grants only in these exercises. A real host must authenticate issuers, scope every read,
check access again and handle revocation. Keep application evidence out of diagnostic tools.

## Verify or contribute

Read [the verification guide](agent/verify.md) to rebuild the offline edition and run
the tests, [the agent instructions](AGENTS.md) for scope and [the integration notes](agent/use.md)
for adoption and recovery. This is an example collection distributed on GitHub.
It does not install or enable a service.

[Apache License 2.0](LICENSE) · [Credits and bundled software](guide/assets/NOTICE.txt)
