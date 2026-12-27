import { snippet } from "./snippets.mjs";
import { clone, repo, version, offline, lessons } from "./lessons.mjs";
import { symbol } from "./icons.mjs";

const site = "https://getfjell.com/quickstarts/";
const label = (n) => String(n + 1).padStart(2, "0");
const source = (lesson) =>
  `${repo}/blob/${version}/apps/${lesson.slug}/${lesson.source}`;
const release = (lesson) =>
  `https://github.com/fjellgrunn/${lesson.release}/releases/tag/v${lesson.pin}`;
const escape = (value) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
const block = (code) =>
  `<div class="code"><pre tabindex="0"><code>${escape(code)}</code></pre><button type="button" hidden class="copy" aria-live="polite">Copy</button></div>`;
const link = (url, name) =>
  `<a href="${url}">${name} <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" class="external" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 10 10 2M2 2h8v8"/></svg></a>`;
const rosterSetup = `git clone --depth 1 --branch v0.1.0 https://github.com/fjellgrunn/example-rust-react.git
cd example-rust-react
export COMPOSE_PROJECT_NAME=fjell-roster-$(date +%s)
docker compose up -d --wait
npm --prefix web ci
npm --prefix web run build:roster
cargo run --locked -- --roster`;
const rosterIntro =
  "For the optional lab, use Rust 1.89 or later, Node.js 24 and Docker Compose v2 on a private machine. Use free ports 4317 and 55432. The command creates a fresh Compose project with its own data volume. This teaching service trusts local callers as the coach.";
const rosterNext =
  "Visit http://127.0.0.1:4317/ and choose Go offline. Run the companion with --local in example-peer-apps. From the example-rust-react checkout in a second terminal, run the correction below once at revision 1. Reconnect the React screen to review Liv and Theo. Repeat the companion read to compare the results.";
const correct = "cargo run --locked -- --roster-correct 1";

