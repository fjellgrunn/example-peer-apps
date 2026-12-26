import { readFileSync } from "node:fs";
import { lessons, repo, version } from "./lessons.mjs";

// Pull the actual tested statements into each guide. End markers are exclusive.
const sections = [
  [
    "typescript",
    "export function deliver(",
    "export { shards",
    "Keep the latest claims",
    "frontier keeps the distinct claims at each runner’s highest revision. Pass that small inbox to failedTests with the minimum revisions and the detail you need.",
  ],
  [
    "python",
    "with open_laptop() as peer:",
    'results["offline"] =',
    "Remember the receipt",
    "The owner’s receipt sets the minimum. The second context opens a new replica on the same file. A read of the old revision must now fail.",
  ],
  [
    "rust",
    "let mut page =",
    "Ok(json!",
    "Follow the cursor",
    "The first call starts a read. Every continuation keeps the same scope, revision request and detail mode. The app preserves the pages so you can compare them.",
  ],
  [
    "javascript",
    "journal.receive(synthetic, rows);",
    "observations[key]",
    "Keep one cursor per question",
    "The host supplies a new report. The client asks each question again with its own cursor. A change in the list need not trigger a count event.",
  ],
  [
    "typescript",
    "export function compare(",
    "export function changes(",
    "Compare the whole pair",
    "The proposal carries the version and the ordered player IDs. Keep the registration number separate from the player ID, even when both look like zero.",
  ],
];

export function snippet(index) {
  const lesson = lessons[index];
  const file = "apps/" + lesson.slug + "/" + lesson.source;
  const [language, begin, stop, title, text] = sections[index];
  const lines = readFileSync(file, "utf8").split("\n");
  const from = lines.findIndex((line) => line.trimStart().startsWith(begin));
  const until = lines.findIndex(
    (line, i) => i > from && line.trimStart().startsWith(stop),
  );
  if (from < 0 || until < from + 2)
    throw new Error("Check the excerpt from " + file);
  return {
    title,
    text,
    language,
    code: lines.slice(from, until).join("\n").trimEnd(),
    url: `${repo}/blob/${version}/${file}#L${from + 1}-L${until}`,
    file: lesson.source,
  };
}
