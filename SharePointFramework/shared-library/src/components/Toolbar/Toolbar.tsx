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
        <FluentToolbar className={styles.toolbar}>
          {props.items.map((item, index) => (
            // A ListMenuItem has no key of its own; the toolbar's order is stable, so the index is one.
            <React.Fragment key={index}>{renderToolbarItem(item)}</React.Fragment>
          ))}
        </FluentToolbar>
        {/* No far items, no toolbar: an empty one is still read as a toolbar. */}
        {props.farItems?.length > 0 && (
          <FluentToolbar className={styles.toolbar}>
            {props.farItems.map((item, index) => (
              <React.Fragment key={index}>{renderToolbarItem(item)}</React.Fragment>
            ))}
          </FluentToolbar>
        )}
        {props.filterPanel && (
          <FilterPanel
            {...props.filterPanel}
            headerText={strings.FiltersString}
            isLightDismiss={true}
          />
        )}
      </FluentProvider>
    </IdPrefixProvider>
  )
}

Toolbar.displayName = 'Toolbar'
