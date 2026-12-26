import {
  deliver,
  initial,
  path,
  read,
  shards,
} from "../apps/build-board/board.ts";
import {
  first,
  corrected,
  compare,
  proposal,
} from "../apps/team-sheet/lineup.ts";

type IDs = [string, number][];
type RecordPage = {
  ids: IDs;
  gaps: [string, string][];
  confirmedCount: number | null;
  confirmedTotal: number | null;
};
type History = { required: { linux: number }; pages: RecordPage[] };
type Transcript = {
  offline: Record<string, RecordPage | { error: string }>;
  watch: {
    start: { observed: number; confirmed: null };
    count: { confirmed: number; total: number };
    detail: { ids: Record<string, number[]> };
    watch: { labels: [string, string][] };
    rerun: Events;
    detail3: Events;
    replay: Events;
  };
  history: Record<string, History>;
};
type Events = {
  countEvents: number;
  identityEvents: { kind: string; ids: IDs; labels: [string, string][] }[];
};
declare const RUNS: Transcript;
declare const HISTORY_WASM: string | undefined;

type Step = [title: string, note: string, action?: string];
type Setting = [label: string, options: string[]];
type Display = {
  label: string;
  metric: string;
  rows: [string, string][];
  raw: unknown;
};
type Exercise = {
  steps: Step[];
  settings: Setting[];
  show: (i: number, options: number[]) => Display;
  defaults?: (i: number) => number[];
};

const id = (s: string) => document.getElementById(s)!;
const names: Record<string, string> = {
  linux: "Linux",
  mac: "Mac",
  win: "Windows",
};
const ids = (values: IDs) =>
  values.map(([k, v]) => names[k] + " " + v).join(" · ") || "None";
const confirmed = (n: number | null) => (n === null ? "Pending" : n + " of 9");
const list = (values: Record<string, number[]>) =>
  Object.entries(values).flatMap(([k, row]) =>
    row.map((v) => [k, v] as [string, number]),
  );
const gaps = (entries: RecordPage["gaps"]) =>
  entries.map(([k, v]) => names[k] + " · " + v).join(", ") || "None";

const board: Exercise = {
  steps: [
    [
      "Two old reports",
      "Linux and Mac report three failures between them. Both are old and Windows has yet to report. Can you publish a total?",
      "Collect counts",
    ],
    [
      "Two of nine confirmed",
      "All three summaries meet the requested revisions. An absent list means the runner hasn’t supplied its IDs.",
      "Request IDs",
    ],
    [
      "The original failures",
      "Linux 1 and Mac 2 failed. Windows supplied an empty list. Test numbers start at zero.",
      "Rerun Linux",
    ],
    [
      "Same count, missing list",
      "Linux revision 3 reports one failure without identifying it. The complete list is no longer supported.",
      "Replay revision 2",
    ],
    [
      "Old detail stays out",
      "The replay is older than the latest Linux report. It cannot justify showing Linux 1.",
      "Receive Linux 0",
    ],
    [
      "A different test failed",
      "The new list confirms test 0 on Linux. Now compare a second list at the very same revision.",
      "Send conflicting IDs",
    ],
    [
      "The reports disagree",
      "Both claim one failure, but one names test 0 and the other test 2. The disputed runner drops out of the total.",
      "Accept revision 4",
    ],
    [
      "A new decision",
      "A later Linux report settles the dispute. The board can show two confirmed failures and the complete list again.",
    ],
  ],
  settings: [["Read mode", ["Count and IDs", "Count only"]]],
  show(i, [mode]) {
    const inbox = path.slice(0, i).reduce(deliver, initial());
    const answer = read(inbox, mode === 0);
    return {
      label:
        answer.confirmedCount === null
          ? "Observed · unconfirmed"
          : "Confirmed failures",
      metric:
        answer.confirmedCount === null
          ? String(answer.observedCount)
          : confirmed(answer.confirmedCount),
      rows: shards.map((k) => {
        const rev = answer.revisions[k],
          gap = answer.gaps[k];
        const status =
          gap === "insufficient"
            ? "Needs IDs"
            : (gap ??
              (answer.ids
                ? answer.ids[k].length
                  ? "Test " + answer.ids[k].join(", ")
                  : "No failures"
                : "Count ready"));
        return [names[k] + (rev ? " · r" + rev : ""), status];
      }),
      raw: answer,
    };
  },
};

