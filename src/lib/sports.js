// Every sport and league the site serves. Addresses and data files both start with `${sport}/${league}`,
// and the header draws itself from this list, so another league is another entry.
export const SPORTS = [
  {
    path: 'football/nfl',
    name: 'NFL',
    // the header's links; `more` sits behind a More menu, and on phones the bottom bar keeps the first four
    links: [
      ['/edge', 'Edge'],
      ['/games', 'Games'],
      ['/teams', 'Teams'],
      ['/players', 'Players'],
      ['/season', 'Season'],
      ['/record', 'Record'],
      ['/learn', 'Learn'],
    ],
    more: [
      ['/compare', 'Compare'],
      ['/injuries', 'Injuries'],
    ],
    divisions: {
      AFC: { East: 'BUF MIA NE NYJ', North: 'BAL CIN CLE PIT', South: 'HOU IND JAX TEN', West: 'DEN KC LAC LV' },
      NFC: { East: 'DAL NYG PHI WAS', North: 'CHI DET GB MIN', South: 'ATL CAR NO TB', West: 'ARI LA SEA SF' },
    },
  },
]

export const findSport = (path) => SPORTS.find((s) => s.path === path)
