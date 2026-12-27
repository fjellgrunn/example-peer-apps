# Revision inspector · Rust

[All five QuickStarts](../../README.md) · [Open the app](https://getfjell.com/quickstarts/history.html) · [Read the code](src/lib.rs) · [rust-sync 0.2.0](https://github.com/fjellgrunn/rust-sync/releases/tag/v0.2.0)

## Page through an exact result

Read IDs one page at a time. Each page repeats the same total. Change the source revision and check when the reader can still answer.

1. **Compare the pages** — Request revision 2 with one ID per page. The pages give Linux 1 and Mac 2. Both report 2 of 9. Append only the IDs when following a cursor.
2. **Keep the requested revision fixed** — Advance the owner to revision 3. Request revision 2 again. The latest-only reader reports unavailable-history. Switch the request to 3 to see a confirmed count with missing Linux detail.
3. **Read through a dispute** — Add Linux 0 and a conflicting report at revision 3. The reader marks the revision as disputed. Advance the owner and the request to 4. Try two IDs per page to see both failures together.

## Follow the cursor

The first call starts a read. Every continuation keeps the same scope, revision request and detail mode. The app preserves the pages so you can compare them.

```rust
    let mut page = peer.read(VIEW, &scope, &required, "ids", None)?;
    let mut pages = vec![page.answer];
    // Keep each page visible. To combine pages, append only the identities.
    while let Some(cursor) = page.next {
        page = peer.read(VIEW, &scope, &required, "ids", Some(&cursor))?;
        pages.push(page.answer);
    }
```

[View in src/lib.rs](https://github.com/fjellgrunn/example-peer-apps/blob/docs-2026-12-27/apps/history/src/lib.rs#L35-L41)

## Run locally

You'll need Git and stable Rust 1.89 or later with Cargo. From the repository root, run the following commands. The first installation needs an internet connection.

```sh
cd apps/history
cargo run --locked
```

Step 1 appears twice. Requesting r2 gives unavailable-history. Requesting r3 gives insufficient-detail, retains Mac 2 and confirms 2 of 9.

## Try another case

The three arguments select the event (0–4), requested Linux revision (2–4) and IDs per page (1 or 2). These two reads use the same owner report and vary only the requested revision.

```sh
cargo run --locked -- 1 2 1
cargo run --locked -- 1 3 1
```

This reader keeps only the latest owner reports. Request an authorized historical source if you need an earlier version. A changed read invalidates the cursor. Discard partial pages and start again.

Every command builds a fresh in-memory reader. The native command needs no WebAssembly tools.
