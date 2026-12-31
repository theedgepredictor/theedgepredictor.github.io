'use client'

import { useState } from 'react'
import { POSITIONS } from '../PlayerCard'
import { cardKeys, fmt, line, statLabel, statShort, trend } from '../../lib/cards'
import { tier } from '../../lib/tier'

const ARROW = { up: ['▲ ', 'text-green-700', 'better: '], down: ['▼ ', 'text-red-700', 'worse: '] }
const TAG = { IR: 'bg-red-700', OUT: 'bg-red-700', DNP: 'bg-red-700', Doubtful: 'bg-red-700', LP: 'bg-yellow-300', Questionable: 'bg-yellow-300', IN: 'bg-green-700' }
const SIZE = { sm: 'w-30', md: 'w-43', lg: 'w-full max-w-sm' }

// The rating shield, coloured by tier (the same chip as the team page)
export function Shield({ rating, small, label = 'Ours' }) {
  return (
    <span className={`${tier(rating).className} rating-chip display flex shrink-0 flex-col items-center leading-none ${small ? 'w-9 pt-1 pb-2.5' : 'w-12 pt-1.5 pb-3.5'}`}>
      <b className={small ? 'text-xl' : 'text-3xl'} aria-label="Our rating">{rating == null ? '–' : Math.round(rating)}</b>
      {!small && <span className="text-[0.6rem] font-bold tracking-widest uppercase">{label}</span>}
    </span>
  )
}

function Head({ p, team, size, tag }) {
  const big = size === 'lg'
  const [first, ...rest] = (p.name ?? '').split(' ')
  return (
    <span className="team-wash relative flex items-start gap-2 p-2 text-left" style={{ '--team': team?.color ?? '#27344f' }}>
      {big ? <span className="scale-125 origin-top-left pr-3"><Shield rating={p.rating} /></span> : <Shield rating={p.rating} small={size === 'sm'} />}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1 text-xs">
          <b className="display rounded bg-ink/70 px-1 tracking-wider">{p.slot ?? p.pos}</b>
          <span className="display font-bold text-(--tier)">{team?.code}</span>
          {p.num != null && <span className="text-mute">#{p.num}</span>}
          {tag && <b className={`rounded px-1 text-[0.65rem] text-ink ${TAG[tag] ?? 'bg-yellow-300'}`}>{tag}</b>}
        </span>
        <span className="block text-[0.7rem] leading-tight text-mute">{first}</span>
        <span className={`display block font-bold uppercase leading-none wrap-anywhere ${big ? 'text-3xl' : size === 'md' ? 'text-lg' : 'text-base'}`}>{rest.join(' ')}</span>
        {big && <span className="block text-xs text-(--tier)">{[POSITIONS[p.pos] ?? p.pos, p.season?.games ? `${p.season.games} games` : null].filter(Boolean).join(' · ')}</span>}
      </span>
    </span>
  )
}

function Table({ p, keys, metrics, big }) {
  if (!keys.length) return <p className="p-2 text-xs text-mute">{p.pos === 'OL' ? 'Linemen have no box score of their own.' : 'No stats yet.'}</p>
  return (
    <table className={`w-full text-right tabular-nums ${big ? 'text-sm' : 'text-xs'}`}>
      <thead>
        <tr className="display text-mute">
          <th scope="col" className="px-2 py-1 text-left font-bold">Per game</th>
          <th scope="col" className="px-1 font-bold">Szn</th>
          <th scope="col" className="px-1 font-bold">L3</th>
          <th scope="col" className="bg-volt/10 px-2 font-bold text-volt!">Proj</th>
        </tr>
      </thead>
      <tbody>
        {keys.map((k) => {
          const l = line(p, k)
          const t = trend(p, k)
          return (
            <tr key={k} className="border-t border-line">
              <th scope="row" className="px-2 py-1 text-left font-normal whitespace-nowrap">{big ? statLabel(k, metrics) : statShort(k)}{p.box?.[k] && <small className="ml-1 text-mute">PFR</small>}</th>
              <td className="px-1">{fmt(l.a)}</td>
              <td className={`px-1 ${t ? ARROW[t][1] : ''}`}>
                {t && <><span aria-hidden="true">{ARROW[t][0]}</span><span className="sr-only">{ARROW[t][2]}</span></>}
                {fmt(l.l3)}
              </td>
              <td className="bg-volt/10 px-2 font-bold">{fmt(l.p)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

function Skills({ p }) {
  const skills = Object.entries(p.madden?.skills ?? {})
  if (!skills.length) return <p className="p-3 text-sm text-mute">No Madden skills for this player.</p>
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 p-3 text-xs">
      {skills.map(([name, v]) => (
        <div key={name} className="flex justify-between gap-2 border-b border-line/60"><dt>{name}</dt><dd className="display font-bold">{v}</dd></div>
      ))}
      <p className="col-span-2 pt-1 text-mute">Madden launch skills. Madden overall {p.madden?.rating ?? '–'}{p.madden?.estimated ? ' (estimated)' : ''}.</p>
    </dl>
  )
}

// A player card that leads with box-score numbers. sm and md sit in lineups; lg adds every stat and a Skills side
export default function BoxCard({ player: p, team, size = 'md', metrics = [], active = false, initialSide = 'box', tag, onPick, faded = false }) {
  const [side, setSide] = useState(initialSide)
  const keys = cardKeys(p, size)
  const head = <Head p={p} team={team} size={size} tag={tag} />
  return (
    <div className={`card-frame ${tier(p.rating).className} ${SIZE[size]} overflow-hidden ${active ? 'ring-2 ring-volt' : ''} ${faded ? 'opacity-40' : ''}`}>
      {onPick ? (
        <button type="button" onClick={() => onPick(p.id ?? p.name)} className="block w-full cursor-pointer" aria-label={`${p.name}, ${p.slot ?? p.pos}, rated ${p.rating ?? 'unrated'}${tag ? `, ${tag}` : ''}`}>{head}</button>
      ) : head}
      {size === 'sm' ? (
        <dl className="space-y-0.5 px-2 pt-1 pb-2 text-[0.7rem]">
          {keys.map((k) => {
            const l = line(p, k)
            return (
              <div key={k} className="flex justify-between gap-1">
                <dt className="text-mute">{statShort(k)}</dt>
                <dd className="whitespace-nowrap"><b className="text-volt">{fmt(l.p ?? l.a)}</b> <span className="text-mute">{l.p == null ? 'szn' : fmt(l.a)}</span></dd>
              </div>
            )
          })}
        </dl>
      ) : (
        <>
          {size === 'lg' && (
            <div role="group" aria-label="Card side" className="flex border-t border-line">
              {[['box', 'Box score'], ['skills', 'Skills']].map(([k, label]) => (
                <button key={k} type="button" aria-pressed={side === k} onClick={() => setSide(k)} className="display min-h-10 flex-1 cursor-pointer uppercase tracking-wider text-mute aria-pressed:bg-raised aria-pressed:text-volt">{label}</button>
              ))}
            </div>
          )}
          {side === 'skills' && size === 'lg' ? <Skills p={p} /> : <Table p={p} keys={keys} metrics={metrics} big={size === 'lg'} />}
        </>
      )}
    </div>
  )
}
