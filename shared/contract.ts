/** Provider-independent weather condition; 'unknown' covers anything we cannot map. */
export type Condition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'thunderstorm'
  | 'snow'
  | 'unknown'

/** The place a forecast applies to, with an optional display name. */
export type Location = {
  name?: string
  lat: number
  lon: number
}

/** The weather at the location right now. */
export type CurrentWeather = {
  /** ISO 8601 */
  time: string
  /** °C */
  temperature: number
  /** °C */
  feelsLike: number
  condition: Condition
  description?: string
  isDay: boolean
  /** m/s */
  windSpeed: number
  /** % (0–100) */
  humidity: number
}

/** The expected weather for a single hour. */
export type HourlyForecast = {
  /** ISO 8601 */
  time: string
  /** °C */
  temperature: number
  condition: Condition
  description?: string
  isDay: boolean
  /** 0–1; null when the provider gives no value */
  precipitationProbability: number | null
}

/** The expected weather summarised over one calendar day. */
export type DailyForecast = {
  /** YYYY-MM-DD */
  date: string
  /** °C */
  temperatureMin: number
  /** °C */
  temperatureMax: number
  condition: Condition
  description?: string
  /** 0–1; null when the provider gives no value */
  precipitationProbability: number | null
}

/** The complete forecast our API returns to the client. */
export type Forecast = {
  location: Location
    /** IANA time zone of the location, e.g. "Europe/Amsterdam"; used to format times */
  timezone: string
  current: CurrentWeather
  /** 48 hours */
  hourly: HourlyForecast[]
  /** 14 days */
  daily: DailyForecast[]
  /** ISO 8601 moment the data was retrieved from the provider */
  fetchedAt: string
}

/** The body our API returns when a request fails. */
export type ApiError = {
  error: {
    code: string
    message: string
  }
}
