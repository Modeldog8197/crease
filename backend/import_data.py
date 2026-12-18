"""Build a new database offline and swap it into place only after verification."""

import argparse
import csv
import io
import sqlite3
import urllib.request
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCES = {
    "ari.zip": "ariadaikalam/the-ultimate-ball-by-ball-cricket-dataset",
    "he.zip": "rhitankar21/refined-hawk-eye-ipl-2026",
}
LEAGUES = {
    "ipl": "IPL",
    "wpl": "WPL",
    "bbl": "BBL",
    "t20s": "T20I",
    "odis": "ODI",
    "tests": "Test",
}


def rows(archive, name, ids=None):
    with archive.open(name + ".csv") as stream:
        reader = io.TextIOWrapper(stream, encoding="utf-8-sig", newline="")
        fields = next(csv.reader(reader))
        if ids:
            # Match ID is the first field. These ball and tracking files have no multiline values.
            reader = (line for line in reader if line.partition(",")[0] in ids)
        for values in csv.reader(reader):
            yield dict(zip(fields, values, strict=True))


def hawkeye(archive):
    ids = {r["MatchID"]: r["CricsheetID"] for r in rows(archive, "ipl2026_matches")}
    n = Counter()
    result = {}
    for b in rows(archive, "ipl2026_hawkeye_ballbyball"):
        key = (ids[b["MatchID"]], b["Innings"])
        n[key] += 1
        result[(*key, str(n[key]))] = b
    return result


