"""A laptop reopens its last observation after a write on the build server."""

import json
from contextlib import closing
from pathlib import Path
from tempfile import TemporaryDirectory

from fjell_sync import SyncError
from fjell_sync.peer import VIEW, Replica

SCOPE = {
    "schema": "ci/1",
    "policy": "visible/1",
    "audience": "laptop-1",
    "key": {"kt": "build", "pk": 84},
    "filters": {},
    "order": ["shard", "id"],
}
FIRST = {"linux": 2, "mac": 2, "win": 1}
NEXT = {**FIRST, "linux": 3}
OLD = {"shard": "linux", "rev": 2, "total": 3, "failed": 1, "ids": [1]}
NEW = {"shard": "linux", "rev": 3, "total": 3, "failed": 1}


def tour(path: Path) -> dict:
    """Call only with a new, private path. The fixture owns every input."""
    allowed = True

    def open_laptop():
        # A real host checks the current grant, policy, audience and expiry.
        return closing(
            Replica(SCOPE, list(FIRST), lambda: allowed, ids=True, path=path)
        )

    def read(peer, required):
        try:
            return peer.read(VIEW, SCOPE, required, "ids")["answer"]
        except SyncError as error:
            if error.code not in ("BELOW_FLOOR", "DENIED"):
                raise
            return {"error": error.code}

    results = {}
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
        results["offline"] = read(peer, NEXT)
        peer.accept("linux", [NEW])
        results["summary"] = read(peer, NEXT)
        peer.accept("linux", [{**NEW, "ids": [0]}, OLD])
        results["online"] = read(peer, NEXT)
        allowed = False
        results["revoked"] = read(peer, NEXT)
    return results


if __name__ == "__main__":
    with TemporaryDirectory() as folder:
        print(json.dumps(tour(Path(folder) / "laptop.sqlite"), indent=2))
