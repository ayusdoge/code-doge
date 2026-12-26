import { useState, type FormEvent } from 'react'
import { CodeRunner } from '../components/CodeRunner'
import { clearCode, setCode, useProgress } from '../store'

const FIRST = `def bubble_sort(nums):
    for end in range(len(nums) - 1, 0, -1):
        for i in range(end):
            if nums[i] > nums[i + 1]:
                nums[i], nums[i + 1] = nums[i + 1], nums[i]
    return nums

print(bubble_sort([5, 2, 4, 1]))`
const MAIN = 'playground', VIZ = { nums: { as: 'bars' as const, pointers: ['i', 'end'] } }
const nameOf = (id: string) => `${id === MAIN ? 'main' : id.slice(MAIN.length + 1)}.py`

/** One file. What it held when it was opened is what "Undo my changes" goes back to. */
function File({ id, tabs }: { id: string; tabs: React.ReactNode }) {
  const stored = useProgress().code[id]
  const [opened] = useState(stored ?? '')
  const main = id === MAIN
  return <CodeRunner id={id} code={main ? FIRST : opened} draft={main ? undefined : [stored, (v) => setCode(id, v ?? opened)]} label={`Code in ${nameOf(id)}`} minHeight="18rem" viz={main ? VIZ : undefined} tabs={tabs} />
}

export function Playground() {
  const { code } = useProgress()
  const files = [MAIN, ...Object.keys(code).filter((id) => id.startsWith(`${MAIN}/`)).sort()]
  const [picked, setPicked] = useState(MAIN)
  const [naming, setNaming] = useState<string | null>(null)
  const [problem, setProblem] = useState('')
  const [sure, setSure] = useState(false)
  const open = files.includes(picked) ? picked : MAIN
  const go = (id: string) => { setPicked(id); setSure(false); setNaming(null) }

  function add(e: FormEvent) {
    e.preventDefault()
    const name = naming!.trim().replace(/\.py$/i, '').replace(/[\s-]+/g, '_')
    if (!/^[A-Za-z_]\w{0,23}$/.test(name)) return setProblem('Use up to 24 letters, numbers and _, and start with a letter.')
    const id = `${MAIN}/${name}`
    if (name === 'main' || files.includes(id)) return setProblem(`There is already a ${name}.py.`)
    setCode(id, ''); go(id)
  }

  const tabs = <>
    {files.map((id) => <button key={id} type="button" aria-pressed={id === open} onClick={() => go(id)}>{nameOf(id)}</button>)}
    <button type="button" aria-label="New file" title="New file" onClick={() => { setNaming(''); setProblem('') }}>+</button>
  </>
  return (
    <main className="page wide">
      <h1>Playground</h1>
      <p className="tip">Write any Python you like and press Run. Start typing and Doge's editor suggests the rest: press Tab to take it. Press Watch it move to walk through your code line by line.</p>
      {naming !== null && (
        <form className="new-file" onSubmit={add}>
          <label>Name of the new file<input autoFocus value={naming} placeholder="my_idea.py" maxLength={40} onChange={(e) => { setNaming(e.target.value); setProblem('') }} autoCapitalize="none" spellCheck={false} /></label>
          <button className="primary">Create</button><button type="button" onClick={() => setNaming(null)}>Cancel</button>
          <p role="status">{problem || 'Each file is its own little program.'}</p>
        </form>
      )}
      <File key={open} id={open} tabs={tabs} />
      {open !== MAIN && (sure
        ? <p className="controls"><button className="danger" onClick={() => { clearCode(open); go(MAIN) }}>Yes, delete {nameOf(open)}</button><button onClick={() => setSure(false)}>Keep it</button></p>
        : <button className="plain" onClick={() => setSure(true)}>Delete {nameOf(open)}</button>)}
    </main>
  )
}
