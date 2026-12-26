import { useEffect } from 'react'
import { lookOffline, offlineOn, saveOffline, useOffline } from '../offline'
import { AddHomeButton, useCanAdd } from './AddHome'

/** Puts the app on the home screen and all lessons on the device. */
export function KeepOffline() {
  const s = useOffline()
  const canAdd = useCanAdd()
  useEffect(() => { lookOffline() }, [])
  if (!offlineOn) return null
  const size = Math.max(1, Math.round(s.size / 1e6))
  return (
    <section>
      <h2>On your phone, without internet</h2>
      {canAdd && <p><AddHomeButton className="primary" /></p>}
      <div role="status">
        {s.files === 'saved' ? <p>Every lesson and Python itself are saved on this device. You can learn without internet.</p>
          : s.files === 'saving' ? <p>Saving everything: {Math.round(s.part * 100)}%. Keep this page open.</p>
          : s.files === 'failed' ? <p>Not everything could be saved. Check your connection and the free space on this device, then try again. What was saved stays.</p>
          : <p>Save all lessons on this device and learn on the bus or when your data runs out.{s.size > 0 && ` It is about ${size} MB, so Wi-Fi is best.`}</p>}
      </div>
      {s.files === 'saving' ? <progress max={1} value={s.part} aria-label="Saving for offline" /> : s.files !== 'saved' && s.files !== 'unknown' && <button onClick={saveOffline}>{s.files === 'failed' ? 'Try again' : 'Save for offline'}</button>}
    </section>
  )
}
