import '@fontsource-variable/anek-latin/wdth.css'
import '@fontsource-variable/atkinson-hyperlegible-mono'
import '@fontsource-variable/atkinson-hyperlegible-next'
import { StrictMode, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { accountsOn, keepInSync, useSignedIn } from './account'
import { coins } from './coins'
import { Cheer } from './components/Cheer'
import { AddHome, AddHomeButton, useCanAdd } from './components/AddHome'
import { Feedback, openFeedback } from './components/Feedback'
import { feedbackOn } from './feedback'
import { Welcome } from './components/Welcome'
import { Broken } from './components/Broken'
import { Coin } from './components/Coins'
import { loadStages } from './content'
import { loadFriends, useFriends } from './friends'
import { GITHUB, LINKEDIN } from './maker'
import { fetchEditor } from './components/Editor'
import { paint, setLook, useLook } from './look'
import { warmUp } from './python/client'
import { applyFreezes, update, useProgress, useSaveFailed } from './store'
import { countOnline } from './online'
import { stayFresh } from './fresh'
import { countVisits } from './visits'
import './styles.css'
import './motion.css'
import { About } from './views/About'
import { Account } from './views/Account'
import { Bugs } from './views/Bugs'
import { Daily } from './views/Daily'
import { Exam } from './views/Exam'
import { FriendPage, Friends } from './views/Friends'
import { Home } from './views/Home'
import { LessonView } from './views/LessonView'
import { Playground } from './views/Playground'
import { Certificate } from './views/Certificate'
import { Challenge } from './views/Challenge'
import { Credits } from './views/Credits'
import { Privacy } from './views/Privacy'
import { Practice } from './views/Practice'
import { Profile } from './views/Profile'
import { Race } from './views/Race'
import { Revise } from './views/Revise'
import { Shared } from './views/Shared'
import { Shop } from './views/Shop'
import { Start } from './views/Start'

const useRoute = () => useSyncExternalStore(
  (f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) },
  () => location.hash.replace(/^#\/?/, ''),
)

/** Views that are not tabs light up the tab they belong to. */
const PARENT: Record<string, string> = { lesson: '', start: '', shared: 'play', daily: 'practice', bugs: 'practice', race: 'practice', exam: 'practice', challenge: 'practice', certificate: 'profile', account: 'profile', shop: 'profile', friends: 'profile', friend: 'profile', add: 'profile' }

function App() {
  const [view, id, step, phase] = useRoute().split('/')
  const p = useProgress()
  const { sound } = p
  const { dark } = useLook(p.theme)
  const { asking } = useFriends()
  const saveFailed = useSaveFailed()
  const canAdd = useCanAdd()
  const signedIn = useSignedIn()
  // One look when the app opens, so a friend request does not go unseen.
  useEffect(() => { if (accountsOn && signedIn) loadFriends() }, [signedIn])
  useLayoutEffect(() => paint(dark), [dark])
  // A new page moves in by itself (motion.css). When the next address keeps the same page, such as a lesson step, move its content in.
  const shown = useRef<Element | null>(null)
  useLayoutEffect(() => {
    const main = document.querySelector('#root > main')
    if (main && main === shown.current && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      (main.querySelector(':scope > .page') ?? main).animate([{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    shown.current = main
  }, [view, id, step, phase])
  useEffect(() => {
    scrollTo(0, 0)
    if (view !== 'lesson') document.title = view ? 'Code Doge' : 'Code Doge: learn Python and DSA by watching code run'
    if (view && !['about', 'privacy', 'credits', 'account', 'profile', 'shop', 'friends', 'friend', 'add', 'challenge', 'certificate'].includes(view)) warmUp()
  }, [view, id, step, phase])
  const tab = (to: string, label: string) => <a href={`#/${to}`} aria-current={(PARENT[view] ?? view) === to ? 'page' : undefined}>{label}</a>
  return (
    <>
      <header className={view === 'lesson' && id ? 'bar in-lesson' : 'bar'}>
        <a className="brand" href="#/"><img src="/icon.svg" alt="" width="38" height="36" />Code Doge</a>
        <nav aria-label="Main">{tab('', 'My path')}{tab('play', 'Playground')}{tab('practice', 'Practice')}{tab('revise', 'Revise')}</nav>
        {feedbackOn && <button className="plain" onClick={openFeedback}>Feedback</button>}
        <button className="plain" onClick={() => update({ sound: !sound })}>{sound ? 'Mute' : 'Unmute'}</button>
        <button className="plain look" aria-label={dark ? 'Light mode' : 'Dark mode'} onClick={() => setLook(dark ? 'light' : 'dark')}>
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">{dark
            ? <><circle cx="12" cy="12" r="4.5" /><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" /></>
            : <path d="M20.5 14.2A8.8 8.8 0 0 1 9.8 3.5a8.8 8.8 0 1 0 10.7 10.7z" />}</svg>
          <span>{dark ? 'Light' : 'Dark'}<span className="roomy"> mode</span></span>
        </button>
        <a className="to-shop" href="#/shop" aria-label={`${coins(p)} Doge coins. Open the shop`}><Coin />{coins(p)}</a>
        <a className="to-account" href="#/profile" aria-current={PARENT[view] === 'profile' || view === 'profile' ? 'page' : undefined}>Profile{asking.length > 0 && <span className="asks">{asking.length}<span className="sr"> friend {asking.length === 1 ? 'request' : 'requests'}</span></span>}</a>
      </header>
      {saveFailed && <p className="problem" role="alert">Your progress is not being saved, because this browser's storage is full or blocked. Download a backup from the Revise page.</p>}
      {view === 'lesson' && id ? <LessonView key={id} id={id} step={step} phase={phase} /> : view === 'play' ? <Playground /> : view === 'practice' ? <Practice id={id} /> : view === 'revise' ? <Revise />
        : view === 'shared' ? <Shared key={id} id={id} /> : view === 'daily' ? <Daily /> : view === 'bugs' ? <Bugs id={id} />
        : view === 'start' ? <Start /> : view === 'race' ? <Race /> : view === 'exam' ? <Exam /> : view === 'challenge' ? <Challenge key={id} payload={id} /> : view === 'certificate' && id ? <Certificate key={id} id={id} /> : view === 'about' ? <About /> : view === 'privacy' ? <Privacy /> : view === 'credits' ? <Credits /> : view === 'account' ? <Account /> : view === 'profile' ? <Profile /> : view === 'shop' ? <Shop />
        : view === 'friends' ? <Friends /> : view === 'add' ? <Friends key={id} code={id} /> : view === 'friend' ? <FriendPage key={id} id={id} /> : <Home />}
      <Cheer />
      <Welcome />
      {feedbackOn && <Feedback />}
      <AddHome />
      <footer>
        <nav aria-label="About this site"><a href="#/about">What is Code Doge?</a><a href="/learn">Read the lessons</a><a href="#/privacy">Privacy</a><a href="#/credits">Credits</a>{feedbackOn && <button className="as-link" onClick={openFeedback}>Give feedback</button>}{canAdd && <AddHomeButton className="as-link" />}</nav>
        <p>Code Doge is free and open source with MIT licence.</p>
        <p className="maker">Made by Ayush. Follow along on <a href={GITHUB}>GitHub</a>{LINKEDIN && <> and <a href={LINKEDIN}>LinkedIn</a></>}.</p>
      </footer>
    </>
  )
}

applyFreezes()
document.addEventListener('visibilitychange', () => { if (!document.hidden) applyFreezes() })
keepInSync()
countVisits()
stayFresh()
createRoot(document.getElementById('root')!).render(<StrictMode><Broken><App /></Broken></StrictMode>)

/** The loading screen goes when the lessons have arrived, but always stays long enough to be seen. */
const SPLASH = 2000
const drawn = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now()
const seen = new Promise((done) => setTimeout(done, Math.max(0, drawn + SPLASH - performance.now())))
Promise.all([loadStages().catch(() => {}), seen]).then(() => {
  const splash = document.getElementById('splash')
  splash?.classList.add('gone')
  setTimeout(() => { splash?.remove(); fetchEditor(); countOnline(); dispatchEvent(new Event('splash-gone')) }, 350)
})
