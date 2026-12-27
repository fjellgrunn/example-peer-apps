# Harbor team sheet · Rust + React

[All five QuickStarts](../../README.md) · [Open the app](https://getfjell.com/quickstarts/team-sheet.html) · [Read the code](lineup.ts) · [example-rust-react 0.1.0](https://github.com/fjellgrunn/example-rust-react/releases/tag/v0.1.0)

## Validate an offline selection

Compare two revisions of a team sheet. Both contain two players, but one ID has changed. Test the saved IDs against the current revision.

1. **Save two players** — The coach reviews Mina Dahl and Theo Voss at revision 1. Mina’s registration is the number 0. Her independent player ID is the string “0”.
2. **Try the old lineup** — The league replaces Mina with Liv Soto. Theo stays. The saved lineup now conflicts. Changing just the revision still leaves the wrong player IDs.
3. **Review the new pair** — Compare Liv and Theo in registration order. The reviewed proposal matches revision 2. Only the service can actually accept a submission.

## Compare the whole pair

The proposal carries the version and the ordered player IDs. Keep the registration number separate from the player ID, even when both look like zero.

```typescript
export function compare(current: Sheet, reviewed: ReturnType<typeof proposal>) {
  return current.revision === reviewed.expectedRevision &&
    current.players.length === reviewed.players.length &&
    current.players.every((p, i) => reviewed.players[i] === p.id)
    ? "match"
    : "conflict";
}
```

[View in lineup.ts](https://github.com/fjellgrunn/example-peer-apps/blob/docs-2026-12-27/apps/team-sheet/lineup.ts#L22-L28)

## Run locally

You'll need Git and Node.js 24.2 or later with npm. From the repository root, run the following commands. The first installation needs an internet connection.

```sh
npm run lineup
```

At revision 2 the count is still 2. Both saved and relabeled report conflict. The reviewed pair reports match.

## Read the local roster

Optional live read. Start a fresh local roster as described below. Read once before the correction and once after it. This command reads only the synthetic fixture on 127.0.0.1 port 4317.

```sh
npm run lineup -- --local
```

### Start the Rust + React lab

For the optional lab, use Rust 1.89 or later, Node.js 24 and Docker Compose v2 on a private machine. Use free ports 4317 and 55432. The command creates a fresh Compose project with its own data volume. This teaching service trusts local callers as the coach.

```sh
git clone --depth 1 --branch v0.1.0 https://github.com/fjellgrunn/example-rust-react.git
cd example-rust-react
export COMPOSE_PROJECT_NAME=fjell-roster-$(date +%s)
docker compose up -d --wait
npm --prefix web ci
npm --prefix web run build:roster
cargo run --locked -- --roster
```

Visit http://127.0.0.1:4317/ and choose Go offline. Run the companion with --local in example-peer-apps. From the example-rust-react checkout in a second terminal, run the correction below once at revision 1. Reconnect the React screen to review Liv and Theo. Repeat the companion read to compare the results.

```sh
cargo run --locked -- --roster-correct 1
```

[Follow the complete lab](https://github.com/fjellgrunn/example-rust-react/blob/v0.1.0/docs/roster.md)

This TypeScript companion compares the released Harbor fixtures locally. The Rust service rechecks permission, revision and ordered player IDs before a write. The React screen and PostgreSQL require the separate local lab.

The simulator resets on reload. Stop the optional local lab with Ctrl+C and docker compose stop in the same terminal as the server. The example volume remains on disk.
