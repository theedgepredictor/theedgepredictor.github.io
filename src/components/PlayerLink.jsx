import Link from 'next/link'
import { useLeague } from '@/lib/league'

export default function PlayerLink({ team, player, id = player.id }) {
  const league = useLeague()
  if (!id) return player.name
  return <Link href={`/${league}/team/${team.code}/player/${encodeURIComponent(id)}`} className="underline">{player.name}</Link>
}
