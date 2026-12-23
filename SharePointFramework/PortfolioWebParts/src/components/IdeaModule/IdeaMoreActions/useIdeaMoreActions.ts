import { MenuProps, useRestoreFocusTarget } from '@fluentui/react-components'
import { useMenuTriggerTooltip } from 'pp365-shared-library'
import { useState } from 'react'

/**
 * Component logic hook for `IdeaMoreActions`: whether the menu is open, the tooltip on its button,
 * hidden while it is (`useMenuTriggerTooltip`), and the mark that gives the button the focus back
 * from the dialog a menu item opens, which opens after the menu has closed (WCAG 2.4.3).
 */
export function useIdeaMoreActions() {
  const [open, setOpen] = useState(false)
  const onOpenChange: MenuProps['onOpenChange'] = (_event, data) => setOpen(data.open)
  const restoreFocusTarget: { 'data-tabster'?: string } = useRestoreFocusTarget()
  return { open, onOpenChange, tooltip: useMenuTriggerTooltip(open), restoreFocusTarget } as const
}
