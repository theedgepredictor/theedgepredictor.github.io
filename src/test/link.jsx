import { go } from './navigation'

export default function Link({ href, scroll: _scroll, onClick, ...props }) {
  const follow = (event) => {
    onClick?.(event)
    event.preventDefault()
    go(href)
  }
  return <a href={href} onClick={follow} {...props} />
}
