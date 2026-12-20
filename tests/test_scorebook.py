"""Check the season aggregates and the evidence for the three homepage stories."""

import json
import unittest
from collections import Counter
from contextlib import closing

from backend.api import ROOT, connect
from backend.scorebook import scorebook


class ScorebookTest(unittest.TestCase):
    def test_results_and_leaders(self):
        actual = scorebook()
        self.assertEqual(actual, json.loads((ROOT / "src/scorebook.json").read_text()))
        for record in actual:
            self.assertEqual(len(record["bat"]), 6)
            self.assertEqual(len(record["bowl"]), 6)
            self.assertEqual(len(record["results"]), 3)
            for game in record["results"]:
                self.assertEqual(len(game["innings"]), 2)

    def test_editorial_counts(self):
        for field, player, total, regions in [
            ("batter", "ba607b88", 98, {"mid wicket": 31, "cover": 14, "mid off": 12}),
            ("batter", "740742ef", 42, {"cover": 11, "mid wicket": 8}),
            ("bowler", "462411b3", 55, {"square leg": 11, "point": 9, "third man": 2}),
        ]:
            with closing(connect()) as db:
                rows = db.execute(
                    f"""SELECT direction,runs FROM events e JOIN matches m ON m.id=e.match
                    WHERE m.league='IPL' AND m.season='2026' AND e.boundary=1 AND e.{field}=?""",
                    (player,),
                ).fetchall()
            stats = Counter(row["direction"] for row in rows)
            self.assertEqual(sum(stats.values()), total)
            for region, count in regions.items():
                self.assertEqual(stats[region], count)
            if player == "740742ef":
                self.assertEqual(
                    sum(
                        row["direction"] == "mid wicket" and row["runs"] == 6
                        for row in rows
                    ),
                    7,
                )
