import type { Forecast } from '../../shared/contract.ts'
import { DailyForecast } from './DailyForecast.tsx'
import { HourlyForecast } from './HourlyForecast.tsx'
import { Tabs } from './ui/Tabs.tsx'

type ForecastTabsProps = {
  forecast: Forecast
  /** Current time in ms */
  now: number
}

export function ForecastTabs({ forecast, now }: ForecastTabsProps) {
  const { hourly, daily, timezone } = forecast

  return (
    <Tabs
      label="Verwachting"
      tabs={[
        {
          label: 'Per uur',
          content: <HourlyForecast forecast={hourly} timezone={timezone} now={now} />,
          hasFocusableContent: true,
        },
        {
          label: '3 dagen',
          content: <DailyForecast forecast={daily} days={3} timezone={timezone} now={now} />,
        },
        {
          label: '14 dagen',
          content: <DailyForecast forecast={daily} days={14} timezone={timezone} now={now} />,
        },
      ]}
    />
  )
}
