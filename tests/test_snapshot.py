"""Integration tests against the local snapshot. No network or mutable service needed."""

import json
import unittest

from backend.api import connect, events, index_data


class SnapshotTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.db = connect()
        cls.catalog = json.loads(index_data())
        cls.matches = {m["id"]: m for m in cls.catalog["matches"]}

    @classmethod
    def tearDownClass(cls):
        cls.db.close()

    def sample(self, kind, identifier, league=None, season=None):
        data = json.loads(events(kind, identifier))
        result = []
        for row in data["rows"]:
            b = dict(zip(data["keys"], row))
            m = self.matches[b["match"]]
            if league and m["league"] != league:
                continue
            if season and m["season"] != season:
                continue
            result.append(b)
        return result

    def test_joins(self):
        self.assertIsNone(self.db.execute("PRAGMA foreign_key_check").fetchone())
        self.assertEqual(len(self.matches), 2887)
        self.assertEqual(len(self.catalog["players"]), 2222)
        self.assertEqual(
            self.db.execute("SELECT count(*) FROM balls").fetchone()[0], 1178262
        )
        self.assertEqual(
            self.db.execute("SELECT count(angle) FROM tracking").fetchone()[0], 966747
        )

    def test_pasted_score(self):
        events = self.sample("bat", "9b6e1b3f", "BBL", "2023/24")
        # The non-striker run out enters average but is not a ball faced.
        self.assertEqual(sum(b["out_id"] == "9b6e1b3f" for b in events), 8)
        self.assertEqual(
            [b["kind"] for b in events if b["batter"] != "9b6e1b3f"], ["run out"]
        )
        bs = [b for b in events if b["batter"] == "9b6e1b3f"]
        self.assertEqual(sum(b["runs"] for b in bs), 257)
        self.assertEqual(sum(b["faced"] for b in bs), 162)
        self.assertEqual(sum(b["boundary"] and b["runs"] == 4 for b in bs), 17)
        self.assertEqual(sum(b["boundary"] and b["runs"] == 6 for b in bs), 18)
        self.assertEqual(sum(b["angle"] is not None for b in bs), 134)
        self.assertTrue(all(b["bx"] is None for b in bs))

    def test_tracking(self):
        bs = self.sample("bat", "ba607b88", "IPL", "2026")
        self.assertEqual(
            [sum(b[k] for b in bs) for k in ["runs", "faced", "boundary"]],
            [675, 407, 98],
        )
        self.assertEqual(sum(b["bx"] is not None for b in bs), 419)
        self.assertEqual(sum(b["out_id"] == "ba607b88" for b in bs), 12)
        self.assertEqual(
            sum(b["runs"] for b in bs if b["direction"] == "mid wicket"), 194
        )
        self.assertEqual(
            sum(
                b["runs"]
                for b in bs
                if b["phase"] == "Powerplay" and b["delivery_type"] == "Spin"
            ),
            23,
        )
        self.assertEqual(
            sum(
                b["faced"]
                for b in bs
                if b["phase"] == "Powerplay" and b["delivery_type"] == "Spin"
            ),
            24,
        )

    def test_bowler(self):
        bs = self.sample("bowl", "462411b3", "IPL", "2026")
        self.assertEqual(sum(b["conceded"] for b in bs), 410)
        self.assertEqual(sum(b["legal"] for b in bs), 294)

    def test_match(self):
        bs = self.sample("match", "1527674")
        self.assertEqual(len(bs), 225)
        self.assertEqual(
            [sum(b["runs"] + b["extras"] for b in bs if b["inn"] == i) for i in (1, 2)],
            [201, 203],
        )
        self.assertEqual(
            [sum(b["legal"] for b in bs if b["inn"] == i) for i in (1, 2)], [120, 94]
        )
        self.assertEqual(
            [sum(bool(b["kind"]) for b in bs if b["inn"] == i) for i in (1, 2)], [9, 4]
        )
