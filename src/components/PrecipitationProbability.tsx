import { formatProbability } from '../lib/format.ts'

/** Short visible text such as "70% neerslag", with the full meaning for screen readers. */
export function PrecipitationProbability({ probability }: { probability: number | null }) {
  const { text, accessibleText } = formatProbability(probability)

  return (
    <>
      <span aria-hidden="true">{text} neerslag</span>
      <span className="visually-hidden">Kans op neerslag: {accessibleText}</span>
    </>
  )
}
