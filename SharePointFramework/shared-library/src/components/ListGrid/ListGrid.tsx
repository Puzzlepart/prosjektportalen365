import {
  Button,
  SkeletonItem,
  Table,
  TableBody,
  TableCell,
  TableCellLayout,
  TableHeader,
  TableHeaderCell,
  TableRow,
  TableSelectionCell,
  Tag,
  Tooltip,
  mergeClasses,
  useId
} from '@fluentui/react-components'
import { ChevronDownRegular, ChevronRightRegular } from '@fluentui/react-icons'
import strings from 'SharedLibraryStrings'
import React, { FC, MouseEvent } from 'react'
import { getFluentIconWithFallback } from '../../icons'
import { IListColumn } from '../../types'
import { format } from '../../util/format'
import styles from './ListGrid.module.scss'
import { IListGridProps } from './types'
import { useListGrid } from './useListGrid'

/**
 * Rows shown while the data loads.
 */
const PLACEHOLDER_ROWS = 8

/**
 * Tabster's mark for the element its arrow-key group (the grid) is entered at with Tab, until the
 * user has moved in it; then the grid is entered where the user left it (`enterAtFirstRow`).
 */
const ENTERED_HERE = { 'data-tabster': JSON.stringify({ focusable: { isDefault: true } }) }

/**
 * Whether a click leaves the row's selection alone: it landed on something in the row that does
 * its own thing (the title's link, a button, the check), or outside the row altogether. A dialog,
 * popover or menu that a cell opens is portalled elsewhere in the page, yet React passes its clicks
 * up through the row.
 */
function isOwnClick(event: MouseEvent<HTMLElement>) {
  const target = event.target as HTMLElement
  if (!event.currentTarget.contains(target)) return true
  const control = target.closest?.(
    'a, button, input, select, textarea, [role="button"], [role="link"], [role="checkbox"]'
  )
  return !!control && event.currentTarget.contains(control)
}

function sortDirection(column: IListColumn) {
  if (!column.isSorted) return undefined
  return column.isSortedDescending ? 'descending' : 'ascending'
}

/**
 * The hub's rows on Fluent UI v9's `Table`: resizable columns, groups that open and close, and a
 * selection by check or by a click on the row (as v8's list and v9's DataGrid select), with
 * shift-click ranges and a select-all, or none (`selectionMode`); the selection is the grid's own,
 * or kept by the caller (`selectedItems`). The column headers stay pinned under the list's command
 * bar while the rows scroll (`--pp-list-sticky-top`, set by `List`); a header can show decoration
 * under the column's name, beside its button (`renderHeaderAddon`), and the column the rows are
 * grouped by is marked in its header (`groupedBy`).
 */
