// A coach's local exercise. Only the real roster service can accept an edit.
export type Player = { name: string; id: string; registration: number };
export type Sheet = { revision: number; players: Player[] };
export const first: Sheet = {
  revision: 1,
  players: [
    { registration: 0, id: "0", name: "Mina Dahl" },
    { registration: 2, id: "2", name: "Theo Voss" },
  ],
};
export const corrected: Sheet = {
  revision: 2,
  players: [{ registration: 1, id: "1", name: "Liv Soto" }, first.players[1]],
};
export function proposal(sheet: Sheet) {
  return {
    expectedRevision: sheet.revision,
    players: sheet.players.map((p) => p.id),
  };
}
// Compare both revision and ordered player IDs, even when the size is unchanged.
export function compare(current: Sheet, reviewed: ReturnType<typeof proposal>) {
  return current.revision === reviewed.expectedRevision &&
    current.players.length === reviewed.players.length &&
    current.players.every((p, i) => reviewed.players[i] === p.id)
    ? "match"
    : "conflict";
}
export function changes(previous: Sheet, now: Sheet) {
  const has = (team: Sheet, person: Player) =>
    team.players.some((p) => p.id === person.id);
  return {
    out: previous.players.filter((p) => !has(now, p)).map((p) => p.name),
    in: now.players.filter((p) => !has(previous, p)).map((p) => p.name),
    retained: now.players.filter((p) => has(previous, p)).map((p) => p.name),
  };
}
