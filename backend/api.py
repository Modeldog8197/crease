"""Read-only API. Load only one player or match at a time."""

import json
import sqlite3
from contextlib import closing
from functools import lru_cache
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import Response
from fastapi.staticfiles import StaticFiles

ROOT = Path(__file__).resolve().parents[1]
app = FastAPI(title="Crease")
app.add_middleware(GZipMiddleware, minimum_size=800, compresslevel=3)


def connect():
    db = sqlite3.connect(f"file:{ROOT}/data/cricket.sqlite?mode=ro", uri=True)
    db.row_factory = sqlite3.Row
    return db


def respond(data):
    return Response(
        data,
        media_type="application/json",
        headers={"Cache-Control": "private,max-age=1800"},
    )


@lru_cache(maxsize=1)
def index_data():
    with closing(connect()) as db:
        matches = [
            dict(row) for row in db.execute("SELECT * FROM matches ORDER BY date DESC")
        ]
        players = {}
        for row in db.execute("""
            WITH bat AS (SELECT batter id,count(*) AS bat FROM balls GROUP BY batter),
                 bowl AS (SELECT bowler id,count(*) AS bowl FROM balls GROUP BY bowler)
            SELECT p.*,coalesce(bat,0) bat,coalesce(bowl,0) bowl,
             EXISTS(SELECT 1 FROM events b WHERE b.batter=p.id AND (
                  (b.bx BETWEEN 0 AND 12.45 AND abs(b.by)<=1.525) OR
                  (b.line!='' AND b.length NOT IN ('','full toss')))) AS bat_map,
             EXISTS(SELECT 1 FROM events b WHERE b.bowler=p.id AND (
                  (b.bx BETWEEN 0 AND 12.45 AND abs(b.by)<=1.525) OR
                  (b.line!='' AND b.length NOT IN ('','full toss')))) AS bowl_map
            FROM players p
            LEFT JOIN bat USING(id) LEFT JOIN bowl USING(id)
            WHERE bat OR bowl ORDER BY coalesce(bat,0)+coalesce(bowl,0) DESC"""):
            person = dict(row)
            if (ROOT / "public/portraits" / f"{row['id']}.png").exists():
                person["photo"] = f"/portraits/{row['id']}.png"
            else:
                person["photo"] = (
                    person["photo"].replace("t_ds_w_1280", "t_ds_w_320")
                    if person["photo"].startswith("https://img1.hscicdn.com/")
                    else ""
                )
            players[row["id"]] = person
    return json.dumps(
        {"matches": matches, "players": players},
        ensure_ascii=False,
        separators=(",", ":"),
    ).encode()


@app.get("/api/index")
def catalog():
    return respond(index_data())


@lru_cache(maxsize=24)
def events(field, value):
    condition = {"bat": "b.batter=?", "bowl": "b.bowler=?", "match": "b.match=?"}[field]
    select = """SELECT b.*, t.line,t.length,t.shot,t.control,t.angle,t.distance,t.zone,t.direction,
      i.team,i.target,i.pre,i.post
      FROM balls b JOIN innings i USING(match,inn)
      LEFT JOIN tracking t USING(match,inn,seq) WHERE """
    args = [value]
    if field == "bat":
        # Non-striker dismissals also contribute to batting average.
        condition += " UNION ALL " + select + "b.out_id=? AND b.batter<>?"
        args += [value, value]
    with closing(connect()) as db:
        cursor = db.execute(select + condition, args)
        content = {
            "keys": [k[0] for k in cursor.description],
            "rows": [tuple(row) for row in cursor],
        }
    return json.dumps(content, ensure_ascii=False, separators=(",", ":")).encode()


@app.get("/api/balls/{field}/{value}")
def fetch(field: str, value: str):
    if field not in ("bat", "bowl", "match"):
        raise HTTPException(404)
    return respond(events(field, value))


if (ROOT / "dist/index.html").is_file():
    app.mount("/", StaticFiles(directory=ROOT / "dist", html=True), name="site")
