import { PositioningVirtualElement } from '@fluentui/react-components'
import { useMemo, useState } from 'react'

/**
 * The button's element, and a stand-in for it that the tooltip is placed against. Placed against
 * the button, in a cell that clips its content, Fluent hid the tooltip as escaped from it, and the
 * name never showed (as the person cells' tooltips, `UserColumn`).
 */
export function useCompleteSetupButton() {
  const [button, setButton] = useState<HTMLElement | null>(null)
  const tooltipTarget = useMemo<PositioningVirtualElement | undefined>(
    () => (button ? { getBoundingClientRect: () => button.getBoundingClientRect() } : undefined),
    [button]
  )
  return { setButton, tooltipTarget }
}
