/**
 * Stand-in for the shared library's column menu (`ListGridColumnMenu`), for tests that sort or
 * group a list from a column's header.
 *
 * The menu is Fluent UI v9's own `Menu`, and an open one is positioned against its target, which
 * costs tens of seconds under jsdom. The stand-in renders the open menu's commands as buttons with
 * the `menuitem` role, built by the menu's own function (`getColumnMenuItems`), so a test runs the
 * caller's sort and grouping: choosing one runs it and closes the menu, as the menu does. A
 * disabled command is `aria-disabled`. The menu itself is tested in the library.
 *
 * Usage, above the test's imports:
 *
 *   jest.mock('pp365-shared-library', () =>
 *     jest.requireActual('pp365-jest-config/lib/columnMenuStandIn').withColumnMenuStandIn()
 *   )
 */
function withColumnMenuStandIn() {
  const actual = jest.requireActual('pp365-shared-library')
  const React = jest.requireActual('react')
  const h = React.createElement

  /** The open column menu's commands, each a menu item that runs and closes. */
  const ListGridColumnMenu = (props) =>
    props.menu
      ? h(
          'div',
          { role: 'menu' },
          actual
            .getColumnMenuItems(props)
            .filter((item) => item.itemType !== 'divider')
            .map((item) =>
              h(
                'button',
                {
                  key: item.key,
                  role: 'menuitem',
                  'aria-disabled': item.disabled || undefined,
                  onClick: (event) => {
                    if (item.disabled) return
                    if (item.onClick) item.onClick(event, item)
                    props.onDismiss()
                  }
                },
                item.text
              )
            )
        )
      : null

  return { __esModule: true, ...actual, ListGridColumnMenu }
}

module.exports = { withColumnMenuStandIn }
