import '@fontsource-variable/anek-latin/wdth.css'
import '@fontsource-variable/atkinson-hyperlegible-mono'
import '@fontsource-variable/atkinson-hyperlegible-next'
import { StrictMode, useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { accountsOn, keepInSync, useSignedIn } from './account'
import { Broken } from './components/Broken'
import { warmUp } from './python/client'
import { update, useProgress, useSaveFailed } from './store'
import './styles.css'
import { About } from './views/About'
import { Account } from './views/Account'
import { Bugs } from './views/Bugs'
import { Daily } from './views/Daily'
import { Exam } from './views/Exam'
import { Home } from './views/Home'
import { LessonView } from './views/LessonView'
import { Playground } from './views/Playground'
import { Privacy } from './views/Privacy'
import { Practice } from './views/Practice'
import { Race } from './views/Race'
import { Revise } from './views/Revise'
import { Shared } from './views/Shared'
import { Start } from './views/Start'

const useRoute = () => useSyncExternalStore(
  (f) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) },
  () => location.hash.replace(/^#\/?/, ''),
)

/** Views that are not tabs light up the tab they belong to. */
const PARENT: Record<string, string> = { lesson: '', start: '', shared: 'play', daily: 'practice', bugs: 'practice', race: 'practice', exam: 'practice' }

function App() {
  const [view, id, step] = useRoute().split('/')
  const { theme, sound } = useProgress()
  const saveFailed = useSaveFailed()
  const signedIn = useSignedIn()
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => {
    scrollTo(0, 0)
    if (view !== 'lesson') document.title = view ? 'Code Doge' : 'Code Doge: learn Python and DSA by watching code run'
    if (view && !['about', 'privacy', 'account'].includes(view)) warmUp()
  }, [view, id, step])
  const tab = (to: string, label: string) => <a href={`#/${to}`} aria-current={(PARENT[view] ?? view) === to ? 'page' : undefined}>{label}</a>
  return (
    <>
      <header className="bar">
        <a className="brand" href="#/"><img src="/icon.svg" alt="" width="38" height="36" />Code Doge</a>
        <nav aria-label="Main">{tab('', 'My path')}{tab('play', 'Playground')}{tab('practice', 'Practice')}{tab('revise', 'Revise')}</nav>
        <button className="plain" onClick={() => update({ sound: !sound })}>{sound ? 'Mute' : 'Unmute'}</button>
        <button className="plain" onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? 'Light' : 'Dark'}<span className="roomy"> mode</span></button>
        {accountsOn && <a className="to-account" href="#/account" aria-current={view === 'account' ? 'page' : undefined}>{signedIn ? 'Account' : 'Sign in'}</a>}
      </header>
      {saveFailed && <p className="problem" role="alert">Your progress is not being saved, because this browser's storage is full or blocked. Download a backup from the Revise page.</p>}
      {view === 'lesson' && id ? <LessonView key={id} id={id} step={step} /> : view === 'play' ? <Playground /> : view === 'practice' ? <Practice id={id} /> : view === 'revise' ? <Revise />
        : view === 'shared' ? <Shared key={id} id={id} /> : view === 'daily' ? <Daily /> : view === 'bugs' ? <Bugs id={id} />
        : view === 'start' ? <Start /> : view === 'race' ? <Race /> : view === 'exam' ? <Exam /> : view === 'about' ? <About /> : view === 'privacy' ? <Privacy /> : view === 'account' ? <Account /> : <Home />}
      <footer>
        <nav aria-label="About this site"><a href="#/about">What is Code Doge?</a><a href="#/privacy">Privacy</a></nav>
        <p>Code Doge is free. Practice problems: <a href="https://github.com/google-research/google-research/tree/master/mbpp">MBPP</a>, Google Research, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reformatted. Python by <a href="https://pyodide.org">Pyodide</a>. Doge's voice and sounds: <a href="https://elevenlabs.io">elevenlabs.io</a>.</p>
      </footer>
    </>
  )
}

keepInSync()
createRoot(document.getElementById('root')!).render(<StrictMode><Broken><App /></Broken></StrictMode>)
