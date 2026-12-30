import Link from 'next/link'

export default function DetailLink({ href, scroll, ...props }) {
  if (!process.env.NEXT_PUBLIC_STATIC_EXPORT) return <Link href={href} scroll={scroll} {...props} />

  // A direct document request lets Pages serve its fallback for any detail ID.
  return <a href={`${process.env.NEXT_PUBLIC_BASE_PATH}${href}/`} {...props} />
}