import { inject, pageview } from '@vercel/analytics'

/** Pages that can be counted by name. Everything after the name is dropped, because it can hold someone's code, friend code or score. */
const PAGES = ['about', 'account', 'add', 'bugs', 'certificate', 'challenge', 'credits', 'daily', 'exam', 'friend', 'friends', 'play', 'practice', 'privacy', 'profile', 'race', 'revise', 'shared', 'shop', 'start']
/** What is sent about a page: `/`, `/play` or `/lesson/lists`. Lessons keep their name, which is the same for everyone. */
export function pageName(hash: string) {
  const [view = '', id = ''] = hash.replace(/^#\/?/, '').split('/')
  if (view === 'lesson' && /^[a-z0-9-]{1,60}$/.test(id)) return `/lesson/${id}`
  return PAGES.includes(view) ? `/${view}` : '/'
}

/** Counts visits with Vercel Web Analytics: no cookies, no names. It is off on your own computer, and for anyone whose browser asks not to be tracked. */
export function countVisits() {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean }
  if (!import.meta.env.PROD || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || nav.globalPrivacyControl || nav.doNotTrack === '1') return
  let last = ''
  const count = () => {
    const path = pageName(location.hash)
    if (path !== last) pageview({ route: path, path })
    last = path
  }
  // The address is written again here, so the real one can never slip through.
  inject({ mode: 'production', debug: false, disableAutoTrack: true, beforeSend: (event) => ({ ...event, url: location.origin + pageName(location.hash) }) })
  count()
  addEventListener('hashchange', count)
}
