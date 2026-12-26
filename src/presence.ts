/** Counts open pages with Firebase's Realtime Database. Each page leaves one mark with the time and nothing else. */
import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { forceWebSockets, getDatabase, goOffline, goOnline, limitToFirst, onDisconnect, onValue, push, query, ref, serverTimestamp, set } from 'firebase/database'
import { MOST } from './online'

export function join(config: FirebaseOptions, show: (n: number | null) => void) {
  // The other way to connect loads scripts from Firebase, which the site's safety headers refuse.
  forceWebSockets()
  const db = getDatabase(initializeApp(config, 'online')), marks = ref(db, 'online')
  let connected = false, count: number | null = null
  const tell = () => show(connected ? count : null)
  onValue(ref(db, '.info/connected'), async (state) => {
    connected = state.val() === true
    if (!connected) { count = null; return tell() }
    const mine = push(marks)
    try {
      // Firebase itself removes the mark when this page closes or loses its internet, so ask for that first.
      await onDisconnect(mine).remove()
      await set(mine, serverTimestamp())
    } catch { /* Not counted, but the page works as usual. */ }
  })
  onValue(query(marks, limitToFirst(MOST + 1)), (all) => { count = all.size || null; tell() }, () => { count = null; tell() })
  return { leave: () => goOffline(db), back: () => goOnline(db) }
}
