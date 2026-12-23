/** Only visual; WeatherWidget announces the loading state to screen readers. */
export function LoadingSkeleton() {
  return (
    <div aria-busy="true" className="loading-skeleton">
      <div className="loading-skeleton__current" />
      <div className="loading-skeleton__tabs" />
      <div className="loading-skeleton__forecast" />
    </div>
  )
}
