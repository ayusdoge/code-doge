import { useEffect, useState } from 'react'
import { CodeRunner } from '../components/CodeRunner'
import { Lambu } from '../components/Lambu'
import { useLoad } from '../content'
import { discard } from '../python/client'
import { decode } from '../share'
import { get, setCode } from '../store'
import { Loading } from './Loading'
import './Shared.css'

export function Shared({ id = '' }: { id?: string }) {
  const { data, failed } = useLoad(() => decode(id), id)
  const draft = useState<string>()
  useEffect(() => discard, [])
  if (failed) return (
    <main className="page">
      <h1>This link does not work</h1>
      <Lambu mood="oops" />
      <p className="tip">Part of it may be missing. Long links sometimes get cut off when they are pasted into a chat. Ask your friend to press Share again and send you the whole link.</p>
      <a className="button primary" href="#/play">Open the Playground</a>
    </main>
  )
  if (!data) return <Loading />

  const code = draft[0] ?? data.code
  function copy() {
    const mine = get().code.playground
    if (mine !== undefined && mine !== code && !confirm('Your Playground already has code you changed. Replace it with this code?')) return
    setCode('playground', code)
    location.hash = '#/play'
  }
  return (
    <main className="page wide">
      <h1>Shared code</h1>
      <p className="tip">Someone shared this code with you. Read it, then press Watch it move.</p>
      <CodeRunner id="shared" code={data.code} stdin={data.stdin} viz={data.viz} label="Shared code" draft={draft} />
      <section className="card shared-keep">
        <h2>Want to keep it?</h2>
        <p>Changes you make here are gone when you leave. Copy the code into your Playground to save it.{data.stdin && ' The input is not copied, so note it down if you need it.'}</p>
        <button onClick={copy}>Copy to my Playground</button>
      </section>
    </main>
  )
}
