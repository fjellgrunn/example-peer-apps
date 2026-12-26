import io
import json
import runpy
import sys
import tempfile
import unittest
from contextlib import closing, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from fjell_sync import SyncError
from fjell_sync.peer import VIEW, Replica

sys.path.insert(0, str(Path("apps/offline-reader").resolve()))
from reader import FIRST, OLD, SCOPE, tour


class Reader(unittest.TestCase):
    def test_read_after_reopen_summary_detail_and_revocation(self):
        with tempfile.TemporaryDirectory() as folder:
            result = tour(Path(folder) / "new.sqlite")
        self.assertEqual(result["reopened"], {"error": "BELOW_FLOOR"})
        self.assertIsNone(result["offline"]["confirmedCount"])
        self.assertEqual(result["summary"]["confirmedCount"], 2)
        self.assertEqual(result["summary"]["ids"], [["mac", 2]])
        self.assertEqual(result["online"]["ids"], [["linux", 0], ["mac", 2]])
        self.assertEqual(result["revoked"], {"error": "DENIED"})
        expected = Path("tests/expected/offline.json")
        self.assertEqual(result, json.loads(expected.read_text()))

    def test_cli_matches_reviewed_transcript(self):
        output = io.StringIO()
        with redirect_stdout(output):
            runpy.run_path("apps/offline-reader/reader.py", run_name="__main__")
        self.assertEqual(
            json.loads(output.getvalue()),
            json.loads(Path("tests/expected/offline.json").read_text()),
        )

    def test_unexpected_reader_errors_propagate(self):
        with (
            tempfile.TemporaryDirectory() as folder,
            patch.object(Replica, "read", side_effect=SyncError("INVALID")),
            self.assertRaisesRegex(SyncError, "INVALID"),
        ):
            tour(Path(folder) / "new.sqlite")

    def test_no_cross_audience_or_malformed_delivery(self):
        with closing(Replica(SCOPE, list(FIRST), lambda: True, ids=True)) as peer:
            peer.accept("linux", [OLD])
            with self.assertRaisesRegex(SyncError, "DENIED"):
                peer.read(VIEW, {**SCOPE, "audience": "other"}, FIRST, "ids")
            with self.assertRaisesRegex(SyncError, "DENIED"):
                peer.accept("mac", [OLD])
            with self.assertRaises(SyncError):
                peer.accept("linux", [{**OLD, "rev": 3}, {**OLD, "ids": ["0"]}])
            self.assertEqual(
                peer.read(VIEW, SCOPE, FIRST, "ids")["answer"]["ids"], [["linux", 1]]
            )
