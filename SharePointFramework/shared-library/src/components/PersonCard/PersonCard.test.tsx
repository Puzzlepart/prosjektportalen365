// Opening a Fluent popover positions it against its trigger, which costs seconds under jsdom (see
// the testing guide): the popover is a stand-in that keeps Fluent's contract. The trigger toggles
// it through `onOpenChange`, the surface shows while it is open as a dialog with the props it is
// given, and a tooltip names its child. jest.mock must come before the imports: Heft runs Jest on
// CommonJS output without Babel, so mocks are not hoisted.
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const PopoverContext = React.createContext({ open: false, toggle: (_event: any) => undefined })
  /** Shares the open state and a way to toggle it, as Fluent's trigger does. */
  const Popover = ({ open, onOpenChange, children }: any) =>
    React.createElement(
      PopoverContext.Provider,
      { value: { open, toggle: (event: any) => onOpenChange?.(event, { open: !open }) } },
      children
    )
  /** Toggles the popover when its child is clicked. */
  const PopoverTrigger = ({ children }: any) => {
    const { toggle } = React.useContext(PopoverContext)
    return React.cloneElement(children, { onClick: toggle })
  }
  /** Shows the card while open, as the dialog Fluent makes of a surface that traps the focus. */
  const PopoverSurface = ({ children, className, ...props }: any) => {
    const { open } = React.useContext(PopoverContext)
    return open
      ? React.createElement(
          'div',
          {
            role: 'dialog',
            'aria-labelledby': props['aria-labelledby'],
            tabIndex: props.tabIndex,
            className
          },
          children
        )
      : null
  }
  /** Names its child, as a tooltip with the label relationship does. */
  const Tooltip = ({ content, children, onClick }: any) =>
    React.cloneElement(children, { 'aria-label': content, onClick })
  return { __esModule: true, ...actual, Popover, PopoverTrigger, PopoverSurface, Tooltip }
})

import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { format } from '../../util/format'
import { setPageContextInfo } from '../../util/pageContext'
import { PersonCard } from './PersonCard'
import { clearPersonProfiles } from './personProfile'

/**
 * The card a person in a list opens: nothing fetched as the list shows the person, the profile
 * fetched once as the card opens and kept, the person's title, department, how to reach them and
 * who they report to, actions named by the person, and no card for a person without an e-mail
 * address. A profile that cannot be read leaves the name and the e-mail, says so, and is tried
 * again on the next opening.
 */
const KARI = 'i:0#.f|membership|kari@contoso.no'
const EVA = 'i:0#.f|membership|eva@contoso.no'

const PROFILES: Record<string, any> = {
  [KARI]: {
    AccountName: KARI,
    DisplayName: 'Kari Hansen',
    Email: 'kari@contoso.no',
    Title: 'Seniorrådgiver',
    PersonalUrl: 'https://contoso-my.sharepoint.com/Person.aspx?user=kari',
    UserProfileProperties: [
      { Key: 'Department', Value: 'Avdeling for digitalisering' },
      { Key: 'CellPhone', Value: '+47 912 34 567' },
      { Key: 'Office', Value: 'Rådhuset' },
      { Key: 'Manager', Value: EVA }
    ]
  },
  [EVA]: {
    AccountName: EVA,
    DisplayName: 'Eva Lie',
    Email: 'eva@contoso.no',
    Title: 'Avdelingsdirektør',
    UserProfileProperties: []
  }
}

/** The login a request asked the user profile service for. */
function accountOf(url: string) {
  return decodeURIComponent(url.split('@v=')[1]).slice(1, -1).replace(/''/g, "'")
}

let fetchMock: jest.Mock

beforeEach(() => {
  clearPersonProfiles()
  setPageContextInfo({ webAbsoluteUrl: 'https://contoso.sharepoint.com/sites/hub/' })
  fetchMock = jest.fn(async (url: string) => ({
    ok: true,
    json: async () => PROFILES[accountOf(url)] ?? { 'odata.null': true }
  }))
  global.fetch = fetchMock as any
})

afterEach(() => setPageContextInfo(undefined))

const kari = () => (
  <PersonCard person={{ name: 'Kari Hansen', email: 'kari@contoso.no' }}>
    <span>Kari Hansen</span>
  </PersonCard>
)

