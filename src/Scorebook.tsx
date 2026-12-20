import { incoming, useChartLink } from './share'
import { useState } from 'react'
import records from './scorebook.json'
import { dateText, playerName, type Catalog } from './model'
import { fmt, overs } from './analytics'
import { Pick } from './UI'

const abbrev: Record<string, string> = {
  'Royal Challengers Bengaluru': 'RCB',
  'Rajasthan Royals': 'RR',
  'Gujarat Titans': 'GT',
  'Chennai Super Kings': 'CSK',
  'Mumbai Indians': 'MI',
  'Sunrisers Hyderabad': 'SRH',
  'Delhi Capitals': 'DC',
  'Gujarat Giants': 'GG',
  'Sydney Sixers': 'SIX',
  'Melbourne Renegades': 'REN',
  'Perth Scorchers': 'SCO',
  'Sydney Thunder': 'THU',
  'Brisbane Heat': 'HEA',
  'Melbourne Stars': 'STA',
  'Hobart Hurricanes': 'HUR',
  'UP Warriorz': 'UPW',
}
const seasonName = (record: (typeof records)[number]) => record.league + ' ' + record.season
export function Scorebook({ catalog }: { catalog: Catalog }) {
  const [season, setSeason] = useState(records.find((s) => s.league === incoming.get('book')) || records[0])
  const [role, change] = useState<'bat' | 'bowl'>(incoming.get('leaders') === 'bowl' ? 'bowl' : 'bat')
  useChartLink('seasonRecords', {
    book: season === records[0] ? '' : season.league,
    leaders: role === 'bowl' ? 'bowl' : '',
  })
  const bat = role === 'bat'
  const link = (id: string) =>
    '?player=' +
    id +
    '&role=' +
    role +
    '&league=' +
    season.league +
    '&season=' +
    encodeURIComponent(season.season)
  return (
    <section className="scorebook" aria-labelledby="bookTitle">
      <div className="bookTitle">
        <h2 id="bookTitle">Season scorebook</h2>
        <Pick
          label="Competition"
          value={seasonName(season)}
          options={records.map(seasonName)}
          change={(v) => setSeason(records.find((s) => seasonName(s) === v)!)}
        />
      </div>
      <div className="bookColumns">
        <div>
          <div className="recordSwitch" role="group" aria-label="Season leaders">
            <button aria-pressed={bat} onClick={() => change('bat')}>
              Most runs
            </button>
            <button aria-pressed={!bat} onClick={() => change('bowl')}>
              Most wickets
            </button>
          </div>
          <table className="recordTable">
            <thead>
              <tr>
                <th aria-label="Rank"></th>
                <th>Player</th>
                <th>Team</th>
                <th className="appearances" title="Matches with deliveries in this role">
                  Mat
                </th>
                <th>{bat ? 'Runs' : 'Wkts'}</th>
                <th title={bat ? 'Strike rate' : 'Economy'}>{bat ? 'SR' : 'Econ'}</th>
              </tr>
            </thead>
            <tbody>
              {season[role].map((r, i) => (
                <tr key={r.player}>
                  <td>{i + 1}</td>
                  <td>
                    <a href={link(r.player)}>{playerName(catalog.players[r.player])}</a>
                  </td>
                  <td title={r.team}>{abbrev[r.team] || r.team}</td>
                  <td className="appearances">{r.matches}</td>
                  <td>
                    <b>{r.value}</b>
                  </td>
                  <td>{fmt(r.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="scoreResults">
          <h3>Match results</h3>
          {season.results.map((game) => {
            const match = catalog.matches.find((m) => m.id === game.id)!
            return (
              <a key={game.id} href={'?page=Matches&game=' + game.id + '&inn=2'}>
                <time dateTime={match.date}>{dateText(match.date)}</time>
                <div>
                  {game.innings.map((row) => (
                    <div key={row.team} className={'sideScore ' + (match.result === row.team ? 'won' : '')}>
                      <span>{row.team}</span>
                      <small>({overs(row.balls)})</small>
                      <strong>
                        {row.runs}
                        {row.wickets < 10 ? '/' + row.wickets : ''}
                      </strong>
                    </div>
                  ))}
                </div>
                <span className="resultNote">
                  {abbrev[match.result] || match.result} won{match.method ? ' (' + match.method + ')' : ''}
                </span>
              </a>
            )
          })}
        </section>
      </div>
    </section>
  )
}
