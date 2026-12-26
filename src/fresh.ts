/** The name of the app's main file in a page. It changes with every new version. */
export const versionOf = (html: string) => html.match(/\/assets\/index-[\w-]+\.js/)?.[0]

const EVERY = 10 * 60_000

/** Phones keep a tab open for days, so someone could go on using an old version. When they come back this looks for a new one,
    and the next move to another page loads it. Progress is saved on the device, so nothing is lost. */
export function stayFresh() {
  const mine = versionOf(document.documentElement.innerHTML)
  if (!mine) return
  let looked = Date.now(), old = false
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden || old || Date.now() - looked < EVERY) return
    looked = Date.now()
    try {
      const newest = versionOf(await (await fetch('/', { cache: 'no-cache' })).text())
      old = !!newest && newest !== mine
    } catch { /* no internet, so the version that is here does the job */ }
  })
  addEventListener('hashchange', () => { if (old) location.reload() })
}
