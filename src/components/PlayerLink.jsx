import DetailLink from '@/components/DetailLink'
import { useLeague } from '@/lib/league'

export default function PlayerLink({ team, player, id = player.id }) {
  const league = useLeague()
  if (!id) return player.name
  return <DetailLink href={`/${league}/team/${team.code}/player/${encodeURIComponent(id)}`} className="underline">{player.name}</DetailLink>
}
