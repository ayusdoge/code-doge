import { useSyncExternalStore } from 'react'

/** The free Firebase plan lets 100 visitors be connected at once. */
export const MOST = 100
const env = import.meta.env
const project = env.VITE_FIREBASE_PROJECT_ID, app = env.VITE_FIREBASE_APP_ID
/** Firebase names the database after the project. Singapore is the closest place to India that it offers. */
export const address: string | undefined = env.VITE_FIREBASE_DATABASE_URL || (project && `https://${project}-default-rtdb.asia-southeast1.firebasedatabase.app`)

let online: number | null = null
const listeners = new Set<() => void>()
const set = (n: number | null) => { online = n; listeners.forEach((f) => f()) }
/** How many people have Code Doge open. `null` while that is not known, such as without internet. */
export const useOnline = () => useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f) } }, () => online)

export const words = (n: number) => (n <= 1 ? 'Just you and Doge right now' : n > MOST ? `More than ${MOST} people online now` : `${n} people online now`)

/** Joins the count. A page nobody has looked at for a minute leaves it, and joins again when it is opened. */
export function countOnline() {
  if (!address || !app) return
  import('./presence').then(({ join }) => {
    const { leave, back } = join({ appId: app, projectId: project, databaseURL: address }, set)
    let timer = 0
    const look = () => {
      clearTimeout(timer)
      if (document.hidden) timer = window.setTimeout(leave, 60_000)
      else back()
    }
    document.addEventListener('visibilitychange', look)
    look()
  }).catch(() => {})
}
