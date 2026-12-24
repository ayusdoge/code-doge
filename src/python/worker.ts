import { loadPyodide } from 'pyodide'
import harness from './harness.py?raw'

const ready = (async () => {
  const py = await loadPyodide({ indexURL: new URL('/pyodide/', self.location.origin).href })
  const mod = py.runPython('import types, sys; m = types.ModuleType("harness"); sys.modules["harness"] = m; m')
  py.runPython(harness, { globals: mod.__dict__ })
  // Python can reach JavaScript through `import js`. Shared code comes from strangers, so take the network and storage away.
  for (const name of ['fetch', 'XMLHttpRequest', 'WebSocket', 'WebTransport', 'EventSource', 'Worker', 'BroadcastChannel', 'importScripts', 'indexedDB', 'caches'])
    for (let o = self; o; o = Object.getPrototypeOf(o)) if (o === self || Object.hasOwn(o, name)) Object.defineProperty(o, name, { value: undefined, writable: false, configurable: false })
  return mod
})()

ready.then(
  () => postMessage({ type: 'ready' }),
  (e) => postMessage({ type: 'failed', message: String(e) }),
)

onmessage = async ({ data }) => {
  const h = await ready
  try {
    const json =
      data.op === 'run' ? h.run(data.code, data.stdin ?? '', (text: string) => postMessage({ type: 'output', text }))
      : data.op === 'check' ? h.check(data.code, data.support ?? '', JSON.stringify(data.tests))
      : h.trace(data.code, data.stdin ?? '', data.support ?? '')
    postMessage({ type: 'done', result: JSON.parse(json) })
  } catch (e) {
    postMessage({ type: 'crashed', message: String(e) })
  }
}
