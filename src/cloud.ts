/** Everything that talks to Firebase. It is loaded only for people who sign in, so nobody else downloads it. */
import { initializeApp, type FirebaseOptions } from 'firebase/app'
import { connectAuthEmulator, deleteUser, getAuth, GoogleAuthProvider, onAuthStateChanged, reauthenticateWithPopup, signInWithPopup, signOut, type User } from 'firebase/auth'
import { connectFirestoreEmulator, deleteDoc, doc, getFirestore, runTransaction, serverTimestamp } from 'firebase/firestore/lite'

export type { User }
/** The same limit is in firestore.rules. Firestore itself stops at 1,048,576 bytes. */
const MAX = 1_000_000

export function connect(config: FirebaseOptions) {
  const app = initializeApp(config)
  const auth = getAuth(app), db = getFirestore(app)
  auth.useDeviceLanguage()
  if (import.meta.env.DEV && import.meta.env.VITE_FIREBASE_EMULATOR) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
  }
  const place = (uid: string) => doc(db, 'progress', uid)
  const google = () => {
    const provider = new GoogleAuthProvider()
    // Without this, a shared computer signs in whoever used it last.
    provider.setCustomParameters({ prompt: 'select_account' })
    return provider
  }
  return {
    user: () => auth.currentUser,
    watch: (f: (user: User | null) => void) => onAuthStateChanged(auth, f),
    signIn: async () => (await signInWithPopup(auth, google())).user,
    signOut: () => signOut(auth),
    /** Reads the saved copy, lets `change` work out the new one, and writes it. Another device saving at the same moment makes it start again. */
    save: (uid: string, change: (saved: string | null) => string | null) => runTransaction(db, async (t) => {
      const snap = await t.get(place(uid))
      const next = change(snap.exists() ? String(snap.data().data) : null)
      if (next === null) return
      if (new TextEncoder().encode(next).length > MAX) throw Object.assign(new Error('Too much progress to save'), { code: 'too-big' })
      t.set(place(uid), { data: next, updated: serverTimestamp() })
    }),
    /** Google asks who you are again, so someone who finds an open laptop cannot do this. */
    remove: async (user: User) => {
      await reauthenticateWithPopup(user, google())
      await deleteDoc(place(user.uid))
      await deleteUser(user)
    },
  }
}
export type Cloud = ReturnType<typeof connect>
