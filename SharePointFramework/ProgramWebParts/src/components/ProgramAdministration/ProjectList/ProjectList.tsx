import { mergeClasses, SearchBox } from '@fluentui/react-components'
import {
  getSearchBoxDismissProps,
  ListGrid,
  ListGridColumnMenu,
  UserMessage
} from 'pp365-shared-library'
import strings from 'ProgramWebPartsStrings'
import React, { FC } from 'react'
import { Commands } from '../Commands'
import styles from './ProjectList.module.scss'
import { ProjectListCell } from './ProjectListCell'
import { IProjectListProps } from './types'
import { useProjectList } from './useProjectList'

/**
 * The program's projects, or the projects that can be added to it, on the shared table
 * (`ListGrid`) with the column menu every list has: a search box and the commands above, the rows
 * sorted by a column, and a group per hub when the projects come from more than one.
 */
export const ProjectList: FC<IProjectListProps> = (props) => {
  const {
    rows,
    groups,
    columns,
    selectionMode,
    selectedRows,
    showList,
    onSelectionChange,
    openMenu,
    menuProps,
    onSearch,
    searchTerm
  } = useProjectList(props)

  return (
    <div className={styles.projectList}>
      <div className={styles.header}>
        <div className={styles.search}>
          <SearchBox
            {...props.search}
            dismiss={getSearchBoxDismissProps()}
            // Named by what its placeholder says: a placeholder is no name (WCAG 1.3.1, 4.1.2).
            aria-label={props.search?.['aria-label'] ?? props.search?.placeholder}
            className={styles.searchBox}
            appearance='filled-lighter'
            size='large'
            onChange={onSearch}
            contentAfter={{ onClick: () => onSearch(null, { value: '' }) }}
          />
        </div>
        <div className={styles.commands} hidden={props.hideCommands}>
          <Commands />
        </div>
      </div>
      {showList ? (
        <ListGrid
          className={mergeClasses(styles.grid, props.scrollRows && styles.scrollingGrid)}
          title={props.title}
          items={rows}
          groups={groups}
          columns={columns}
          justified
          collapseStateKey={searchTerm}
          selectionMode={selectionMode}
          selectedItems={selectedRows}
          onSelectionChange={onSelectionChange}
          onColumnHeaderClick={openMenu}
          onColumnHeaderContextMenu={openMenu}
          headerOpensMenu
          renderCell={(item, _index, column) => (
            <ProjectListCell item={item} column={column} renderLinks={props.renderLinks} />
          )}
        />
      ) : (
        <UserMessage
          title={strings.ProgramAdministrationEmptyTitle}
          text={strings.ProgramAdministrationEmptyMessage}
        />
      )}
      <ListGridColumnMenu {...menuProps} />
    </div>
  )
}
