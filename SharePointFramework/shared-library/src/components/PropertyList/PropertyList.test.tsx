import { render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { formatDay } from '../../util/formatDate'
import { PropertyList } from './PropertyList'

/**
 * The read view of an item's fields, which the project information and the setup's project data
 * share: each field's name with its value by type, in a description list.
 */
type Property = Record<string, any>

function property(
  internalName: string,
  displayName: string,
  value: any,
  type = 'Text',
  overrides: Partial<Property> = {}
): Property {
  return { internalName, displayName, type, getParsedValue: () => value, ...overrides }
}

function renderList(properties: Property[], props: Record<string, any> = {}) {
  return render(<PropertyList properties={properties as any} {...props} />)
}

describe('PropertyList', () => {
  it('shows each field with its name and its value by type', () => {
    const start = new Date('2026-03-15T00:00:00')
    renderList([
      property('GtProjectGoals', 'Prosjektmål', 'Bedre flyt'),
      property('GtProjectOwner', 'Prosjekteier', [{ text: 'Kari Nordmann', imageUrl: '' }], 'User'),
      property(
        'GtProjectSupport',
        'Prosjektstøtte',
        [
          { text: 'Ola Hansen', imageUrl: '' },
          { text: 'Per Olsen', imageUrl: '' }
        ],
        'UserMulti'
      ),
      property(
        'GtProjectUrl',
        'Lenke',
        { url: 'https://contoso.no', description: 'Contoso' },
        'URL'
      ),
      property('GtStartDate', 'Startdato', start, 'DateTime'),
      property('GtProjectDescription', 'Beskrivelse', 'Linje 1\nLinje 2', 'Note'),
      property('GtBudgetTotal', 'Budsjett', 250000, 'Currency')
    ])
    expect(screen.getByText('Prosjektmål')).toBeInTheDocument()
    expect(screen.getByText('Bedre flyt')).toBeInTheDocument()
    expect(screen.getByText('Kari Nordmann')).toBeInTheDocument()
    expect(screen.getByText('Ola Hansen')).toBeInTheDocument()
    expect(screen.getByText('Per Olsen')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Contoso' })).toHaveAttribute(
      'href',
      'https://contoso.no'
    )
    expect(screen.getByText(formatDay(start))).toBeInTheDocument()
    expect(screen.getByText(/Linje 1/).innerHTML).toContain('<br>')
    expect(screen.getByText('250000')).toBeInTheDocument()
  })

  it('pairs each name with its value in a description list, and breaks no rule axe can check (WCAG 1.3.1)', async () => {
    const { container } = renderList([
      property('GtProjectGoals', 'Prosjektmål', 'Bedre flyt'),
      property('GtProjectOwner', 'Prosjekteier', [{ text: 'Kari Nordmann', imageUrl: '' }], 'User')
    ])
    const list = container.querySelector('dl')
    expect(list.querySelectorAll('dt')).toHaveLength(2)
    expect(list.querySelectorAll('dd')).toHaveLength(2)
    const [name, value] = Array.from(list.querySelectorAll('dt, dd'))
    expect(name).toHaveTextContent('Prosjektmål')
    expect(value).toHaveTextContent('Bedre flyt')
    expect(await axeComponent(container)).toHaveNoViolations()
  })

  it('shows terms as tags, and the phase by its text when given', () => {
    renderList(
      [
        property(
          'GtProjectType',
          'Prosjekttype',
          [{ name: 'Digitalisering' }],
          'TaxonomyFieldTypeMulti'
        ),
        property('GtProjectPhase', 'Fase', [{ name: 'Term fra termlageret' }], 'TaxonomyFieldType')
      ],
      { phaseText: 'Planlegge' }
    )
    expect(screen.getByText('Digitalisering')).toBeInTheDocument()
    expect(screen.getByText('Planlegge')).toBeInTheDocument()
    expect(screen.queryByText('Term fra termlageret')).toBeNull()
  })

  it('says so for a value it cannot show', () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined)
    try {
      renderList([
        property('GtProjectGoals', 'Prosjektmål', null),
        property('GtProjectOwner', 'Prosjekteier', undefined, 'User', {
          getParsedValue: () => {
            throw new Error('not a person')
          }
        })
      ])
      expect(screen.getAllByText(strings.PropertyValueRenderError)).toHaveLength(2)
      expect(warn).toHaveBeenCalledTimes(1)
    } finally {
      warn.mockRestore()
    }
  })

  it("takes a class for the caller's layout", () => {
    const { container } = renderList([property('Title', 'Tittel', 'Sykkelparkering')], {
      className: 'columns'
    })
    expect(container.querySelector('dl')).toHaveClass('columns')
  })
})
