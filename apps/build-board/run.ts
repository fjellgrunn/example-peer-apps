import { deliver, initial, path, read } from "./board.ts";

let inbox = initial();
const steps = process.argv.slice(2);
if (steps.some((step) => !path.some((name) => name === step))) {
  console.error("Choose a sequence of deliveries from " + path.join(", "));
  process.exit(2);
}
console.log("start", JSON.stringify(read(inbox)));
for (const step of steps.length ? steps : path) {
  const delivery = path.find((name) => name === step)!;
  inbox = deliver(inbox, delivery);
  console.log(step, JSON.stringify(read(inbox)));
}
