import { useEffect, useRef, useState, type ReactNode } from 'react'
import { badges, has } from '../badges'
import { loadStages, useLoad } from '../content'
import { QUEST_COINS, questsOn } from '../quests'
import { play } from '../sound'
import { day, useProgress } from '../store'
import { Coin } from './Coins'
import { Tag } from './Tags'

type News = { id: string; to: string; icon: ReactNode; title: string; text: string }

/** Says so at the bottom of the screen when a quest is done or a collar tag is won. What was there when the app opened is not news. */
export function Cheer() {
  const p = useProgress()
  const { data: stages } = useLoad(loadStages, 'stages')
  const known = useRef<Set<string> | null>(null)
  const [news, setNews] = useState<News | null>(null)
  useEffect(() => {
    if (!stages) return
    const today = day()
    const list: News[] = [
      ...questsOn(p, today, stages).filter((q) => q.now >= q.target).map((q) => ({ id: `${today}:${q.id}`, to: '#/', icon: <Coin />, title: 'Quest done', text: `${q.title}. ${QUEST_COINS} coins wait on your path.` })),
      ...badges(p, stages).filter(has).map((b) => ({ id: b.id, to: '#/profile', icon: <Tag badge={b} />, title: `New collar tag: ${b.name}`, text: `${b.how}. Done.` })),
    ]
    const fresh = known.current && list.filter((n) => !known.current!.has(n.id)).at(-1)
    known.current = new Set([...(known.current ?? []), ...list.map((n) => n.id)])
    if (!fresh) return
    setNews(fresh)
    // After Doge's own words about the answer.
    const sound = setTimeout(() => play('coins'), 1800)
    return () => clearTimeout(sound)
  }, [p, stages])
  useEffect(() => {
    if (!news) return
    const t = setTimeout(() => setNews(null), 6000)
    return () => clearTimeout(t)
  }, [news])
  return <div className="cheer" role="status">{news && <a key={news.id} href={news.to} onClick={() => setNews(null)}>{news.icon}<span><b>{news.title}</b>{news.text}</span></a>}</div>
}
