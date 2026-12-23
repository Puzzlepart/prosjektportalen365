import * as React from 'react'

/** The shared item hook's actions on the idea list, which the module's tests answer. */
export const itemActions = { addItem: jest.fn(), updateItem: jest.fn(), deleteItems: jest.fn() }

/** The shared item hook's actions on Prosjektdata, which the module's tests answer. */
export const projectDataActions = { addItem: jest.fn(), updateItem: jest.fn() }

/** What the stand-in form saves when its button is clicked, and the values it was opened with. */
export const form: { properties: Record<string, any>; fieldValues?: any } = { properties: {} }

/**
 * Fluent's components with `Dropdown` and `Option` as a native select that keeps their contract
 * (`onOptionSelect` gets the option's value) and takes the field's label: Fluent's own opens slowly
 * under jsdom.
 */
export function fluentWithDropdownStandIn() {
  const fluent = jest.requireActual('@fluentui/react-components')
  return {
    __esModule: true,
    ...fluent,
    Dropdown: ({ children, value: _value, clearButton: _clear, ...props }: any) => {
      const { selectedOptions, onOptionSelect, ...rest } = props
      return React.createElement(
        'select',
        {
          ...fluent.useFieldControlProps_unstable(rest, { supportsLabelFor: true }),
          value: selectedOptions[0],
          onChange: (event: any) => onOptionSelect(event, { optionValue: event.target.value })
        },
        children
      )
    },
    Option: ({ value, text }: any) => React.createElement('option', { value }, text)
  }
}

/**
 * Fluent's components with the menu as plain elements that keep its contract: a click on the
 * trigger opens it, an item runs its `onClick` and closes it, and both tell `onOpenChange`.
 * Fluent's own is placed against its trigger, which takes half a minute under jsdom on a loaded
 * machine.
 */
export function fluentWithMenuStandIn() {
  const fluent = jest.requireActual('@fluentui/react-components')
  const MenuContext = React.createContext({
    open: false,
    setOpen: (_open: boolean): void => undefined
  })
  /** Gives the trigger's props to the button, through a tooltip round it, as Fluent does. */
  const withTriggerProps = (child: any, props: Record<string, any>): any =>
    child?.type?.isFluentTriggerComponent
      ? React.cloneElement(
          child,
          undefined,
          withTriggerProps(React.Children.only(child.props.children), props)
        )
      : React.cloneElement(child, props)
  return {
    __esModule: true,
    ...fluent,
    Menu: ({ open: controlledOpen, onOpenChange, children }: any) => {
      const [ownOpen, setOwnOpen] = React.useState(false)
      const setOpen = (open: boolean) => {
        setOwnOpen(open)
        onOpenChange?.({}, { open })
      }
      return React.createElement(
        MenuContext.Provider,
        { value: { open: controlledOpen ?? ownOpen, setOpen } },
        children
      )
    },
    MenuTrigger: ({ children }: any) => {
      const { open, setOpen } = React.useContext(MenuContext)
      return withTriggerProps(React.Children.only(children), {
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        onClick: () => setOpen(!open)
      })
    },
    MenuPopover: ({ children }: any) =>
      React.useContext(MenuContext).open ? React.createElement('div', null, children) : null,
    MenuList: ({ children }: any) => React.createElement('div', { role: 'menu' }, children),
    MenuItem: ({ children, onClick }: any) => {
      const { setOpen } = React.useContext(MenuContext)
      return React.createElement(
        'button',
        {
          role: 'menuitem',
          onClick: (event: any) => {
            onClick?.(event)
            setOpen(false)
          }
        },
        children
      )
    }
  }
}

/**
 * The shared library's form, panel and item hook as the module's tests stand in for them; they are
 * tested in the library. The form names itself, lists its fields (a required one marked) and its
 * error, and saves `form.properties`; the panel shows its title, body and footer while open; the
 * item hook is `itemActions` on the idea list and `projectDataActions` on Prosjektdata. No import of
 * the library here: a test's mock of the library takes these from this module.
 */
export function sharedLibraryStandIns() {
  return {
    CustomEditPanel: (props: any) => {
      form.fieldValues = props.fieldValues
      return React.createElement(
        'div',
        { role: 'dialog', 'aria-label': props.headerText },
        React.createElement(
          'ul',
          { 'aria-label': 'Felt' },
          props.fields.map((field: any) =>
            React.createElement(
              'li',
              { key: field.internalName },
              `${field.internalName}${field.required ? ' *' : ''}`
            )
          )
        ),
        props.submit.error && React.createElement('p', null, props.submit.error),
        React.createElement(
          'button',
          { onClick: () => props.submit.onSubmit({ properties: form.properties }) },
          props.submit.text ?? 'Lagre'
        ),
        React.createElement('button', { onClick: props.onClose }, 'Avbryt')
      )
    },
    BasePanel: (props: any) =>
      props.open
        ? React.createElement(
            'div',
            { role: 'dialog', 'aria-label': props.headerText },
            props.children,
            props.footer
          )
        : null,
    useListItemActions: (options: { listName?: string }) => ({
      ...(options.listName === 'Prosjektdata' ? projectDataActions : itemActions),
      confirmDialog: null
    })
  }
}

/**
 * Puts the page and the stand-ins back before each test: the address, what the module kept on
 * this device, the recorded calls and what the form saves.
 */
export function resetModuleTest() {
  window.history.replaceState(null, '', '/')
  window.localStorage.clear()
  jest.clearAllMocks()
  form.properties = {}
  form.fieldValues = undefined
}
