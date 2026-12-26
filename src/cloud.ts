/** Everything that talks to Firebase. It is loaded only for people who sign in, so nobody else downloads it. */
import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, deleteUser, getAuth, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type User } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, query, runTransaction, serverTimestamp, updateDoc, where } from 'firebase/firestore/lite'
import { readCard, tidyName, type Card } from './coins'

export type { User }
/** The same limit is in firestore.rules. Firestore itself stops at 1,048,576 bytes. */
const MAX = 1_000_000

/** Letters and digits that nobody mixes up when reading a code aloud. */
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const freshCode = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => LETTERS[n % LETTERS.length]).join('')

/** Two people who are friends, or one who asked the other. */
export type Pair = { users: string[]; from: string; fromName: string; toName: string; state: 'asked' | 'friends' }
const failed = (code: string) => Object.assign(new Error(code), { code })
const denied = (e: unknown) => (e as { code?: string })?.code === 'permission-denied'

export function connect(config: FirebaseOptions) {
  const app = initializeApp(config)
  const auth = getAuth(app), db = getFirestore(app)
  auth.useDeviceLanguage()
  if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  const place = (uid: string) => doc(db, 'progress', uid)
  const cardPlace = (uid: string) => doc(db, 'profiles', uid), codePlace = (code: string) => doc(db, 'codes', code)
  const pairPlace = (a: string, b: string) => doc(db, 'friends', [a, b].sort().join('_'))
  const pairsOf = async (uid: string) => (await getDocs(query(collection(db, 'friends'), where('users', 'array-contains', uid)))).docs
  const google = () => {
    const provider = new GoogleAuthProvider()
    // Without this, a shared computer signs in whoever used it last.
    provider.setCustomParameters({ prompt: 'select_account' })
    return provider
  }
  return {
    user: () => auth.currentUser,
    /** Resolves once Firebase knows whether someone is signed in. */
    ready: () => auth.authStateReady(),
    watch: (f: (user: User | null) => void) => onAuthStateChanged(auth, f),
    signIn: async () => (await signInWithPopup(auth, google())).user,
    signOut: () => signOut(auth),
    /** Reads the saved copy, lets `change` work out the new one, and writes it. Another device saving at the same moment makes it start again. */
    save: (uid: string, change: (saved: string | null) => string | null) => runTransaction(db, async (t) => {
      const snap = await t.get(place(uid))
      const next = change(snap.exists() ? String(snap.data().data) : null)
      if (next === null) return
      if (new TextEncoder().encode(next).length > MAX) throw failed('too-big')
      t.set(place(uid), { data: next, updated: serverTimestamp() })
    }),
    /** Google asks who you are again, so someone who finds an open laptop cannot do this. */
    remove: async (user: User) => {
      await reauthenticateWithPopup(user, google())
      try {
        for (const pair of await pairsOf(user.uid)) await deleteDoc(pair.ref)
        const card = await getDoc(cardPlace(user.uid))
        if (card.exists()) {
          await deleteDoc(codePlace(card.data().code))
          await deleteDoc(card.ref)
        }
      } catch (e) {
        // With the older rules nobody has a card, and that must not stop someone from leaving.
        if (!denied(e)) throw e
      }
      await deleteDoc(place(user.uid))
      await deleteUser(user)
    },

    /** Saves the card friends see and gives back the friend code. The first save makes the code. `renew` swaps it, so the old one stops working. */
    publish: (uid: string, card: Card, renew = false) => runTransaction(db, async (t) => {
      const saved = await t.get(cardPlace(uid)), old = saved.exists() ? String(saved.data().code) : ''
      const code = old && !renew ? old : freshCode()
      if (old && old !== code) t.delete(codePlace(old))
      if (old !== code || saved.data()?.name !== card.name) t.set(codePlace(code), { uid, name: card.name })
      t.set(cardPlace(uid), { ...card, code, updated: serverTimestamp() })
      return code
    }),
    /** Whose code is this? Null if nobody uses it now. */
    whose: async (code: string) => {
      const snap = await getDoc(codePlace(code))
      return snap.exists() ? { uid: String(snap.data().uid), name: tidyName(String(snap.data().name)) || 'A friend' } : null
    },
    pairs: async (uid: string) => (await pairsOf(uid)).map((d) => d.data() as Pair).map((p) => ({ ...p, fromName: tidyName(p.fromName) || 'A friend', toName: tidyName(p.toName) || 'A friend' })),
    card: async (uid: string) => {
      const snap = await getDoc(cardPlace(uid))
      return snap.exists() ? readCard(snap.data()) : null
    },
    /** Asks to be friends. If they had already asked, this says yes. */
    ask: (uid: string, name: string, other: { uid: string; name: string }, code: string) => runTransaction(db, async (t) => {
      const place = pairPlace(uid, other.uid), now = await t.get(place)
      if (!now.exists()) {
        t.set(place, { users: [uid, other.uid].sort(), from: uid, fromName: name, toName: other.name, state: 'asked', code, asked: serverTimestamp() })
        return 'asked' as const
      }
      if (now.data().state === 'asked' && now.data().from !== uid) t.update(place, { state: 'friends' })
      else if (now.data().state === 'asked') return 'asked' as const
      return 'friends' as const
    }),
    accept: (uid: string, other: string) => updateDoc(pairPlace(uid, other), { state: 'friends' }),
    /** Ends a friendship, says no, or takes a question back. */
    part: (uid: string, other: string) => deleteDoc(pairPlace(uid, other)),
  }
}
export type Cloud = ReturnType<typeof connect>
