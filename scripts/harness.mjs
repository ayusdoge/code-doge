import { readFileSync } from 'node:fs'
import { loadPyodide } from 'pyodide'

/** The same Python and the same harness the browser uses, for scripts and tests. */
export async function loadHarness() {
  const py = await loadPyodide()
  const mod = py.runPython('import types, sys; m = types.ModuleType("harness"); sys.modules["harness"] = m; m')
  py.runPython(readFileSync(new URL('../src/python/harness.py', import.meta.url), 'utf8'), { globals: mod.__dict__ })
  return {
    run: (code, stdin = '') => JSON.parse(mod.run(code, stdin)),
    check: (code, support, tests) => JSON.parse(mod.check(code, support ?? '', JSON.stringify(tests))),
    trace: (code, stdin = '', support = '') => JSON.parse(mod.trace(code, stdin, support)),
    splitAssert: (s) => JSON.parse(mod.split_assert(s)),
  }
}
