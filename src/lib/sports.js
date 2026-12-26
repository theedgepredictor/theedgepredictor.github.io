// Every sport and league the site serves. Addresses and data files both start with `${sport}/${league}`,
// and the header draws itself from this list, so another league is another entry.
export const SPORTS = [
  {
    path: 'football/nfl',
    name: 'NFL',
    links: [
      ['/edge', 'The edge'],
      ['/metrics', 'Metrics'],
      ['', 'This week'],
      ['/teams', 'Teams'],
      ['/season', 'Season'],
      ['/results', 'Results'],
      ['/learn', 'Learn'],
    ],
    divisions: {
      AFC: { East: 'BUF MIA NE NYJ', North: 'BAL CIN CLE PIT', South: 'HOU IND JAX TEN', West: 'DEN KC LAC LV' },
      NFC: { East: 'DAL NYG PHI WAS', North: 'CHI DET GB MIN', South: 'ATL CAR NO TB', West: 'ARI LA SEA SF' },
    },
  },
]

export const findSport = (path) => SPORTS.find((s) => s.path === path)
