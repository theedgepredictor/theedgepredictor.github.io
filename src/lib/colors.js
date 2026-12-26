const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const luminance = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const distance = (a, b) => rgb(a).reduce((sum, v, i) => sum + Math.abs(v - rgb(b)[i]), 0)
const GREY = '#5b626b'

// background in the team colour, with whichever of white or near-black reads better
export function paint(color = GREY) {
  const l = luminance(color)
  return { background: color, color: 1.05 / (l + 0.05) >= (l + 0.05) / 0.0556 ? '#ffffff' : '#111111' }
}

// the away side changes colour when the two teams' colours look alike
export function colors({ away, home }) {
  const h = home.color || GREY
  let a = away.color || GREY
  if (distance(a, h) < 110) a = away.color2 && distance(away.color2, h) >= 110 ? away.color2 : GREY
  return { away: a, home: h }
}

// a team colour lightened until bars and stripes show up on the dark background
export function lift(color = GREY) {
  let c = color
  while (luminance(c) < 0.16) c = `#${rgb(c).map((v) => Math.round(v + (255 - v) * 0.12).toString(16).padStart(2, '0')).join('')}`
  return c
}