function frame({ slug, title, description, body, scripts, css }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · Fjell QuickStarts</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${site}${slug}.html">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${css}">
${scripts.map((script) => `<script defer src="${script}"></script>`).join("\n")}
</head>
<body data-guide="${slug}">
<a class="skip" href="#main">Skip to content</a>
<header class="mast wrap">
  <a class="brand" href="index.html" aria-label="Fjell QuickStarts"><img src="favicon.svg" width="35" height="35" alt="">Fjell <span>QuickStarts</span></a>
  <nav aria-label="Downloads">${link(repo + "/tree/" + version, "Source")}<a class="download" href="${offline}"><span aria-hidden="true">↓</span> Offline ZIP</a></nav>
</header>
<main class="wrap" id="main">${body}</main>
<footer class="wrap">
  <nav aria-label="Documentation"><a href="index.html">All QuickStarts</a>${link("https://getfjell.com/getting-started.html", "Fjell documentation")}${link("https://getfjell.com/agents.html#application-mcp", "Agent playbook")}</nav>
  <span><a href="NOTICE.txt">Credits</a> · <a href="LICENSE.txt">Apache 2.0</a> · ${version}</span>
</footer>
</body>
</html>`;
}

export function landing(files) {
  const rows = lessons
    .map(
      (lesson, i) => `<li>
<a class="row" href="${lesson.slug}.html">
 <span class="number">${label(i)}</span><span class="badge c${i}">${symbol(i)}</span>
 <span class="name"><span class="ey">${lesson.language}</span><strong>${lesson.name}</strong></span>
 <span class="summary">${lesson.summary}</span><span class="time">${lesson.minutes} min</span><span class="go" aria-hidden="true">→</span>
</a></li>`,
    )
    .join("\n");
  const body = `<section class="intro">
  <div><p class="ey">Peer sync &amp; application MCP</p>
  <h1>Sync and <em>revision checks</em></h1>
  <p class="lead">Read records from independent sources, persist a revision in SQLite and subscribe to changes over MCP. Each guide includes a browser example and local commands.</p>
  <div class="links"><a class="primary" href="build-board.html">Combine reports <span aria-hidden="true">→</span></a><a href="#guides">Choose a guide ↓</a></div></div>
  <img src="ridge.svg" width="640" height="350" alt="">
</section>
<section id="guides">
  <div class="heading"><h2>Pick a QuickStart</h2><p>Try it here or run the source locally.</p></div>
  <ol class="guides" role="list">${rows}</ol>
</section>
<aside class="note"><div><h2>Take the examples offline</h2>
  <p>Unzip the folder and open <strong>index.html</strong> in a browser. All five guides work without a connection. The Python and MCP demos replay recorded sessions. Install the linked source to run those sessions yourself.</p></div>
  <a class="primary" href="${offline}">Download ZIP <span aria-hidden="true">↓</span></a>
</aside>`;
  return frame({
    slug: "index",
    title: "Peer sync and Application MCP",
    description:
      "Five examples of revision checks, SQLite storage, pagination, subscriptions and offline edits in TypeScript, Python and Rust.",
    body,
    ...files,
  });
}

export function page(i, files) {
  const example = snippet(i);
  const l = lessons[i],
    next = lessons[i + 1];
  const body = `<article>
<nav class="crumb" aria-label="QuickStart navigation"><a href="index.html#guides">← All guides</a> <span>${label(i)} / 05</span><a href="#run">Run locally ↓</a></nav>
<header class="lesson">
  <p class="ey">${l.language} <span>·</span> ${l.minutes} min</p>
  <h1>${l.title}</h1><p class="lead">${l.lead}</p>
</header>
<section class="app" aria-labelledby="app-name" id="try">
 <div class="bar">${symbol(i)}<h2 id="app-name">${l.name}</h2><span class="engine" id="engine">${l.engine}</span><button type="button" id="reset" hidden>Reset</button></div>
 <div id="app"><p class="fallback">${l.check} Follow the walkthrough below to run this example locally. The interactive controls need JavaScript.</p></div>
</section>
<div class="columns">
<section class="walk" id="steps"><p class="ey">Walkthrough</p><h2>${l.prompt}</h2>
<ol>${l.steps.map(([heading, prose]) => `<li><h3>${heading}</h3><p>${prose}</p></li>`).join("")}</ol>
<div class="excerpt"><h3>${example.title}</h3><p>${example.text}</p>
<pre tabindex="0"><code>${escape(example.code)}</code></pre>
${link(example.url, "View in " + example.file)}</div>
<div class="boundary"><h3>What the example covers</h3><p>${l.boundary}</p></div>
</section>
<section class="run" id="run">
<p class="ey">From source</p><h2>Run locally</h2>
<p><strong>You'll need</strong> ${l.need}. Use a fresh directory and an internet connection for setup.</p>
${block(clone + "\n" + l.run)}
<h3>Check the result</h3><p>${l.check}</p>
<h3>${i === 4 ? "Read the local roster" : "Try another case"}</h3><p>${l.vary}</p>${block(l.extra)}
${i === 4 ? `<details id="lab"><summary>Start the Rust + React lab</summary><p>${rosterIntro}</p>${block(rosterSetup)}<p>${rosterNext}</p>${block(correct)}</details>` : ""}
<p>${l.reset}</p>
<div class="links">${link(source(l), "Read the code")}${link(release(l), l.release + " " + l.pin)}</div>
</section>
</div>
<nav class="next" aria-label="More QuickStarts"><a href="index.html#guides">← All five guides</a>
<a href="${next ? next.slug + ".html" : "build-board.html"}">${next ? "Next · " + next.name : "Return to Build 84"} →</a></nav>
</article>`;
  return frame({
    slug: l.slug,
    title: l.name,
    description: l.lead,
    body,
    ...files,
  });
}

export function markdown(i) {
  const example = snippet(i);
  const l = lessons[i],
    fence = String.fromCharCode(96).repeat(3);
  const code = (s) => fence + "sh\n" + s + "\n" + fence;
  return `# ${l.name} · ${l.language}

[All five QuickStarts](../../README.md) · [Open the app](${site}${l.slug}.html) · [Read the code](${l.source}) · [${l.release} ${l.pin}](${release(l)})

## ${l.title}

${l.lead}

${l.steps.map(([heading, prose], index) => `${index + 1}. **${heading}** — ${prose}`).join("\n")}

## ${example.title}

${example.text}

${fence}${example.language}
${example.code}
${fence}

[View in ${example.file}](${example.url})

## Run locally

You'll need ${l.need}. From the repository root, run the following commands. The first installation needs an internet connection.

${code(l.run)}

${l.check}

## ${i === 4 ? "Read the local roster" : "Try another case"}

${l.vary}

${code(l.extra)}
${
  i === 4
    ? `
### Start the Rust + React lab

${rosterIntro}

${code(rosterSetup)}

${rosterNext}

${code(correct)}

[Follow the complete lab](https://github.com/fjellgrunn/example-rust-react/blob/v0.1.0/docs/roster.md)
`
    : ""
}
${l.boundary}

${l.reset}
`;
}
