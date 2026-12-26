import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { buildSync, transformSync } from "esbuild";
import { watch } from "../apps/watch-desk/run.mjs";
import { landing, page, markdown } from "../guide/pages.mjs";
import { lessons } from "../guide/lessons.mjs";

const out = ".build/quickstarts";
const cargo = (...args) =>
  execFileSync("cargo", args, { cwd: "apps/history", encoding: "utf8" });
const output = (name, contents) => writeFileSync(out + "/" + name, contents);
function asset(prefix, data, suffix = "js") {
  const hash = createHash("sha256").update(data).digest("hex").slice(0, 12);
  const name = prefix + "-" + hash + "." + suffix;
  output(name, data);
  return name;
}
function bundle(entry, define = {}) {
  return buildSync({
    entryPoints: ["guide/" + entry + ".ts"],
    write: false,
    bundle: true,
    minify: true,
    platform: "browser",
    format: "iife",
    target: "es2022",
    define,
  }).outputFiles[0].contents;
}

// Reproduce the local results from the installed packages before showing them.
const offline = JSON.parse(
  execFileSync("python3", ["apps/offline-reader/reader.py"]),
);
const session = await watch();
for (const [name, result] of Object.entries({ offline, watch: session })) {
  assert.deepEqual(
    result,
    JSON.parse(readFileSync("tests/expected/" + name + ".json")),
  );
}
cargo("build", "--locked", "--bin", "fjell-history");
cargo(
  "build",
  "--locked",
  "--lib",
  "--release",
  "--target",
  "wasm32-unknown-unknown",
);
const target = JSON.parse(
  cargo("metadata", "--locked", "--format-version", "1", "--no-deps"),
).target_directory;
const wasm = readFileSync(
  target + "/wasm32-unknown-unknown/release/fjell_history.wasm",
);
const api = new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
const history = {};
for (let i = 0; i <= 4; i++)
  for (const revision of [2, 3, 4])
    for (const size of [1, 2]) {
      const args = [i, revision, size];
      const native = JSON.parse(
        execFileSync(target + "/debug/fjell-history", args.map(String)),
      );
      const start = api.inspect_read(...args);
      const answer = JSON.parse(
        new TextDecoder().decode(
          new Uint8Array(api.memory.buffer, start, api.result_length()),
        ),
      );
      assert.deepEqual(answer, native);
      history[args.join("-")] = native;
    }
assert.equal(api.result_length() > 0, true);
api.inspect_read(5, 3, 2);
assert.equal(api.result_length(), 0);

rmSync(out, { force: true, recursive: true });
cpSync("guide/assets", out, { recursive: true });
cpSync("LICENSE", out + "/LICENSE.txt");
const css = asset(
  "field",
  transformSync(readFileSync("guide/field.css", "utf8"), {
    loader: "css",
    minify: true,
  }).code,
  "css",
);
const controls = asset("controls", bundle("controls"));
const regular = asset(
  "apps",
  bundle("app", {
    RUNS: JSON.stringify({ offline, watch: session }),
    HISTORY_WASM: "undefined",
  }),
);
const rust = asset(
  "history",
  bundle("app", {
    RUNS: JSON.stringify({ history }),
    HISTORY_WASM: JSON.stringify(wasm.toString("base64")),
  }),
);
output("index.html", landing({ css, scripts: [] }));
for (const [i, l] of lessons.entries()) {
  output(
    l.slug + ".html",
    page(i, { css, scripts: [controls, i === 2 ? rust : regular] }),
  );
  writeFileSync("apps/" + l.slug + "/README.md", markdown(i));
}
console.log(
  "Built six pages from five samples. All 30 native reads match WebAssembly.",
);