const offline: Exercise = {
  steps: [
    [
      "A private copy",
      "The laptop saves both IDs in SQLite. The server acknowledges Linux revision 3, but its report hasn’t arrived yet.",
      "Save receipt & reopen",
    ],
    [
      "The receipt survived",
      "The laptop reopens the file and asks for Linux revision 2. The stored minimum is 3. The replica refuses the old question.",
      "Request revision 3",
    ],
    [
      "Still offline",
      "Replaying revision 2 cannot help. The laptop can still show Mac 2, but it has no confirmed total.",
      "Receive summary",
    ],
    [
      "The count returns",
      "The Linux summary confirms one failure. Mac 2 remains supported. The Linux ID still needs detail.",
      "Receive detail",
    ],
    [
      "Fresh after reconnect",
      "Linux 0 replaces Linux 1, even with an older report in the same delivery. The list is complete.",
      "Revoke & read",
    ],
    [
      "Access has ended",
      "The host now rejects the grant. The replica returns an error without exposing the cached answer.",
    ],
  ],
  settings: [],
  show(i) {
    const key = [
      "saved",
      "reopened",
      "offline",
      "summary",
      "online",
      "revoked",
    ][i];
    const raw = RUNS.offline[key];
    if ("error" in raw)
      return {
        label: "Read refused",
        metric: raw.error,
        rows: [
          ["Answer", "Withheld"],
          ["Identities", "Withheld"],
          ["Host check", i === 1 ? "Minimum revision" : "Grant revoked"],
        ],
        raw,
      };
    return {
      label: "Confirmed failures",
      metric: confirmed(raw.confirmedCount),
      rows: [
        ["Linux requested", i ? "Revision 3" : "Revision 2"],
        ["Supported IDs", ids(raw.ids)],
        ["Gap", gaps(raw.gaps)],
      ],
      raw,
    };
  },
};

function historyEngine() {
  try {
    const bytes = Uint8Array.from(atob(HISTORY_WASM!), (char) =>
      char.charCodeAt(0),
    );
    const module = new WebAssembly.Module(bytes);
    const api = new WebAssembly.Instance(module).exports as {
      memory: WebAssembly.Memory;
      inspect_read: (step: number, rev: number, size: number) => number;
      result_length: () => number;
    };
    return (step: number, rev: number, size: number): History => {
      const start = api.inspect_read(step, rev, size);
      return JSON.parse(
        new TextDecoder().decode(
          new Uint8Array(api.memory.buffer, start, api.result_length()),
        ),
      );
    };
  } catch {
    id("engine").textContent = "Rust session replay";
    return (step: number, rev: number, size: number) =>
      RUNS.history[[step, rev, size].join("-")];
  }
}

function inspector(): Exercise {
  const inspect = historyEngine();
  return {
    steps: [
      [
        "One identity per page",
        "Each page repeats the count. Add the IDs, never the counts. Change page size below to check the combined result.",
        "Advance Linux to r3",
      ],
      [
        "Where did r2 go?",
        "The owner supplied a revision 3 summary. Ask for r2 to see unavailable history, then r3 for missing detail.",
        "Add Linux detail",
      ],
      [
        "A full list at r3",
        "The new detail identifies Linux 0. Try requesting r4 early to see an outdated report.",
        "Add a conflicting list",
      ],
      [
        "Same revision, different IDs",
        "Another Linux report says test 2 failed. At r3 the list is disputed. Mac 2 remains available.",
        "Accept Linux r4",
      ],
      [
        "The owner resolves it",
        "Revision 4 restores the answer at r4. Select r3 to confirm the reader cannot serve the former dispute as history.",
      ],
    ],
    settings: [
      ["Linux request", ["Revision 2", "Revision 3", "Revision 4"]],
      ["IDs per page", ["1", "2"]],
    ],
    defaults: (i) => [i === 4 ? 2 : i >= 2 ? 1 : 0, 0],
    show(i, [r, s]) {
      const result = inspect(i, r + 2, s + 1);
      const head = result.pages[0];
      const rows: [string, string][] = [
        ["Linux stored", "Revision " + [2, 3, 3, 3, 4][i]],
      ];
      result.pages.forEach((p, n) =>
        rows.push(["Page " + (n + 1), ids(p.ids)]),
      );
      rows.push(["Gap", gaps(head.gaps)]);
      return {
        label: "Confirmed failures",
        metric: confirmed(head.confirmedCount),
        rows,
        raw: result,
      };
    },
  };
}

