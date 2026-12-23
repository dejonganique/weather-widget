import { Fragment } from 'react'
import type { DailyForecast as Day } from '../../shared/contract.ts'
import { getConditionDisplay } from '../lib/conditions.ts'
import { getUpcomingDays } from '../lib/forecast.ts'
import { formatDayLabel, formatProbability, formatTemperature, toDateKey } from '../lib/format.ts'
import { Icon } from './ui/Icon.tsx'

/** Forecasts further ahead than this are noticeably less accurate. */
const RELIABLE_DAYS = 7

type DailyForecastProps = {
  forecast: Day[]
  days: 3 | 14
  timezone: string
  /** Current time in ms */
  now: number
}

export function DailyForecast({ forecast, days, timezone, now }: DailyForecastProps) {
  const today = toDateKey(now, timezone)
  const upcoming = getUpcomingDays(forecast, today).slice(0, days)

  return (
    <ol className="daily-forecast">
      {upcoming.map((day, index) => (
        <Fragment key={day.date}>
          {index === RELIABLE_DAYS && (
            <li className="daily-forecast__note">
              Vanaf dag 8 is de verwachting minder betrouwbaar.
            </li>
          )}
          <DayItem day={day} today={today} />
        </Fragment>
      ))}
    </ol>
  )
}

function DayItem({ day, today }: { day: Day; today: string }) {
  const { label, icon } = getConditionDisplay(day)
  const date = formatDayLabel(day.date, today)
  const max = formatTemperature(day.temperatureMax)
  const min = formatTemperature(day.temperatureMin)
  const precipitation = formatProbability(day.precipitationProbability)

  return (
    <li className="daily-forecast__day">
      {/* One sentence for screen readers, instead of a separate stop for every value */}
      <span className="daily-forecast__spoken">
        {`${date}: ${label.toLowerCase()}, maximaal ${max}, minimaal ${min}, kans op neerslag: ${precipitation.accessibleText}`}
      </span>
      <time aria-hidden="true" dateTime={day.date} className="daily-forecast__date">
        {date}
      </time>
      <Icon src={icon} className="daily-forecast__icon" />
      <span aria-hidden="true" className="daily-forecast__condition">
        {label}
      </span>
      <span aria-hidden="true" className="daily-forecast__precipitation">
        {precipitation.text} neerslag
      </span>
      <span aria-hidden="true" className="daily-forecast__temperatures">
        <strong className="daily-forecast__temperature-max">{max}</strong> / {min}
      </span>
    </li>
  )
}
