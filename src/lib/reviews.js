export const reviewIndexPath = (league) => `${league}/game_reviews/index.json`
export const reviewWeekPath = (league, season, week) => `${league}/game_reviews/${season}_${week}.json`

export function gameReviewPath(league, id) {
  const match = /^(\d{4})_0*([1-9]\d*)_[A-Z0-9]+_[A-Z0-9]+$/.exec(id)
  return match ? reviewWeekPath(league, match[1], match[2]) : null
}

export const CAUSE_GROUP = {
  variance: 'Variance',
  not_ours: 'Outside the model’s control',
  knowable: 'Knowable before kickoff',
  unexplained: 'Unexplained',
}