const watch: Exercise = {
  steps: [
    [
      "Ask one question",
      "The SDK client discovers the tools and asks how many tests failed. Two old reports and a missing runner leave the count open.",
      "Refine count",
    ],
    [
      "Stop here for a count",
      "Two failures are confirmed. A count reader need not ask for identity evidence.",
      "Refine IDs",
    ],
    [
      "Find the failures",
      "The client requests detail before proposing an explanation. The excerpt text stays out of this replay.",
      "Propose & watch",
    ],
    [
      "Two separate watches",
      "Each label is an unreviewed suggestion linked to one test. The client gets a separate cursor for each question.",
      "Send owner rerun",
    ],
    [
      "Only one watch fires",
      "The new Linux count withdraws Linux 1 and its suggestion. The Mac evidence stays. Compare the count watch.",
      "Send Linux detail",
    ],
    [
      "A new ID, no old label",
      "Linux 0 appears. The suggestion supported by Linux 1 does not transfer to it. Mac 2 keeps its label.",
      "Replay old reports",
    ],
    [
      "Both watches stay quiet",
      "The replay adds no new evidence. The client keeps the last supported view and receives no duplicate event.",
    ],
  ],
  settings: [["Display", ["Identity watch", "Count watch"]]],
  show(i, [view]) {
    const run = RUNS.watch;
    const frame = [
      run.start,
      run.count,
      run.detail,
      run.watch,
      run.rerun,
      run.detail3,
      run.replay,
    ][i];
    const event = [run.rerun, run.detail3, run.replay][i - 4];
    const last = (i >= 5 ? run.detail3 : run.rerun).identityEvents[0];
    const latest = i < 4 ? list(run.detail.ids) : last.ids;
    const labels = i < 4 ? run.watch.labels : last.labels;
    const current =
      i < 4 ? "Waiting" : (event.identityEvents[0]?.kind ?? "Quiet");
    const delivered = i < 4 ? "Waiting" : String(event.countEvents) + " events";
    const status =
      i < 3
        ? "Not started"
        : i === 3
          ? "Following"
          : view
            ? delivered
            : current;
    const rows: [string, string][] = [
      [view ? "Count watch" : "ID watch", status],
      [
        "Supported IDs",
        view ? "Count only" : i < 2 ? "Not requested" : ids(latest),
      ],
      [
        "Suggestions",
        view
          ? "Count only"
          : i < 3
            ? "None"
            : labels.map(([k, v]) => names[k] + " · " + v).join(", "),
      ],
    ];
    const countOnly = {
      confirmed: i ? run.count.confirmed : run.start.confirmed,
      watch: status,
    };
    return {
      label: i ? "Confirmed failures" : "Observed · unconfirmed",
      metric: i ? confirmed(run.count.confirmed) : String(run.start.observed),
      rows,
      raw: view ? countOnly : frame,
    };
  },
};

