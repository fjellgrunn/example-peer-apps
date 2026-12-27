// The field guide and the repository walkthroughs share the same reader copy.
export const repo = "https://github.com/fjellgrunn/example-peer-apps";
export const version = "docs-2026-12-27";
export const clone =
  "git clone --depth 1 --branch " +
  version +
  " " +
  repo +
  ".git\ncd example-peer-apps";
export const offline =
  repo +
  "/releases/download/" +
  version +
  "/fjell-peer-quickstarts-docs-2026-12-27.zip";
const node = "Git and Node.js 24.2 or later with npm";
export const lessons = [
  {
    slug: "build-board",
    name: "Build 84 board",
    language: "TypeScript",
    minutes: 3,
    title: "Combine reports by revision",
    lead: "Set a minimum revision for each of three sources. Confirm a count, retrieve the IDs and discard a stale report after an update.",
    summary:
      "Combine disjoint reports and reject stale IDs after a revision change.",
    engine: "Live TypeScript reducer",
    release: "sync",
    pin: "0.2.0",
    source: "board.ts",
    prompt: "Check the reported IDs",
    steps: [
      [
        "Collect the counts",
        "Linux and Mac need revision 2. Windows needs revision 1. Start with two old reports and no Windows report, then collect all three summaries. The board confirms 2 of 9.",
      ],
      [
        "Request the IDs",
        "The full lists identify Linux 1 and Mac 2. Windows supplies an empty list. A Linux rerun keeps the total at two but withdraws the old list. Replaying revision 2 cannot restore it.",
      ],
      [
        "Resolve a disagreement",
        "Accept Linux 0, then send a different list at the same revision. Confirmation disappears. A new owner decision at revision 4 restores Linux 0 and Mac 2.",
      ],
    ],
    need: node,
    run: "npm ci --ignore-scripts\nnpm run board",
    extra: "npm run board -- detail rerun replay zero",
    vary: "Deliver just these four reports. The replay still leaves Linux detail missing. Only the last report restores the list.",
    check:
      "Look for confirmedCount 2 and total 9. The final lists are linux [0], mac [2] and win []. A missing list means the IDs are unknown.",
    boundary:
      "The reducer takes a minimum revision for each runner. It returns a complete ID list or none. Only add counts from disjoint runners. Verify the owner and authorize the scope before calling the reducer.",
    reset: "Run the command again to start with the original two reports.",
  },
  {
    slug: "offline-reader",
    name: "Offline reader",
    language: "Python + SQLite",
    minutes: 4,
    title: "Persist a minimum revision",
    lead: "Store a write receipt in SQLite. Reopen the database and verify that a read below the saved revision fails.",
    summary:
      "Reopen a SQLite file and reject a result older than the last acknowledged write.",
    engine: "Python session replay",
    release: "python-sync",
    pin: "0.2.0",
    source: "reader.py",
    prompt: "Check the saved revision",
    steps: [
      [
        "Save a read and a receipt",
        "The replica holds Linux 1 and Mac 2. The owner acknowledges Linux revision 3. Calling record_write stores a minimum revision in the same private SQLite file.",
      ],
      [
        "Reopen the file",
        "A new replica requests Linux revision 2 and receives BELOW_FLOOR. Request revision 3 instead. The saved report is outdated, so only Mac 2 is supported.",
      ],
      [
        "Reconnect in two stages",
        "A summary confirms 2 of 9. Detail adds Linux 0. After the host revokes this grant, a new read returns DENIED with no saved names or IDs.",
      ],
    ],
    need: "Git and Python 3.11–3.14 with venv and pip, on macOS or Linux",
    run: "python3 -m venv .venv\n. .venv/bin/activate\npython -m pip install --upgrade pip\npython -m pip install -r apps/offline-reader/requirements.txt\npython apps/offline-reader/reader.py",
    extra: "python -m unittest discover -s tests",
    vary: "Check the entire saved session and try a different audience. The host denies that read. An invalid batch leaves the previous observation intact.",
    check:
      'The reopened result contains BELOW_FLOOR. The online result has IDs [["linux", 0], ["mac", 2]]. The revoked result contains only DENIED.',
    boundary:
      "The browser replays a recorded local run. The Python sample creates a temporary database and closes it between reads. Its authorization switch stands in for a host that rechecks a live grant. A disconnected device learns of revocation on contact or local expiry.",
    reset:
      "The temporary database is removed on exit. Run deactivate when you finish with the virtual environment.",
  },
  {
    slug: "history",
    name: "Revision inspector",
    language: "Rust",
    minutes: 4,
    title: "Page through an exact result",
    lead: "Read IDs one page at a time. Each page repeats the same total. Change the source revision and check when the reader can still answer.",
    summary:
      "Page through exact results, recover a missing ID and inspect conflicting reports.",
    engine: "Rust in WebAssembly",
    release: "rust-sync",
    pin: "0.2.0",
    source: "src/lib.rs",
    prompt: "Compare revisions and pages",
    steps: [
      [
        "Compare the pages",
        "Request revision 2 with one ID per page. The pages give Linux 1 and Mac 2. Both report 2 of 9. Append only the IDs when following a cursor.",
      ],
      [
        "Keep the requested revision fixed",
        "Advance the owner to revision 3. Request revision 2 again. The latest-only reader reports unavailable-history. Switch the request to 3 to see a confirmed count with missing Linux detail.",
      ],
      [
        "Read through a dispute",
        "Add Linux 0 and a conflicting report at revision 3. The reader marks the revision as disputed. Advance the owner and the request to 4. Try two IDs per page to see both failures together.",
      ],
    ],
    need: "Git and stable Rust 1.89 or later with Cargo",
    run: "cd apps/history\ncargo run --locked",
    extra: "cargo run --locked -- 1 2 1\ncargo run --locked -- 1 3 1",
    vary: "The three arguments select the event (0–4), requested Linux revision (2–4) and IDs per page (1 or 2). These two reads use the same owner report and vary only the requested revision.",
    check:
      "Step 1 appears twice. Requesting r2 gives unavailable-history. Requesting r3 gives insufficient-detail, retains Mac 2 and confirms 2 of 9.",
    boundary:
      "This reader keeps only the latest owner reports. Request an authorized historical source if you need an earlier version. A changed read invalidates the cursor. Discard partial pages and start again.",
    reset:
      "Every command builds a fresh in-memory reader. The native command needs no WebAssembly tools.",
  },
  {
    slug: "watch-desk",
    name: "Watch desk",
    language: "Application MCP",
    minutes: 5,
    title: "Compare two MCP subscriptions",
    lead: "Subscribe to a count and a set of IDs. Replace a failed test without changing the count. Check which subscription receives an update.",
    summary:
      "Compare two subscriptions and withdraw a suggestion when its supporting test changes.",
    engine: "MCP client replay",
    release: "application-mcp",
    pin: "0.1.0",
    source: "run.mjs",
    prompt: "Inspect the change events",
    steps: [
      [
        "Ask, then refine",
        "The client discovers the tools. An initial ask sees three failures with gaps. Refine the count to 2 of 9, then request the IDs for Linux 1 and Mac 2.",
      ],
      [
        "Open both watches",
        "The client requests a small excerpt for each test and proposes a label using its receipt. The labels are hypotheses. Poll once per question to obtain separate cursors.",
      ],
      [
        "Send a rerun as the owner",
        "A new Linux summary triggers a withdrawal. The Mac label stays. Linux 0 later appears without a label. Poll both questions after a replay and expect no events.",
      ],
    ],
    need: node,
    run: "npm ci --ignore-scripts\nnpm run watch",
    extra: "node --test --test-name-pattern=MCP tests/apps.test.mjs",
    vary: "Check the client output against the reviewed transcript. The test fails if a receipt or cursor reaches the displayed result.",
    check:
      "The rerun has countEvents 0 and an identity event of kind withdrawn. The next event identifies Linux 0 and Mac 2. Only the Mac suggestion remains.",
    boundary:
      "The browser replays selected results. The local example connects an MCP SDK client to a separate application server in memory. The fixture owner sends updates outside the tools. Treat excerpts as untrusted text. No model, remote server or API key is required.",
    reset:
      "The client closes its session and journal on exit. Run the command again for fresh subscriptions.",
  },
  {
    slug: "team-sheet",
    name: "Harbor team sheet",
    language: "Rust + React",
    minutes: 3,
    title: "Validate an offline selection",
    lead: "Compare two revisions of a team sheet. Both contain two players, but one ID has changed. Test the saved IDs against the current revision.",
    summary:
      "Check an offline selection against current IDs and the server revision.",
    engine: "Local lineup simulator",
    release: "example-rust-react",
    pin: "0.1.0",
    source: "lineup.ts",
    prompt: "Compare the proposed writes",
    steps: [
      [
        "Save two players",
        "The coach reviews Mina Dahl and Theo Voss at revision 1. Mina’s registration is the number 0. Her independent player ID is the string “0”.",
      ],
      [
        "Try the old lineup",
        "The league replaces Mina with Liv Soto. Theo stays. The saved lineup now conflicts. Changing just the revision still leaves the wrong player IDs.",
      ],
      [
        "Review the new pair",
        "Compare Liv and Theo in registration order. The reviewed proposal matches revision 2. Only the service can actually accept a submission.",
      ],
    ],
    need: node,
    run: "npm run lineup",
    extra: "npm run lineup -- --local",
    vary: "Optional live read. Start a fresh local roster as described below. Read once before the correction and once after it. This command reads only the synthetic fixture on 127.0.0.1 port 4317.",
    check:
      "At revision 2 the count is still 2. Both saved and relabeled report conflict. The reviewed pair reports match.",
    boundary:
      "This TypeScript companion compares the released Harbor fixtures locally. The Rust service rechecks permission, revision and ordered player IDs before a write. The React screen and PostgreSQL require the separate local lab.",
    reset:
      "The simulator resets on reload. Stop the optional local lab with Ctrl+C and docker compose stop in the same terminal as the server. The example volume remains on disk.",
  },
];
