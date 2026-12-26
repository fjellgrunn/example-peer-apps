# Offline reader · Python + SQLite

[All five QuickStarts](../../README.md) · [Open the app](https://getfjell.com/quickstarts/offline-reader.html) · [Read the code](reader.py) · [python-sync 0.2.0](https://github.com/fjellgrunn/python-sync/releases/tag/v0.2.0)

## What survives a restart?

A laptop gets a write receipt just before it disconnects. Reopen its SQLite file and try to read the previous revision.

1. **Save a read and a receipt** — The laptop knows Linux 1 and Mac 2. The owner acknowledges Linux revision 3. Calling record_write stores a minimum revision in the same private SQLite file.
2. **Reopen the file** — A new replica requests Linux revision 2 and receives BELOW_FLOOR. Request revision 3 instead. The saved report is outdated, so only Mac 2 is supported.
3. **Reconnect in two stages** — A summary confirms 2 of 9. Detail adds Linux 0. After the host revokes this grant, a new read returns DENIED with no saved names or IDs.

## Remember the receipt

The owner’s receipt sets the minimum. The second context opens a new replica on the same file. A read of the old revision must now fail.

```python
    with open_laptop() as peer:
        peer.accept("linux", [OLD])
        peer.accept(
            "mac", [{"shard": "mac", "rev": 2, "total": 3, "failed": 1, "ids": [2]}]
        )
        peer.accept(
            "win", [{"shard": "win", "rev": 1, "total": 3, "failed": 0, "ids": []}]
        )
        results["saved"] = read(peer, FIRST)
        # The owner acknowledged a write, but the laptop missed the data.
        peer.record_write("linux", 3)

    with open_laptop() as peer:
        results["reopened"] = read(peer, FIRST)
        peer.accept("linux", [OLD])
```

[View in reader.py](https://github.com/fjellgrunn/example-peer-apps/blob/v0.1.0/apps/offline-reader/reader.py#L44-L58)

## Run locally

You'll need Git and Python 3.11–3.14 with venv and pip, on macOS or Linux. From the repository root, run the following commands. The first installation needs an internet connection.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r apps/offline-reader/requirements.txt
python apps/offline-reader/reader.py
```

The reopened result contains BELOW_FLOOR. The online result has IDs [["linux", 0], ["mac", 2]]. The revoked result contains only DENIED.

## Try another case

Check the entire saved session and try a different audience. The host denies that read. An invalid batch leaves the previous observation intact.

```sh
python -m unittest discover -s tests
```

The browser replays a recorded local run. The Python sample creates a temporary database and closes it between reads. Its authorization switch stands in for a host that rechecks a live grant. A disconnected device learns of revocation on contact or local expiry.

The temporary database is removed on exit. Run deactivate when you finish with the virtual environment.
