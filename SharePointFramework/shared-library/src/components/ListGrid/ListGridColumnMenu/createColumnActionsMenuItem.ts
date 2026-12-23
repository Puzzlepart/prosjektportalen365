import strings from 'SharedLibraryStrings'
import { ListMenuItem } from '../../Toolbar/types'
import { IListGridColumnSettings } from './types'

/**
 * The toolbar's «Handlinger» for a list whose columns can be changed (the hub's overviews): adding
 * a column and showing or hiding the view's columns, which a column header of their own («Legg til
 * kolonne», at the end of the list) held until 1.16. It follows the column menu's rule, and is
 * hidden where that rule would disable both commands: a user who may not change the view's
 * columns, a program view, or columns the web part locks. The column menu still shows them there,
 * disabled, under «Kolonneinnstillinger».
 *
 * @param settings The list's column settings, the same as its column menu's
 */
export function createColumnActionsMenuItem(settings: IListGridColumnSettings): ListMenuItem {
  return new ListMenuItem(strings.ListActionsLabel)
    .setIcon('TableSettings')
    .setHidden(!settings.canManage || !!settings.locked)
    .setItems([
      new ListMenuItem(strings.ListAddColumnLabel)
        .setIcon('Add')
        .setOnClick(() => settings.onAdd()),
      new ListMenuItem(strings.ListShowHideColumnsLabel)
        .setIcon('Eye')
        .setOnClick(() => settings.onShowHide())
    ])
}
