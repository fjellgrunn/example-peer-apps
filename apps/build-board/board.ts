import { failedTests, frontier, shards, type Shard } from "@fjell/sync";

// Three disjoint, trusted runners for one synthetic build. Each owns tests 0–2.
// A real host must authenticate the runner and authorize this scope first.
function report(shard: Shard, rev: number, failed: number, ids?: number[]) {
  return {
    view: "failed-tests/1",
    build: 84,
    shard,
    rev,
    failed,
    total: 3,
    ...(ids ? { ids } : {}),
  };
}
const original = [
  report("linux", 2, 1, [1]),
  report("mac", 2, 1, [2]),
  report("win", 1, 0, []),
];
export const deliveries = {
  counts: [report("linux", 2, 1), report("mac", 2, 1), report("win", 1, 0)],
  detail: original,
  rerun: [report("linux", 3, 1)],
  replay: original,
  zero: [report("linux", 3, 1, [0])],
  dispute: [report("linux", 3, 1, [2])],
  resolve: [report("linux", 4, 1, [0])],
};
export type Delivery = keyof typeof deliveries;
export const path = Object.keys(deliveries) as Delivery[];
export const initial = () =>
  frontier([report("linux", 1, 1, [0]), report("mac", 1, 2)]);
export type Inbox = ReturnType<typeof initial>;

// A minimum revision question accepts later revisions. A new snapshot replaces
// the old one in full. Never carry IDs forward from a count-only predecessor.
export function deliver(inbox: Inbox, name: Delivery): Inbox {
  return frontier([...inbox, ...deliveries[name]]);
}
export function read(inbox: Inbox, detail = true) {
  const required = { linux: 2, mac: 2, win: 1 };
  return failedTests({ messages: inbox, required, detail });
}
export { shards };
