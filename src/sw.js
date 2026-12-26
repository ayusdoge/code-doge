/* Keeps the app working without internet. The build fills in the names and writes this file to /sw.js.
   Pages, lessons and sounds come from the internet first and from the device when there is none.
   Built files have a new name whenever they change, and Python is kept per version, so those come from the device first. */
const APP = '__APP__', PYTHON = '__PYTHON__', SHELL = __SHELL__, BUILT = __BUILT__
// Some servers say an answer depends on who asks. Here it never does.
const ANY = { ignoreVary: true }

self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(SHELL))))
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) if (name !== APP && name !== PYTHON) await caches.delete(name)
  const c = await caches.open(APP)
  for (const r of await c.keys()) if (new URL(r.url).pathname.startsWith('/assets/') && !BUILT.includes(new URL(r.url).pathname)) await c.delete(r)
  await self.clients.claim()
})()))

async function deviceFirst(name, request) {
  const c = await caches.open(name), kept = await c.match(request, ANY)
  if (kept) return kept
  const r = await fetch(request)
  if (r.status === 200) c.put(request, r.clone()).catch(() => {})
  return r
}
async function internetFirst(request, key, asked) {
  const c = await caches.open(APP)
  try {
    const r = await fetch(request, asked)
    if (r.status === 200) c.put(key, r.clone()).catch(() => {})
    return r
  } catch (e) {
    const kept = await c.match(key, ANY)
    if (kept) return kept
    throw e
  }
}
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin || request.headers.has('range')) return
  // A phone that opens an old tab again may take the page it kept, so this always asks whether there is a newer one.
  if (request.mode === 'navigate') return url.pathname === '/' ? e.respondWith(internetFirst('/', '/', { cache: 'no-cache' })) : undefined
  if (url.pathname.startsWith('/assets/')) e.respondWith(deviceFirst(APP, request))
  else if (url.pathname.startsWith('/pyodide/')) e.respondWith(deviceFirst(PYTHON, request))
  else if (/^\/(content|sounds)\/|^\/(icon|manifest)/.test(url.pathname)) e.respondWith(internetFirst(request, url.pathname))
})
