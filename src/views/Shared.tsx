import './Shared.css'

export function Shared({ id }: { id?: string }) {
  return <main className="page"><h1>Shared code</h1>{id}</main>
}
