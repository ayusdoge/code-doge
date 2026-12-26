import { accountsOn, useSignedIn } from '../account'
import { Demo } from '../components/Demo'
import { OnlineNow } from '../components/OnlineNow'
import { Trail } from '../components/Trail'
import { loadStages, useLoad } from '../content'
import { useProgress } from '../store'
import { Loading } from './Loading'
import './About.css'

const STEPS = [
  ['Learn', 'Read one small idea at a time. When there is code, run it right there.'],
  ['Try it', 'Change a working program, run it, and watch each line do its job.'],
  ['Quiz', 'Answer quick questions, one at a time. A wrong answer costs nothing.'],
  ['Practise', 'Tap lines of code into order, then write your own, with hints.'],
]
const EXTRAS = [
  ['#/play', 'Playground', 'A real code editor that suggests as you type. Run any Python and watch it move, one line at a time.'],
  ['#/daily', 'Daily challenge', 'One small puzzle a day. It takes about five minutes.'],
  ['#/race', 'Race', 'Put two algorithms on the same numbers and see which needs less work.'],
  ['#/bugs', 'Fix the bug', 'Thirty short programs, each with one thing wrong.'],
  ['#/challenge', 'Challenge a friend', 'Send five questions in a link and see who gets more right.'],
]
const QUESTIONS = [
  ['I have never written code. Is this for me?', 'Yes. The first lesson explains what a program is, and every new word is explained when it first appears.'],
  ['What is DSA?', 'Data structures and algorithms: ways to store information and steps for solving problems with it. Colleges teach it, and coding interviews often ask about it. You start with plain Python and reach DSA at stage 4.'],
  ['Is it really free?', 'Yes. There is nothing to buy, and you do not need an account.'],
  ['Do I need to install Python?', 'No. Python runs inside this page. It downloads about 13 MB the first time you open a lesson, so use Wi-Fi if your data is limited.'],
  ['Can I use my phone?', 'Yes. Writing longer code is easier on a laptop, but reading, quizzes and small programs fit on a phone.'],
  ['Can I learn without internet?', 'Yes. Open your profile once while you are online and press Save for offline. It keeps every lesson and Python itself on your device.'],
  ['Can I learn in Hinglish?', 'Yes. Every lesson has a button to switch its explanation between English and Hinglish. Buttons, quizzes and exercises are in English.'],
  ['Where is my progress saved?', accountsOn ? 'In this browser, on this device. Sign in with Google if you want it on your other devices too, or to add friends.' : 'In this browser, on this device. You can download a backup from the Revise page and open it on another device.'],
]

/** The front page for people who have not started yet. Everyone else can reach it from the footer. */
export function About() {
  const { data: stages, failed } = useLoad(loadStages, 'stages')
  const p = useProgress()
  const signedIn = useSignedIn()
  if (!stages) return <Loading failed={failed} />
  const all = stages.flatMap((s) => s.lessons), first = all[0]
  const started = !!p.last || Object.keys(p.lessons).length > 0
  const start = started ? <a className="button primary big" href="#/">Go to my path</a> : <a className="button primary big" href={`#/lesson/${first.id}`}>Start my first lesson</a>
  const minutes = all.map((l) => l.minutes)
  return (
    <main className="home about">
      <section className="hero">
        <div>
          <h1>Learn to code by watching code move</h1>
          <p>Free Python and DSA lessons for complete beginners, in English and Hinglish. No sign-up needed, and nothing to install.</p>
          {start}
          {!started && <p><a href="#/start">I already know some Python</a></p>}
          {!started && accountsOn && !signedIn && <p>Learned here before? <a href="#/account">Sign in to get your progress</a></p>}
          <OnlineNow />
        </div>
        <Demo />
      </section>
      <section>
        <h2>What happens in a lesson</h2>
        <ol className="about-steps">
          {STEPS.map(([name, text], i) => <li key={name}><span className="square" aria-hidden>{i + 1}</span><h3>{name}</h3><p>{text}</p></li>)}
        </ol>
        <p>A lesson takes {Math.min(...minutes)} to {Math.max(...minutes)} minutes. You can stop anywhere and come back later.</p>
      </section>
      <section className="hero about-board">
        <div>
          <h2>{all.length} lessons on one trail</h2>
          <p>Every stone is a lesson, and Doge moves up one each time you finish. The first stone is your first program. By stone {all.length} you will have met sorting, trees, graphs and dynamic programming.</p>
        </div>
        <Trail stages={stages.slice(0, 1)} here={first.id} />
      </section>
      <section>
        <details className="about-all"><summary>See all {all.length} lessons</summary><Trail stages={stages} /></details>
        <h2>More ways to play</h2>
        <ul className="about-extras">{EXTRAS.map(([to, name, text]) => <li key={to}><a href={to}>{name}</a><p>{text}</p></li>)}</ul>
      </section>
      <section className="about-questions">
        <h2>Questions</h2>
        {QUESTIONS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
        {start}
      </section>
    </main>
  )
}
