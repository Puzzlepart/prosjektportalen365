import { SearchBoxProps, useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import {
  filterListItems,
  format,
  generateFilters,
  getListItemGroupTextFor,
  groupListItems,
  IFilterItemProps,
  IFilterPanelProps,
  IListColumn,
  IListData,
  IListGridColumnMenuTarget,
  IListGridSort,
  isGroupableType,
  ListMenuItem,
  NAVIGATION_KEY_ATTRIBUTE,
  ResizeColumn,
  sortItems,
  useColumnRenderComponentRegistry,
  useExportToExcel,
  useListGridSort,
  useResultsAnnouncement
} from 'pp365-shared-library'
import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { REGISTER_FOCUS_TARGET } from '../focusTargets'
import { SCORING_NUMBER_FIELDS } from '../ideaFlow'
import { groupIdeas, IdeaGroupBy } from '../ideaGroups'
import { comparePhaseNames, getPhaseColumn, PHASE_COLUMN_KEY, withPhase } from '../phaseColumn'
import { OPEN_FORM } from '../reducer'
import { useLinkTo } from '../useLinkTo'

/** A column's least width when the list gives it none. */
const DEFAULT_MIN_WIDTH = 120

/** A column's starting width when the list gives it none (`ListGrid` starts at `maxWidth`). */
const DEFAULT_WIDTH = 160

/** The recommendation and the decision, which the overview shows as neutral tags (D104). */
export const STATUS_FIELDS = ['GtIdeaRecommendation', 'GtIdeaDecision']

/** Their starting width when the list gives them none: the templates' longest value whole. */
const STATUS_WIDTH = 200

/**
 * What the overview is grouped by: the toolbar's phase or priority, in their own order, or a column
 * the column menu groups by.
 */
type OverviewGroupBy = IdeaGroupBy | IListColumn

/** The columns the toolbar's groupings group by, which their column menus do alike. */
const COLUMN_OF_GROUP: Record<IdeaGroupBy, string> = {
  phase: PHASE_COLUMN_KEY,
  priority: 'GtIdeaPriority'
}

/** The scoring's two columns, after the phase (R5, D99): the score, sorted as a number, and the priority. */
const SCORING_COLUMNS = ['GtIdeaScore', 'GtIdeaPriority']

/** Columns without a filter (D100): nearly every idea has a title and a score of its own. */
const COLUMNS_WITHOUT_FILTER = ['Title', 'GtIdeaScore']

/**
 * The filters whose values have an order of their own, not the alphabet's: the phase the flow's, and
 * the priority the formula's, by the space character its values start with, from «Må ha» to «Ikke
 * satt».
 */
const FILTER_ORDERS: Record<string, (a: string, b: string) => number> = {
  [PHASE_COLUMN_KEY]: comparePhaseNames,
  GtIdeaPriority: (a, b) => (a < b ? -1 : a > b ? 1 : 0)
}

/**
 * The phase sorts in the flow's order, any other column by its value.
 *
 * @param column The column sorted by
 */
function compareFor(column: IListColumn) {
  if (column.fieldName !== PHASE_COLUMN_KEY) return undefined
  return (a: Record<string, any>, b: Record<string, any>) =>
    comparePhaseNames(a[PHASE_COLUMN_KEY], b[PHASE_COLUMN_KEY])
}

/**
 * A column's name inside a sentence: with a small first letter, unless it starts with an
 * abbreviation («PL-ansvarlig»).
 *
 * @param name The column's name
 */
function inSentence(name: string): string {
  const second = name.charAt(1)
  if (second !== second.toLowerCase()) return name
  return name.charAt(0).toLowerCase() + name.slice(1)
}

/**
 * Whether the column menu groups by a column, as the dynamic list decides it: as configured, else
 * where the field type's values repeat. The priority does, though SharePoint has it calculated.
 *
 * @param column The column, as the shared list read gives it
 */
function isGroupable(column: IListColumn): boolean {
  return (
    column.fieldName === COLUMN_OF_GROUP.priority ||
    (column.data?.isGroupable ?? isGroupableType(column.data?.fieldType ?? column['dataType']))
  )
}

/**
 * The overview's columns: those of the list's default view, in its order (D27), with the phase and
 * then the score and the priority, where the view has not got them, right after the title (R5,
 * D99), so they show where the long texts after them do not fit. Without the view's fields, the
 * list's columns less those the default view leaves out. Each at least 120 pixels wide and starting
 * at 160, the score at 120 and the recommendation and the decision at 200, unless the list says
 * otherwise, and marked with whether it can be grouped by.
 *
 * @param list The idea list, as the shared list read gives it
 */
export function getOverviewColumns(list: IListData): IListColumn[] {
  if (!list) return []
  const viewColumns = list.viewFieldNames?.length
    ? list.viewFieldNames
        .map((fieldName) => list.listColumns.find((column) => column.fieldName === fieldName))
        .filter(Boolean)
    : list.listColumns.filter(
        (column) => !(list.autoHiddenViewColumns ?? []).includes(column.fieldName)
      )
  const scoringColumns = SCORING_COLUMNS.filter(
    (fieldName) => !viewColumns.some((column) => column.fieldName === fieldName)
  )
    .map((fieldName) => list.listColumns.find((column) => column.fieldName === fieldName))
    .filter(Boolean)
  const afterTitle = viewColumns.findIndex((column) => column.fieldName === 'Title') + 1
  return [
    ...viewColumns.slice(0, afterTitle),
    { ...getPhaseColumn(), maxWidth: DEFAULT_WIDTH },
    ...scoringColumns,
    ...viewColumns.slice(afterTitle)
  ].map((column) => {
    const isScore = column.fieldName === 'GtIdeaScore'
    const defaultWidth = isScore
      ? DEFAULT_MIN_WIDTH
      : STATUS_FIELDS.includes(column.fieldName)
        ? STATUS_WIDTH
        : DEFAULT_WIDTH
    return {
      ...column,
      ...(isScore ? { dataType: 'number' } : {}),
      data: { ...column.data, isGroupable: isGroupable(column) },
      minWidth: column.minWidth || DEFAULT_MIN_WIDTH,
      maxWidth: column.maxWidth || defaultWidth
    }
  })
}

/**
 * The sort the overview starts with: the newest first, as the list's default view orders the ideas.
 *
 * @param columns The overview's columns
 */
function getInitialSort(columns: IListColumn[]): IListGridSort | undefined {
  return columns.some((column) => column.fieldName === 'Created')
    ? { fieldName: 'Created', descending: true }
    : undefined
}

/**
 * The ids of a view's ideas in the order its overview starts with: what an idea opened by its
 * address, or from the start page, has around it (D109).
 *
 * @param list The idea list, as the shared list read gives it
 * @param ideas The view's ideas
 */
export function getInitialOrder(list: IListData, ideas: Record<string, any>[]): number[] {
  const columns = getOverviewColumns(list)
  const sort = getInitialSort(columns)
  const column = sort && columns.find(({ fieldName }) => fieldName === sort.fieldName)
  const sorted = column
    ? sortItems(
        [...ideas],
        { fieldName: column.fieldName, dataType: column['dataType'] },
        !sort.descending
      )
    : ideas
  return sorted.map(({ Id }) => Id)
}

/**
 * The columns of the Excel export: the overview's, then the five criteria's numbers (R5).
 *
 * @param list The idea list, as the shared list read gives it
 * @param columns The overview's columns
 */
export function getExportColumns(list: IListData, columns: IListColumn[]): IListColumn[] {
  const numbers = SCORING_NUMBER_FIELDS.map((fieldName) =>
    list?.listColumns.find((column) => column.fieldName === fieldName)
  ).filter(Boolean)
  return [...columns, ...numbers]
}

/**
 * An idea as the Excel export writes it: the priority without the space character SharePoint
 * sorts on.
 *
 * @param item The idea's row
 */
function forExport(item: Record<string, any>): Record<string, any> {
  if (typeof item.GtIdeaPriority !== 'string') return item
  return { ...item, GtIdeaPriority: item.GtIdeaPriority.trim() }
}

/**
 * Component logic hook for `IdeaOverview`: the open view's ideas in the list's default view's
 * columns, with their phase, score and priority after the title, newest first as the view orders
 * them. The search box and the filters narrow them, which is told to screen readers; a header's
 * click or right click opens the column menu, which sorts both ways, groups by the column and
 * changes its width, as in every list; the toolbar opens the registration for a user who can add
 * to the list (D101), groups the ideas by phase or priority and exports what is shown to Excel.
 * The title is the link that opens the idea, whose page goes on to the next in the order shown here
 * (D109). In a view without ideas only the registration is left.
 *
 * @param isBehindIdea Whether an idea opened from the overview shows in its place
 */
export function useIdeaOverview(isBehindIdea?: boolean) {
  const { view, process, list, props, permissions, dispatch, setOverviewOrder } =
    useIdeaModuleContext()
  const linkTo = useLinkTo()
  useColumnRenderComponentRegistry()
  const toasterId = useId('idea-overview-toaster')
  const exportItems = useExportToExcel(toasterId)

  const [searchTerm, setSearchTerm] = useState('')
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false)
  const [groupBy, setGroupBy] = useState<OverviewGroupBy>()

  const viewIdeas = view?.ideas
  const ideas = useMemo(() => withPhase(viewIdeas ?? [], process), [viewIdeas, process])
  const hasIdeas = ideas.length > 0
  const columns = useMemo(() => getOverviewColumns(list), [list])
  const filteredIdeas = useMemo(
    () => filterListItems(ideas, columns, searchTerm, activeFilters),
    [ideas, columns, searchTerm, activeFilters]
  )
  useResultsAnnouncement(filteredIdeas.length, ideas.length, searchTerm, activeFilters)

  const sort = useListGridSort(filteredIdeas, columns, getInitialSort(columns), compareFor)
  const grouped = useMemo(() => {
    if (typeof groupBy === 'object') {
      return groupListItems(sort.items, groupBy, getListItemGroupTextFor(groupBy))
    }
    return groupIdeas(sort.items, groupBy, process)
  }, [sort.items, groupBy, process])

  // The order as an idea is opened, kept until the user comes back: an idea that is recommended or
  // decided on its page leaves its queue here, but keeps its place among those the user goes
  // through. Before the page is painted, so the idea's place never shows another way first.
  useLayoutEffect(() => {
    if (!isBehindIdea) return undefined
    setOverviewOrder(grouped.items.map(({ Id }) => Id))
    return () => setOverviewOrder(undefined)
  }, [isBehindIdea])

  // The column the rows are grouped by, for its header and the menu's check.
  const groupedBy = typeof groupBy === 'object' ? groupBy.fieldName : COLUMN_OF_GROUP[groupBy]
  const groupedColumn = columns.find((column) => column.fieldName === groupedBy)

  /**
   * Groups by a column from its menu, or takes its grouping away. The phase and the priority group
   * as from the toolbar, in the flow's order and from «Må ha» to «Ikke satt», not by the alphabet.
   */
  const onGroupBy = (column: IListColumn) => {
    if (column.fieldName === groupedBy) setGroupBy(undefined)
    else if (column.fieldName === COLUMN_OF_GROUP.phase) setGroupBy('phase')
    else if (column.fieldName === COLUMN_OF_GROUP.priority) setGroupBy('priority')
    else setGroupBy(column)
  }

  const [menu, setMenu] = useState<IListGridColumnMenuTarget>()
  const openMenu = useCallback(
    (column: IListColumn, target: HTMLElement, resizeColumn?: ResizeColumn) =>
      setMenu({ column, target, resizeColumn }),
    []
  )
  const onDismissMenu = useCallback(() => setMenu(undefined), [])

  /**
   * The idea's link: its address, and a plain click that opens it in the module. It takes the
   * focus back when the idea it opened closes (`useNavigationFocus`, by the idea's id).
   *
   * @param item The idea's row
   */
  const ideaLink = (item: Record<string, any>) => ({
    ...linkTo({ processId: process.id, view: view.view.key, ideaId: item.Id }),
    [NAVIGATION_KEY_ATTRIBUTE]: String(item.Id)
  })

  // The search box beside the toolbar, named by the text it shows. None where there is nothing to
  // search.
  const searchBox: SearchBoxProps = hasIdeas
    ? {
        placeholder: strings.Idea.SearchPlaceholder,
        value: searchTerm,
        onChange: (_event, data) => setSearchTerm(data.value ?? '')
      }
    : undefined

  /**
   * The filters of the view's ideas in the columns' order, each value checked as the active filters
   * have it, and named without the space character the priority's start with.
   */
  const filters = useMemo(
    () =>
      generateFilters(ideas, columns, COLUMNS_WITHOUT_FILTER).map((filter) => {
        const items = filter.items.map((item) => ({
          ...item,
          name: item.name.trim(),
          selected: (activeFilters[filter.column.fieldName] ?? []).includes(item.value)
        }))
        const compare = FILTER_ORDERS[filter.column.fieldName]
        if (compare) items.sort((a, b) => compare(a.value, b.value))
        return { ...filter, items }
      }),
    [ideas, columns, activeFilters]
  )

  const filterPanelProps: IFilterPanelProps = props.showFilters
    ? {
        open: isFilterPanelOpen,
        filters,
        onClose: () => setIsFilterPanelOpen(false),
        onFilterChange: (column: IListColumn, selectedItems: IFilterItemProps[]) =>
          setActiveFilters((previous) => {
            const next = { ...previous }
            if (selectedItems.length > 0) {
              next[column.fieldName] = selectedItems.map((item) => item.value)
            } else {
              delete next[column.fieldName]
            }
            return next
          })
      }
    : undefined

  /** Exports what the overview shows, in its order, under the view's name, with the scoring's numbers. */
  const exportToExcel = () =>
    exportItems(() => grouped.items.map(forExport), getExportColumns(list, columns), {
      name: process.title,
      fileNamePart: view.view.title
    })

  const menuItems = [
    // First, as «Nytt element» in the dynamic list, and with its text, as on the start page. The
    // focus comes back to it when the form or the receipt closes.
    new ListMenuItem(strings.Idea.RegisterIdeaText)
      .setIcon('LightbulbSparkle')
      .setOnClick(() => dispatch(OPEN_FORM({})))
      .setAttributes({ [REGISTER_FOCUS_TARGET]: '' })
      .makeConditional(permissions.canAdd),
    // It says what the rows are grouped by (D106). Not `makeShrinkable`: that keeps the title, the
    // search and the buttons on one line down to a page of 480 px, and beside the menu the overview
    // is narrower than that on a wider page. The toolbar goes under the title and the search instead.
    new ListMenuItem(
      groupedColumn ? format(strings.Idea.GroupedByText, inSentence(groupedColumn.name)) : null,
      groupedColumn ? undefined : strings.Idea.GroupByLabel
    )
      .setIcon('GroupList')
      .setItems(
        [
          new ListMenuItem(strings.Idea.GroupByNone)
            .makeCheckable({ name: 'groupBy', value: 'none' })
            .setOnClick(() => setGroupBy(undefined)),
          new ListMenuItem(strings.Idea.GroupByPhase)
            .makeCheckable({ name: 'groupBy', value: 'phase' })
            .setOnClick(() => setGroupBy('phase')),
          new ListMenuItem(strings.Idea.GroupByPriority)
            .makeCheckable({ name: 'groupBy', value: 'priority' })
            .setOnClick(() => setGroupBy('priority'))
        ],
        // None of the three while a column's menu groups.
        { groupBy: typeof groupBy === 'object' ? [] : [groupBy ?? 'none'] }
      )
      .setHidden(!hasIdeas),
    new ListMenuItem(null, strings.ExcelExportButtonLabel)
      .setIcon('ExcelLogoInverse')
      .setOnClick(exportToExcel)
      .setDisabled(grouped.items.length === 0)
      .setStyle({ color: '#10793F' })
      .setHidden(!hasIdeas || !props.showExcelExportButton),
    new ListMenuItem(null, strings.FilterText)
      .setIcon('Filter')
      .setOnClick(() => setIsFilterPanelOpen(!isFilterPanelOpen))
      .setHidden(!hasIdeas || !props.showFilters)
  ].filter(Boolean)

  return {
    title: view?.view.title,
    toasterId,
    searchBox,
    menuItems,
    filterPanelProps,
    hasIdeas,
    hideCommands: !hasIdeas && !permissions.canAdd,
    items: grouped.items,
    groups: grouped.groups,
    groupedBy,
    onGroupBy,
    columns: sort.columns,
    linkColumnKey: columns.find((column) => column.fieldName === 'Title')?.key,
    ideaLink,
    openMenu,
    onSort: sort.sortBy,
    onClearSort: sort.clearSort,
    menu,
    onDismissMenu
  } as const
}
