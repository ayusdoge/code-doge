/** The name of the app's main file in a page. It changes with every new version. */
export const versionOf = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0]

const EVERY = 10 * 60_000, KEY = 'code-doge:version'

/** Phones keep a tab open for days, and open it again from a copy they kept, so someone could go on using an old version.
    A copy is replaced at once, while the loading screen is still there. When someone comes back to an open tab, the next move
    to another page loads the new version. Progress is saved on the device, so nothing is lost. */
export function stayFresh() {
  const mine = versionOf(document.documentElement.innerHTML)
  if (!mine) return
  let looked = 0, old = false
  const look = async () => {
    looked = Date.now()
    try {
      const newest = versionOf(await (await fetch('/', { cache: 'no-cache' })).text())
      old = !!newest && newest !== mine
      if (!old || !document.getElementById('splash')) return
      // Once for each version, so a server that is still changing over cannot make the page load again and again.
      if (sessionStorage.getItem(KEY) === newest) return
      sessionStorage.setItem(KEY, newest!)
      location.reload()
    } catch { /* no internet, so the version that is here does the job */ }
  }
  look()
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !old && Date.now() - looked >= EVERY) look() })
  addEventListener('hashchange', () => { if (old) location.reload() })
}
