# Data and asset credits

This project is prepared for non-commercial research and education. Check source terms and obtain the relevant permissions before commercial use or redistribution.

- Match and delivery facts come from [Cricsheet](https://cricsheet.org/). Contains information from Cricsheet, which is made available under the [Open Data Commons Attribution License v1.0](https://opendatacommons.org/licenses/by/1-0/). See the [Cricsheet JSON specification](https://cricsheet.org/format/json/) for the source format. The project filters and transforms records and adds derived metrics.
- Ari Adaikalam, [The Ultimate Ball-by-Ball Cricket Dataset](https://www.kaggle.com/datasets/ariadaikalam/the-ultimate-ball-by-ball-cricket-dataset), October 2026 snapshot. [Build documentation](https://github.com/ari-adaikalam/The-Ultimate-Ball-by-Ball-Cricket-Dataset). Player metadata, wagon points, line, length, control and shot tags are credited to [ESPNcricinfo](https://www.espncricinfo.com/). Those fields are subject to separate Cricinfo terms and the dataset's non-commercial use notice. Commentary and text predictions are excluded.
- Bandyopadhyay, R. (2026). [IPL 2026 Hawk-Eye Ball-by-Ball Dataset](https://www.kaggle.com/datasets/rhitankar21/refined-hawk-eye-ipl-2026). Ball tracking from Hawk-Eye via the [IPL match centre](https://www.iplt20.com/matches/results). All underlying rights remain with the rights holders. No affiliation with the IPL, BCCI, Hawk-Eye Innovations or Sony is implied.
- Virat Kohli's portrait comes from the [IPL 2024 headshots](https://documents.iplt20.com/ipl/IPLHeadshot2024/2.png). Other available portraits are credited to ESPNcricinfo, with the original URLs in the players table.
- We evaluated the [public ESPN scoreboard](https://site.api.espn.com/apis/site/v2/sports/cricket/8048/scoreboard), [HawkeyeStats](https://github.com/alittlefitness/HawkeyeStats) and several public commentary collections. The two selected archives provide matching identifiers, reported shot directions, verified delivery outcomes and documented physical coordinate conventions. The app requires no live sports API key.
- The homepage boundary wheel and summaries use recorded IPL 2026 deliveries. Season leaders and match results are derived from the same match sample as the player pages.
- Frontend license notices for React, React DOM, Scheduler, Lucide, Source Sans 3 and Source Serif 4 are in the notices folder.

## Source archive SHA-256 checksums

```text
871336eb2e82c4d642a9ff6a73914744da441a036634cef777c09112af45ff84  ari.zip
58fd97857a5ac76bbeb454523398d4b58799523209379ed34c93cfe44eb4a5f9  he.zip
```