def balls(archive, selected, hawk, innings, powerplays):
    used = 0
    score, legal, wicket_over = Counter(), Counter(), {}
    for r in rows(archive, "ball_by_ball_data", selected):
        match, inn, seq = r["match_id"], r["innings"], r["delivery_number"]
        pair, key = (match, inn), (match, inn, seq)
        i = innings[pair]
        if i["is_super_over"] == "True":
            continue
        runs, extras, over = int(r["runs_off_bat"]), int(r["extras"]), int(r["over"])
        wide, nb = int(r["wides"] or 0), int(r["noballs"] or 0)
        legal_ball = int(r["is_legal_delivery"] == "True")
        h = hawk.get(key)
        if h:
            # Never infer order across missing deliveries.
            assert (
                h["Batter"],
                h["Bowler"],
                int(h["Runs"]),
                int(h["Extras"]),
                int(h["Over"]),
            ) == (r["striker"], r["bowler"], runs, extras, over), (key, r, h)
            used += 1
        h = h or {}

        def measure(field, decimals=3, h=h):
            return (
                round(float(h[field]), decimals)
                if h.get(field) and h["HasTracking"] == "True"
                else None
            )

        lengths = i["target_overs"] or selected[match]["scheduled_overs"]
        whole, _, remainder = lengths.partition(".")
        budget = int(whole or 0) * 6 + int(remainder or 0)
        remaining = budget - legal[pair]
        required = None
        if i["target_runs"] and remaining > 0:
            required = round(
                6
                * (
                    int(i["target_runs"])
                    - score[pair]
                    - int(i["penalty_runs_pre"] or 0)
                )
                / remaining,
                3,
            )
        phase = "Innings " + inn
        if budget:
            ranges = powerplays[pair]
            pp = (
                any(lo <= int(seq) <= hi for lo, hi in ranges)
                if ranges
                else over < min(6 if r["format"] == "T20" else 10, budget // 18)
            )
            phase = (
                "Powerplay"
                if pp
                else (
                    "Death"
                    if remaining <= (30 if r["format"] == "T20" else 60)
                    else "Middle"
                )
            )
        kind = r["wicket_type"]
        dismissed = r["player_dismissed"]
        dismissal_id = r["striker_id"] if dismissed == r["striker"] else None
        extra_type = next(
            (
                k
                for k in ["wides", "noballs", "byes", "legbyes", "penalty"]
                if int(r[k] or 0)
            ),
            "",
        )
        yield (
            *key,
            over,
            r["ball_in_over"],
            r["striker_id"],
            r["non_striker"],
            r["bowler_id"],
            runs,
            extras,
            extra_type,
            runs + wide + nb,
            legal_ball,
            int(not wide),
            int(r["non_boundary"] != "True" and runs in (4, 6)),
            kind,
            dismissed,
            dismissal_id,
            r["fielder_1"],
            phase,
            required,
            int(0 < remaining <= 30),
            int(wicket_over.get(pair) == over - 1),
            measure("bounce_x"),
            measure("bounce_y"),
            measure("stump_y"),
            measure("stump_z"),
            measure("ReleaseSpeed_kmh", 1),
            h.get("DeliveryType") or "",
        )
        score[pair] += runs + extras
        legal[pair] += legal_ball
        if kind and kind != "retired hurt":
            wicket_over[pair] = over
    assert used == len(hawk), (used, len(hawk))


def create(archive, he, db):
    db.executescript((ROOT / "backend/schema.sql").read_text())
    report = {
        r["match_id"]: r
        for r in rows(archive, "coverage_report")
        if r["archive"] in LEAGUES
        and int(r["year"]) >= (2018 if r["archive"] == "ipl" else 2022)
        and int(r["wagon_x"]) > 0
    }
    selected = {
        r["match_id"]: r for r in rows(archive, "matches") if r["match_id"] in report
    }
    innings = {
        (r["match_id"], r["innings"]): r
        for r in rows(archive, "innings")
        if r["match_id"] in selected
    }
    powerplays = defaultdict(list)
    for r in rows(archive, "powerplays"):
        if (
            r["match_id"] in selected
            and r["type"] == "mandatory"
            and r["start_delivery_number"]
            and r["end_delivery_number"]
        ):
            powerplays[(r["match_id"], r["innings"])].append(
                (int(r["start_delivery_number"]), int(r["end_delivery_number"]))
            )
    db.executemany(
        "INSERT INTO matches VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            (
                k,
                r["start_date"],
                r["season"],
                LEAGUES[r["collection"]],
                r["event"],
                "Test" if r["format"] == "TEST" else r["format"],
                r["venue"],
                r["team_1"],
                r["team_2"],
                r["winner"] or r["outcome"],
                r["gender"],
                r["result_method"],
            )
            for k, r in selected.items()
        ),
    )
    db.executemany(
        "INSERT INTO innings VALUES(?,?,?,?,?,?,?)",
        (
            (
                *k,
                r["batting_team"],
                r["target_runs"] or None,
                r["target_overs"] or None,
                r["penalty_runs_pre"] or 0,
                r["penalty_runs_post"] or 0,
            )
            for k, r in innings.items()
            if r["is_super_over"] != "True"
        ),
    )
    db.executemany(
        "INSERT INTO players VALUES(?,?,?,?,?,?,?,?)",
        (
            (
                r["player_id"],
                r["name"],
                r["full name"] or r["name"],
                r["country"],
                r["batting style"],
                r["bowling style"],
                r["playing role"],
                r["image url"],
            )
            for r in rows(archive, "players")
        ),
    )
    print("Importing", len(selected), "matches", flush=True)
    db.executemany(
        "INSERT INTO balls VALUES(" + ",".join("?" * 29) + ")",
        balls(archive, selected, hawkeye(he), innings, powerplays),
    )
    print("Joining recorded shot and delivery data", flush=True)
    db.executemany(
        "INSERT INTO tracking VALUES(?,?,?,?,?,?,?,?,?,?,?)",
        (
            (
                r["match_id"],
                r["innings"],
                r["delivery_number"],
                r["ball_line"],
                r["ball_length"],
                r["shot_played"],
                r["shot_control"],
                r["wagon_angle"] or None,
                r["wagon_distance"] or None,
                r["wagon_zone"] or None,
                r["shot_direction"],
            )
            for r in rows(archive, "cricinfo_tracking", selected)
            if innings[(r["match_id"], r["innings"])]["is_super_over"] != "True"
        ),
    )
    db.executemany(
        "UPDATE balls SET out_id=? WHERE match=? AND inn=? AND seq=? AND dismissed=?",
        (
            (
                r["player_dismissed_id"],
                r["match_id"],
                r["innings"],
                r["delivery_number"],
                r["player_dismissed"],
            )
            for r in rows(archive, "wickets", selected)
            if r["player_dismissed_id"]
        ),
    )
    db.executescript("""
    CREATE INDEX by_batter ON balls(batter, match, inn, seq);
    CREATE INDEX by_bowler ON balls(bowler, match, inn, seq);
    CREATE INDEX by_out ON balls(out_id) WHERE out_id IS NOT NULL;
    CREATE VIEW events AS SELECT * FROM balls LEFT JOIN tracking USING(match,inn,seq);
    ANALYZE;
    """)
    assert not db.execute("PRAGMA foreign_key_check").fetchmany(3)
    print(
        "Deliveries, wagon points, measured bounces, stump heights",
        db.execute(
            "SELECT count(*), count(angle), count(bx), count(sz) FROM events"
        ).fetchone(),
    )
    assert db.execute(
        'SELECT sum(runs),sum(faced),sum(boundary and runs=4),sum(boundary and runs=6) FROM balls JOIN matches m ON m.id=match WHERE batter="ba607b88" AND league="IPL" AND season="2026"'
    ).fetchone() == (675, 407, 73, 25)
    db.commit()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--source", type=Path, default=ROOT / "data/raw")
    folder = parser.parse_args().source
    folder.mkdir(parents=True, exist_ok=True)
    for filename, dataset in SOURCES.items():
        if not (folder / filename).exists():
            urllib.request.urlretrieve(
                "https://www.kaggle.com/api/v1/datasets/download/" + dataset,
                folder / filename,
            )
    (ROOT / "data").mkdir(exist_ok=True)
    temp = ROOT / "data/build.sqlite"
    temp.unlink(missing_ok=True)
    with (
        ZipFile(folder / "ari.zip") as main,
        ZipFile(folder / "he.zip") as he,
        sqlite3.connect(temp) as db,
    ):
        create(main, he, db)
    db.close()
    temp.replace(ROOT / "data/cricket.sqlite")
