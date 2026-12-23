import type { Forecast } from '../../shared/contract.ts'
import windIcon from '../assets/icons/Wind.svg'
import { getConditionDisplay } from '../lib/conditions.ts'
import { formatTemperature, formatWindSpeed } from '../lib/format.ts'
import { Icon } from './ui/Icon.tsx'

export function CurrentWeather({ current }: { current: Forecast['current'] }) {
  const { label, icon } = getConditionDisplay(current)

  return (
    <div className="current-weather">
      <div className="current-weather__summary">
        <Icon src={icon} className="current-weather__icon" />
        <div>
          <p className="current-weather__temperature">{formatTemperature(current.temperature)}</p>
          <p className="current-weather__condition">{label}</p>
        </div>
      </div>

      <dl className="current-weather__details">
        <div>
          <dt className="current-weather__detail-label">Voelt als</dt>
          <dd className="current-weather__detail-value">{formatTemperature(current.feelsLike)}</dd>
        </div>
        <div>
          <dt className="current-weather__detail-label">Wind</dt>
          <dd className="current-weather__detail-value">
            <Icon src={windIcon} className="current-weather__wind-icon" />
            {formatWindSpeed(current.windSpeed)}
          </dd>
        </div>
        <div>
          <dt className="current-weather__detail-label">Vochtigheid</dt>
          <dd className="current-weather__detail-value">{Math.round(current.humidity)}%</dd>
        </div>
      </dl>
    </div>
  )
}
