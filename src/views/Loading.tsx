export const Loading = ({ failed }: { failed?: boolean }) => (
  <main className="page">{failed ? <p role="alert">This page could not be loaded. Check your connection, then <a href="#/" onClick={() => location.reload()}>reload</a>.</p> : <p className="quiet">Loading…</p>}</main>
)
