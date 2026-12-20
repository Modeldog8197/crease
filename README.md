# Crease

**[Open the live dashboard ↗](https://crease-cricket.avdhootgupta0.chatgpt.site/)** &nbsp; · &nbsp; [Board briefing (PDF)](docs/Crease-board-brief.pdf) &nbsp; · &nbsp; [Data coverage](#data-coverage) &nbsp; · &nbsp; [Run locally](#run-locally)

Crease is a public cricket analysis dashboard for coaches, selectors and analysts. Follow a shot from its landing zone on the wagon wheel back to the delivery, see where the ball pitched, and compare players across innings or seasons. Open it in a modern browser without an account or installation.

**1,178,262 deliveries** across **2,887 matches** and **2,222 players** · IPL, BBL, WPL, T20I, ODI and Test cricket

[![Virat Kohli in the 2026 IPL. The wagon wheel plots 73 fours in blue and 25 sixes in orange.](docs/boundaries.png)](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=ba607b88&role=bat&league=IPL&season=2026&display=Boundaries)

## Explore the homepage and scorebook

The homepage opens with Kohli’s 98 boundaries in the 2026 IPL. Choose **Fours**, **Sixes** or a fielding area to isolate the relevant shots. A boundary marker opens the delivery. The player menu also covers Rohit Sharma and Jasprit Bumrah. Use **Pitch heatmap** and **Beehive** to see the deliveries from different angles.

The **Season scorebook** lists the six leading run scorers or wicket takers and the last three results in the sample for IPL 2026, WPL 2025/26 and BBL 2025/26. Click a name for the player’s season or a result for the chase. Match counts are for appearances in the selected role.

## Find a player heatmap

Search the [homepage](https://crease-cricket.avdhootgupta0.chatgpt.site/) by name or country. Choose a player to open their analysis. Use **Batting** for deliveries faced or **Bowling** for deliveries bowled. You can change the example player on the homepage to preview all three maps for the 2026 IPL.

| View | What the colour represents |
| --- | --- |
| [Pitch heatmap · Virat Kohli](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=ba607b88&role=bat&league=IPL&season=2026#pitch-map) | Density of measured bounce positions from the 2026 IPL. Switch to **Points** to inspect one delivery. |
| [Zone heatmap · Smriti Mandhana](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=5d2eda89&role=bat&pitchView=zones#pitch-map) | Frequency of recorded line and length combinations. Select **Zone counts** for exact totals, or choose a zone to review its deliveries. |
| [Outcomes by phase](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=c6e10e5c&role=bat#pitch-map) | Delivery counts by phase and result when no pitch locations are available. Select any populated cell to inspect the sample. |

The snapshot has pitch locations or line and length tags for **2,212 of 2,222 players**. For the other 10, Crease shows the outcome heatmap. Coverage can also change when filtering by role, season or match. Use **Share** to copy a filtered map.

## A two-minute board walkthrough

1. **[Where did Kohli score?](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=ba607b88&role=bat&league=IPL&season=2026)** In the 2026 IPL sample, 194 of his 675 runs went through midwicket. Select **Midwicket** on the wagon wheel, then pick an endpoint to inspect the over, bowler and outcome.
2. **[Where did Bumrah bowl?](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=462411b3&role=bowl&league=IPL&season=2026&pitchStyle=points)** Switch between **Heatmap** and **Points** on the pitch. Open **Beehive** from the pitch menu to see projected height and lateral position at the stumps.
3. **[How did the two players fare head to head?](https://crease-cricket.avdhootgupta0.chatgpt.site/?page=Matchups&player=ba607b88&role=bat&opponent=462411b3)** The available sample spans 11 matches. Check the number of balls before drawing a conclusion from a phase or shot type.

Use **Share → Copy link** to send a selected player, comparison, matchup or innings with its filters and chart settings. The link is public. For a meeting, [download the one-page briefing](https://github.com/Modeldog8197/crease/raw/refs/heads/main/docs/Crease-board-brief.pdf) with a QR code and clickable examples.

## More ways to explore

| View | What to try |
| --- | --- |
| [Player comparison](https://crease-cricket.avdhootgupta0.chatgpt.site/?page=Compare&player=ba607b88&second=740742ef&role=bat&league=IPL&left=2026&right=2026) | Compare Kohli and Rohit Sharma under the same filters. Select one player on both sides to compare seasons. |
| [Match review](https://crease-cricket.avdhootgupta0.chatgpt.site/?page=Matches&game=1527674&inn=2) | Follow Bengaluru’s chase against Hyderabad on 28 March 2026. Open an over, wicket or partnership to inspect its deliveries. |
| [BBL 2023/24](https://crease-cricket.avdhootgupta0.chatgpt.site/?player=9b6e1b3f&league=BBL&season=2023%2F24) | Jake Fraser-McGurk scored 257 off 162 balls with 17 fours and 18 sixes. The wheel has 134 recorded endpoints. The pitch shows tagged zones because this season lacks measured bounces. |

**Filters** combine competition, phase, opposition, venue, bowling style, match situation and more. The CSV export uses the filtered delivery sample, including unplotted balls. Legend selections affect only their chart. The question mark in the header opens metric definitions, pressure rules and source credits.

## Data coverage

The importer selects matches with at least one recorded wagon point, from 2018 for the IPL and 2022 for the other included competitions. It keeps all non-super-over deliveries from those matches. This selection favours matches with tracking coverage. Treat results as sample statistics. The database covers 2,222 players and ends on 7 October 2026.

| Competition | Matches | Deliveries | Recorded shot endpoints |
| --- | ---: | ---: | ---: |
| IPL | 606 | 145,115 | 122,635 |
| BBL | 220 | 50,693 | 42,237 |
| WPL | 88 | 20,642 | 17,660 |
| T20I | 1,034 | 234,127 | 193,810 |
| ODI | 743 | 386,118 | 325,584 |
| Test | 196 | 341,567 | 264,821 |
| Total | 2,887 | 1,178,262 | 966,747 |

- The ground uses recorded Cricinfo angles and normalized radial distances. Zero degrees is behind the striker, with the off side on the left for both batting hands. The idealized circular boundary caps distances at 1.015 radii for legibility. Straight spokes connect the striker and charted endpoints. They do not trace the flight of the ball. Regional totals use the provider's tags.
- Only IPL 2026 includes measured positions. The ingestion checks the Hawk-Eye sequence against the Cricsheet striker, bowler, runs, extras and over before joining. There are 17,489 rows with both bounce data and stump projections. The pitch view draws only bounces within 0–12.45 m of the striker's stumps and 1.525 m either side. The beehive covers 0–2.04 m vertically and 1.21 m either side. Left-handed batters are mirrored for comparison. Intercepted balls use tracking-system projections at the stumps.
- In mixed samples the measured view only uses IPL 2026. The zone heatmap smooths counts across adjacent line and length categories, excluding full tosses and incomplete tags. The column widths are illustrative. The count view uses the same original groups. There are no coordinates inferred from commentary, no randomized points and no text predictions in the database. An unplotted delivery remains available in the delivery table.
- The measured pitch, beehive and scoring density maps use equal-weight Gaussian kernels with a 3σ cutoff, 18 diagram units for scoring shot endpoints and 13 for pitch or stump positions. Each map is normalized to its own maximum, with intensity raised to 0.65 for readability. Compare distributions and sample counts separately.
- Stats count balls faced excluding wides, and legal balls excluding wides and no-balls. The profile includes non-striker run-outs in batting average. Position and matchup splits use deliveries to the striker. Dot percentages use scoreless balls for the team in bowling mode and balls faced without bat runs in batting mode. Wickets take precedence in outcome colours.
- Bowling consistency is the probability that two distinct tagged legal balls in a sample have the same line and length. The calculation divides the sum of n × (n − 1) across zones by N × (N − 1) across all tagged legal balls.
- Comparative insights use one format, at least 30 balls in the group across 3 matches, plus at least 30 other balls. Dismissal highlights require 3 dismissals. High-volume summaries of regions and shots use groups with at least 10 balls. Rates describe observed outcomes and cannot establish causality. Sparse samples can produce fewer than three insights.
- Test data is split by innings. The snapshot does not contain reliable session boundaries. Fielding information is limited to dismissal types and the first recorded fielder. Historical strategy uses filtered descriptive results. No future outcomes are predicted.
- Crease uses a fixed research snapshot. Portraits load from the credited sources when available. Initials appear when an image is unavailable.

## Run locally

For the hosted dashboard, use **[Crease online](https://crease-cricket.avdhootgupta0.chatgpt.site/)**. To run a local copy, use Node.js 24 and Python 3.12. The source repository excludes raw archives, the SQLite database and cached player portraits.

```sh
git clone https://github.com/Modeldog8197/crease.git
cd crease
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
python3 backend/import_data.py
python3 -m backend.scorebook
npm run build
python3 -m uvicorn backend.api:app --port 3000
```

Open [localhost on port 3000](http://127.0.0.1:3000/). On Windows, use `py -3.12 -m venv .venv` and activate with `.venv\Scripts\Activate.ps1` in PowerShell.

The importer downloads two public Kaggle archives on first use. If Kaggle requires sign-in, download the two datasets in [SOURCES.md](SOURCES.md), save them as `data/raw/ari.zip` and `data/raw/he.zip`, and rerun the importer. Check the listed hashes for the tested snapshot. Upstream changes can affect coverage and validation. The importer stages a new database, checks delivery alignment and referential integrity, then replaces the existing local snapshot. Restart the API after a rebuild.

### Development and tests

| Command | Purpose |
| --- | --- |
| `npm run check` | Run geometry and metric tests, type-check and build the frontend, then check the imported snapshot. |
| `npm run test:render` | Render the homepage and representative map views in Node and check player coverage. |
| `python3 -m uvicorn backend.api:app --port 3100` | Start the development API. Run `npm run dev` in another terminal for Vite hot reload. |
| `URL=http://127.0.0.1:3000/ npm run e2e` | Exercise the running app in Chromium, including filters, CSV, matchups and mobile layouts. Set `CHROMIUM` if your executable differs from `/usr/bin/chromium`. |
| `npm run build:site` | Produce a read-only web edition under `dist-site/` from the local database on macOS or Linux. |
| `node --experimental-strip-types tests/web-data.mjs` | Check the web edition’s row counts and compare representative player and match results with SQLite. |

The static build uses the browser’s Decompression Streams API to read indexed match groups. Serve the directory from the root of an HTTP host with binary files intact. The Share button defaults to the current origin. Set `VITE_SHARE_ORIGIN` at build time to link a local copy to a public deployment with the same data.

### Project structure

- `backend/schema.sql` defines matches, players, innings, balls and tracking. The primary key for a delivery is match, innings and sequence within innings. The displayed over and delivery number are source identifiers. Wides and no-balls can cause more than six recorded deliveries per over.
- `backend/api.py` exposes the catalog at `/api/index` and reads a player or match at `/api/balls/bat/{id}`, `/api/balls/bowl/{id}` or `/api/balls/match/{id}`. The player and match indexes, bounded response caches and compressed payloads keep the browser from loading the full database.
- `src/model.ts` and `src/analytics.ts` hold filtering and calculations. `src/geometry.ts` handles projection. The SVG and Canvas renderers are in `src/Maps.tsx`, `src/Surfaces.tsx` and `src/Batter.tsx`.
- `backend/scorebook.py` regenerates the homepage aggregates in `src/scorebook.json`. Run it after a snapshot change and recheck the three editorial summaries.
- `backend/static_export.py` and `src/snapshot.ts` package and load indexed match groups for the hosted edition.
- `src/share.tsx` encodes analysis selections as public links.

## Sources and permitted use

Crease is an independent, non-commercial research and education project. It has no official affiliation with a cricket board, league or tracking provider.

Contains information from [Cricsheet](https://cricsheet.org/) under [ODC-By 1.0](https://opendatacommons.org/licenses/by/1-0/). Player and shot metadata come from ESPNcricinfo via Ari Adaikalam. IPL 2026 tracking comes from Hawk-Eye via R. Bandyopadhyay. The sources have separate usage terms. Review [credits, dataset links and checksums](SOURCES.md) before redistributing data or considering commercial or operational use. Third-party software notices are in [notices](notices/).
