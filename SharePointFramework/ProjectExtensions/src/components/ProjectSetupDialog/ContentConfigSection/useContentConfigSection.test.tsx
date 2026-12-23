import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import strings from 'ProjectExtensionsStrings'
import { format } from 'pp365-shared-library'
import * as React from 'react'
import { ProjectSetupDialogContext } from '../context'
import { useContentConfigSection } from './useContentConfigSection'
import { announced } from 'pp365-jest-config/lib/announce'

/** Minimal selectable content configuration with optional template requirements. */
const item = (key: string, text: string, mandatory = false) =>
  ({ key, text, subText: '', hidden: false, isMandatoryForTemplate: () => mandatory }) as any

/** Exposes the hook's sorted items and visible selection count. */
const Probe: React.FC = () => {
  const { list, selectedCountText } = useContentConfigSection()
  const items = list.items
  return (
    <>
      <div data-testid='items'>{items.map((i) => i.text).join('|')}</div>
      <div data-testid='count'>{selectedCountText}</div>
    </>
  )
}

function renderProbe(all: any[], selected: any[]) {
  render(
    <ProjectSetupDialogContext.Provider
      value={
        {
          props: { data: { contentConfig: all } },
          state: { selectedTemplate: {}, selectedContentConfig: selected },
          dispatch: jest.fn()
        } as any
      }
    >
      <Probe />
    </ProjectSetupDialogContext.Provider>
  )
}

describe('useContentConfigSection', () => {
  it('lists the mandatory items first, then the selected, then the rest, each in title order', () => {
    const sierra = item('s1', 'Sierra')
    const bravo = item('s2', 'Bravo')
    renderProbe(
      [
        item('r2', 'Zulu'),
        item('m2', 'Mike', true),
        sierra,
        item('r1', 'Echo'),
        item('m1', 'Alfa', true),
        bravo
      ],
      [sierra, bravo]
    )
    expect(screen.getByTestId('items')).toHaveTextContent('Alfa|Mike|Bravo|Sierra|Echo|Zulu')
    expect(screen.getByTestId('count')).toHaveTextContent('2 valgte elementer')
  })

  it('tells the content the selected template sets in Maloppsett, which the list sorts and groups by (D80)', () => {
    /** Groups by «Angitt i mal» and shows the groups with their content. */
    const Grouped: React.FC = () => {
      const { list } = useContentConfigSection()
      const column = list.columns.find((c) => c.fieldName === 'inTemplate')
      React.useEffect(() => list.menuProps.onGroupBy(column), [])
      return (
        <div data-testid='groups'>
          {(list.groups ?? [])
            .map((group) =>
              [
                group.name,
                ...list.items
                  .slice(group.startIndex, group.startIndex + group.count)
                  .map((i) => i.text)
              ].join(':')
            )
            .join('|')}
        </div>
      )
    }
    render(
      <ProjectSetupDialogContext.Provider
        value={
          {
            props: {
              data: {
                contentConfig: [
                  { ...item('1', 'Fasesjekkpunkter'), id: 1 },
                  { ...item('2', 'Planneroppgaver'), id: 2 },
                  { ...item('3', 'Risiko'), id: 3 }
                ]
              }
            },
            state: { selectedTemplate: { contentConfig: [2, 3] }, selectedContentConfig: [] },
            dispatch: jest.fn()
          } as any
        }
      >
        <Grouped />
      </ProjectSetupDialogContext.Provider>
    )
    expect(screen.getByTestId('groups')).toHaveTextContent(
      `${strings.SetInTemplateLabel}: ${strings.YesLabel}:Planneroppgaver:Risiko|` +
        `${strings.SetInTemplateLabel}: ${strings.NoLabel}:Fasesjekkpunkter`
    )
  })

  it('marks the list content the project has from an earlier run, and neither locks nor forces it', () => {
    const dispatch = jest.fn()
    /** Exercises clearing selection while required, previously unprovisioned content remains. */
    const Picker: React.FC = () => {
      const { hasAddedItems, onSelectionChange } = useContentConfigSection()
      return (
        <button onClick={() => onSelectionChange([])}>
          {hasAddedItems ? 'Noe er lagt til' : 'Ingenting er lagt til'}
        </button>
      )
    }
    render(
      <ProjectSetupDialogContext.Provider
        value={
          {
            props: {
              data: {
                contentConfig: [
                  item('m1', 'Fasesjekkpunkter', true),
                  item('m2', 'Planneroppgaver', true)
                ],
                addedListContent: 'Fasesjekkpunkter'
              }
            },
            state: { selectedTemplate: {}, selectedContentConfig: [] },
            dispatch
          } as any
        }
      >
        <Picker />
      </ProjectSetupDialogContext.Provider>
    )
    // Leaving everything out keeps only the mandatory content the project does not have.
    fireEvent.click(screen.getByText('Noe er lagt til'))
    expect(dispatch.mock.calls[0][0].payload.map(({ text }) => text)).toEqual(['Planneroppgaver'])
  })

  it('counts one selected item in the singular, and not the hidden ones', () => {
    const alfa = item('a', 'Alfa')
    const hidden = { ...item('h', 'Skjult'), hidden: true }
    renderProbe([alfa, item('b', 'Bravo'), hidden], [alfa, hidden])
    expect(screen.getByTestId('count')).toHaveTextContent('1 valgt element')
  })

  it('leaves out hidden items', () => {
    renderProbe([item('a', 'Alfa'), { ...item('h', 'Skjult'), hidden: true }], [])
    expect(screen.getByTestId('items')).toHaveTextContent('Alfa')
    expect(screen.getByTestId('items')).not.toHaveTextContent('Skjult')
  })

  it('tells how many items a search leaves (WCAG 4.1.3)', async () => {
    /** Triggers a search through the real hook to exercise result announcements. */
    const Search: React.FC = () => {
      const { onSearch } = useContentConfigSection()
      return <button onClick={() => onSearch('ech')}>Søk</button>
    }
    render(
      <AriaLiveAnnouncer>
        <ProjectSetupDialogContext.Provider
          value={
            {
              props: {
                data: {
                  contentConfig: [item('r1', 'Echo'), item('r2', 'Zulu'), item('r3', 'Alfa')]
                }
              },
              state: { selectedTemplate: {}, selectedContentConfig: [] },
              dispatch: jest.fn()
            } as any
          }
        >
          <Search />
        </ProjectSetupDialogContext.Provider>
      </AriaLiveAnnouncer>
    )
    fireEvent.click(screen.getByText('Søk'))
    await waitFor(() => expect(announced()).toContain(format(strings.SearchResultsCount, 1, 3)), {
      timeout: 10_000
    })
  })
})
