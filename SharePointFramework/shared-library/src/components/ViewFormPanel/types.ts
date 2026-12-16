/**
 * A view's values as the view panel edits and saves them.
 */
export interface IViewFormValues {
  title: string
  searchQuery: string
  iconName: string
  sortOrder?: number
  isDefaultView?: boolean
  isPersonalView?: boolean
}

/**
 * The list of views the view panel works on, as a list hands it: how a view is written, and the
 * fields its views add. The portfolio overview's views are the rows of «Porteføljevisninger», the
 * aggregated overview's those of «Datakilder».
 */
export interface IViewFormList {
  /**
   * Writes the view, puts it in the list's state and closes the panel. A rejection is told in the
   * panel, which stays open with what was typed.
   */
  save: (values: IViewFormValues, isEditing: boolean) => Promise<void>

  /**
   * The search query's description, which says what the query searches.
   */
  searchQueryDescription: string

  /**
   * Whether the views have a sort order (the portfolio overview's).
   */
  sortOrder?: boolean

  /**
   * Whether a view can be the default view, and whether another view is it already (the
   * portfolio overview's).
   */
  defaultView?: { isSetElsewhere: boolean }

  /**
   * Whether a view can be personal (the portfolio overview's).
   */
  personalView?: boolean

  /**
   * The data source the views belong to, shown and kept (the aggregated overview's).
   */
  dataSource?: { category: string; level: string }
}

/**
 * The panel that adds or edits a view of a list.
 */
export interface IViewFormPanelProps {
  /**
   * Whether the panel shows.
   */
  open: boolean

  /**
   * Whether the view exists.
   */
  isEditing: boolean

  /**
   * The view's values as the panel opens: the edited view's, or those a new view starts with.
   * Kept the same between renders while the panel is open, or what was typed is lost.
   */
  values: IViewFormValues

  /**
   * The list the view belongs to, and what it offers.
   */
  list: IViewFormList

  /**
   * Closes the panel.
   */
  onDismiss: () => void
}
