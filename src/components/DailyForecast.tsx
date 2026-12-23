import { Fragment } from 'react'
import type { DailyForecast as Day } from '../../shared/contract.ts'
import { getConditionDisplay } from '../lib/conditions.ts'
import { getUpcomingDays } from '../lib/forecast.ts'
import { formatDayLabel, formatTemperature, toDateKey } from '../lib/format.ts'
import { PrecipitationProbability } from './PrecipitationProbability.tsx'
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

  return (
    <li className="daily-forecast__day">
      <time dateTime={day.date} className="daily-forecast__date">
        {formatDayLabel(day.date, today)}
      </time>
      <Icon src={icon} className="daily-forecast__icon" />
      <span className="daily-forecast__condition">{label}</span>
      <span className="daily-forecast__precipitation">
        <PrecipitationProbability probability={day.precipitationProbability} suffix=" neerslag" />
      </span>
      <span className="daily-forecast__temperatures">
        <span className="visually-hidden">Maximaal </span>
        <strong className="daily-forecast__temperature-max">
          {formatTemperature(day.temperatureMax)}
        </strong>
        <span aria-hidden="true"> / </span>
        <span className="visually-hidden">, minimaal </span>
        {formatTemperature(day.temperatureMin)}
      </span>
    </li>
  )
}
