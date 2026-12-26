// Checks who can read and write what, against Firebase's practice database. It needs Java and is not part of `npm test`:
//   npx firebase-tools emulators:exec --only auth,firestore --project demo-doge "node scripts/rules.mjs"
import assert from 'node:assert/strict'
import { deleteApp, initializeApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInWithCredential } from 'firebase/auth'
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, query, runTransaction, serverTimestamp, setDoc, setLogLevel, updateDoc, where } from 'firebase/firestore/lite'

setLogLevel('silent')

const apps = []
async function person(name) {
  const app = initializeApp({ apiKey: 'x', projectId: 'demo-doge' }, name)
  apps.push(app)
  const auth = getAuth(app), db = getFirestore(app)
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
  connectFirestoreEmulator(db, '127.0.0.1', 8080)
  if (name === 'stranger') return { db }
  const { user } = await signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: `${name}-${Date.now()}`, email: `${name}@example.com`, email_verified: true })))
  return { db, uid: user.uid, name }
}
const no = async (what, job) => { await assert.rejects(job, (e) => e.code === 'permission-denied', `should be refused: ${what}`); console.log('refused:', what) }
const yes = async (what, job) => { try { const r = await job; console.log('allowed:', what); return r } catch (e) { throw new Error(`should be allowed: ${what}: ${e.message}`) } }

const [a, b, c, out] = await Promise.all(['asha', 'bala', 'chitra', 'stranger'].map(person))
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const fresh = () => Array.from({ length: 8 }, () => LETTERS[Math.floor(Math.random() * LETTERS.length)]).join('')
const card = (p, code, more = {}) => ({ name: p.name, wear: { head: 'party' }, xp: 40, streak: 2, until: '2026-12-20', freezes: 1, lessons: 2, last: 'lists', since: '2026-12-01', week: '2026-12-14', weekXp: 40, days: ['2026-12-20'], code, updated: serverTimestamp(), ...more })
const share = (p, code, more) => runTransaction(p.db, async (t) => { t.set(doc(p.db, 'codes', code), { uid: p.uid, name: p.name }); t.set(doc(p.db, 'profiles', p.uid), card(p, code, more)) })
const pairId = (x, y) => [x.uid, y.uid].sort().join('_')
const pair = (me, x, y) => doc(me.db, 'friends', pairId(x, y))
const question = (from, to, code, more = {}) => ({ users: [from.uid, to.uid].sort(), from: from.uid, fromName: from.name, toName: to.name, state: 'asked', code, asked: serverTimestamp(), ...more })

