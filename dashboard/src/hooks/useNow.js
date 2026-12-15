import { useEffect, useState } from 'react'

// Render ulang tiap detik supaya teks "x detik lalu" ikut berjalan.
export function useNow() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  return now
}
