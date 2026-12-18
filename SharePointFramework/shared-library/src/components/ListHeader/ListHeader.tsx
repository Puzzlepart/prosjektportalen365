import { mergeClasses, SearchBox, Skeleton, SkeletonItem } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { getSearchBoxDismissProps } from '../../util/getSearchBoxDismissProps'
import { Toolbar } from '../Toolbar'
import { UserMessage } from '../UserMessage'
import { WebPartTitle } from '../WebPartTitle'
import styles from './ListHeader.module.scss'
import { IListHeaderProps } from './types'
import { useListHeader } from './useListHeader'

/**
 * The command bar over a list, the same for every list (the hub's lists, the dynamic list): the
 * title, the search box and the toolbar on one line. A toolbar with a selector that shrinks (the
 * hub's view selector) gives way first, then the title and the search box; a toolbar with nothing
 * that shrinks stays whole and goes under the title and the search box when the three do not fit.
 * Under 480 pixels the toolbar goes under them rather than past the edge (WCAG 1.4.10). An error
 * takes the place of the search box and the toolbar. The search box's clear button is named in
 * Norwegian, where Fluent named it «clear» (WCAG 3.1.2).
 */
export const ListHeader: FC<IListHeaderProps> = (props) => {
  const { hasError, searchLabel, searchHidden, showTitle, toolbarGivesWay } = useListHeader(props)
  return (
    <div
      ref={props.commandBarRef}
      className={mergeClasses(
        styles.commandBar,
        props.pinned && styles.pinned,
        props.embedded && styles.embedded
      )}
    >
      <div className={mergeClasses(styles.commands, !toolbarGivesWay && styles.wholeToolbar)}>
        {showTitle && (
          <div className={styles.header}>
            {props.titleLoading ? (
              // Hidden: the list's own placeholder names the loading, which would be read twice.
              <Skeleton className={styles.titleSkeleton} aria-hidden>
                <SkeletonItem className={styles.titleSkeletonItem} />
              </Skeleton>
            ) : (
              <WebPartTitle title={props.title} description={props.description} />
            )}
          </div>
        )}
        {hasError ? (
          <div className={styles.errorContainer}>
            <UserMessage title={strings.ListErrorTitle} text={props.error.message} intent='error' />
          </div>
        ) : (
          !props.hideCommands && (
            <>
              <div className={styles.search} hidden={searchHidden}>
                <SearchBox
                  className={styles.searchBox}
                  placeholder={strings.ListSearchBoxPlaceholder}
                  size='large'
                  appearance='filled-lighter'
                  contentAfter={null}
                  {...props.searchBox}
                  aria-label={searchLabel}
                  title={searchLabel}
                  dismiss={getSearchBoxDismissProps()}
                />
              </div>
              <Toolbar
                items={props.menuItems}
                farItems={props.farMenuItems}
                filterPanel={props.filterPanelProps}
              />
            </>
          )
        )}
      </div>
    </div>
  )
}