export const ListGrid: FC<IListGridProps> = (props) => {
  const {
    headerInteractive,
    getCell,
    headerMenuProps,
    containerRef,
    tableRef,
    columnSizing,
    isGrouped,
    entries,
    allCollapsed,
    toggleCollapsed,
    toggleAllCollapsed,
    selectable,
    single,
    entryItem,
    selection,
    arrowNavigation,
    getHeaderCellProps,
    getHeaderAddon,
    resizeColumn,
    selectRowLabel
  } = useListGrid(props)
  const groupedDescriptionId = useId('list-grid-grouped')

  const onHeaderClick = (column: IListColumn) => (event: MouseEvent<HTMLElement>) => {
    props.onColumnHeaderClick?.(column, event.currentTarget, resizeColumn(column))
  }

  const onHeaderContextMenu = (column: IListColumn) => (event: MouseEvent<HTMLElement>) => {
    if (!props.onColumnHeaderContextMenu) return
    event.preventDefault()
    props.onColumnHeaderContextMenu(column, event.currentTarget, resizeColumn(column))
  }

  if (props.emptyContent !== undefined && !props.loading && props.items.length === 0) {
    return <>{props.emptyContent}</>
  }

  return (
    <div
      ref={containerRef}
      className={mergeClasses(styles.container, props.embedded && styles.embedded, props.className)}
    >
      {props.groupedBy && (
        // Read as the grouped column's header's description; hidden, as a description may be.
        <span id={groupedDescriptionId} hidden>
          {strings.ListGroupedByColumnDescription}
        </span>
      )}
      <Table
        ref={tableRef}
        {...columnSizing.getTableProps()}
        {...arrowNavigation}
        role='grid'
        aria-label={props.title}
        aria-multiselectable={(selectable && !single) || undefined}
        aria-busy={!!props.loading}
        noNativeElements
        sortable={headerInteractive}
        size={props.size ?? (props.compact ? 'small' : 'medium')}
        className={styles.table}
      >
        <TableHeader className={styles.header}>
          <TableRow>
            {selectable &&
              (single ? (
                // One row at a time has no «Velg alle»; the cell keeps the column in line.
                <TableCell role='columnheader' className={styles.selectionPlaceholder} />
              ) : (
                <TableSelectionCell
                  role='columnheader'
                  checked={selection.allState}
                  onClick={selection.toggleAll}
                  checkboxIndicator={{ 'aria-label': strings.ListSelectAllLabel }}
                />
              ))}
            {isGrouped && (
              <TableCell role='columnheader' className={styles.expanderCell}>
                {/* Named by its tooltip: a title of the same text as well was read twice. */}
                <Tooltip
                  content={
                    allCollapsed
                      ? strings.ListExpandAllGroupsLabel
                      : strings.ListCollapseAllGroupsLabel
                  }
                  relationship='label'
                >
                  <Button
                    appearance='transparent'
                    size='small'
                    icon={allCollapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
                    onClick={toggleAllCollapsed}
                  />
                </Tooltip>
              </TableCell>
            )}
            {props.columns.map((column) => {
              const addon = getHeaderAddon(column)
              const hasAddon = addon !== undefined
              // A column without a name (a logo's, a menu's) has nothing to sort or name a button by.
              const interactive = headerInteractive && !!column.name
              const isGroupedBy = !!props.groupedBy && column.fieldName === props.groupedBy
              return (
                <TableHeaderCell
                  key={column.key}
                  {...getHeaderCellProps(column)}
                  sortable={interactive}
                  sortDirection={sortDirection(column)}
                  className={mergeClasses(styles.headerCell, hasAddon && styles.headerCellStacked)}
                  button={{
                    ...(interactive && {
                      onClick: onHeaderClick(column),
                      onContextMenu: onHeaderContextMenu(column)
                    }),
                    className: styles.headerButton,
                    // Described, not named, by the grouping: the header keeps its name for voice
                    // control and for those who find it by name (WCAG 1.3.1, 2.5.3).
                    'aria-describedby': isGroupedBy ? groupedDescriptionId : undefined,
                    ...headerMenuProps,
                    // The addon goes beside the button, not in it: there it would be part of the
                    // header's name, cut off with the name, and a click on it would open the column
                    // menu. Every header gets the function: Fluent renders a slot that has one in a
                    // fragment, so one given only with an addon would remount the button, and lose
                    // the focus on it, when the column's data comes or goes.
                    children: (Component, buttonProps) => (
                      <>
                        <Component {...buttonProps} />
                        {hasAddon && (
                          <div className={styles.headerAddon} aria-hidden>
                            {addon}
                          </div>
                        )}
                      </>
                    )
                  }}
                >
                  {column.iconName && (
                    <span className={column.iconClassName ?? styles.headerIcon}>
                      {getFluentIconWithFallback(column.iconName, { size: 16 })}
                    </span>
                  )}
                  {isGroupedBy ? (
                    // The column the rows are grouped by: its name in a tag, the grouping's icon
                    // before it, as «Grupper etter» shows it in the column menu.
                    <Tag
                      appearance='brand'
                      size='small'
                      icon={getFluentIconWithFallback('GroupList')}
                      className={styles.headerGroupedTag}
                      primaryText={{ className: styles.headerName, title: column.name }}
                    >
                      {column.name}
                    </Tag>
                  ) : (
                    <span className={styles.headerName} title={column.name}>
                      {column.name}
                    </span>
                  )}
                </TableHeaderCell>
              )
            })}
          </TableRow>
        </TableHeader>
        <TableBody>
          {props.loading
            ? Array.from({ length: PLACEHOLDER_ROWS }, (_value, n) => (
                <TableRow key={`placeholder-${n}`} className={styles.row}>
                  {selectable && (
                    <TableCell role='gridcell' className={styles.selectionPlaceholder} />
                  )}
                  {isGrouped && <TableCell role='gridcell' className={styles.expanderCell} />}
                  {props.columns.map((column) => (
                    <TableCell
                      key={column.key}
                      role='gridcell'
                      {...columnSizing.getTableCellProps(column.key)}
                    >
                      <SkeletonItem className={styles.placeholder} />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            : entries.map((entry) =>
                entry.type === 'group' ? (
                  <TableRow key={`group-${entry.group.key}`} className={styles.groupRow}>
                    {selectable &&
                      (single ? (
                        <TableCell role='gridcell' className={styles.selectionPlaceholder} />
                      ) : (
                        <TableSelectionCell
                          role='gridcell'
                          checked={selection.groupState(entry.group)}
                          onClick={() => selection.toggleGroup(entry.group)}
                          checkboxIndicator={{
                            'aria-label': format(strings.ListSelectGroupLabel, entry.group.name)
                          }}
                        />
                      ))}
                    {/* The group's name spans the row's other cells (WCAG 1.3.1). */}
                    <TableCell
                      role='gridcell'
                      className={styles.groupCell}
                      aria-colspan={props.columns.length + 1}
                    >
                      <Button
                        appearance='transparent'
                        icon={entry.collapsed ? <ChevronRightRegular /> : <ChevronDownRegular />}
                        aria-expanded={!entry.collapsed}
                        onClick={() => toggleCollapsed(entry.group)}
                        className={styles.groupButton}
                      >
                        <span>{entry.group.name}</span>
                        <span className={styles.groupCount}>({entry.group.count})</span>
                      </Button>
                    </TableCell>
                  </TableRow>
                ) : (
                  <TableRow
                    key={props.getRowId ? props.getRowId(entry.item) : entry.index}
                    className={styles.row}
                    aria-selected={selectable ? selection.isSelected(entry.item) : undefined}
                    appearance={selectable && selection.isSelected(entry.item) ? 'brand' : 'none'}
                    onClick={
                      selectable
                        ? (event: MouseEvent<HTMLElement>) => {
                            if (!isOwnClick(event)) selection.toggleRow(entry.item, event.shiftKey)
                          }
                        : undefined
                    }
                    onDoubleClick={
                      props.onRowDoubleClick && (() => props.onRowDoubleClick(entry.item))
                    }
                  >
                    {selectable && (
                      <TableSelectionCell
                        role='gridcell'
                        type={single ? 'radio' : 'checkbox'}
                        subtle={props.subtleSelection}
                        checked={selection.isSelected(entry.item)}
                        onClick={(event: MouseEvent) => {
                          // The row would toggle it a second time.
                          event.stopPropagation()
                          selection.toggleRow(entry.item, event.shiftKey)
                        }}
                        // A row the template requires stays checked, and its check says it cannot
                        // be changed; the arrow keys pass over it, as over every disabled control.
                        checkboxIndicator={{
                          'aria-label': selectRowLabel(entry.item),
                          disabled: selection.isLocked(entry.item) || undefined,
                          ...(entry.item === entryItem && ENTERED_HERE)
                        }}
                        radioIndicator={{
                          'aria-label': selectRowLabel(entry.item),
                          ...(entry.item === entryItem && ENTERED_HERE)
                        }}
                      />
                    )}
                    {isGrouped && <TableCell role='gridcell' className={styles.expanderCell} />}
                    {props.columns.map((column) => {
                      const cell = getCell(entry.item, entry.index, column)
                      return (
                        <TableCell
                          key={column.key}
                          role='gridcell'
                          {...columnSizing.getTableCellProps(column.key)}
                          className={cell.wraps ? styles.cellWraps : undefined}
                        >
                          <TableCellLayout
                            truncate={!cell.wraps}
                            title={cell.title}
                            content={{ className: styles.cellContent }}
                          >
                            {cell.content}
                          </TableCellLayout>
                        </TableCell>
                      )
                    })}
                  </TableRow>
                )
              )}
        </TableBody>
      </Table>
    </div>
  )
}
