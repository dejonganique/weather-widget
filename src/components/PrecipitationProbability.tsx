import { formatProbability } from '../lib/format.ts'

type PrecipitationProbabilityProps = {
  probability: number | null
  /** Visible text after the percentage */
  suffix?: string
}

/** Short visible text such as "70%", with the full meaning for screen readers. */
export function PrecipitationProbability({
  probability,
  suffix = '',
}: PrecipitationProbabilityProps) {
  const { text, accessibleText } = formatProbability(probability)

  return (
    <>
      <span aria-hidden="true">
        {text}
        {suffix}
      </span>
      <span className="visually-hidden">Kans op neerslag: {accessibleText}</span>
    </>
  )
}
