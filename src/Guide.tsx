import { Modal } from './UI'
export function Guide({ close }: { close: () => void }) {
  return (
    <Modal title="How to read Crease" close={close}>
      <div className="guide">
        <h3>Coverage</h3>
        <p>
          2,887 matches with recorded wagon points, covering the IPL from 2018 and the BBL, WPL and
          internationals from 2022 where available through October 2026. Totals reflect this sample. Super
          overs are excluded.
        </p>
        <h3>Wagon wheel</h3>
        <p>
          The bowler is at the bottom. The off side is on the left for both hands. Each ray connects the
          striker to a recorded Cricinfo endpoint, using the source’s angle and relative distance. Locations
          beyond the rope are capped at the rim. The lines show recorded shot directions. Unrecorded
          directions are omitted.
        </p>
        <p>
          Select a region or legend item to isolate it. The display menu includes boundaries, dismissals,
          dots, shot families and scoring density. Density uses equally weighted scoring shots and Gaussian
          smoothing relative to the peak. Expand either chart to zoom and drag.
        </p>
        <h3>Pitch map and beehive</h3>
        <p>
          Only IPL 2026 has measured positions. In mixed samples these charts show only the measured subset.
          Choose Points to inspect a delivery, or open the Pitch map menu for the front-on Beehive view.
          Heights are tracking projections at the stumps, including intercepted balls. The figure is
          illustrative.
        </p>
        <p>
          Colours show the relative density of deliveries. Pitch guides use distances from the striker’s
          stumps at 2, 4, 7 and 9 metres. We omit negative bounces and points outside the shown strip. The off
          side is mirrored by batting hand. Choose Zone heatmap to see how often balls landed in each recorded
          line and length category across seasons. The colours blend neighbouring counts. The five equal-width
          columns represent categories, so their edges are illustrative. Switch to Zone counts for exact
          totals or select a zone to see the deliveries. Full tosses and missing tags are excluded. Without
          usable pitch data the outcome heatmap shows delivery counts by phase.
        </p>
        <h3>Batting and bowling</h3>
        <p>
          Matches count distinct games in the sample. Balls faced exclude wides. Batting strike rate is 100 ×
          bat runs / balls faced. Batting average is bat runs / dismissals, including non-striker dismissals
          in the profile. Grouped delivery splits count striker dismissals only. Dot balls have no bat runs.
          Boundary share uses runs from fours and sixes / runs.
        </p>
        <p>
          Bowling balls exclude wides and no-balls. Overs use six legal balls, displayed as overs.balls. Runs
          charged are bat runs, wides and no-ball extras. Bowling average is runs charged / credited wickets,
          strike rate is balls / wickets, economy is 6 × runs charged / balls. Wickets per over are 6 ×
          wickets / balls. Bowling dots are legal deliveries with no team runs. Run-outs, retirements and
          obstructing the field are excluded from credited wickets.
        </p>
        <p>
          Dot, boundary and dismissal percentages divide each count by balls faced or legal balls. Runs per
          ball use the same denominator. Region counts include only mapped balls. Bowling family uses Hawk-Eye
          type when provided and player style otherwise. “—” means missing or undefined. Controls report
          recorded shots in control / shots with control tags.
        </p>
        <p>
          Bowling consistency is the share of distinct pairs of tagged legal balls that share a line and
          length. A high value means frequent repetition. It does not establish the bowler’s intent.
        </p>
        <h3>Situations and small samples</h3>
        <p>
          Powerplays use recorded mandatory periods or scheduled opening overs. Death covers the final 5
          scheduled T20 or 10 ODI overs. Middle covers the rest. Tests use innings. A chase has a target.
          Required rate uses runs still needed × 6 / remaining scheduled balls. High pressure starts at 10 per
          over. Close chases require 6–12 per over with up to 30 legal balls left. Adjusted targets are
          excluded from rate filters. After a wicket means the following over.
        </p>
        <p>
          Comparisons describe this sample only. Rate insights require a single format, 60 balls overall, 30
          in the group across 3 matches and 30 elsewhere. We require 3 wickets for dismissal highlights.
          Deliveries in one match can be related. These are descriptive comparisons, with no causal or
          statistical significance claims.
        </p>
        <h3>Sources and use</h3>
        <p>
          For non-commercial research and education. Outcomes from{' '}
          <a href="https://cricsheet.org/" target="_blank">
            Cricsheet
          </a>{' '}
          under{' '}
          <a href="https://opendatacommons.org/licenses/by/1-0/" target="_blank">
            ODC-By 1.0
          </a>
          . Cricinfo player profiles and wagon data via{' '}
          <a
            href="https://www.kaggle.com/datasets/ariadaikalam/the-ultimate-ball-by-ball-cricket-dataset"
            target="_blank"
          >
            Ari Adaikalam’s dataset
          </a>
          . No text predictions used. Tracking from Hawk-Eye via IPL,{' '}
          <a href="https://www.kaggle.com/datasets/rhitankar21/refined-hawk-eye-ipl-2026" target="_blank">
            R. Bandyopadhyay (2026)
          </a>
          . Photos from IPL and ESPNcricinfo.
        </p>
      </div>
    </Modal>
  )
}
