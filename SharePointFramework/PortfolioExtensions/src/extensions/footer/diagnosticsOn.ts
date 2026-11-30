import { getTelemetryGate } from 'pp365-shared-library/lib/telemetry'
import { TELEMETRY_DIAGNOSTICS_LEVEL } from 'pp365-shared-library/lib/telemetry/contract'

/**
 * Whether the hub sends diagnostic reports (level 4 of usage statistics), as the gate answers
 * now: the footer then shows its site administrators that diagnostics are on. Off while the gate
 * is pending, and always while level 4 is off in the release.
 */
export function isDiagnosticsOn(): boolean {
  return getTelemetryGate().level >= TELEMETRY_DIAGNOSTICS_LEVEL
}
