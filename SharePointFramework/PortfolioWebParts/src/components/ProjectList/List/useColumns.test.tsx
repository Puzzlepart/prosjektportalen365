// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The quick-launch menu has its own tests.
jest.mock('../ProjectMenu', () => ({ ProjectMenu: () => null }))

import { ChevronCircleRightFilled, ClockFilled } from '@fluentui/react-icons'
import { act, renderHook } from '@testing-library/react'
import * as strings from 'PortfolioWebPartsStrings'
import * as React from 'react'
import { IListContext, ListContext } from './context'
import { ProjectTitle } from './ProjectTitle'
import { useColumns } from './useColumns'
import { useList } from './useList'

/**
 * The project list's columns as the list view gets them: their headers from the configured
 * project columns, which metadata they show, and what each cell holds for a project (its
 * `onRender`, which the shared table lays out). The cells are read as the elements they make; the
 * list itself is rendered in List.test.tsx, and the order a header's click gives by `useList`.
 */
const PROJECT_COLUMNS = [
  {
    internalName: 'GtProjectServiceArea',
    fieldName: 'GtProjectServiceAreaText',
    name: 'Tjenesteområde'
  },
  { internalName: 'GtProjectType', fieldName: 'GtProjectTypeOWSTEXT', name: 'Prosjekttype' },
  { internalName: 'GtProjectManager', fieldName: 'GtProjectManagerOWSUSER', name: 'Prosjektleder' }
]

function columnsWith(context: Partial<IListContext> = {}) {
  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <ListContext.Provider
      value={{ projects: [], projectColumns: PROJECT_COLUMNS, size: 'medium', ...context } as any}
    >
      {children}
    </ListContext.Provider>
  )
  const columns = renderHook(() => useColumns(), { wrapper }).result.current
  return (id: string) => columns.find((column) => column.key === id)
}

const project = (overrides: Record<string, any> = {}) =>
  ({
    title: 'Ny svømmehall',
    url: '/sites/svommehall',
    hasUserAccess: true,
    phase: 'Gjennomføre',
    data: {},
    primaryUser: { name: 'Kari Nordmann' },
    secondaryUser: { name: 'Ola Nordmann' },
    ...overrides
  }) as any

/** The tags a field cell shows: its tag menu's tags, and whether the menu is hidden. */
function tagsOf(menu: React.ReactElement) {
  const props = menu.props as any
  return { tags: props.tags, hidden: props.hidden, text: props.text }
}

