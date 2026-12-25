import { Component, type ReactNode } from 'react'

/** Without this, one bug in a page would leave the learner with a blank screen. */
export class Broken extends Component<{ children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  render() {
    if (!this.state.broken) return this.props.children
    return (
      <main className="page">
        <h1>This page stopped working</h1>
        <p className="tip">The problem is in Code Doge, not in your code. Your saved progress is still in this browser.</p>
        <a className="button primary big" href="#/" onClick={() => setTimeout(() => location.reload())}>Go back to my path</a>
      </main>
    )
  }
}
