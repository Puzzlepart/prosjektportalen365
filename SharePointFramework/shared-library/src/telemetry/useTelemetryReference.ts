import { useEffect, useState } from 'react'
import { telemetryReferenceOf } from './track'

/**
 * The reference code of the report made for an error (level 4), for the component that shows the
 * error, and `undefined` when the error is in no report. It is read once the component is on the
 * page: an error boundary counts the error after its fallback has rendered, and before the
 * fallback's effects run.
 *
 * @param error The error the component shows
 */
export function useTelemetryReference(error: unknown): string | undefined {
  const [reference, setReference] = useState<string | undefined>(undefined)
  useEffect(() => {
    setReference(telemetryReferenceOf(error))
  }, [error])
  return reference
}
