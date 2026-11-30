import { TELEMETRY_SCRUB_RULES } from './contract'

/**
 * The most characters a scrub rule can add to the end of a cut text: its longest replacement, less
 * the groups it keeps of what it matched. A cut can end inside a query value or a placeholder, and
 * scrubbing the cut text again rewrites that end.
 */
const CUT_MARGIN = Math.max(
  ...TELEMETRY_SCRUB_RULES.map((rule) => rule.replacement.replace(/\$\d/g, '').length)
)

/** The contract's scrub rules applied in their order. */
function scrubAll(text: string): string {
  return TELEMETRY_SCRUB_RULES.reduce<string>(
    (value, rule) => value.replace(rule.pattern, rule.replacement),
    text
  )
}

/**
 * A text of a report as it may be sent (level 4): scrubbed by the contract's rules, in their
 * order, and cut to its length with «…» at the end. Assist scrubs it again before it stores it.
 * Scrubbing comes first, so that a cut never leaves part of a token behind for the rules to miss.
 * A cut text is scrubbed once more, with room left for what that adds: a cut inside a query value
 * or a placeholder would otherwise come out differently when Assist scrubs it.
 *
 * @param text The text
 * @param maxLength The most characters the contract allows for it
 */
export function scrubTelemetryText(text: string, maxLength: number): string {
  const scrubbed = scrubAll(text)
  if (scrubbed.length <= maxLength) return scrubbed
  return scrubAll(`${scrubbed.slice(0, Math.max(0, maxLength - 1 - CUT_MARGIN))}…`)
}
