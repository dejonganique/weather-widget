import type { Ref } from 'react'
import type { Forecast } from '../../shared/contract.ts'
import { formatDate, formatTime } from '../lib/format.ts'
import { Button } from './ui/Button.tsx'

type WidgetHeaderProps = {
  /** E.g. "in Nieuwegein" */
  place: string
  /** Undefined while loading or after an error */
  forecast: Forecast | undefined
  headingId: string
  headingRef: Ref<HTMLHeadingElement>
  onUseLocation: () => void
}

export function WidgetHeader({
  place,
  forecast,
  headingId,
  headingRef,
  onUseLocation,
}: WidgetHeaderProps) {
  return (
    <header className="widget-header">
      <div>
        <h2 id={headingId} ref={headingRef} tabIndex={-1} className="widget-header__heading">
          Weer {place}
        </h2>
        {forecast && (
          <p className="widget-header__updated-at">
            Bijgewerkt: {formatDate(forecast.fetchedAt, forecast.timezone)},{' '}
            {formatTime(forecast.fetchedAt, forecast.timezone)}
          </p>
        )}
      </div>
      <Button onClick={onUseLocation}>Gebruik mijn locatie</Button>
    </header>
  )
}
