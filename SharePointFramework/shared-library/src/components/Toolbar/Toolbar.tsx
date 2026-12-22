import {
  FluentProvider,
  Toolbar as FluentToolbar,
  IdPrefixProvider,
  useId
} from '@fluentui/react-components'
import { FilterPanel } from '../FilterPanel'
import React, { FC } from 'react'
import { useToolbarItemRender } from './useToolbarItemRender'
import styles from './Toolbar.module.scss'
import { IToolbarProps } from './types'
import strings from 'SharedLibraryStrings'
import { customLightTheme, withDefaults } from '../../util'

const TOOLBAR_DEFAULT_PROPS: Partial<IToolbarProps> = {
  items: [],
  farItems: []
}

/**
 * Renders shared commands, menus and search fields with an optional filter drawer.
 */
export const Toolbar: FC<IToolbarProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, TOOLBAR_DEFAULT_PROPS)
  const fluentProviderId = useId('fp-toolbar')
  const { renderToolbarItem } = useToolbarItemRender()
  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme} className={styles.root}>
        {/* No items, no toolbar: an empty one is still read as a toolbar, and took a gap's width
            before the far items (the document template dialog's filter button stood 30 px from
            its search box). */}
        {props.items?.length > 0 && (
          <FluentToolbar className={styles.toolbar}>
            {props.items.map((item, index) => (
              // A ListMenuItem has no key of its own; the toolbar's order is stable, so the index is one.
              <React.Fragment key={index}>{renderToolbarItem(item)}</React.Fragment>
            ))}
          </FluentToolbar>
        )}
        {/* No far items, no toolbar: an empty one is still read as a toolbar. */}
        {props.farItems?.length > 0 && (
          <FluentToolbar className={`${styles.toolbar} ${styles.farToolbar}`}>
            {props.farItems.map((item, index) => (
              <React.Fragment key={index}>{renderToolbarItem(item)}</React.Fragment>
            ))}
          </FluentToolbar>
        )}
        {props.filterPanel && (
          // Out of the row: the panel's drawer opens over the page, and its provider's empty box
          // took a gap after the buttons, which then stopped short of the row's end.
          <div className={styles.filterPanel}>
            <FilterPanel
              {...props.filterPanel}
              headerText={strings.FiltersString}
              isLightDismiss={true}
            />
          </div>
        )}
      </FluentProvider>
    </IdPrefixProvider>
  )
}

Toolbar.displayName = 'Toolbar'
