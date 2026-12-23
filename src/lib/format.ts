const LOCALE = 'nl-NL'

/** 14:00 */
export function formatTime(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: timezone,
  }).format(new Date(iso))
}

/** woensdag 23 december */
export function formatDate(iso: string, timezone: string): string {
  return new Intl.DateTimeFormat(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: timezone,
  }).format(new Date(iso))
}

/** The calendar date in the given time zone as YYYY-MM-DD, so dates can be compared as text. */
export function toDateKey(time: string | number, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: timezone,
  }).formatToParts(new Date(time))
  const part = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  return `${part('year')}-${part('month')}-${part('day')}`
}

/** "Vandaag", "Morgen" or e.g. "Vrijdag 25 dec"; both arguments are YYYY-MM-DD. */
export function formatDayLabel(date: string, today: string): string {
  if (date === today) return 'Vandaag'

  // A date without a time is parsed as UTC, so calculate and format in UTC as well
  const tomorrow = new Date(today)
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
  if (date === toDateKey(tomorrow.getTime(), 'UTC')) return 'Morgen'

  return capitalize(
    new Intl.DateTimeFormat(LOCALE, {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC',
    }).format(new Date(date)),
  )
}

export function formatTemperature(celsius: number): string {
  // `|| 0` turns -0 into 0, so -0.4 does not become "-0°C"
  return `${Math.round(celsius) || 0}°C`
}

export function formatWindSpeed(metersPerSecond: number): string {
  return `${Math.round(metersPerSecond * 3.6)} km/u`
}

/** `text` is shown, `accessibleText` is for screen readers, which may skip a dash. */
export function formatProbability(probability: number | null): {
  text: string
  accessibleText: string
} {
  if (probability === null) return { text: '–', accessibleText: 'geen gegevens' }
  const text = `${Math.round(probability * 100)}%`
  return { text, accessibleText: text }
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
