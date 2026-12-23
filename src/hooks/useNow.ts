import { useEffect, useState } from 'react'

/** The current time in ms, updated every minute so past hours and days disappear by themselves. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return now
}
