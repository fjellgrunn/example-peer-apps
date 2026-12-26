# Verify a clean checkout

The five individual [guides](../README.md) need only their own runtimes.
For a full build, use Git, Node.js 24.2 or later, Python 3.11–3.14 and a recent
stable Rust with rustup, rustfmt and Clippy. Start in the repository root.

```sh
npm ci --ignore-scripts
npm run check
npm run lint
npm test
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r apps/offline-reader/requirements.txt
python -m pip check
python -m unittest discover -s tests
rustup target add wasm32-unknown-unknown
(cd apps/history && cargo fmt --check && cargo clippy --locked --all-targets -- -D warnings && cargo test --locked)
npm run build
npx playwright install chromium
npm run browser
python scripts/archive.py
```

Use `ENGINE=firefox npm run browser` and `ENGINE=webkit npm run browser` after
installing those Playwright browsers. The browser suite loads local files
offline, checks the controls, accessibility and keyboard navigation and
simulates unavailable WebAssembly. Use `QUICKSTART_BASE` with a trailing slash
to verify an extracted edition in another folder.

The build compares two reviewed session files in `tests/expected` against
the installed Python and MCP runs. It compares all 30 native and WebAssembly
reads and regenerates the five guide READMEs. The published folder lives
under `.build/quickstarts`. The separate ZIP has fixed timestamps and includes
the offline HTML, scripts, styles, illustrations, fonts and license texts.

## Results to challenge

- **Old ID** — Linux revision 3 withdraws Linux 1. A replay of revision 2 does
  not restore it. A different claim at revision 3 remains disputed until revision 4.
- **Reopen** — The receipt survives close and reopen. A stale question is refused.
  Revocation returns only DENIED.
- **Pagination** — Page size changes the boundaries. The confirmed count stays at two.
- **Watch** — The count stays quiet. The identity watch withdraws the Linux suggestion.
  Linux 0 cannot inherit it. The Mac suggestion remains supported.
- **Lineup** — Both stale proposals conflict. Only the reviewed pair matches.
  For the optional real read follow the [local service guide](../apps/team-sheet/README.md).

Do not report a browser replay as a live database, transport or model test.