const codes = { a: fresh(), b: fresh(), c: fresh() }
await yes('making a card and a code', share(a, codes.a)); await share(b, codes.b); await share(c, codes.c)
await no('an email on a card', share(a, codes.a, { email: 'a@example.com' }))
await no('a very long name', share(a, codes.a, { name: 'x'.repeat(25) }))
await no('strange clothes', share(a, codes.a, { wear: { tail: 'x' } }))
await no('a huge text hidden in the days', share(a, codes.a, { days: ['x'.repeat(100_000)] }))
await no('a day that is not text', share(a, codes.a, { days: [{ a: 1 }] }))
await yes('a full week of days', share(a, codes.a, { days: ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26'] }))
await no('an impossible score', share(a, codes.a, { xp: 1e12 }))
await no('a second code', setDoc(doc(a.db, 'codes', fresh()), { uid: a.uid, name: 'asha' }))
await no('a new code while keeping the old one', share(a, fresh()))
await no('throwing away the card but keeping the code', deleteDoc(doc(a.db, 'profiles', a.uid)))
await no('a code before there is a card', setDoc(doc(c.db, 'codes', fresh()), { uid: c.uid, name: 'chitra' }))
await no('more progress than an account can hold', setDoc(doc(a.db, 'progress', a.uid), { data: 'x'.repeat(1_000_001), updated: serverTimestamp() }))
await no('a new kind of document', setDoc(doc(a.db, 'junk', a.uid), { a: 1 }))
await no("a card with someone else's code", setDoc(doc(a.db, 'profiles', a.uid), card(a, codes.b)))
await no("writing someone else's card", setDoc(doc(a.db, 'profiles', b.uid), card(a, codes.a)))
await no("taking someone else's code", setDoc(doc(a.db, 'codes', codes.b), { uid: a.uid, name: 'asha' }))
await no('a code for another person', setDoc(doc(a.db, 'codes', fresh()), { uid: b.uid, name: 'bala' }))
await no('listing every code', getDocs(collection(a.db, 'codes')))
await no('listing every card', getDocs(collection(a.db, 'profiles')))
await no('reading a code without signing in', getDoc(doc(out.db, 'codes', codes.a)))
await yes('looking up a code', getDoc(doc(a.db, 'codes', codes.b)))
await no('a card of someone who is not a friend', getDoc(doc(a.db, 'profiles', b.uid)))
await no('asking with a wrong code', setDoc(pair(a, a, b), question(a, b, codes.c)))
await no('starting as friends', setDoc(pair(a, a, b), question(a, b, codes.b, { state: 'friends' })))
await no('asking in the name of someone else', setDoc(pair(a, a, b), question(b, a, codes.a)))
await yes('checking for an earlier request', getDoc(pair(a, a, b)))
await yes('asking', setDoc(pair(a, a, b), question(a, b, codes.b)))
await no('saying yes to your own request', updateDoc(pair(a, a, b), { state: 'friends' }))
await no('a card before they said yes', getDoc(doc(a.db, 'profiles', b.uid)))
await no('a third person reading the request', getDoc(pair(c, a, b)))
await no('a third person saying yes', updateDoc(pair(c, a, b), { state: 'friends' }))
await no('changing names while saying yes', updateDoc(pair(b, a, b), { state: 'friends', fromName: 'x' }))
await yes('saying yes', updateDoc(pair(b, a, b), { state: 'friends' }))
await yes("a friend's card", getDoc(doc(a.db, 'profiles', b.uid))); await yes('and the other way', getDoc(doc(b.db, 'profiles', a.uid)))
await no("a friend's card, for a third person", getDoc(doc(c.db, 'profiles', a.uid)))
await no("changing a friend's card", updateDoc(doc(a.db, 'profiles', b.uid), { xp: 0 }))
const mine = (p) => getDocs(query(collection(p.db, 'friends'), where('users', 'array-contains', p.uid)))
assert.equal((await yes('your own list', mine(a))).size, 1)
assert.equal((await mine(c)).size, 0)
await no("someone else's list", getDocs(query(collection(c.db, 'friends'), where('users', 'array-contains', a.uid))))
await no('every friendship', getDocs(collection(c.db, 'friends')))
await setDoc(doc(a.db, 'progress', a.uid), { data: '{}', updated: serverTimestamp() })
await no("a friend's saved progress", getDoc(doc(b.db, 'progress', a.uid)))
await no('a third person ending it', deleteDoc(pair(c, a, b)))
await yes('ending it', deleteDoc(pair(b, a, b)))
await no('a card after it ended', getDoc(doc(a.db, 'profiles', b.uid)))
const next = fresh()
await yes('changing a code', runTransaction(b.db, async (t) => { t.delete(doc(b.db, 'codes', codes.b)); t.set(doc(b.db, 'codes', next), { uid: b.uid, name: b.name }); t.set(doc(b.db, 'profiles', b.uid), card(b, next)) }))
await no('asking with the old code', setDoc(pair(a, a, b), question(a, b, codes.b)))
await yes('a new name', runTransaction(a.db, async (t) => { t.set(doc(a.db, 'codes', codes.a), { uid: a.uid, name: 'Asha K' }); t.set(doc(a.db, 'profiles', a.uid), card({ ...a, name: 'Asha K' }, codes.a)) }))
await yes('leaving: the code first', deleteDoc(doc(a.db, 'codes', codes.a))); await yes('and then the card', deleteDoc(doc(a.db, 'profiles', a.uid)))
console.log('All rules hold.')
await Promise.all(apps.map(deleteApp))
process.exit(0)
