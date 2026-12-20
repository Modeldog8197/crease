"""Build the compact homepage tables from the same snapshot as the player pages."""

import json
from contextlib import closing
from .api import ROOT, connect

SEASONS = (("IPL", "2026"), ("WPL", "2025/26"), ("BBL", "2025/26"))
WICKET = (
    "kind NOT IN ('','retired hurt','retired out','obstructing the field','run out')"
)


def season_records(db, league, season):
    info = {"league": league, "season": season}
    for role in ("bat", "bowl"):
        batting = role == "bat"
        identifier = "batter" if batting else "bowler"
        score = "sum(runs)" if batting else f"sum({WICKET})"
        rate = (
            "100.0*sum(runs)/sum(faced)" if batting else "6.0*sum(conceded)/sum(legal)"
        )
        team = "team" if batting else "CASE WHEN team=team1 THEN team2 ELSE team1 END"
        rows = db.execute(
            f"""SELECT {identifier} player, count(distinct match) matches,
                       {score} value, {rate} rate, min({team}) team
                FROM balls b JOIN matches m ON b.match=m.id JOIN innings i USING(match,inn)
                WHERE league=? AND season=?
                GROUP BY {identifier}
                ORDER BY value DESC,rate {"DESC" if batting else "ASC"},player LIMIT 6""",
            (league, season),
        )
        info[role] = [dict(row) for row in rows]
    info["results"] = []
    matches = db.execute(
        """SELECT id FROM matches WHERE league=? AND season=? ORDER BY date DESC,id DESC LIMIT 3""",
        (league, season),
    )
    for (mid,) in matches:
        innings = db.execute(
            """SELECT i.team, i.pre+i.post+sum(runs+extras) runs,
                      sum(kind NOT IN ('','retired hurt')) wickets, sum(legal) balls
               FROM balls JOIN innings i USING(match,inn) WHERE match=?
               GROUP BY inn ORDER BY inn""",
            (mid,),
        )
        info["results"].append({"id": mid, "innings": [dict(row) for row in innings]})
    return info


def scorebook():
    with closing(connect()) as db:
        return [season_records(db, *values) for values in SEASONS]


if __name__ == "__main__":
    (ROOT / "src/scorebook.json").write_text(
        json.dumps(scorebook(), indent=2, ensure_ascii=False) + "\n"
    )
