import { DogeHead } from '../components/Doge'

/** Shows only if loading takes longer than a blink. */
export const Loading = ({ failed }: { failed?: boolean }) => (
  <main className="page">{failed ? <p role="alert">This page could not be loaded. Check your connection, then <a href="#/" onClick={() => location.reload()}>reload</a>.</p> : <div className="waiting" role="status"><DogeHead /><p className="quiet">Loading</p></div>}</main>
)
