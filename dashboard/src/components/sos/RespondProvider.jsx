import { useState } from 'react'
import RespondDialog from './RespondDialog'
import { RespondContext } from './useRespond'

// Satu dialog tanggapan untuk seluruh tampilan penanggap (banner, panel SOS, tabel, detail).
export default function RespondProvider({ children }) {
  const [target, setTarget] = useState(null) // { event, mode }

  const value = {
    respond: (event) => setTarget({ event, mode: 'respond' }),
    resolve: (event) => setTarget({ event, mode: 'resolve' }),
  }

  return (
    <RespondContext.Provider value={value}>
      {children}
      <RespondDialog event={target?.event} mode={target?.mode} onClose={() => setTarget(null)} />
    </RespondContext.Provider>
  )
}
