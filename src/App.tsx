import { useEffect, useRef } from 'react'
import { WeatherWidget } from './components/WeatherWidget.tsx'
import { reportHeight } from './lib/embed.ts'
import { parseTheme } from './lib/theme.ts'

/** The page inside the iframe: only the widget. The demo host page is index.html. */
export function App() {
  const mainRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (mainRef.current) return reportHeight(mainRef.current)
  }, [])

  return (
    <main ref={mainRef} className="widget-page">
      <WeatherWidget theme={parseTheme(window.location.search)} />
    </main>
  )
}
