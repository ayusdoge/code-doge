import type { RunResult, Test, TestResult, TraceResult } from '../types'

/** One Python worker for the whole app. Stopping means killing it, since Python cannot be interrupted mid-loop. */
type Job = { resolve: (r: any) => void; reject: (e: Error) => void; onOutput?: (t: string) => void; limit?: number; timer?: number }

let worker: Worker | undefined
let isReady = false
let job: Job | undefined

function spawn() {
  isReady = false
  const w = (worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }))
  w.onmessage = ({ data }) => {
    if (w !== worker) return
    if (data.type === 'ready') { isReady = true; startClock() }
    else if (data.type === 'output') job?.onOutput?.(data.text)
    else if (data.type === 'done') settle((j) => j.resolve(data.result))
    else kill(data.type === 'failed' ? 'Python could not load. Check your connection and reload the page.' : 'Python crashed on this code, so it was restarted. Deep recursion can cause this.')
  }
  w.onerror = () => { if (w === worker) kill('Python could not start. Reload the page to try again.') }
}

function settle(how: (j: Job) => void) {
  const j = job
  job = undefined
  if (j) { clearTimeout(j.timer); how(j) }
}

function startClock() {
  if (job?.limit) {
    const { limit } = job
    job.timer = window.setTimeout(() => stop(`Stopped after ${limit / 1000} seconds. Look for a loop that never ends, or for a faster method.`), limit)
  }
}

function kill(reason: string) {
  worker?.terminate()
  worker = undefined
  settle((j) => j.reject(new Error(reason)))
}

export function warmUp() { if (!worker) spawn() }

export function stop(reason = 'Stopped.') {
  if (!job) return
  kill(reason)
  spawn()
}

/** Shared code could tamper with the worker, so the next page gets a new one. */
export const discard = () => kill('Stopped.')

function send<T>(message: object, opts: Pick<Job, 'onOutput' | 'limit'> = {}): Promise<T> {
  stop('Stopped because you started something else.')
  warmUp()
  return new Promise((resolve, reject) => {
    job = { resolve, reject, ...opts }
    worker!.postMessage(message)
    if (isReady) startClock()
  })
}

export const run = (code: string, stdin: string, onOutput: (t: string) => void) => send<RunResult>({ op: 'run', code, stdin }, { onOutput })
export const check = (code: string, support: string | undefined, tests: Test[]) => send<TestResult[]>({ op: 'check', code, support, tests }, { limit: 10_000 })
export const trace = (code: string, stdin = '', support = '') => send<TraceResult>({ op: 'trace', code, stdin, support }, { limit: 20_000 })
export const pythonReady = () => isReady
