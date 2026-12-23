import type { HourlyForecast as Hour } from '../../shared/contract.ts'
import { getConditionDisplay } from '../lib/conditions.ts'
import { getUpcomingHours, groupHoursByDate } from '../lib/forecast.ts'
import { formatDayLabel, formatTemperature, formatTime, toDateKey } from '../lib/format.ts'
import { PrecipitationProbability } from './PrecipitationProbability.tsx'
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

  return (
    <li className={`hourly-forecast__hour ${isCurrent ? 'hourly-forecast__hour--current' : ''}`}>
      <time dateTime={hour.time}>{isCurrent ? 'Nu' : formatTime(hour.time, timezone)}</time>
      <Icon src={icon} />
      <span className="hourly-forecast__temperature">{formatTemperature(hour.temperature)}</span>
      <span className="hourly-forecast__condition">{label}</span>
      <span>
        <PrecipitationProbability probability={hour.precipitationProbability} />
      </span>
    </li>
  )
}
