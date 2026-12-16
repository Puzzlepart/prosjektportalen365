import { FluentProvider, IdPrefixProvider } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { customLightTheme } from '../../util/theme'
import { renderItemColumn } from '../ItemColumn/useOnRenderItemColumn'
import { UserMessage } from '../UserMessage'
import styles from './ListItemView.module.scss'
import { IListItemViewProps } from './types'
import { useListItemView } from './useListItemView'

/**
 * One item of a list shown on its own: its title as a heading under the web part's, and its
 * fields as a description list, each field's name over its value (WCAG 1.3.1), in columns that
 * become one where the web part is narrow (WCAG 1.4.10). Without an item it says there is none.
 * An item opened from its list takes the focus on its heading, or on its fields without one
 * (`useNavigationFocus`). The dynamic list's item view; the idea module's to come.
 */
export const ListItemView: FC<IListItemViewProps> = (props) => {
  const { fluentProviderId, showTitle, title, focusTarget } = useListItemView(props)

  if (!props.item) {
    return (
      <div className={styles.empty}>
        <UserMessage
          title={strings.ListItemNotFoundTitle}
          text={strings.ListItemNotFoundText}
          intent='info'
        />
      </div>
    )
  }

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <div className={styles.listItemView}>
          {showTitle && (
            <div className={styles.header}>
              <h3 className={styles.title} {...focusTarget}>
                {title}
              </h3>
            </div>
          )}
          <dl className={styles.fields} {...(showTitle ? {} : focusTarget)}>
            {props.columns.map((column) => (
              <div key={column.key} className={styles.field}>
                <dt className={styles.name}>{column.name}</dt>
                {/* A field without a value says so, where an empty cell in a list says nothing
                    (D57). */}
                <dd className={styles.value}>{renderItemColumn(props.item, column) ?? '-'}</dd>
              </div>
            ))}
          </dl>
        </div>
      </FluentProvider>
    </IdPrefixProvider>
  )
}
