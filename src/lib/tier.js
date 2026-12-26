// Card styling by our rating (Madden's scale); kickers have none
export function tier(rating) {
  if (rating == null) return { name: 'Unrated', className: 'tier-none' }
  const r = Math.round(rating)
  if (r >= 90) return { name: 'Elite', className: 'tier-elite' }
  if (r >= 80) return { name: 'Star', className: 'tier-star' }
  if (r >= 70) return { name: 'Starter', className: 'tier-starter' }
  return { name: 'Depth', className: 'tier-depth' }
}
