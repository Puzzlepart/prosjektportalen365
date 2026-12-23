import { MenuProps, PositioningVirtualElement } from '@fluentui/react-components'
import { useMenuTriggerTooltip } from 'pp365-shared-library'
import { useMemo, useState } from 'react'

/**
 * The quick launch menu's open state, and the tooltip on its button, hidden while the menu is open,
 * where it took the first Escape and left the menu open (`useMenuTriggerTooltip`). The tooltip is
 * placed against a stand-in for the button: placed against the button, in the list view's cell,
 * which clips its content, Fluent hid it as escaped, and it never showed there.
 */
export function useProjectMenu() {
  const [open, setOpen] = useState(false)
  const [button, setButton] = useState<HTMLElement | null>(null)
  const onOpenChange: MenuProps['onOpenChange'] = (_, data) => setOpen(data.open)
  const tooltipTarget = useMemo<PositioningVirtualElement | undefined>(
    () => (button ? { getBoundingClientRect: () => button.getBoundingClientRect() } : undefined),
    [button]
  )
  const tooltip = { ...useMenuTriggerTooltip(open), positioning: { target: tooltipTarget } }
  return { open, onOpenChange, tooltip, setButton } as const
}