describe('the project list columns', () => {
  it('shows every column, unless the web part leaves some metadata out', () => {
    const allIds = [
      'logo',
      'title',
      'phase',
      'primaryField',
      'secondaryField',
      'primaryUserRole',
      'secondaryUserRole',
      'actions'
    ]
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ListContext.Provider value={{ projectColumns: [], size: 'medium' } as any}>
        {children}
      </ListContext.Provider>
    )
    expect(renderHook(() => useColumns(), { wrapper }).result.current.map((c) => c.key)).toEqual(
      allIds
    )
    const noPeople = ({ children }: { children: React.ReactNode }) => (
      <ListContext.Provider
        value={
          {
            projectColumns: [],
            size: 'medium',
            shouldDisplay: (key: string) => !/User/.test(key)
          } as any
        }
      >
        {children}
      </ListContext.Provider>
    )
    expect(
      renderHook(() => useColumns(), { wrapper: noPeople }).result.current.map((c) => c.key)
    ).toEqual(['logo', 'title', 'phase', 'primaryField', 'secondaryField', 'actions'])
  })

  it('heads a configured field with its project column, found by internal or field name, else with the default label', () => {
    const column = columnsWith({
      primaryField: 'GtProjectServiceArea',
      secondaryField: 'GtProjectTypeOWSTEXT',
      primaryUserField: 'GtProjectManager',
      secondaryUserField: 'GtNotAColumn'
    })
    expect(column('primaryField').name).toBe('Tjenesteområde')
    expect(column('secondaryField').name).toBe('Prosjekttype')
    expect(column('primaryUserRole').name).toBe('Prosjektleder')
    expect(column('secondaryUserRole').name).toBe(strings.SecondaryUserFieldLabel)
    const defaults = columnsWith()
    expect(defaults('primaryField').name).toBe(strings.PrimaryFieldLabel)
    expect(defaults('secondaryField').name).toBe(strings.SecondaryFieldLabel)
    expect(defaults('primaryUserRole').name).toBe(strings.PrimaryUserFieldLabel)
    expect(defaults('title').name).toBe(strings.TitleLabel)
    expect(defaults('phase').name).toBe(strings.PhaseLabel)
    // Nameless: their headers are plain, with no button to name (the shared table).
    expect(defaults('logo').name).toBe('')
    expect(defaults('actions').name).toBe('')
  })

  it("heads the web part's default text fields with the project columns they belong to", () => {
    // The defaults are the text fields beside the columns, which are neither a column's internal
    // name nor its managed property: they were headed «Primært felt» and «Sekundært felt».
    const column = columnsWith({
      projectColumns: [
        {
          internalName: 'GtProjectServiceArea',
          fieldName: 'GtProjectServiceAreaTextOWSTEXT',
          name: 'Tjenesteområde'
        },
        {
          internalName: 'GtProjectType',
          fieldName: 'GtProjectTypeTextOWSTEXT',
          name: 'Prosjekttype'
        }
      ] as any,
      primaryField: 'GtProjectServiceAreaText',
      secondaryField: 'GtProjectTypeText'
    })
    expect(column('primaryField').name).toBe('Tjenesteområde')
    expect(column('secondaryField').name).toBe('Prosjekttype')
  })

  it("draws the title as the portfolio overview does, its information's button from the list", () => {
    // The link, the text for a project the user cannot open, and the button: `List.test.tsx`.
    const onShowProjectInformation = jest.fn()
    const column = columnsWith({ onShowProjectInformation })
    const item = project()
    const cell = column('title').onRender(item) as React.ReactElement
    expect(cell.type).toBe(ProjectTitle)
    expect((cell.props as any).project).toBe(item)
    expect((cell.props as any).onShowProjectInformation).toBe(onShowProjectInformation)
  })

  it("tags the phase as the portfolio overview does, a site awaiting the setup with its card's clock, and hides the tag without a phase", () => {
    const column = columnsWith()
    const phase = (item: any) => column('phase').onRender(item) as React.ReactElement
    expect(tagsOf(phase(project()))).toEqual({ tags: ['Gjennomføre'], hidden: false })
    expect((phase(project()).props as any).icon).toBe(ChevronCircleRightFilled)
    expect(tagsOf(phase(project({ phase: undefined })))).toEqual({ tags: [], hidden: true })
    const awaiting = phase(project({ isAwaitingSetup: true, phase: undefined }))
    expect(tagsOf(awaiting)).toEqual({ tags: [strings.AwaitingSetupLabel] })
    expect((awaiting.props as any).icon).toBe(ClockFilled)
  })

  it("tags a field's values from the field, else from its text, and hides the tags without values", () => {
    const column = columnsWith({
      primaryField: 'GtProjectServiceArea',
      secondaryField: 'GtProjectType'
    })
    const cell = (id: string, data: any) => tagsOf(column(id).onRender(project({ data })) as any)
    expect(cell('primaryField', { GtProjectServiceArea: 'Kultur;Idrett' })).toEqual({
      tags: ['Kultur', 'Idrett'],
      hidden: false
    })
    expect(
      cell('primaryField', { GtProjectServiceArea: '', GtProjectServiceAreaText: 'Kultur' })
    ).toEqual({
      tags: ['Kultur'],
      hidden: false
    })
    expect(cell('secondaryField', { GtProjectType: 42, GtProjectTypeText: 'Bygg;Anlegg' })).toEqual(
      {
        tags: ['Bygg', 'Anlegg'],
        hidden: false
      }
    )
    expect(cell('secondaryField', { GtProjectType: 42 })).toEqual({ tags: [], hidden: true })
    expect(tagsOf(columnsWith()('primaryField').onRender(project()) as any)).toEqual({
      tags: [],
      hidden: true
    })
    expect(tagsOf(column('primaryField').onRender(project({ data: undefined })) as any)).toEqual({
      tags: [],
      hidden: true
    })
    // The tags' list has no name of its own: the header names them, and a cell was read by the list's
    // name, «Prosjekttype» instead of «Anlegg» (Puzzlepart/prosjektportalen365-testing#137).
    // The shared table gives a cell's content the column's width (`ListGrid`'s own test).
    for (const id of ['primaryField', 'secondaryField']) {
      expect(tagsOf(column(id).onRender(project()) as any).text).toBeUndefined()
    }
  })

  it('titles a person cell with the role and the person, or the role and "not set"', () => {
    const column = columnsWith({ primaryUserField: 'GtProjectManager' })
    expect((column('primaryUserRole').onRender(project()) as any).props.title).toBe(
      'Prosjektleder: Kari Nordmann'
    )
    expect(
      (column('primaryUserRole').onRender(project({ primaryUser: undefined })) as any).props.title
    ).toBe(`Prosjektleder: ${strings.NotSet}`)
    expect(
      (column('secondaryUserRole').onRender(project({ secondaryUser: undefined })) as any).props
        .title
    ).toBe(`${strings.SecondaryUserFieldLabel}: ${strings.NotSet}`)
  })

  it("opens a person's card from the cell by the person's e-mail address, the picture's props without it", () => {
    const column = columnsWith({ primaryUserField: 'GtProjectManager' })
    const cell = column('primaryUserRole').onRender(
      project({
        primaryUser: { name: 'Kari Nordmann', email: 'kari@contoso.no', role: 'GtProjectManager' }
      })
    ) as any
    const card = cell.props.children
    expect(card.props.person).toEqual({ name: 'Kari Nordmann', email: 'kari@contoso.no' })
    const picture = card.props.children[0].props
    expect(picture).not.toHaveProperty('email')
    expect(picture).not.toHaveProperty('role')
    expect(picture['aria-hidden']).toBe(true)
  })

  it('draws the logo, avatars and menu smaller in the smaller list sizes', () => {
    for (const [size, logo, avatar, menu] of [
      ['medium', '48px', 32, 'medium'],
      ['small', '32px', 24, 'small']
    ] as const) {
      const column = columnsWith({ size })
      // The logo sits in a wrapper hidden from screen readers, beside the title's link.
      expect((column('logo').onRender(project()) as any).props.children.props.size).toBe(logo)
      // The picture is the first thing in the person's card's button.
      expect(
        (column('primaryUserRole').onRender(project()) as any).props.children.props.children[0]
          .props.size
      ).toBe(avatar)
      expect(
        (column('secondaryUserRole').onRender(project()) as any).props.children.props.children[0]
          .props.size
      ).toBe(avatar)
      expect((column('actions').onRender(project()) as any).props.children.props.size).toBe(menu)
    }
  })

  it('sorts by title until the column menu sorts, then people by name and tags by their text, in Norwegian order, both ways', () => {
    const projects = [
      project({ title: 'Bryggen', primaryUser: { name: 'Åse' }, data: { GtProjectType: 'Veg' } }),
      project({ title: 'Alfa', primaryUser: { name: 'Bjørn' }, data: { GtProjectType: 'Anlegg' } }),
      project({ title: 'Ørsta', primaryUser: undefined, data: {} })
    ]
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <ListContext.Provider
        value={
          {
            projects,
            projectColumns: PROJECT_COLUMNS,
            size: 'medium',
            secondaryField: 'GtProjectType'
          } as any
        }
      >
        {children}
      </ListContext.Provider>
    )
    const { result } = renderHook(() => useList(), { wrapper })
    const titles = () => result.current.items.map((item) => item.title)
    const header = (key: string) => result.current.columns.find((column) => column.key === key)
    expect(titles()).toEqual(['Alfa', 'Bryggen', 'Ørsta'])
    act(() => result.current.menuProps.onSort(header('primaryUserRole'), false))
    expect(titles()).toEqual(['Ørsta', 'Alfa', 'Bryggen'])
    act(() => result.current.menuProps.onSort(header('primaryUserRole'), true))
    expect(titles()).toEqual(['Bryggen', 'Alfa', 'Ørsta'])
    act(() => result.current.menuProps.onSort(header('secondaryField'), false))
    expect(titles()).toEqual(['Ørsta', 'Alfa', 'Bryggen'])
    expect(header('secondaryField').isSorted).toBe(true)
  })
})
