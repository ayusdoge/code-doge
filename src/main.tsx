import '@fontsource-variable/anek-latin/wdth.css'
import '@fontsource-variable/atkinson-hyperlegible-mono'
import '@fontsource-variable/atkinson-hyperlegible-next'
import { StrictMode, useEffect, useSyncExternalStore } from 'react'
import { createRoot } from 'react-dom/client'
import { warmUp } from './python/client'
import { update, useProgress, useSaveFailed } from './store'
import './styles.css'
import { Bugs } from './views/Bugs'
import { Daily } from './views/Daily'
import { Exam } from './views/Exam'
import { Home } from './views/Home'
import { LessonView } from './views/LessonView'
import { Playground } from './views/Playground'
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
  const { theme } = useProgress()
  const saveFailed = useSaveFailed()
  useEffect(() => { document.documentElement.dataset.theme = theme }, [theme])
  useEffect(() => {
    scrollTo(0, 0)
    if (view !== 'lesson') document.title = 'DryRun'
    if (view) warmUp()
  }, [view, id, step])
  const tab = (to: string, label: string) => <a href={`#/${to}`} aria-current={(PARENT[view] ?? view) === to ? 'page' : undefined}>{label}</a>
  return (
    <>
      <header className="bar">
        <a className="brand" href="#/"><img src="/icon.svg" alt="" width="30" height="30" />DryRun</a>
        <nav aria-label="Main">{tab('', 'My path')}{tab('play', 'Playground')}{tab('practice', 'Practice')}{tab('revise', 'Revise')}</nav>
        <button className="plain" onClick={() => update({ theme: theme === 'dark' ? 'light' : 'dark' })}>{theme === 'dark' ? 'Light' : 'Dark'} mode</button>
      </header>
      {saveFailed && <p className="problem" role="alert">Your progress is not being saved, because this browser's storage is full or blocked. Download a backup from the Revise page.</p>}
      {view === 'lesson' && id ? <LessonView key={id} id={id} step={step} /> : view === 'play' ? <Playground /> : view === 'practice' ? <Practice id={id} /> : view === 'revise' ? <Revise />
        : view === 'shared' ? <Shared key={id} id={id} /> : view === 'daily' ? <Daily /> : view === 'bugs' ? <Bugs id={id} />
        : view === 'start' ? <Start /> : view === 'race' ? <Race /> : view === 'exam' ? <Exam /> : <Home />}
      <footer>DryRun is free. Practice problems: <a href="https://github.com/google-research/google-research/tree/master/mbpp">MBPP</a>, Google Research, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, reformatted. Python by <a href="https://pyodide.org">Pyodide</a>.</footer>
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