const roster: Exercise = {
  steps: [
    [
      "Two eligible players",
      "Save the names you reviewed at revision 1. The league will correct the roster while your copy is offline.",
      "Save & go offline",
    ],
    [
      "A saved observation",
      "The offline screen retains Mina and Theo. The coach cannot submit while disconnected.",
      "Correct & reconnect",
    ],
    [
      "The count stayed at two",
      "Liv replaced Mina. Compare the saved pair with the league’s new lineup. Updating only the revision leaves the wrong IDs.",
      "Try the new revision",
    ],
    [
      "Same old players",
      "Changing the revision alone leaves the saved IDs at 0 and 2. Compare them with the reviewed pair, 1 and 2.",
      "Review Liv & Theo",
    ],
    [
      "Ready for review",
      "Only Reviewed · r2 matches. Try either saved proposal to see the conflict. A real submission must still check the current roster and grant.",
    ],
  ],
  settings: [
    ["Compare proposal", ["Saved · r1", "Saved IDs · r2", "Reviewed · r2"]],
  ],
  defaults: (i) => [i < 3 ? 0 : i === 3 ? 1 : 2],
  show(i, [choice]) {
    const sheet = i < 2 ? first : corrected;
    const reviewed = [
      proposal(first),
      { ...proposal(first), expectedRevision: 2 },
      proposal(corrected),
    ][choice];
    const decision = i === 1 ? "Offline" : compare(sheet, reviewed);
    return {
      label: i === 1 ? "Saved copy · r1" : "Eligible · r" + sheet.revision,
      metric: sheet.players.map((p) => p.name.split(" ")[0]).join(" + "),
      rows: [
        ["Player IDs", JSON.stringify(proposal(sheet).players)],
        [
          "Proposal",
          JSON.stringify(reviewed.players) + " · r" + reviewed.expectedRevision,
        ],
        ["Local check", decision],
      ],
      raw: { roster: sheet, proposal: reviewed, decision },
    };
  },
};

function mount(exercise: Exercise) {
  const { steps, settings } = exercise;
  id("app").innerHTML = `<div class="surface">
  <div class="reading">
    <div class="numbers" role="status" aria-atomic="true">
      <p id="quantity" class="ey"></p><div id="value"></div><dl id="rows"></dl>
    </div>
    <div id="settings"></div>
  </div>
  <div class="action">
    <div class="progress" aria-hidden="true"><span id="progress"></span></div>
    <div aria-live="polite" aria-atomic="true">
      <p class="ey" id="position"></p><h3 id="caption"></h3><p id="description"></p>
    </div>
    <div class="buttons">
      <button type="button" id="back">Back</button>
      <button type="button" id="advance" class="primary"></button>
    </div>
  </div></div>
  <details class="payload"><summary>Inspect this result</summary><pre tabindex="0" id="payload"></pre></details>`;
  let index = 0;
  const selectors = settings.map(([key, choices]) => {
    const label = document.createElement("label");
    label.textContent = key;
    const menu = document.createElement("select");
    for (const name of choices) menu.add(new Option(name));
    label.append(menu);
    id("settings").append(label);
    menu.onchange = render;
    return menu;
  });
  function render() {
    const result = exercise.show(
      index,
      selectors.map((select) => select.selectedIndex),
    );
    id("quantity").textContent = result.label;
    id("value").textContent = result.metric;
    id("value").classList.toggle("small", result.metric.length > 8);
    id("rows").replaceChildren();
    for (const [term, meaning] of result.rows) {
      const row = document.createElement("div");
      const name = document.createElement("dt");
      const value = document.createElement("dd");
      name.textContent = term;
      value.textContent = meaning;
      row.append(name, value);
      id("rows").append(row);
    }
    id("payload").textContent = JSON.stringify(result.raw, null, 2);
    id("position").textContent = "Step " + (index + 1) + " of " + steps.length;
    id("progress").style.width = ((index + 1) / steps.length) * 100 + "%";
    id("caption").textContent = steps[index][0];
    id("description").textContent = steps[index][1];
    id("advance").textContent = steps[index][2] ?? "Start again";
    (id("back") as HTMLButtonElement).disabled = !index;
  }
  function go(step: number, reset = false) {
    index = step;
    const defaults = exercise.defaults?.(index);
    selectors.forEach((selector, i) => {
      if (reset || defaults) selector.selectedIndex = defaults?.[i] ?? 0;
      if (exercise === roster) selector.disabled = step < 2;
    });
    render();
  }
  id("reset").hidden = false;
  id("reset").onclick = () => go(0, true);
  id("back").onclick = () => go(Math.max(0, index - 1));
  id("advance").onclick = () => {
    if (index === steps.length - 1) go(0, true);
    else go(index + 1);
  };
  go(0, true);
}

switch (document.body.dataset.guide) {
  case "build-board":
    mount(board);
    break;
  case "offline-reader":
    mount(offline);
    break;
  case "history":
    mount(inspector());
    break;
  case "watch-desk":
    mount(watch);
    break;
  case "team-sheet":
    mount(roster);
    break;
}
