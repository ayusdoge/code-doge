import { useOnline, words } from '../online'

/** Shows nothing until the number is known, so a slow connection never shows a wrong one. */
export function OnlineNow() {
  const n = useOnline()
  return n === null ? null : <p className="online-now"><span key={n} aria-hidden />{words(n)}</p>
}
