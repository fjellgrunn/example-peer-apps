//! Exact reads over the latest report for each owner. Each call starts fresh.
use fjell_sync::read1::{Provider, VIEW};
use fjell_sync::{Error, Result};
use serde_json::{Value, json};

/// Steps 0–4 are the initial view, rerun count, new detail, dispute and resolution.
pub fn inspect(step: u32, linux: u32, size: u32) -> Result<Value> {
    if step > 4 || !(2..=4).contains(&linux) || !(1..=2).contains(&size) {
        return Err(Error::State);
    }
    let scope = json!({
        "audience":"reader-1", "policy":"visible/1", "schema":"ci/1",
        "key":{"kt":"build","pk":84}, "filters":{}, "order":["shard","id"]
    });
    // The program supplies every row. A real host rechecks authorization here
    // and authenticates issuers independently of the messages they send.
    let mut peer = Provider::new(&scope, &["linux", "mac", "win"], size as usize, || true)?;
    peer.accept(
        "mac",
        &[json!({"shard":"mac","rev":2,"total":3,"failed":1,"ids":[2]})],
    )?;
    peer.accept(
        "win",
        &[json!({"shard":"win","rev":1,"total":3,"failed":0,"ids":[]})],
    )?;
    let changes = [
        json!({"shard":"linux","rev":2,"total":3,"failed":1,"ids":[1]}),
        json!({"shard":"linux","rev":3,"total":3,"failed":1}),
        json!({"shard":"linux","rev":3,"total":3,"failed":1,"ids":[0]}),
        json!({"shard":"linux","rev":3,"total":3,"failed":1,"ids":[2]}),
        json!({"shard":"linux","rev":4,"total":3,"failed":1,"ids":[0]}),
    ];
    peer.accept("linux", &changes[..=step as usize])?;
    let required = json!({"linux":linux,"mac":2,"win":1});
    let mut page = peer.read(VIEW, &scope, &required, "ids", None)?;
    let mut pages = vec![page.answer];
    // Keep each page visible. To combine pages, append only the identities.
    while let Some(cursor) = page.next {
        page = peer.read(VIEW, &scope, &required, "ids", Some(&cursor))?;
        pages.push(page.answer);
    }
    Ok(json!({"required":required, "pages":pages}))
}

// A single-threaded, read-only interface for this local browser exercise.
// The exported bytes remain valid until the next inspect_read call.
#[cfg(target_arch = "wasm32")]
mod browser {
    use super::inspect;
    use std::cell::RefCell;

    thread_local! {
        static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    }

    #[unsafe(no_mangle)]
    pub extern "C" fn inspect_read(step: u32, linux: u32, size: u32) -> *const u8 {
        let bytes = inspect(step, linux, size)
            .map(|result| result.to_string().into_bytes())
            .unwrap_or_default();
        OUTPUT.with(|output| {
            output.replace(bytes);
            output.borrow().as_ptr()
        })
    }

    #[unsafe(no_mangle)]
    pub extern "C" fn result_length() -> usize {
        OUTPUT.with(|output| output.borrow().len())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn two_pages_one_total() {
        let answers = inspect(0, 2, 1).unwrap();
        let pages = answers["pages"].as_array().unwrap();
        assert_eq!(pages.len(), 2);
        for page in pages {
            assert_eq!(page["confirmedCount"], 2);
            assert_eq!(page["confirmedTotal"], 9);
        }
        assert_eq!(pages[0]["ids"], json!([["linux", 1]]));
        assert_eq!(pages[1]["ids"], json!([["mac", 2]]));
        assert_eq!(
            inspect(0, 2, 2).unwrap()["pages"][0]["ids"],
            json!([["linux", 1], ["mac", 2]])
        );
    }

    #[test]
    fn exact_revision_gaps_and_recovery() {
        for (step, rev, gap) in [
            (0, 3, "outdated"),
            (1, 2, "unavailable-history"),
            (1, 3, "insufficient-detail"),
            (3, 3, "disputed"),
        ] {
            let page = &inspect(step, rev, 1).unwrap()["pages"][0];
            assert_eq!(page["gaps"], json!([["linux", gap]]));
            assert_eq!(page["ids"], json!([["mac", 2]]));
            assert_eq!(
                page["confirmedCount"].is_null(),
                gap != "insufficient-detail"
            );
        }
        for (step, rev) in [(2, 3), (4, 4)] {
            let page = &inspect(step, rev, 2).unwrap()["pages"][0];
            assert_eq!(page["gaps"], json!([]));
            assert_eq!(page["ids"], json!([["linux", 0], ["mac", 2]]));
        }
    }

    #[test]
    fn rejects_outside_the_exercise() {
        for (step, rev, size) in [(5, 2, 1), (1, 1, 1), (1, 5, 1), (0, 2, 0), (0, 2, 3)] {
            assert_eq!(inspect(step, rev, size), Err(Error::State));
        }
    }
}
