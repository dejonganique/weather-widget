import type { HourlyForecast as Hour } from '../../shared/contract.ts'
import { getConditionDisplay } from '../lib/conditions.ts'
import { getUpcomingHours, groupHoursByDate } from '../lib/forecast.ts'
import {
  formatDayLabel,
  formatProbability,
  formatTemperature,
  formatTime,
  toDateKey,
} from '../lib/format.ts'
import { Icon } from './ui/Icon.tsx'

type HourlyForecastProps = {
  forecast: Hour[]
  timezone: string
  /** Current time in ms */
  now: number
}

export function HourlyForecast({ forecast, timezone, now }: HourlyForecastProps) {
  const today = toDateKey(now, timezone)
  const days = groupHoursByDate(getUpcomingHours(forecast, now), timezone)

  return (
    <div className="hourly-forecast">
      <div
        className="hourly-forecast__scroll-area"
        role="region"
        aria-label="Verwachting per uur"
        // Needs focus, so keyboard users can scroll it with the arrow keys
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
      >
        {[...days].map(([date, hours]) => (
          <div key={date}>
            <h3 className="hourly-forecast__day-heading">{formatDayLabel(date, today)}</h3>
            <ol className="hourly-forecast__hours">
              {hours.map((hour) => (
                <HourItem key={hour.time} hour={hour} timezone={timezone} now={now} />
              ))}
            </ol>
          </div>
        ))}
      </div>
      <p className="hourly-forecast__note">
        Percentage: kans op neerslag. Scroll opzij voor meer uren.
      </p>
    </div>
  )
}

function HourItem({ hour, timezone, now }: { hour: Hour; timezone: string; now: number }) {
  const { label, icon } = getConditionDisplay(hour)
  const isCurrent = Date.parse(hour.time) <= now
  const time = isCurrent ? 'Nu' : formatTime(hour.time, timezone)
  const temperature = formatTemperature(hour.temperature)
  const precipitation = formatProbability(hour.precipitationProbability)

  return (
    <li className={`hourly-forecast__hour ${isCurrent ? 'hourly-forecast__hour--current' : ''}`}>
      {/* One sentence for screen readers, instead of a separate stop for every value */}
      <span className="hourly-forecast__spoken">
        {`${time}: ${temperature}, ${label.toLowerCase()}, kans op neerslag: ${precipitation.accessibleText}`}
      </span>
      <time aria-hidden="true" dateTime={hour.time}>
        {time}
      </time>
      <Icon src={icon} />
      <span aria-hidden="true" className="hourly-forecast__temperature">
        {temperature}
      </span>
      <span aria-hidden="true" className="hourly-forecast__condition">
        {label}
      </span>
      <span aria-hidden="true">{precipitation.text}</span>
    </li>
  )
}