describe('PersonCard', () => {
  it('fetches nothing as the list shows the person, and the profile once the card opens', async () => {
    render(kari())
    const person = screen.getByRole('button', { name: 'Kari Hansen' })
    expect(person).toHaveAttribute('aria-haspopup', 'dialog')
    expect(fetchMock).not.toHaveBeenCalled()
    fireEvent.click(person)
    const card = screen.getByRole('dialog', { name: 'Kari Hansen' })
    expect(await within(card).findByText('Seniorrådgiver')).toBeInTheDocument()
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://contoso.sharepoint.com/sites/hub/_api/SP.UserProfiles.PeopleManager/GetPropertiesFor(accountName=@v)?@v=' +
        encodeURIComponent(`'${KARI}'`)
    )
    expect(within(card).getByText('Avdeling for digitalisering')).toBeInTheDocument()
    expect(within(card).getByText('Rådhuset')).toBeInTheDocument()
    // How to reach the person, each named for a screen reader beside its icon.
    expect(within(card).getByRole('link', { name: 'kari@contoso.no' })).toHaveAttribute(
      'href',
      'mailto:kari@contoso.no'
    )
    expect(within(card).getByRole('link', { name: '+47 912 34 567' })).toHaveAttribute(
      'href',
      'tel:+4791234567'
    )
    expect(within(card).getByText(strings.PersonCardMobilePhoneLabel)).toBeInTheDocument()
    // Who the person reports to, from the manager's own profile.
    expect(
      within(card).getByRole('heading', { name: strings.PersonCardManagerHeading })
    ).toBeInTheDocument()
    expect(await within(card).findByText('Eva Lie')).toBeInTheDocument()
    expect(within(card).getByText('Avdelingsdirektør')).toBeInTheDocument()
    expect(
      within(card).getByRole('link', { name: strings.PersonCardProfileLinkText })
    ).toHaveAttribute('href', PROFILES[KARI].PersonalUrl)
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(await axeComponent(card)).toHaveNoViolations()
  })

  it("names the actions, icon buttons as on the project card, by their tooltips with the person's name", async () => {
    render(kari())
    fireEvent.click(screen.getByRole('button', { name: 'Kari Hansen' }))
    const card = screen.getByRole('dialog', { name: 'Kari Hansen' })
    await within(card).findByText('Seniorrådgiver')
    expect(
      within(card).getByRole('link', {
        name: format(strings.PersonCardMailButtonLabel, 'Kari Hansen')
      })
    ).toHaveAttribute('href', 'mailto:kari@contoso.no')
    const chat = within(card).getByRole('link', {
      name: format(strings.PersonCardChatButtonLabel, 'Kari Hansen')
    })
    expect(chat).toHaveAttribute(
      'href',
      'https://teams.microsoft.com/l/chat/0/0?users=kari%40contoso.no'
    )
    expect(chat).toHaveAttribute('target', '_blank')
    expect(
      within(card).getByRole('link', {
        name: format(strings.PersonCardCallButtonLabel, 'Kari Hansen')
      })
    ).toHaveAttribute('href', 'tel:+4791234567')
  })

  it('keeps the profile: a second opening fetches nothing', async () => {
    render(kari())
    const person = screen.getByRole('button', { name: 'Kari Hansen' })
    fireEvent.click(person)
    await screen.findByText('Eva Lie')
    fireEvent.click(person)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(person)
    expect(screen.getByText('Seniorrådgiver')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('says that it found no more where the profile cannot be read, and tries again on the next opening', async () => {
    fetchMock.mockImplementation(async () => ({ ok: false, status: 500, json: async () => ({}) }))
    render(kari())
    const person = screen.getByRole('button', { name: 'Kari Hansen' })
    fireEvent.click(person)
    expect(
      await screen.findByText(format(strings.PersonCardNotFoundText, 'Kari Hansen'))
    ).toBeInTheDocument()
    // The name and the e-mail address from the list are still there to act on.
    expect(
      screen.getByRole('link', { name: format(strings.PersonCardMailButtonLabel, 'Kari Hansen') })
    ).toBeInTheDocument()
    fireEvent.click(person)
    fireEvent.click(person)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
  })

  it('shows a person without an e-mail address as the list does, with no card', () => {
    render(
      <PersonCard person={{ name: 'Ola Nordmann' }}>
        <span>Ola Nordmann</span>
      </PersonCard>
    )
    expect(screen.getByText('Ola Nordmann')).toBeInTheDocument()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('names a trigger that shows no name by its tooltip', () => {
    render(
      <PersonCard person={{ name: 'Kari Hansen', email: 'kari@contoso.no' }} tooltip='Kari Hansen'>
        <span aria-hidden>KH</span>
      </PersonCard>
    )
    expect(screen.getByRole('button', { name: 'Kari Hansen' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    )
  })
})
