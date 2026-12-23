import { Button } from './ui/Button.tsx'

/** Dutch message per ApiError code */
const MESSAGES: Record<string, string> = {
  INVALID_COORDINATES: 'Voor deze locatie kunnen we geen weer ophalen.',
  RATE_LIMITED: 'De weerdienst is erg druk. Probeer het over een paar minuten opnieuw.',
  UPSTREAM_TIMEOUT: 'De weerdienst reageert niet op tijd. Probeer het opnieuw.',
  UPSTREAM_AUTH: 'De weerdienst is op dit moment niet beschikbaar.',
  UPSTREAM_ERROR: 'De weerdienst is op dit moment niet beschikbaar.',
}

const DEFAULT_MESSAGE =
  'Het weer kon niet worden geladen. Controleer je internetverbinding en probeer het opnieuw.'

type ErrorMessageProps = {
  code: string
  onRetry: () => void
}

export function ErrorMessage({ code, onRetry }: ErrorMessageProps) {
  return (
    <div className="error-message">
      <p role="alert">{MESSAGES[code] ?? DEFAULT_MESSAGE}</p>
      <Button onClick={onRetry}>Opnieuw proberen</Button>
    </div>
  )
}
